import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { pieceSAVReserveDiagnosticRaw } from "@/lib/pieceSavMouvementSql";
import { etapeIndex, normalizeEtapeJob, type EtapeJobSav } from "@/lib/sav/etapeJobSav";

export const dynamic = "force-dynamic";

const STATUTS = ["EN_ATTENTE", "VALIDEE", "REFUSEE"] as const;

const pieceSelect = {
  id: true,
  nom: true,
  part_code: true,
  marque_piece: true,
} as const;

/** Point 6 becomes the current step as soon as the spare-part request is saved. */
async function openEtapeDemandePiece(voitureSAVId: string): Promise<EtapeJobSav | null> {
  const voiture = await prisma.voitureSAV.findUnique({
    where: { id: voitureSAVId },
    select: { etapeJob: true },
  });
  if (!voiture) return null;
  const current = normalizeEtapeJob(voiture.etapeJob);
  if (etapeIndex(current) >= etapeIndex("DEMANDE_PIECE_DIAG")) return current;
  await prisma.voitureSAV.update({
    where: { id: voitureSAVId },
    data: { etapeJob: "DEMANDE_PIECE_DIAG" },
  });
  return "DEMANDE_PIECE_DIAG";
}

async function saveLigne(input: {
  voitureSAVId: string;
  detailDiagnosticId: string;
  pieceSAVId: string;
  quantite: number;
}) {
  const detail = await prisma.detailDiagnostic.findUnique({
    where: { id: input.detailDiagnosticId },
    select: { id: true, diagnosticArrivee: { select: { voitureSAVId: true } } },
  });
  if (!detail || detail.diagnosticArrivee?.voitureSAVId !== input.voitureSAVId) {
    throw new Error("Cette ligne de diagnostic ne correspond pas au véhicule");
  }
  const piece = await prisma.pieceSAV.findUnique({
    where: { id: input.pieceSAVId },
    select: { id: true },
  });
  if (!piece) throw new Error("Pièce introuvable");

  const validated = await prisma.demandePieceSAV.findFirst({
    where: { detailDiagnosticId: input.detailDiagnosticId, statut: "VALIDEE" },
    select: { id: true },
  });
  if (validated) return null;

  const pending = await prisma.demandePieceSAV.findFirst({
    where: { detailDiagnosticId: input.detailDiagnosticId, statut: "EN_ATTENTE" },
  });
  const include = { pieceSAV: { select: pieceSelect } };
  if (pending) {
    return prisma.demandePieceSAV.update({
      where: { id: pending.id },
      data: {
        pieceSAVId: input.pieceSAVId,
        quantite: input.quantite,
        voitureSAVId: input.voitureSAVId,
      },
      include,
    });
  }
  return prisma.demandePieceSAV.create({
    data: input,
    include,
  });
}

/** Validation of the spare-part list makes point 7 the current step. */
async function openEtapeValidation(voitureSAVId: string): Promise<EtapeJobSav | null> {
  const voiture = await prisma.voitureSAV.findUnique({
    where: { id: voitureSAVId },
    select: { etapeJob: true },
  });
  if (!voiture) return null;
  const current = normalizeEtapeJob(voiture.etapeJob);
  if (etapeIndex(current) >= etapeIndex("VALIDATION_DEMANDE_PIECE")) return current;
  await prisma.voitureSAV.update({
    where: { id: voitureSAVId },
    data: { etapeJob: "VALIDATION_DEMANDE_PIECE" },
  });
  return "VALIDATION_DEMANDE_PIECE";
}

/** Point 6 becomes current on the first validation, then point 7 once every line is validated. */
async function syncEtapeDemandePiece(voitureSAVId: string): Promise<EtapeJobSav | null> {
  const voiture = await prisma.voitureSAV.findUnique({
    where: { id: voitureSAVId },
    select: {
      etapeJob: true,
      diagnosticArrivee: {
        select: { DetailDiagnostic: { select: { id: true } } },
      },
    },
  });
  if (!voiture) return null;

  const detailIds = voiture.diagnosticArrivee.flatMap((diagnostic) =>
    diagnostic.DetailDiagnostic.map((detail) => detail.id),
  );
  if (detailIds.length === 0) return normalizeEtapeJob(voiture.etapeJob);

  const validated = await prisma.demandePieceSAV.findMany({
    where: { detailDiagnosticId: { in: detailIds }, statut: "VALIDEE" },
    select: { detailDiagnosticId: true },
  });
  const validatedIds = new Set(validated.map((row) => row.detailDiagnosticId));
  const allValidated = detailIds.every((id) => validatedIds.has(id));
  const current = normalizeEtapeJob(voiture.etapeJob);
  const currentIdx = etapeIndex(current);
  const stepIdx = etapeIndex("DEMANDE_PIECE_DIAG");
  const validationIdx = etapeIndex("VALIDATION_DEMANDE_PIECE");

  let next: EtapeJobSav | null = null;
  if (allValidated && currentIdx < validationIdx) next = "VALIDATION_DEMANDE_PIECE";
  else if (!allValidated && validatedIds.size > 0 && currentIdx < stepIdx) {
    next = "DEMANDE_PIECE_DIAG";
  }
  if (!next || next === current) return current;

  await prisma.voitureSAV.update({
    where: { id: voitureSAVId },
    data: { etapeJob: next },
  });
  return next;
}

export async function GET(request: NextRequest) {
  try {
    const voitureSAVId = request.nextUrl.searchParams.get("voitureSAVId")?.trim();
    if (!voitureSAVId) {
      return NextResponse.json(
        { success: false, error: "Véhicule requis" },
        { status: 400 },
      );
    }

    const demandes = await prisma.demandePieceSAV.findMany({
      where: { voitureSAVId },
      include: {
        pieceSAV: {
          select: { id: true, nom: true, part_code: true, marque_piece: true },
        },
        detailDiagnostic: { select: { nom: true } },
        valideePar: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: demandes });
  } catch (error) {
    console.error("API demande-piece GET error:", error);
    return NextResponse.json(
      { success: false, error: "Impossible de charger les demandes" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const voitureSAVId = typeof body?.voitureSAVId === "string" ? body.voitureSAVId.trim() : "";

    if (Array.isArray(body?.lignes)) {
      if (!voitureSAVId) {
        return NextResponse.json(
          { success: false, error: "Véhicule requis" },
          { status: 400 },
        );
      }
      const lignes = body.lignes as unknown[];
      if (lignes.length === 0) {
        return NextResponse.json(
          { success: false, error: "Choisissez une pièce pour chaque ligne" },
          { status: 400 },
        );
      }
      const saved = [];
      for (const raw of lignes) {
        const row = raw as { detailDiagnosticId?: unknown; pieceSAVId?: unknown; quantite?: unknown };
        const detailDiagnosticId =
          typeof row.detailDiagnosticId === "string" ? row.detailDiagnosticId.trim() : "";
        const pieceSAVId = typeof row.pieceSAVId === "string" ? row.pieceSAVId.trim() : "";
        const quantite =
          typeof row.quantite === "string" ? parseInt(row.quantite, 10) : Number(row.quantite);
        if (!detailDiagnosticId || !pieceSAVId || !Number.isInteger(quantite) || quantite <= 0) {
          return NextResponse.json(
            { success: false, error: "Chaque ligne doit avoir une pièce et une quantité" },
            { status: 400 },
          );
        }
        try {
          const demande = await saveLigne({ voitureSAVId, detailDiagnosticId, pieceSAVId, quantite });
          if (demande) saved.push(demande);
        } catch (error) {
          return NextResponse.json(
            { success: false, error: error instanceof Error ? error.message : "Demande impossible" },
            { status: 400 },
          );
        }
      }
      const etapeJob = await openEtapeDemandePiece(voitureSAVId);
      return NextResponse.json({ success: true, data: saved, etapeJob });
    }

    const detailDiagnosticId =
      typeof body?.detailDiagnosticId === "string" ? body.detailDiagnosticId.trim() : "";
    const pieceSAVId = typeof body?.pieceSAVId === "string" ? body.pieceSAVId.trim() : "";
    const quantite =
      typeof body?.quantite === "string" ? parseInt(body.quantite, 10) : Number(body?.quantite);

    if (!voitureSAVId || !detailDiagnosticId || !pieceSAVId) {
      return NextResponse.json(
        { success: false, error: "Véhicule, ligne de diagnostic et pièce sont requis" },
        { status: 400 },
      );
    }
    if (!Number.isInteger(quantite) || quantite <= 0) {
      return NextResponse.json(
        { success: false, error: "La quantité doit être un entier strictement positif" },
        { status: 400 },
      );
    }

    const detail = await prisma.detailDiagnostic.findUnique({
      where: { id: detailDiagnosticId },
      select: { id: true, diagnosticArrivee: { select: { voitureSAVId: true } } },
    });
    if (!detail || detail.diagnosticArrivee?.voitureSAVId !== voitureSAVId) {
      return NextResponse.json(
        { success: false, error: "Cette ligne de diagnostic ne correspond pas au véhicule" },
        { status: 400 },
      );
    }

    const piece = await prisma.pieceSAV.findUnique({
      where: { id: pieceSAVId },
      select: { id: true },
    });
    if (!piece) {
      return NextResponse.json(
        { success: false, error: "Pièce introuvable" },
        { status: 404 },
      );
    }

    const validated = await prisma.demandePieceSAV.findFirst({
      where: { detailDiagnosticId, statut: "VALIDEE" },
      select: { id: true },
    });
    if (validated) {
      return NextResponse.json(
        { success: false, error: "Une demande est déjà validée pour cette ligne" },
        { status: 409 },
      );
    }

    const pending = await prisma.demandePieceSAV.findFirst({
      where: { detailDiagnosticId, statut: "EN_ATTENTE" },
    });

    const demande = pending
      ? await prisma.demandePieceSAV.update({
          where: { id: pending.id },
          data: { pieceSAVId, quantite, voitureSAVId },
          include: {
            pieceSAV: {
              select: { id: true, nom: true, part_code: true, marque_piece: true },
            },
          },
        })
      : await prisma.demandePieceSAV.create({
          data: { voitureSAVId, detailDiagnosticId, pieceSAVId, quantite },
          include: {
            pieceSAV: {
              select: { id: true, nom: true, part_code: true, marque_piece: true },
            },
          },
        });

    return NextResponse.json({ success: true, data: demande });
  } catch (error) {
    console.error("API demande-piece POST error:", error);
    return NextResponse.json(
      { success: false, error: "Impossible d'enregistrer la demande" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const voitureSAVId = typeof body?.voitureSAVId === "string" ? body.voitureSAVId.trim() : "";
    const statut = body?.statut;

    if (voitureSAVId && statut === "VALIDEE") {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ success: false, error: "Non authentifié" }, { status: 401 });
      }
      const dbUser = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { id: true },
      });
      if (!dbUser) {
        return NextResponse.json({ success: false, error: "Utilisateur introuvable" }, { status: 404 });
      }

      const pending = await prisma.demandePieceSAV.findMany({
        where: { voitureSAVId, statut: "EN_ATTENTE" },
        include: { detailDiagnostic: { select: { diagnosticArriveeId: true } } },
      });
      if (pending.length === 0) {
        return NextResponse.json(
          { success: false, error: "Aucune demande en attente pour ce véhicule" },
          { status: 400 },
        );
      }

      for (const demande of pending) {
        const diagnosticArriveeId = demande.detailDiagnostic.diagnosticArriveeId;
        if (!diagnosticArriveeId) {
          return NextResponse.json(
            { success: false, error: "Ligne de diagnostic sans dossier d'arrivée" },
            { status: 400 },
          );
        }
        await pieceSAVReserveDiagnosticRaw(demande.pieceSAVId, {
          diagnosticArriveeId,
          detailDiagnosticId: demande.detailDiagnosticId,
          quantitePrevues: demande.quantite,
        });
        await prisma.demandePieceSAV.update({
          where: { id: demande.id },
          data: { statut: "VALIDEE", valideeParId: dbUser.id, valideeAt: new Date() },
        });
      }

      const etapeJob = await openEtapeValidation(voitureSAVId);
      return NextResponse.json({ success: true, etapeJob, validated: pending.length });
    }

    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id || !STATUTS.includes(statut) || statut === "EN_ATTENTE") {
      return NextResponse.json(
        { success: false, error: "Demande ou statut invalide" },
        { status: 400 },
      );
    }

    const demande = await prisma.demandePieceSAV.findUnique({
      where: { id },
      include: {
        detailDiagnostic: {
          select: { diagnosticArriveeId: true },
        },
      },
    });
    if (!demande) {
      return NextResponse.json(
        { success: false, error: "Demande introuvable" },
        { status: 404 },
      );
    }
    if (demande.statut !== "EN_ATTENTE") {
      return NextResponse.json(
        { success: false, error: "Cette demande a déjà été traitée" },
        { status: 409 },
      );
    }

    if (statut === "VALIDEE") {
      const diagnosticArriveeId = demande.detailDiagnostic.diagnosticArriveeId;
      if (!diagnosticArriveeId) {
        return NextResponse.json(
          { success: false, error: "Ligne de diagnostic sans dossier d'arrivée" },
          { status: 400 },
        );
      }
      await pieceSAVReserveDiagnosticRaw(demande.pieceSAVId, {
        diagnosticArriveeId,
        detailDiagnosticId: demande.detailDiagnosticId,
        quantitePrevues: demande.quantite,
      });
    }

    const updated = await prisma.demandePieceSAV.update({
      where: { id },
      data: { statut },
      include: {
        pieceSAV: {
          select: { id: true, nom: true, part_code: true, marque_piece: true },
        },
      },
    });
    const etapeJob =
      statut === "VALIDEE" ? await syncEtapeDemandePiece(demande.voitureSAVId) : null;

    return NextResponse.json({ success: true, data: updated, etapeJob });
  } catch (error) {
    console.error("API demande-piece PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "Impossible de mettre à jour la demande" },
      { status: 500 },
    );
  }
}
