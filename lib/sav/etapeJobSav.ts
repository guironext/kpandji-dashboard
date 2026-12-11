export const ETAPES_JOB_SAV = [
  "FICHE_RECEPTION",
  "CONTROLE_VERIFICATION",
  "EQUIPE_EN_CHARGE",
  "DIAGNOSTIQUE_ARRIVEE",
  "DIAGNOSTIQUE_TECHNIQUE",
  "ORDRE_REPARATION",
  "DEMANDE_PIECE_DIAG",
  "VALIDATION_DEMANDE_PIECE",
  "PROFORMA",
  "ORDRE_MAINTENANCE",
  "VALIDATION_OR",
  "DEMANDE_PIECE",
  "RECEPTION_PIECES",
  "EQUIPE_INTERVENTION",
  "TESTE_FINAL",
  "FACTURE",
  "AUTORISATION_REMISE",
  "FICHE_SORTIE",
  "CLOTURE",
] as const;

export type EtapeJobSav = (typeof ETAPES_JOB_SAV)[number];

const ETAPE_SET = new Set<string>(ETAPES_JOB_SAV);

export function isEtapeJobSav(value: string): value is EtapeJobSav {
  return ETAPE_SET.has(value);
}

export type JobStep = {
  id: string;
  label: string;
  detail: string;
  children?: JobStep[];
};

export const MAINTENANCE_ETAPES = [
  "DEMANDE_PIECE",
  "RECEPTION_PIECES",
  "EQUIPE_INTERVENTION",
  "TESTE_FINAL",
] as const;

export const JOB_FLOW: JobStep[] = [
  {
    id: "FICHE_RECEPTION",
    label: "Fiche de réception",
    detail:
      "Ouverture du dossier à l'entrée du véhicule : identification, motif et état constaté.",
  },
  {
    id: "CONTROLE_VERIFICATION",
    label: "Contrôle à l'arrivée",
    detail:
      "Récapitulatif des points de contrôle vérifiés sur le véhicule lors de la réception.",
  },
  {
    id: "EQUIPE_EN_CHARGE",
    label: "Équipe en charge",
    detail:
      "Désignation de l'équipe et du responsable technique qui prennent en charge le véhicule.",
  },
  {
    id: "DIAGNOSTIQUE_ARRIVEE",
    label: "Diagnostique à l'arrivée",
    detail:
      "Constat du véhicule à la réception : état général, photos et check-list d'arrivée.",
  },
  {
    id: "DIAGNOSTIQUE_TECHNIQUE",
    label: "Voiture Pré-réparation",
    detail:
      "Analyse technique des défauts constatés et des interventions à prévoir.",
    children: [
      {
        id: "ORDRE_REPARATION",
        label: "Ordre de réparation",
        detail: "Validation des travaux à réaliser avant l'entrée en atelier.",
      },
    ],
  },
  {
    id: "DEMANDE_PIECE_DIAG",
    label: "Demande de pièce",
    detail:
      "Pour chaque ligne de diagnostic, choisir la pièce de rechange et envoyer une demande à valider.",
  },
  {
    id: "VALIDATION_DEMANDE_PIECE",
    label: "Validation de demande de Pièces",
    detail:
      "Liste des pièces validées pour ce véhicule, après validation de la demande par l'utilisateur.",
  },
  {
    id: "PROFORMA",
    label: "Proforma",
    detail:
      "Devis chiffré remis au client : diagnostics retenus, pièces ajoutées et main d'œuvre.",
  },
  {
    id: "ORDRE_MAINTENANCE",
    label: "Ordre de Maintenance",
    detail:
      "Ordre de maintenance émis après validation du proforma : travaux autorisés à lancer en atelier.",
  },
  {
    id: "VALIDATION_OR",
    label: "Validation OR",
    detail:
      "Ordre validé pour ce véhicule : client, véhicule, motif et pièces validées.",
  },
  {
    id: "MAINTENANCE",
    label: "Maintenance",
    detail:
      "L'atelier passe de la demande de pièces au teste final du véhicule.",
    children: [
      {
        id: "DEMANDE_PIECE",
        label: "Demande de pièce",
        detail: "Les pièces nécessaires à l'intervention sont demandées.",
      },
      {
        id: "RECEPTION_PIECES",
        label: "Réception des pièces",
        detail: "Les pièces arrivent et sont contrôlées avant l'intervention.",
      },
      {
        id: "EQUIPE_INTERVENTION",
        label: "Équipe et intervention",
        detail: "L'équipe est affectée et réalise l'intervention sur le véhicule.",
      },
      {
        id: "TESTE_FINAL",
        label: "Teste final",
        detail: "Contrôle du véhicule une fois l'intervention terminée.",
      },
    ],
  },
  {
    id: "FACTURE",
    label: "Facture",
    detail: "Établissement de la facture correspondant aux travaux réalisés.",
  },
  {
    id: "AUTORISATION_REMISE",
    label: "Autorisation de remise de véhicule",
    detail: "Accord pour rendre le véhicule au client.",
  },
  {
    id: "FICHE_SORTIE",
    label: "Fiche de sortie de maintenance",
    detail: "Document de sortie qui clôture la maintenance de ce véhicule.",
  },
];

export function normalizeEtapeJob(value: string | null | undefined): EtapeJobSav {
  if (value && isEtapeJobSav(value)) return value;
  return "FICHE_RECEPTION";
}

export function etapeIndex(etape: EtapeJobSav): number {
  if (etape === "CLOTURE") return ETAPES_JOB_SAV.length - 1;
  return ETAPES_JOB_SAV.indexOf(etape);
}

export function nextEtape(etape: EtapeJobSav): EtapeJobSav | null {
  if (etape === "CLOTURE") return null;
  const index = ETAPES_JOB_SAV.indexOf(etape);
  return ETAPES_JOB_SAV[index + 1] ?? null;
}

export function isMaintenanceEtape(id: string): boolean {
  return (MAINTENANCE_ETAPES as readonly string[]).includes(id);
}

export type StepVisualState = "done" | "current" | "upcoming";

export function stepState(stepId: string, current: EtapeJobSav): StepVisualState {
  if (current === "CLOTURE") return "done";

  if (stepId === "MAINTENANCE") {
    if (isMaintenanceEtape(current)) return "current";
    const currentIndex = etapeIndex(current);
    const afterMaintenance = etapeIndex("FACTURE");
    return currentIndex >= afterMaintenance ? "done" : "upcoming";
  }

  const stepIndex = ETAPES_JOB_SAV.indexOf(stepId as EtapeJobSav);
  const currentIndex = etapeIndex(current);
  if (stepIndex < 0) return "upcoming";
  if (stepIndex < currentIndex) return "done";
  if (stepIndex === currentIndex) return "current";
  return "upcoming";
}

export function labelForEtape(id: string): string {
  for (const step of JOB_FLOW) {
    if (step.id === id) return step.label;
    for (const child of step.children ?? []) {
      if (child.id === id) return child.label;
    }
  }
  if (id === "CLOTURE") return "Terminé";
  return id;
}

export function detailForEtape(id: string): string {
  for (const step of JOB_FLOW) {
    if (step.id === id) return step.detail;
    for (const child of step.children ?? []) {
      if (child.id === id) return child.detail;
    }
  }
  return "";
}

/** How many of the main steps are finished. */
export function mainStepsDone(current: EtapeJobSav): number {
  if (current === "CLOTURE") return JOB_FLOW.length;
  if (isMaintenanceEtape(current)) {
    const maintenanceIndex = JOB_FLOW.findIndex((step) => step.id === "MAINTENANCE");
    return maintenanceIndex < 0 ? 0 : maintenanceIndex;
  }
  const mainIndex = JOB_FLOW.findIndex(
    (step) =>
      step.id === current || step.children?.some((child) => child.id === current),
  );
  return mainIndex < 0 ? 0 : mainIndex;
}

export function currentMainStepNumber(current: EtapeJobSav): number {
  if (current === "CLOTURE") return JOB_FLOW.length;
  const mainIndex = JOB_FLOW.findIndex(
    (step) =>
      step.id === current || step.children?.some((child) => child.id === current),
  );
  return mainIndex < 0 ? 1 : mainIndex + 1;
}
