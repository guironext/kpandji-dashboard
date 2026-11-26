import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ensureEquipeSavTables,
  loadGroupeIdsAssignes,
  loadGroupesAssignes,
  loadGroupesPersonnel,
  setGroupesAssignes,
} from "@/lib/sav/equipeSav";

export const dynamic = "force-dynamic";

/**
 * GET — existing personnel groups (the only selectable options),
 * or the groups assigned to a given vehicle.
 *
 *   ?voitureSAVId=<id>   → { groupePersonnelSAVIds: string[], groupes[] }
 *   ?groupeId=<id>       → single group
 *   (no params)          → every group
 */
export async function GET(request: Request) {
  try {
    await ensureEquipeSavTables();
    const { searchParams } = new URL(request.url);
    const voitureSAVId = searchParams.get("voitureSAVId");
    const groupeId = searchParams.get("groupeId");

    if (voitureSAVId) {
      const [ids, groupes] = await Promise.all([
        loadGroupeIdsAssignes(voitureSAVId),
        loadGroupesAssignes(voitureSAVId),
      ]);
      return NextResponse.json({
        success: true,
        data: { groupePersonnelSAVIds: ids, groupes },
      });
    }

    const groupes = await loadGroupesPersonnel(groupeId ?? undefined);
    return NextResponse.json({ success: true, data: groupes });
  } catch (error) {
    console.error("API equipe-en-charge GET error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors du chargement",
      },
      { status: 500 },
    );
  }
}

/**
 * PATCH — replace the set of groups assigned to a vehicle.
 *         Accepts `groupePersonnelSAVIds: string[]` (empty to clear).
 *         A legacy single `groupePersonnelSAVId` value is still
 *         accepted for backwards compatibility.
 */
export async function PATCH(request: Request) {
  try {
    await ensureEquipeSavTables();
    const body = await request.json();
    const voitureSAVId =
      typeof body.voitureSAVId === "string" ? body.voitureSAVId.trim() : "";

    if (!voitureSAVId) {
      return NextResponse.json(
        { success: false, error: "voitureSAVId requis" },
        { status: 400 },
      );
    }

    // Normalise the requested ids from either payload shape.
    let requested: string[] = [];
    if (Array.isArray(body.groupePersonnelSAVIds)) {
      requested = body.groupePersonnelSAVIds
        .filter((v: unknown): v is string => typeof v === "string")
        .map((v: string) => v.trim())
        .filter(Boolean);
    } else if (typeof body.groupePersonnelSAVId === "string") {
      const single = body.groupePersonnelSAVId.trim();
      requested = single ? [single] : [];
    } else if (body.groupePersonnelSAVId === null) {
      requested = [];
    }

    requested = Array.from(new Set(requested));

    const voiture = await prisma.voitureSAV.findUnique({
      where: { id: voitureSAVId },
      select: { id: true },
    });
    if (!voiture) {
      return NextResponse.json(
        { success: false, error: "Véhicule introuvable" },
        { status: 404 },
      );
    }

    // Every requested group must exist.
    if (requested.length > 0) {
      const found = await prisma.groupePersonnelSAV.findMany({
        where: { id: { in: requested } },
        select: { id: true },
      });
      if (found.length !== requested.length) {
        const foundIds = new Set(found.map((g) => g.id));
        const missing = requested.filter((id) => !foundIds.has(id));
        return NextResponse.json(
          {
            success: false,
            error:
              missing.length === 1
                ? "Un groupe sélectionné est introuvable"
                : "Certains groupes sélectionnés sont introuvables",
          },
          { status: 404 },
        );
      }
    }

    await setGroupesAssignes(voitureSAVId, requested);

    const [ids, groupes] = await Promise.all([
      loadGroupeIdsAssignes(voitureSAVId),
      loadGroupesAssignes(voitureSAVId),
    ]);

    return NextResponse.json({
      success: true,
      data: { groupePersonnelSAVIds: ids, groupes },
    });
  } catch (error) {
    console.error("API equipe-en-charge PATCH error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de l'affectation",
      },
      { status: 500 },
    );
  }
}
