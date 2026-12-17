"use server";

import { auth } from "@clerk/nextjs/server";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createModelPartListSchema } from "@/lib/model-part-list-validation";
import { z } from "zod";

type CreateResult =
  | { success: true; versionId: string; version: number }
  | { success: false; error: string };

const referenceSchema = z.object({
  partCode: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
});

export async function createPieceReference(input: unknown): Promise<
  | { success: true; reference: { id: string; partCode: string; name: string } }
  | { success: false; error: string }
> {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return { success: false, error: "Vous devez être connecté." };
    const user = await prisma.user.findUnique({
      where: { clerkId },
      select: { role: true, isActive: true },
    });
    if (!user?.isActive || user.role !== UserRole.CHEFUSINE) {
      return { success: false, error: "Accès réservé au chef d'usine actif." };
    }
    const parsed = referenceSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: "Code et nom de pièce requis." };
    const reference = await prisma.pieceReference.create({
      data: parsed.data,
      select: { id: true, partCode: true, name: true },
    });
    return { success: true, reference };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "Ce code de pièce existe déjà." };
    }
    console.error("createPieceReference:", error);
    return { success: false, error: "Impossible de créer la référence." };
  }
}

function isVersionConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2002" || error.code === "P2034")
  );
}

export async function createModelPartList(input: unknown): Promise<CreateResult> {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return { success: false, error: "Vous devez être connecté." };
    }

    const user = await prisma.user.findUnique({
      where: { clerkId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || !user.isActive || user.role !== UserRole.CHEFUSINE) {
      return { success: false, error: "Accès réservé au chef d'usine actif." };
    }

    const parsed = createModelPartListSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
    }

    const { voitureModelId, lines } = parsed.data;
    const pieceIds = lines.map((line) => line.pieceReferenceId);
    const [model, pieces] = await Promise.all([
      prisma.voitureModel.findUnique({ where: { id: voitureModelId }, select: { id: true } }),
      prisma.pieceReference.findMany({ where: { id: { in: pieceIds } }, select: { id: true } }),
    ]);
    if (!model) {
      return { success: false, error: "Modèle de véhicule introuvable." };
    }
    if (pieces.length !== pieceIds.length) {
      return { success: false, error: "Une ou plusieurs références de pièces sont introuvables." };
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const created = await prisma.$transaction(
          async (tx) => {
            const latest = await tx.modelPartListVersion.findFirst({
              where: { voitureModelId },
              orderBy: { version: "desc" },
              select: { version: true },
            });
            return tx.modelPartListVersion.create({
              data: {
                voitureModelId,
                createdById: user.id,
                version: (latest?.version ?? 0) + 1,
                partLines: {
                  create: lines.map((line) => ({
                    pieceReferenceId: line.pieceReferenceId,
                    quantity: line.quantity,
                  })),
                },
              },
              select: { id: true, version: true },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
        return { success: true, versionId: created.id, version: created.version };
      } catch (error) {
        if (!isVersionConflict(error)) throw error;
        if (attempt === 2) {
          return { success: false, error: "Création simultanée détectée. Réessayez." };
        }
      }
    }

    return { success: false, error: "Impossible de créer la version." };
  } catch (error) {
    console.error("createModelPartList:", error);
    return { success: false, error: "Impossible de créer la liste de pièces." };
  }
}
