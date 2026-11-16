-- CreateTable
CREATE TABLE "FicheReception" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heure" TEXT,
    "receptionnaire" TEXT,
    "clientSAVId" TEXT,
    "voitureSAVId" TEXT,
    "nomPrenom" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "adresse" TEXT,
    "societe" TEXT,
    "marque" TEXT,
    "modele" TEXT,
    "versionAnnee" TEXT,
    "immatriculation" TEXT,
    "vinChassis" TEXT,
    "couleur" TEXT,
    "kilometrage" INTEGER,
    "carburant" TEXT,
    "niveauCarburant" TEXT,
    "motifs" JSONB NOT NULL DEFAULT '[]',
    "motifAutre" TEXT,
    "symptomes" TEXT,
    "controles" JSONB NOT NULL DEFAULT '{}',
    "accessoires" JSONB NOT NULL DEFAULT '[]',
    "autresAccessoires" TEXT,
    "travaux" JSONB NOT NULL DEFAULT '[]',
    "diagnosticTechnicien" TEXT,
    "pieces" JSONB NOT NULL DEFAULT '[]',
    "mainOeuvre" INTEGER,
    "montantPieces" INTEGER,
    "divers" INTEGER,
    "total" INTEGER,
    "statutDevis" TEXT,
    "dateDebut" TIMESTAMP(3),
    "dateLivraison" TIMESTAMP(3),
    "heureLivraison" TEXT,
    "nomReceptionnaire" TEXT,
    "fonctionReceptionnaire" TEXT,
    "nomClientValidation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FicheReception_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FicheReception_numero_key" ON "FicheReception"("numero");

-- CreateIndex
CREATE INDEX "FicheReception_clientSAVId_idx" ON "FicheReception"("clientSAVId");

-- CreateIndex
CREATE INDEX "FicheReception_voitureSAVId_idx" ON "FicheReception"("voitureSAVId");

-- CreateIndex
CREATE INDEX "FicheReception_date_idx" ON "FicheReception"("date");

-- AddForeignKey
ALTER TABLE "FicheReception" ADD CONSTRAINT "FicheReception_clientSAVId_fkey" FOREIGN KEY ("clientSAVId") REFERENCES "ClientSAV"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FicheReception" ADD CONSTRAINT "FicheReception_voitureSAVId_fkey" FOREIGN KEY ("voitureSAVId") REFERENCES "VoitureSAV"("id") ON DELETE SET NULL ON UPDATE CASCADE;
