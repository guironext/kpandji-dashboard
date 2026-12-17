import { auth } from "@clerk/nextjs/server";
import { UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PartListsClient from "./PartListsClient";

export const dynamic = "force-dynamic";

export default async function PartListsPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) notFound();
  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: { role: true, isActive: true },
  });
  if (!user?.isActive || user.role !== UserRole.CHEFUSINE) notFound();

  try {
    const [models, references, versions] = await Promise.all([
      prisma.voitureModel.findMany({ select: { id: true, model: true }, orderBy: { model: "asc" } }),
      prisma.pieceReference.findMany({ select: { id: true, partCode: true, name: true }, orderBy: { partCode: "asc" } }),
      prisma.modelPartListVersion.findMany({
        select: {
          id: true,
          version: true,
          createdAt: true,
          voitureModelId: true,
          createdBy: { select: { firstName: true, lastName: true } },
          partLines: { select: { id: true, quantity: true, pieceReference: { select: { partCode: true, name: true } } } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return (
      <PartListsClient
        models={models}
        initialReferences={references}
        versions={versions.map((version) => ({ ...version, createdAt: version.createdAt.toISOString() }))}
      />
    );
  } catch (error) {
    console.error("PartListsPage:", error);
    return (
      <main className="mx-auto max-w-5xl p-8">
        <h1 className="text-2xl font-semibold">Listes de pièces par modèle</h1>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Les données ne sont pas disponibles. Vérifiez la connexion à la base et l’application de la migration des nouvelles tables.
        </p>
      </main>
    );
  }
}
