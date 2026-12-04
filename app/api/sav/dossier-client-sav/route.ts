import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Prisma, type Motorisation, type Transmission, type VoitureSavGarantie } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { setVoitureSavStatutGarantieSql } from "@/lib/sav/voitureSavStatutGarantieSql";
import { isNumeroDossierConflict, nextNumeroDossierSav } from "@/lib/sav/numeroDossierSav";

export const dynamic = "force-dynamic";

const MOTORISATIONS = ["ELECTRIQUE", "ESSENCE", "DIESEL", "HYBRIDE"] as const;
const TRANSMISSIONS = ["AUTOMATIQUE", "MANUEL"] as const;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(value: unknown): string | null {
  const trimmed = text(value);
  return trimmed.length ? trimmed : null;
}

async function findGarantieByChassis(
  chassisNumber: string
): Promise<VoitureSavGarantie | null> {
  return prisma.voitureSavGarantie.findFirst({
    where: {
      chassisNumber: { equals: chassisNumber, mode: "insensitive" },
    },
  });
}

export async function GET() {
  try {
    const dossiers = await prisma.clientSAV.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        VoitureSAV: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            model: true,
            motorisation: true,
            transmission: true,
            couleur: true,
            nbr_portes: true,
            immatriculation: true,
            chassisNumber: true,
            createdAt: true,
          },
        },
      },
    });

    const voitureIds = dossiers.flatMap((dossier) => dossier.VoitureSAV.map((voiture) => voiture.id));
    const photoRows = voitureIds.length
      ? await prisma.$queryRaw<Array<{ voitureSAVId: string; photos: unknown }>>(Prisma.sql`
          SELECT DISTINCT ON ("voitureSAVId") "voitureSAVId", photos
          FROM "FicheReception"
          WHERE "voitureSAVId" IN (${Prisma.join(voitureIds)})
          ORDER BY "voitureSAVId", "createdAt" DESC
        `)
      : [];
    const photosByVoiture = new Map(photoRows.map((row) => [row.voitureSAVId, row.photos]));

    return NextResponse.json({
      success: true,
      data: dossiers.map((dossier) => ({
        ...dossier,
        VoitureSAV: dossier.VoitureSAV.map((voiture) => ({
          ...voiture,
          FicheReception: [{ photos: photosByVoiture.get(voiture.id) ?? [] }],
        })),
      })),
    });
  } catch (error) {
    console.error("API getDossierClientSAV error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors du chargement",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const client = body?.client ?? {};
    const voiture = body?.voiture ?? {};

    const nom = text(client.nom);
    const prenom = text(client.prenom);
    const contact = text(client.contact);
    const email = optionalText(client.email);
    const entreprise = optionalText(client.entreprise);
    const localisation = optionalText(client.localisation);
    const secteur_activite = optionalText(client.secteur_activite);

    const chassisNumber = text(voiture.chassisNumber).toUpperCase();
    const immatriculation = text(voiture.immatriculation).toUpperCase();
    const model = text(voiture.model);
    const motorisation = text(voiture.motorisation);
    const transmission = text(voiture.transmission);
    const couleur = text(voiture.couleur);
    const nbr_portes = text(voiture.nbr_portes);

    if (!nom || !prenom || !contact) {
      return NextResponse.json(
        { success: false, error: "Nom, prénoms et contact sont requis" },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "L'adresse email n'est pas valide" },
        { status: 400 }
      );
    }

    if (
      !chassisNumber ||
      !immatriculation ||
      !model ||
      !motorisation ||
      !transmission ||
      !couleur ||
      !nbr_portes
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Numéro de châssis, matricule, modèle, motorisation, transmission, couleur et nombre de portes sont requis",
        },
        { status: 400 }
      );
    }

    if (
      !MOTORISATIONS.includes(motorisation as (typeof MOTORISATIONS)[number]) ||
      !TRANSMISSIONS.includes(transmission as (typeof TRANSMISSIONS)[number])
    ) {
      return NextResponse.json(
        { success: false, error: "Motorisation ou transmission invalide" },
        { status: 400 }
      );
    }

    const garantie = await findGarantieByChassis(chassisNumber);
    const statutGarantie = garantie ? "EN_COURS" : "PAS_DE_GARANTIE";
    const now = new Date();

    let created: {
      id: string;
      numeroDossier: string;
      VoitureSAV: { id: string }[];
    } | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const voitureId = randomUUID();
      try {
        created = await prisma.$transaction(async (tx) => {
      const numeroDossier = await nextNumeroDossierSav(tx);
      const clientSAV = await tx.clientSAV.create({
        data: {
          numeroDossier,
          nom,
          prenom,
          contact,
          email,
          entreprise,
          localisation,
          secteur_activite,
        },
      });

      const voitureRow = await tx.voiture.create({
        data: {
          id: voitureId,
          nbr_portes,
          transmission: transmission as Transmission,
          motorisation: motorisation as Motorisation,
          couleur,
          updatedAt: now,
          etatVoiture: "PARKING",
        },
      });

      const voitureSAV = await tx.voitureSAV.create({
        data: {
          model,
          motorisation: motorisation as Motorisation,
          transmission: transmission as Transmission,
          couleur,
          nbr_portes,
          immatriculation,
          chassisNumber,
          voitureSavGarantieId: garantie?.id ?? null,
          voitureId: voitureRow.id,
          clientSAVId: clientSAV.id,
        },
        select: {
          id: true,
          model: true,
          motorisation: true,
          transmission: true,
          couleur: true,
          nbr_portes: true,
          immatriculation: true,
          chassisNumber: true,
          createdAt: true,
        },
      });

      return { ...clientSAV, VoitureSAV: [voitureSAV] };
        });
        break;
      } catch (error) {
        if (isNumeroDossierConflict(error) && attempt < 4) continue;
        throw error;
      }
    }

    if (!created) {
      return NextResponse.json(
        { success: false, error: "Impossible d'attribuer un numéro de dossier" },
        { status: 500 }
      );
    }

    try {
      await setVoitureSavStatutGarantieSql(created.VoitureSAV[0].id, statutGarantie);
    } catch (error) {
      console.error("API dossierClientSAV statut garantie:", error);
    }

    return NextResponse.json({
      success: true,
      data: {
        ...created,
        sousGarantie: Boolean(garantie && garantie.garantieSAVbadge !== false),
      },
    });
  } catch (error) {
    console.error("API createDossierClientSAV error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de la création",
      },
      { status: 500 }
    );
  }
}
