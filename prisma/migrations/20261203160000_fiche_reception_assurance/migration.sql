ALTER TABLE "FicheReception" ADD COLUMN IF NOT EXISTS "compagnieAssurance" TEXT;
ALTER TABLE "FicheReception" ADD COLUMN IF NOT EXISTS "typeAssurance" TEXT;
ALTER TABLE "FicheReception" ADD COLUMN IF NOT EXISTS "numeroAssurance" TEXT;
