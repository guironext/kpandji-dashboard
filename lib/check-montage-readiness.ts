import { prisma } from "@/lib/prisma";

import {
  evaluateMontageReadiness,
  type MontageReadinessResult,
} from "./montage-readiness";

export type CheckMontageReadinessResult =
  | MontageReadinessResult
  | {
      ready: false;
      reason: "RECEPTION_NON_CONFIRMEE";
      issues: [];
      pieceReferenceId: string;
    };

export async function checkMontageReadiness(
  ordreMontageId: string,
): Promise<CheckMontageReadinessResult> {
  // Recherche de l'ordre de montage

  const ordre = await prisma.ordreMontage.findUnique({
    where: {
      id: ordreMontageId,
    },
    select: {
      ordreMontageFlag: true,
      voitureId: true,
      id: true,
      commandeId: true,
      Voiture: {
        select: {
          voitureModelId: true,
        },
      },
      partListVersion: {
        select: {
          id: true,
          voitureModelId: true,
          partLines: {
            select: {
              pieceReferenceId: true,
              quantity: true,
            },
          },
        },
      },
    },
  });

  // Vérification de son existence

  if (!ordre) {
    return {
      ready: false,
      reason: "DONNEES_INVALIDES",
      issues: [],
    };
  }

  // Vérification de sa liste de pièces
  if (!ordre.partListVersion || ordre.partListVersion.partLines.length === 0) {
    return {
      ready: false,
      reason: "LISTE_ABSENTE",
      issues: [],
    };
  }

  // Vérification de la compatibilité des modèles

  if (ordre.Voiture.voitureModelId !== ordre.partListVersion.voitureModelId) {
    return {
      ready: false,
      reason: "DONNEES_INVALIDES",
      issues: [],
    };
  } 
  // Extraction des références de pièces
  const pieceReferenceIds = ordre.partListVersion.partLines.map(
    (line) => line.pieceReferenceId,
  );
  const stocks = await prisma.sparePart.findMany({
    where: {
      pieceReferenceId: { in: pieceReferenceIds },
      etapeSparePart: "RANGE",
    },
    select: {
      pieceReferenceId: true,
      quantity: true,
    },
  });

  // Recherche des réservations actives
  const reservations = await prisma.pieceReservation.findMany({
    where: {
      pieceReferenceId: { in: pieceReferenceIds },
      status: "ACTIVE",
    },
    select: {
        id:true,
      pieceReferenceId: true,
      quantity: true,
      ordreMontageId: true,
    },
  });

  // Transformation des stocks
  const formattedStocks = stocks.map((stock) => ({
    // Conserver pieceReferenceId
    pieceReferenceId: stock.pieceReferenceId,
    // Transformer quantity en onHandQuantity
    onHandQuantity: stock.quantity,
  }));

  const result = evaluateMontageReadiness({
    orderId: ordre.commandeId,
    ordreMontageId: ordre.id,
    listVersionId: ordre.partListVersion.id,
    requirements: ordre.partListVersion.partLines,
    stocks: formattedStocks,
    reservations: reservations,
  });

  // Vérification du résultat de l'évaluation
  if (!result.ready) {
    return result;
  }

  // Identification des réservations de l'ordre cible
  const targetReservations = reservations.filter(
    (reservation) => reservation.ordreMontageId === ordre.id,
  );

  // Extraction des identifiants des réservations
  const reservationIds = targetReservations.map(
    (reservation) => reservation.id,
  );

  // Recherche des remises associées aux réservations
  const handoffs = await prisma.pieceHandoff.findMany({
    where: {
      reservationId: { in: reservationIds },
    },
    select: {
      reservationId: true,
      quantity: true,
      equipeId: true,
      status: true,
      equipe: {
        select: {
          ordreMontageId: true,
        },
      },
    },
  });

  // Vérification des remises
  for (const reservation of targetReservations) {
    const handoff = handoffs.find(
      (handoff) => handoff.reservationId === reservation.id,
    );

    if (
      !handoff ||
      handoff.quantity !== reservation.quantity ||
      handoff.equipe.ordreMontageId !== ordre.id ||
      handoff.status !== "RECUE"
    ) {
      return {
        ready: false,
        reason: "RECEPTION_NON_CONFIRMEE",
        issues: [],
        pieceReferenceId: reservation.pieceReferenceId,
      };
    }
  }

  // Toutes les vérifications sont satisfaites
  return {
    ready: true,
    issues: [],
  };
}
