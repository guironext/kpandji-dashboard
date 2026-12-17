import { auth } from "@clerk/nextjs/server";
import { UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AssignmentForm from "./AssignmentForm";

export const dynamic = "force-dynamic";

export default async function TeamAssignmentPage() {
  const { userId } = await auth();
  if (!userId) notFound();
  const actor = await prisma.user.findUnique({ where: { clerkId: userId }, select: { role: true, isActive: true } });
  if (!actor?.isActive || actor.role !== UserRole.CHEFUSINE) notFound();
  try {
    const [teams, orders, chiefs] = await Promise.all([
      prisma.equipe.findMany({ select: { id: true, nomEquipe: true, ordreMontageId: true, chefUserId: true, pieceHandoffs: { select: { id: true }, take: 1 } }, orderBy: { nomEquipe: "asc" } }),
      prisma.ordreMontage.findMany({ where: { ordreMontageFlag: { in: ["CREER", "VALIDE"] } }, select: { id: true, NumeroChassis: { select: { chassisNumber: true } } } }),
      prisma.user.findMany({ where: { role: UserRole.CHEFEQUIPE, isActive: true }, select: { clerkId: true, firstName: true, lastName: true }, orderBy: { firstName: "asc" } }),
    ]);
    return <AssignmentForm teams={teams.filter((team) => team.ordreMontageId === null && team.pieceHandoffs.length === 0).map(({ pieceHandoffs: _, ...team }) => team)} orders={orders.map((order) => ({ id: order.id, chassis: order.NumeroChassis.chassisNumber }))} chiefs={chiefs} />;
  } catch (error) {
    console.error("TeamAssignmentPage:", error);
    return <p className="p-6">Affectation indisponible : vérifiez la migration des nouvelles tables.</p>;
  }
}
