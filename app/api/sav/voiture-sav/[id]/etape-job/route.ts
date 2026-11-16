import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureEtapeJobSavColumn } from "@/lib/sav/ensureEtapeJobSav";
import { isEtapeJobSav } from "@/lib/sav/etapeJobSav";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const etapeJob = body?.etapeJob;

    if (typeof etapeJob !== "string" || !isEtapeJobSav(etapeJob)) {
      return NextResponse.json(
        { success: false, error: "Étape invalide" },
        { status: 400 },
      );
    }

    await ensureEtapeJobSavColumn();

    const existing = await prisma.voitureSAV.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Véhicule introuvable" },
        { status: 404 },
      );
    }

    const updated = await prisma.voitureSAV.update({
      where: { id },
      data: { etapeJob },
      select: { id: true, etapeJob: true },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("API updateEtapeJob error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Impossible d'enregistrer l'étape",
      },
      { status: 500 },
    );
  }
}
