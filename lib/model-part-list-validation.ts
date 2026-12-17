import { z } from "zod";

export const createModelPartListSchema = z
  .object({
    voitureModelId: z.string().trim().min(1, "Choisissez un modèle."),
    lines: z
      .array(
        z.object({
          pieceReferenceId: z.string().trim().min(1, "Choisissez une pièce."),
          quantity: z.number().int().positive("La quantité doit être positive."),
        }),
      )
      .min(1, "Ajoutez au moins une pièce."),
  })
  .superRefine(({ lines }, context) => {
    const seen = new Set<string>();
    lines.forEach((line, index) => {
      if (seen.has(line.pieceReferenceId)) {
        context.addIssue({
          code: "custom",
          path: ["lines", index, "pieceReferenceId"],
          message: "Cette pièce figure déjà dans la liste.",
        });
      }
      seen.add(line.pieceReferenceId);
    });
  });

export type CreateModelPartListInput = z.infer<typeof createModelPartListSchema>;
