BEGIN;

-- CreateEnum
CREATE TYPE "PieceReservationStatus" AS ENUM ('ACTIVE', 'RELEASED', 'CONSUMED');

-- CreateEnum
CREATE TYPE "PieceHandoffStatus" AS ENUM ('EN_ATTENTE_RECEPTION', 'RECUE');

-- AlterTable
ALTER TABLE "Equipe" ADD COLUMN     "chefUserId" TEXT,
ADD COLUMN     "ordreMontageId" TEXT;

-- AlterTable
ALTER TABLE "OrdreMontage" ADD COLUMN     "partListVersionId" TEXT;

-- AlterTable
ALTER TABLE "SparePart" ADD COLUMN     "pieceReferenceId" TEXT;


-- CreateTable
CREATE TABLE "PieceReference" (
    "id" TEXT NOT NULL,
    "partCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "PieceReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelPartListVersion" (
    "id" TEXT NOT NULL,
    "voitureModelId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT NOT NULL,

    CONSTRAINT "ModelPartListVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelPartListLine" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "pieceReferenceId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "ModelPartListLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PieceReservation" (
    "id" TEXT NOT NULL,
    "ordreMontageId" TEXT NOT NULL,
    "pieceReferenceId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "PieceReservationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PieceReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PieceHandoff" (
    "id" TEXT NOT NULL,
    "reservationId" TEXT NOT NULL,
    "equipeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "PieceHandoffStatus" NOT NULL DEFAULT 'EN_ATTENTE_RECEPTION',
    "deliveredById" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivedById" TEXT,
    "receivedAt" TIMESTAMP(3),

    CONSTRAINT "PieceHandoff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PieceReference_partCode_key" ON "PieceReference"("partCode");

-- CreateIndex
CREATE UNIQUE INDEX "ModelPartListVersion_voitureModelId_version_key" ON "ModelPartListVersion"("voitureModelId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "ModelPartListLine_versionId_pieceReferenceId_key" ON "ModelPartListLine"("versionId", "pieceReferenceId");

-- CreateIndex
CREATE INDEX "PieceReservation_pieceReferenceId_status_idx" ON "PieceReservation"("pieceReferenceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PieceReservation_ordreMontageId_pieceReferenceId_key" ON "PieceReservation"("ordreMontageId", "pieceReferenceId");

-- CreateIndex
CREATE UNIQUE INDEX "PieceHandoff_reservationId_key" ON "PieceHandoff"("reservationId");

-- CreateIndex
CREATE INDEX "PieceHandoff_reservationId_status_idx" ON "PieceHandoff"("reservationId", "status");

-- CreateIndex
CREATE INDEX "PieceHandoff_equipeId_status_idx" ON "PieceHandoff"("equipeId", "status");

-- AddForeignKey
ALTER TABLE "Equipe" ADD CONSTRAINT "Equipe_chefUserId_fkey" FOREIGN KEY ("chefUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Equipe" ADD CONSTRAINT "Equipe_ordreMontageId_fkey" FOREIGN KEY ("ordreMontageId") REFERENCES "OrdreMontage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdreMontage" ADD CONSTRAINT "OrdreMontage_partListVersionId_fkey" FOREIGN KEY ("partListVersionId") REFERENCES "ModelPartListVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SparePart" ADD CONSTRAINT "SparePart_pieceReferenceId_fkey" FOREIGN KEY ("pieceReferenceId") REFERENCES "PieceReference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelPartListVersion" ADD CONSTRAINT "ModelPartListVersion_voitureModelId_fkey" FOREIGN KEY ("voitureModelId") REFERENCES "VoitureModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelPartListVersion" ADD CONSTRAINT "ModelPartListVersion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelPartListLine" ADD CONSTRAINT "ModelPartListLine_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "ModelPartListVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelPartListLine" ADD CONSTRAINT "ModelPartListLine_pieceReferenceId_fkey" FOREIGN KEY ("pieceReferenceId") REFERENCES "PieceReference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceReservation" ADD CONSTRAINT "PieceReservation_ordreMontageId_fkey" FOREIGN KEY ("ordreMontageId") REFERENCES "OrdreMontage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceReservation" ADD CONSTRAINT "PieceReservation_pieceReferenceId_fkey" FOREIGN KEY ("pieceReferenceId") REFERENCES "PieceReference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceReservation" ADD CONSTRAINT "PieceReservation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceHandoff" ADD CONSTRAINT "PieceHandoff_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "PieceReservation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceHandoff" ADD CONSTRAINT "PieceHandoff_equipeId_fkey" FOREIGN KEY ("equipeId") REFERENCES "Equipe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceHandoff" ADD CONSTRAINT "PieceHandoff_deliveredById_fkey" FOREIGN KEY ("deliveredById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceHandoff" ADD CONSTRAINT "PieceHandoff_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;