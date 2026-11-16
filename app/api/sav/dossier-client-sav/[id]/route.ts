import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureEtapeJobSavColumn } from "@/lib/sav/ensureEtapeJobSav";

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

    return NextResponse.json({ success: true, data: dossier });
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
