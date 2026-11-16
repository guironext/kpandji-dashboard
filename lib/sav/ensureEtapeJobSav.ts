import { prisma } from "@/lib/prisma";

let ready: Promise<void> | null = null;

export function ensureEtapeJobSavColumn() {
  if (!ready) {
    ready = prisma
      .$executeRawUnsafe(`
        ALTER TABLE "VoitureSAV"
        ADD COLUMN IF NOT EXISTS "etapeJob" TEXT NOT NULL DEFAULT 'FICHE_RECEPTION'
      `)
      .then(() => undefined)
      .catch((error) => {
        ready = null;
        throw error;
      });
  }
  return ready;
}
