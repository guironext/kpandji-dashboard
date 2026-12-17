import { auth } from "@clerk/nextjs/server";
import { UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RemisesClient from "./RemisesClient";

export const dynamic = "force-dynamic";

export default async function RemisesPage() {
  const { userId } = await auth();
  if (!userId) notFound();
  const actor = await prisma.user.findUnique({ where: { clerkId: userId }, select: { role: true, isActive: true } });
  if (!actor?.isActive || actor.role !== UserRole.MAGASINIER) notFound();
  try {
    const [rows, orders] = await Promise.all([prisma.pieceReservation.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true, quantity: true,
        pieceReference: { select: { partCode: true, name: true } },
        ordreMontage: { select: {
          NumeroChassis: { select: { chassisNumber: true } },
          equipesAffectees: { where: { chefUserId: { not: null } }, select: { id: true, nomEquipe: true } },
        } },
        handoffs: { select: { id: true, status: true, equipeId: true } },
      },
      orderBy: { createdAt: "desc" },
    }), prisma.ordreMontage.findMany({
      where: { ordreMontageFlag: { in: ["CREER", "VALIDE"] }, partListVersionId: { not: null } },
      select: { id: true, NumeroChassis: { select: { chassisNumber: true } }, partListVersion: { select: { version: true } } },
    })]);
    return <RemisesClient orders={orders.map((order) => ({ id: order.id, chassis: order.NumeroChassis.chassisNumber, version: order.partListVersion?.version ?? null }))} rows={rows.map((row) => ({
      id: row.id, quantity: row.quantity, code: row.pieceReference.partCode, name: row.pieceReference.name,
      chassis: row.ordreMontage.NumeroChassis.chassisNumber, teams: row.ordreMontage.equipesAffectees,
      handoff: row.handoffs[0] ?? null,
    }))} />;
  } catch (error) {
    console.error("RemisesPage:", error);
    return <p className="p-6">Remises indisponibles : vérifiez la migration des nouvelles tables.</p>;
  }
}
