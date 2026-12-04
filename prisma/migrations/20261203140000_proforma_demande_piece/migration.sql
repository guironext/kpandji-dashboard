CREATE TABLE IF NOT EXISTS "ProformaDemandePieceSAV" (
  "id" TEXT NOT NULL,
  "voitureSAVId" TEXT NOT NULL,
  "diagQuantite" INTEGER NOT NULL DEFAULT 1,
  "diagPrix" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "diagOffert" BOOLEAN NOT NULL DEFAULT false,
  "heures" DECIMAL(8,2) NOT NULL DEFAULT 0,
  "tauxMainOeuvre" DECIMAL(18,2) NOT NULL DEFAULT 7500,
  "lignes" JSONB NOT NULL,
  "totalHt" DECIMAL(18,2) NOT NULL,
  "montantTva" DECIMAL(18,2) NOT NULL,
  "totalTtc" DECIMAL(18,2) NOT NULL,
  "montantLettres" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProformaDemandePieceSAV_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProformaDemandePieceSAV_voitureSAVId_key"
  ON "ProformaDemandePieceSAV"("voitureSAVId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ProformaDemandePieceSAV_voitureSAVId_fkey'
  ) THEN
    ALTER TABLE "ProformaDemandePieceSAV"
      ADD CONSTRAINT "ProformaDemandePieceSAV_voitureSAVId_fkey"
      FOREIGN KEY ("voitureSAVId") REFERENCES "VoitureSAV"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
