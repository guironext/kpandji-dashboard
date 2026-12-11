import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Prisma, type Motorisation, type Transmission } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureEtapeJobSavColumn } from "@/lib/sav/ensureEtapeJobSav";
import { setVoitureSavStatutGarantieSql } from "@/lib/sav/voitureSavStatutGarantieSql";
import {
  isNumeroDossierConflict,
  nextNumeroDossierSav,
} from "@/lib/sav/numeroDossierSav";

export const dynamic = "force-dynamic";

const voitureSelect = {
  id: true,
  model: true,
  motorisation: true,
  transmission: true,
  couleur: true,
  nbr_portes: true,
  immatriculation: true,
  chassisNumber: true,
  createdAt: true,
  etapeJob: true,
} as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await ensureEtapeJobSavColumn();
    const dossier = await prisma.clientSAV.findUnique({
      where: { id },
      include: {
        VoitureSAV: {
          orderBy: { createdAt: "desc" },
          select: voitureSelect,
        },
      },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier introuvable" },
        { status: 404 }
      );
    }

    const voitureIds = dossier.VoitureSAV.map((voiture) => voiture.id);
    const orRows = voitureIds.length
      ? await prisma.$queryRaw<Array<{ id: string; orValideeAt: Date | null }>>(Prisma.sql`
          SELECT id, "orValideeAt" FROM "VoitureSAV" WHERE id IN (${Prisma.join(voitureIds)})
        `)
      : [];
    const orById = new Map(orRows.map((row) => [row.id, row.orValideeAt]));

    return NextResponse.json({
      success: true,
      data: {
        ...dossier,
        VoitureSAV: dossier.VoitureSAV.map((voiture) => ({
          ...voiture,
          orValideeAt: orById.get(voiture.id) ?? null,
        })),
      },
    });
  } catch (error) {
    console.error("API getDossierClientSAVById error:", error);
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

/* ------------------------------------------------------------------ */
/* DELETE  /api/sav/dossier-client-sav/[id]                            */
/* Deletes a dossier (ClientSAV) and cascades to VoitureSAV rows.     */
/* ------------------------------------------------------------------ */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.clientSAV.findUnique({
      where: { id },
      select: { id: true, numeroDossier: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Dossier introuvable" },
        { status: 404 }
      );
    }

    // Cascade delete: ClientSAV → VoitureSAV (onDelete: Cascade)
    // VoitureSAV → Voiture is NOT cascaded by default, so we delete
    // the linked Voiture rows manually first.
    const voitures = await prisma.voitureSAV.findMany({
      where: { clientSAVId: id },
      select: { voitureId: true },
    });

    const voitureIds = voitures.map((v) => v.voitureId);

    await prisma.$transaction(async (tx) => {
      // Delete the ClientSAV — this cascades to VoitureSAV rows
      await tx.clientSAV.delete({ where: { id } });

      // Delete the underlying Voiture rows that were created for this dossier
      if (voitureIds.length > 0) {
        await tx.voiture.deleteMany({
          where: { id: { in: voitureIds } },
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: `Dossier ${existing.numeroDossier} supprimé`,
    });
  } catch (error) {
    console.error("API deleteDossierClientSAV error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de la suppression",
      },
      { status: 500 }
    );
  }
}

/* ------------------------------------------------------------------ */
/* POST  /api/sav/dossier-client-sav/[id]                              */
/* Creates a NEW dossier using the same client + same car info as     */
/* the existing dossier identified by [id].                            */
/* ------------------------------------------------------------------ */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const source = await prisma.clientSAV.findUnique({
      where: { id },
      include: {
        VoitureSAV: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: voitureSelect,
        },
      },
    });

    if (!source) {
      return NextResponse.json(
        { success: false, error: "Dossier source introuvable" },
        { status: 404 }
      );
    }

    const voiture = source.VoitureSAV[0];
    if (!voiture) {
      return NextResponse.json(
        {
          success: false,
          error: "Aucune voiture rattachée au dossier source",
        },
        { status: 400 }
      );
    }

    // Look up existing garantie by chassis (same as the main POST route)
    const garantie = voiture.chassisNumber
      ? await prisma.voitureSavGarantie.findFirst({
          where: {
            chassisNumber: {
              equals: voiture.chassisNumber,
              mode: "insensitive",
            },
          },
        })
      : null;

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
              nom: source.nom,
              prenom: source.prenom,
              contact: source.contact,
              email: source.email,
              entreprise: source.entreprise,
              localisation: source.localisation,
              secteur_activite: source.secteur_activite,
            },
          });

          await tx.voiture.create({
            data: {
              id: voitureId,
              nbr_portes: voiture.nbr_portes,
              transmission: voiture.transmission as Transmission,
              motorisation: voiture.motorisation as Motorisation,
              couleur: voiture.couleur,
              updatedAt: now,
              etatVoiture: "PARKING",
            },
          });

          const voitureSAV = await tx.voitureSAV.create({
            data: {
              model: voiture.model,
              motorisation: voiture.motorisation as Motorisation,
              transmission: voiture.transmission as Transmission,
              couleur: voiture.couleur,
              nbr_portes: voiture.nbr_portes,
              immatriculation: voiture.immatriculation,
              chassisNumber: voiture.chassisNumber,
              voitureSavGarantieId: garantie?.id ?? null,
              voitureId,
              clientSAVId: clientSAV.id,
            },
            select: { id: true },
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
      await setVoitureSavStatutGarantieSql(
        created.VoitureSAV[0].id,
        statutGarantie
      );
    } catch (error) {
      console.error("API duplicateDossier statut garantie:", error);
    }

    return NextResponse.json({
      success: true,
      data: {
        ...created,
        sousGarantie: Boolean(
          garantie && garantie.garantieSAVbadge !== false
        ),
      },
    });
  } catch (error) {
    console.error("API duplicateDossierClientSAV error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la duplication",
      },
      { status: 500 }
    );
  }
}
