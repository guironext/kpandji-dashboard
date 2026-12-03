CREATE TYPE "StatutDemandePieceSAV" AS ENUM ('EN_ATTENTE', 'VALIDEE', 'REFUSEE');

CREATE TABLE "DemandePieceSAV" (
  "id" TEXT NOT NULL,
  "quantite" INTEGER NOT NULL DEFAULT 1,
  "statut" "StatutDemandePieceSAV" NOT NULL DEFAULT 'EN_ATTENTE',
  "voitureSAVId" TEXT NOT NULL,
  "detailDiagnosticId" TEXT NOT NULL,
  "pieceSAVId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "DemandePieceSAV_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DemandePieceSAV_voitureSAVId_idx" ON "DemandePieceSAV"("voitureSAVId");
CREATE INDEX "DemandePieceSAV_detailDiagnosticId_idx" ON "DemandePieceSAV"("detailDiagnosticId");

ALTER TABLE "DemandePieceSAV"
ADD CONSTRAINT "DemandePieceSAV_voitureSAVId_fkey"
FOREIGN KEY ("voitureSAVId") REFERENCES "VoitureSAV"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DemandePieceSAV"
ADD CONSTRAINT "DemandePieceSAV_detailDiagnosticId_fkey"
FOREIGN KEY ("detailDiagnosticId") REFERENCES "DetailDiagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DemandePieceSAV"
ADD CONSTRAINT "DemandePieceSAV_pieceSAVId_fkey"
FOREIGN KEY ("pieceSAVId") REFERENCES "PieceSAV"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
