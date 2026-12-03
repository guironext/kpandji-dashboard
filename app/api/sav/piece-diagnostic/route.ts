import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  pieceSAVFindByIdRaw,
  pieceSAVReleaseDiagnosticRaw,
  pieceSAVReserveDiagnosticRaw,
  pieceSAVSwapDiagnosticReservationRaw,
} from "@/lib/pieceSavMouvementSql";

export const dynamic = "force-dynamic";

/**
 * Réservation d'une pièce sur une ligne de diagnostic — **sans sortie de stock**.
 *
 * Utilisé par la page « Voiture Pré-réparation » : l'utilisateur choisit les
 * pièces nécessaires à chaque ligne de diagnostic. On enregistre le lien
 * (pièce ↔ ligne + quantité prévue) mais `quantite_restante` et
 * `quantite_sortie` ne bougent pas.
 *
 * POST   { voitureSAVId, detailDiagnosticId, pieceId, quantite, replacePieceId? }
 * DELETE ?pieceId=<id>   → détache la pièce de sa ligne de diagnostic
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const pieceIdRaw = body?.pieceId;
    const detailDiagnosticIdRaw = body?.detailDiagnosticId;
    const voitureSAVIdRaw = body?.voitureSAVId;
    const replacePieceIdRaw = body?.replacePieceId;
    const quantite = body?.quantite;

    if (typeof pieceIdRaw !== "string" || !pieceIdRaw.trim()) {
      return NextResponse.json(
        { success: false, error: "Pièce requise" },
        { status: 400 }
      );
    }
    if (typeof detailDiagnosticIdRaw !== "string" || !detailDiagnosticIdRaw.trim()) {
      return NextResponse.json(
        { success: false, error: "Ligne de diagnostic requise" },
        { status: 400 }
      );
    }
    if (typeof voitureSAVIdRaw !== "string" || !voitureSAVIdRaw.trim()) {
      return NextResponse.json(
        { success: false, error: "Véhicule SAV requis" },
        { status: 400 }
      );
    }

    const n = typeof quantite === "string" ? parseInt(quantite, 10) : Number(quantite);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
      return NextResponse.json(
        { success: false, error: "La quantité doit être un entier strictement positif" },
        { status: 400 }
      );
    }

    const pieceId = pieceIdRaw.trim();
    const detailId = detailDiagnosticIdRaw.trim();
    const voitureSAVId = voitureSAVIdRaw.trim();
    const replacePieceId =
      typeof replacePieceIdRaw === "string" && replacePieceIdRaw.trim()
        ? replacePieceIdRaw.trim()
        : null;

    const piece = await pieceSAVFindByIdRaw(pieceId);
    if (!piece) {
      return NextResponse.json(
        { success: false, error: "Pièce introuvable" },
        { status: 404 }
      );
    }

    const detail = await prisma.detailDiagnostic.findUnique({
      where: { id: detailId },
      select: {
        id: true,
        diagnosticArrivee: {
          select: { id: true, voitureSAVId: true },
        },
      },
    });
    if (!detail) {
      return NextResponse.json(
        { success: false, error: "Ligne de diagnostic introuvable" },
        { status: 404 }
      );
    }
    if (detail.diagnosticArrivee?.voitureSAVId !== voitureSAVId) {
      return NextResponse.json(
        {
          success: false,
          error: "Cette ligne de diagnostic ne correspond pas au véhicule sélectionné",
        },
        { status: 400 }
      );
    }

    const diagnosticArriveeId = detail.diagnosticArrivee!.id;

    /* Replacing another piece on the same line (or the same piece with a new qty). */
    if (replacePieceId) {
      const oldPiece = await pieceSAVFindByIdRaw(replacePieceId);
      if (!oldPiece) {
        return NextResponse.json(
          { success: false, error: "Pièce à remplacer introuvable" },
          { status: 404 }
        );
      }
      if (oldPiece.detailDiagnosticId !== detailId) {
        return NextResponse.json(
          {
            success: false,
            error: "La pièce à remplacer ne correspond pas à cette ligne de diagnostic",
          },
          { status: 400 }
        );
      }

      if (replacePieceId === pieceId) {
        /* Same piece: just update the expected quantity. Stock untouched. */
        await pieceSAVReserveDiagnosticRaw(pieceId, {
          diagnosticArriveeId,
          detailDiagnosticId: detailId,
          quantitePrevues: n,
        });
      } else {
        await pieceSAVSwapDiagnosticReservationRaw({
          replacePieceId,
          targetPieceId: pieceId,
          quantitePrevues: n,
          diagnosticArriveeId,
          detailDiagnosticId: detailId,
        });
      }
    } else {
      await pieceSAVReserveDiagnosticRaw(pieceId, {
        diagnosticArriveeId,
        detailDiagnosticId: detailId,
        quantitePrevues: n,
      });
    }

    const updated = await pieceSAVFindByIdRaw(pieceId);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("API piece-diagnostic POST error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de l'enregistrement",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pieceId = searchParams.get("pieceId");
    if (!pieceId) {
      return NextResponse.json(
        { success: false, error: "pieceId requis" },
        { status: 400 }
      );
    }

    const piece = await pieceSAVFindByIdRaw(pieceId);
    if (!piece) {
      return NextResponse.json(
        { success: false, error: "Pièce introuvable" },
        { status: 404 }
      );
    }

    await pieceSAVReleaseDiagnosticRaw(pieceId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API piece-diagnostic DELETE error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors du détachement",
      },
      { status: 500 }
    );
  }
}
