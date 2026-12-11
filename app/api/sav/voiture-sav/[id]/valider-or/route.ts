import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureEtapeJobSavColumn } from "@/lib/sav/ensureEtapeJobSav";
import { etapeIndex, nextEtape, normalizeEtapeJob } from "@/lib/sav/etapeJobSav";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await ensureEtapeJobSavColumn();

    const existing = await prisma.voitureSAV.findUnique({
      where: { id },
      select: { id: true, etapeJob: true },
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Véhicule introuvable" }, { status: 404 });
    }

    const current = normalizeEtapeJob(existing.etapeJob);
    const validationIndex = etapeIndex("VALIDATION_OR");
    const etapeJob =
      etapeIndex(current) <= validationIndex ? nextEtape("VALIDATION_OR") ?? current : current;

    if (etapeJob !== current) {
      await prisma.voitureSAV.update({
        where: { id },
        data: { etapeJob },
      });
    }

    const rows = await prisma.$queryRaw<Array<{ orValideeAt: Date | null }>>(Prisma.sql`
      UPDATE "VoitureSAV"
      SET "orValideeAt" = COALESCE("orValideeAt", NOW())
      WHERE id = ${id}
      RETURNING "orValideeAt"
    `);

    return NextResponse.json({
      success: true,
      data: { id, etapeJob, orValideeAt: rows[0]?.orValideeAt ?? null },
    });
  } catch (error) {
    console.error("API validerOr error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Validation impossible" },
      { status: 500 },
    );
  }
}
