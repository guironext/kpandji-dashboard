import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { etapeIndex, normalizeEtapeJob } from "@/lib/sav/etapeJobSav";
import { montantEnLettres } from "@/lib/sav/montantEnLettres";

export const dynamic = "force-dynamic";

const TAUX_MAIN_OEUVRE = 7500;
const TVA_RATE = 0.18;

const factureInclude = {
  voitureSAV: {
    select: {
      id: true,
      model: true,
      immatriculation: true,
      couleur: true,
      chassisNumber: true,
      ClientSAV: {
        select: { nom: true, prenom: true, contact: true, entreprise: true, numeroDossier: true },
      },
      FicheReception: {
        select: { compagnieAssurance: true, typeAssurance: true, numeroAssurance: true },
        orderBy: { date: "desc" as const },
        take: 1,
      },
    },
  },
} as const;

function presentFacture(facture: {
  voitureSAV: {
    FicheReception: Array<{
      compagnieAssurance: string | null;
      typeAssurance: string | null;
      numeroAssurance: string | null;
    }>;
  };
  diagPrix: unknown;
  heures: unknown;
  tauxMainOeuvre: unknown;
  totalHt: unknown;
  montantTva: unknown;
  totalTtc: unknown;
}) {
  const fiche = facture.voitureSAV.FicheReception[0];
  const { FicheReception: _fiches, ...voitureSAV } = facture.voitureSAV;
  return {
    ...facture,
    diagPrix: money(facture.diagPrix),
    heures: Number(facture.heures),
    tauxMainOeuvre: money(facture.tauxMainOeuvre),
    totalHt: money(facture.totalHt),
    montantTva: money(facture.montantTva),
    totalTtc: money(facture.totalTtc),
    voitureSAV: {
      ...voitureSAV,
      compagnieAssurance: fiche?.compagnieAssurance ?? null,
      typeAssurance: fiche?.typeAssurance ?? null,
      numeroAssurance: fiche?.numeroAssurance ?? null,
    },
  };
}

function money(value: unknown) {
  return Math.round(Number(value) || 0);
}

function positiveInt(value: unknown) {
  const amount = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
}

function nonNegative(value: unknown) {
  const amount = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
}

export async function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.get("eligible") === "1") {
      const demandes = await prisma.demandePieceSAV.findMany({
        where: { statut: "VALIDEE" },
        include: {
          pieceSAV: { select: { nom: true, part_code: true, marque_piece: true } },
          detailDiagnostic: { select: { nom: true } },
          voitureSAV: {
            select: {
              id: true,
              model: true,
              immatriculation: true,
              ClientSAV: { select: { nom: true, prenom: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      });

      const byVoiture = new Map<
        string,
        {
          id: string;
          model: string;
          immatriculation: string | null;
          client: string;
          pieces: { id: string; nom: string; quantite: number; detailNom: string }[];
        }
      >();
      const seenDetails = new Set<string>();
      for (const demande of demandes) {
        if (seenDetails.has(demande.detailDiagnosticId)) continue;
        seenDetails.add(demande.detailDiagnosticId);
        const voiture = demande.voitureSAV;
        const current = byVoiture.get(voiture.id) ?? {
          id: voiture.id,
          model: voiture.model,
          immatriculation: voiture.immatriculation,
          client: [voiture.ClientSAV.prenom, voiture.ClientSAV.nom].filter(Boolean).join(" "),
          pieces: [],
        };
        current.pieces.push({
          id: demande.id,
          nom: [demande.pieceSAV.nom, demande.pieceSAV.marque_piece, demande.pieceSAV.part_code]
            .filter(Boolean)
            .join(" · "),
          quantite: demande.quantite,
          detailNom: demande.detailDiagnostic.nom,
        });
        byVoiture.set(voiture.id, current);
      }

      return NextResponse.json({ success: true, data: Array.from(byVoiture.values()) });
    }

    const voitureSAVId = request.nextUrl.searchParams.get("voitureSAVId")?.trim();
    const factures = await prisma.proformaDemandePieceSAV.findMany({
      where: voitureSAVId ? { voitureSAVId } : undefined,
      include: factureInclude,
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({
      success: true,
      data: factures.map((facture) => presentFacture(facture)),
    });
  } catch (error) {
    console.error("API proforma-demande GET error:", error);
    return NextResponse.json({ success: false, error: "Impossible de charger les factures" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const voitureSAVId = typeof body?.voitureSAVId === "string" ? body.voitureSAVId.trim() : "";
    if (!voitureSAVId) {
      return NextResponse.json({ success: false, error: "Véhicule requis" }, { status: 400 });
    }

    const voiture = await prisma.voitureSAV.findUnique({
      where: { id: voitureSAVId },
      select: { id: true, etapeJob: true },
    });
    if (!voiture) {
      return NextResponse.json({ success: false, error: "Véhicule introuvable" }, { status: 404 });
    }

    const validated = await prisma.demandePieceSAV.findMany({
      where: { voitureSAVId, statut: "VALIDEE" },
      select: { id: true },
    });
    if (validated.length === 0) {
      return NextResponse.json(
        { success: false, error: "Ce véhicule n'a pas de demande de pièces validée" },
        { status: 400 },
      );
    }
    const allowed = new Set(validated.map((row) => row.id));

    const diagOffert = Boolean(body?.diagOffert);
    const diagQuantite = positiveInt(body?.diagQuantite) || 1;
    const diagPrix = diagOffert ? 0 : nonNegative(body?.diagPrix);
    if (!diagOffert && diagPrix <= 0) {
      return NextResponse.json(
        { success: false, error: "Indiquez le prix du diagnostic ou choisissez Offert" },
        { status: 400 },
      );
    }

    const rawLines = Array.isArray(body?.pieces) ? body.pieces : [];
    const lignes = [];
    for (const raw of rawLines) {
      const row = raw as { id?: unknown; nom?: unknown; detailNom?: unknown; quantite?: unknown; prix?: unknown };
      const id = typeof row.id === "string" ? row.id : "";
      if (!allowed.has(id)) continue;
      const quantite = positiveInt(row.quantite);
      const prix = nonNegative(row.prix);
      if (!quantite) {
        return NextResponse.json(
          { success: false, error: "Chaque pièce doit avoir une quantité" },
          { status: 400 },
        );
      }
      if (prix <= 0) {
        return NextResponse.json(
          { success: false, error: "Indiquez le montant de chaque pièce" },
          { status: 400 },
        );
      }
      lignes.push({
        id,
        nom: typeof row.nom === "string" ? row.nom : "Pièce",
        detailNom: typeof row.detailNom === "string" ? row.detailNom : "",
        quantite,
        prix,
      });
    }
    if (lignes.length !== validated.length) {
      return NextResponse.json(
        { success: false, error: "Chaque pièce validée doit avoir une quantité et un montant" },
        { status: 400 },
      );
    }

    const heures = nonNegative(body?.heures);
    const diagTotal = diagOffert ? 0 : diagQuantite * diagPrix;
    const piecesTotal = lignes.reduce((sum, line) => sum + line.quantite * line.prix, 0);
    const mainOeuvre = Math.round(heures * TAUX_MAIN_OEUVRE);
    const totalHt = Math.round(diagTotal + piecesTotal + mainOeuvre);
    const montantTva = Math.round(totalHt * TVA_RATE);
    const totalTtc = totalHt + montantTva;
    const lettres = montantEnLettres(totalTtc);

    const facture = await prisma.proformaDemandePieceSAV.upsert({
      where: { voitureSAVId },
      create: {
        voitureSAVId,
        diagQuantite,
        diagPrix: new Prisma.Decimal(diagPrix),
        diagOffert,
        heures: new Prisma.Decimal(heures),
        tauxMainOeuvre: new Prisma.Decimal(TAUX_MAIN_OEUVRE),
        lignes,
        totalHt: new Prisma.Decimal(totalHt),
        montantTva: new Prisma.Decimal(montantTva),
        totalTtc: new Prisma.Decimal(totalTtc),
        montantLettres: lettres,
      },
      update: {
        diagQuantite,
        diagPrix: new Prisma.Decimal(diagPrix),
        diagOffert,
        heures: new Prisma.Decimal(heures),
        tauxMainOeuvre: new Prisma.Decimal(TAUX_MAIN_OEUVRE),
        lignes,
        totalHt: new Prisma.Decimal(totalHt),
        montantTva: new Prisma.Decimal(montantTva),
        totalTtc: new Prisma.Decimal(totalTtc),
        montantLettres: lettres,
      },
      include: factureInclude,
    });

    const current = normalizeEtapeJob(voiture.etapeJob);
    let etapeJob = current;
    if (etapeIndex(current) < etapeIndex("PROFORMA")) {
      await prisma.voitureSAV.update({
        where: { id: voitureSAVId },
        data: { etapeJob: "PROFORMA" },
      });
      etapeJob = "PROFORMA";
    }

    return NextResponse.json({
      success: true,
      etapeJob,
      data: presentFacture(facture),
    });
  } catch (error) {
    console.error("API proforma-demande POST error:", error);
    return NextResponse.json({ success: false, error: "Impossible d'enregistrer la facture" }, { status: 500 });
  }
}
