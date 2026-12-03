ALTER TABLE "DemandePieceSAV" ADD COLUMN IF NOT EXISTS "valideeParId" TEXT;
ALTER TABLE "DemandePieceSAV" ADD COLUMN IF NOT EXISTS "valideeAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "DemandePieceSAV_valideeParId_idx" ON "DemandePieceSAV"("valideeParId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'DemandePieceSAV_valideeParId_fkey'
  ) THEN
    ALTER TABLE "DemandePieceSAV"
      ADD CONSTRAINT "DemandePieceSAV_valideeParId_fkey"
      FOREIGN KEY ("valideeParId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
