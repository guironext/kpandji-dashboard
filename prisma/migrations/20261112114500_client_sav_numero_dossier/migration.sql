ALTER TABLE "ClientSAV" ADD COLUMN IF NOT EXISTS "numeroDossier" TEXT;

WITH numbered AS (
  SELECT
    id,
    LPAD((1000000 + ROW_NUMBER() OVER (ORDER BY "createdAt", id))::text, 7, '0') AS num
  FROM "ClientSAV"
  WHERE "numeroDossier" IS NULL
)
UPDATE "ClientSAV" AS c
SET "numeroDossier" = n.num
FROM numbered AS n
WHERE c.id = n.id;

ALTER TABLE "ClientSAV" ALTER COLUMN "numeroDossier" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "ClientSAV_numeroDossier_key" ON "ClientSAV"("numeroDossier");
