import * as XLSX from "xlsx";

/* ─────────────────────────────────────────────────────────
   Excel export for ALL factures (regardless of status)
   Follows the same pattern as lib/exportRapportExcel.ts
   ───────────────────────────────────────────────────────── */

function dateFr(d: Date | string | undefined): string {
  if (d === null || d === undefined) return "";
  const dt = d instanceof Date ? d : new Date(d);
  return Number.isNaN(dt.getTime()) ? "" : dt.toLocaleDateString("fr-FR");
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function statusLabel(status: string | undefined): string {
  switch (status?.toUpperCase()) {
    case "PROFORMA":
      return "Proforma";
    case "FACTURE":
      return "Facture";
    case "PAYEE":
      return "Payée";
    case "EN_ATTENTE":
      return "En attente";
    case "ANNULEE":
      return "Annulée";
    default:
      return status ?? "";
  }
}

function validationLabel(v: string | undefined): string {
  switch (v) {
    case "CREER":
      return "Créé";
    case "VALIDATION_COURS":
      return "En cours de validation";
    case "VALIDATED":
      return "Validé";
    default:
      return v ?? "";
  }
}

export interface FactureForExport {
  id: string;
  date_facture: string | Date;
  date_echeance: string | Date;
  status_facture: string;
  validationRespoCom: string;
  nbr_voiture_commande: number;
  prix_unitaire: number;
  montant_ht: number;
  total_ht: number;
  remise: number;
  montant_remise: number;
  montant_net_ht: number;
  tva: number;
  montant_tva: number;
  total_ttc: number;
  avance_payee: number;
  reste_payer: number;
  client?: {
    nom: string;
    telephone?: string;
    entreprise?: string;
    localisation?: string;
  } | null;
  clientEntreprise?: {
    nom_entreprise: string;
    telephone?: string;
    localisation?: string;
  } | null;
  voiture?: {
    voitureModel?: { model: string } | null;
  } | null;
  lignes?: Array<{
    couleur: string;
    nbr_voiture: number;
    prix_unitaire: number;
    montant_ligne: number;
    transmission?: string;
    motorisation?: string;
    voitureModel?: { model: string } | null;
  }>;
  accessoires?: Array<{
    nom: string;
    prix: number;
    quantity?: number;
  }>;
  user?: {
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

export const FACTURE_EXPORT_HEADERS = [
  "N° Facture",
  "Statut",
  "Validation Respo Com",
  "Date Facture",
  "Date Échéance",
  "Commercial",
  "Email Commercial",
  "Client",
  "Entreprise Client",
  "Téléphone Client",
  "Localisation Client",
  "Type Client",
  "Véhicules (Modèles)",
  "Nombre Total Véhicules",
  "Couleurs",
  "Accessoires",
  "Montant HT",
  "Total HT",
  "Remise (%)",
  "Montant Remise",
  "Montant Net HT",
  "TVA (%)",
  "Montant TVA",
  "Total TTC",
  "Avance Payée",
  "Reste à Payer",
] as const;

function factureToRow(f: FactureForExport): (string | number)[] {
  const isEntreprise = !!f.clientEntreprise;
  const clientName = f.client?.nom || f.clientEntreprise?.nom_entreprise || "";
  const clientPhone = f.client?.telephone || f.clientEntreprise?.telephone || "";
  const clientLoc = f.client?.localisation || f.clientEntreprise?.localisation || "";
  const clientType = isEntreprise ? "Entreprise" : f.client ? "Particulier" : "";

  const vehicleModels =
    f.lignes && f.lignes.length > 0
      ? f.lignes
          .map((l) => l.voitureModel?.model || "N/A")
          .join(", ")
      : f.voiture?.voitureModel?.model || "";

  const totalVehicles =
    f.lignes && f.lignes.length > 0
      ? f.lignes.reduce((sum, l) => sum + l.nbr_voiture, 0)
      : f.nbr_voiture_commande;

  const colors =
    f.lignes && f.lignes.length > 0
      ? f.lignes.map((l) => l.couleur).filter(Boolean).join(", ")
      : "";

  const accessories =
    f.accessoires && f.accessoires.length > 0
      ? f.accessoires
          .map((a) => `${a.nom} (x${a.quantity || 1})`)
          .join(", ")
      : "";

  const commercialName = f.user
    ? `${f.user.firstName} ${f.user.lastName}`.trim()
    : "";

  return [
    f.id.slice(-7).toUpperCase(),
    statusLabel(f.status_facture),
    validationLabel(f.validationRespoCom),
    dateFr(f.date_facture),
    dateFr(f.date_echeance),
    commercialName,
    f.user?.email || "",
    clientName,
    f.client?.entreprise || "",
    clientPhone,
    clientLoc,
    clientType,
    vehicleModels,
    totalVehicles,
    colors,
    accessories,
    num(f.montant_ht),
    num(f.total_ht),
    num(f.remise),
    num(f.montant_remise),
    num(f.montant_net_ht),
    num(f.tva),
    num(f.montant_tva),
    num(f.total_ttc),
    num(f.avance_payee),
    num(f.reste_payer),
  ];
}

/** Build and download an Excel file containing ALL factures (regardless of status). */
export function downloadFacturesExcel(factures: FactureForExport[]): void {
  const excelData: (string | number)[][] = [[...FACTURE_EXPORT_HEADERS]];
  for (const f of factures) {
    excelData.push(factureToRow(f));
  }

  const ws = XLSX.utils.aoa_to_sheet(excelData);
  const n = FACTURE_EXPORT_HEADERS.length;
  ws["!cols"] = Array.from({ length: n }, (_, i) => {
    if (i === 0) return { wch: 12 };
    if (i === 5 || i === 7) return { wch: 24 };
    if (i === 6) return { wch: 28 };
    if (i === 12 || i === 15) return { wch: 36 };
    if (i >= 16) return { wch: 18 };
    return { wch: 16 };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Factures");
  const filename = `Factures_Tous_${new Date().toISOString().split("T")[0]}.xlsx`;
  XLSX.writeFile(wb, filename);
}
