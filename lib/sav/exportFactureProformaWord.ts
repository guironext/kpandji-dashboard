import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type IBorderOptions,
} from "docx";
import { saveAs } from "file-saver";

export type FactureWordLine = {
  nom: string;
  detailNom: string;
  quantite: number;
  prix: number;
};

export type FactureWordInput = {
  createdAt: string;
  diagQuantite: number;
  diagPrix: number;
  diagOffert: boolean;
  heures: number;
  tauxMainOeuvre: number;
  lignes: FactureWordLine[];
  totalHt: number;
  montantTva: number;
  totalTtc: number;
  montantLettres: string;
  voitureSAV: {
    model: string;
    immatriculation: string | null;
    couleur: string;
    chassisNumber: string | null;
    ClientSAV: {
      nom: string;
      prenom: string;
      contact: string;
      entreprise: string | null;
      numeroDossier: string;
    };
    compagnieAssurance?: string | null;
    typeAssurance?: string | null;
    numeroAssurance?: string | null;
  };
};

const FONT = "Calibri";
const thin: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: "D1D5DB" };
const none: IBorderOptions = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
const open = { top: none, bottom: none, left: none, right: none };

function money(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(Math.round(value))} FCFA`;
}

function text(value: string, opts?: { bold?: boolean; size?: number; color?: string }) {
  return new TextRun({
    text: value,
    bold: opts?.bold,
    size: opts?.size ?? 20,
    font: FONT,
    color: opts?.color,
  });
}

function paragraph(
  value: string,
  opts?: {
    bold?: boolean;
    size?: number;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    before?: number;
    after?: number;
  },
) {
  return new Paragraph({
    alignment: opts?.align,
    spacing: { before: opts?.before ?? 0, after: opts?.after ?? 60 },
    children: [text(value, opts)],
  });
}

function cell(children: Paragraph[], opts?: { width?: number; fill?: string; span?: number }) {
  return new TableCell({
    width: opts?.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    columnSpan: opts?.span,
    shading: opts?.fill ? { fill: opts.fill } : undefined,
    borders,
    margins: { top: 60, bottom: 60, left: 80, right: 80 },
    children,
  });
}

function plainCell(children: Paragraph[], width: number) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: open,
    children,
  });
}

function lineRow(index: number, label: string, detail: string, qty: string, unit: string, total: string) {
  return new TableRow({
    children: [
      cell([paragraph(String(index), { align: AlignmentType.CENTER })], { width: 700 }),
      cell(
        [
          paragraph(label, { bold: true }),
          ...(detail ? [paragraph(detail, { size: 16, color: "64748B" })] : []),
        ],
        { width: 5200 },
      ),
      cell([paragraph(qty, { align: AlignmentType.CENTER })], { width: 1200 }),
      cell([paragraph(unit, { align: AlignmentType.RIGHT })], { width: 1800 }),
      cell([paragraph(total, { align: AlignmentType.RIGHT })], { width: 1900 }),
    ],
  });
}

function totalRow(label: string, value: string, strong = false) {
  return new TableRow({
    children: [
      cell([paragraph(label, { bold: strong, align: AlignmentType.RIGHT })], {
        span: 4,
        width: 8900,
        fill: strong ? "ECFDF5" : "FFFFFF",
      }),
      cell([paragraph(value, { bold: strong, align: AlignmentType.RIGHT })], {
        width: 1900,
        fill: strong ? "ECFDF5" : "FFFFFF",
      }),
    ],
  });
}

async function logoBytes() {
  const response = await fetch("/logo.png");
  if (!response.ok) return null;
  return response.arrayBuffer();
}

function factureBlocks(facture: FactureWordInput, logo: ArrayBuffer | null, pageBreak: boolean) {
  const client = facture.voitureSAV.ClientSAV;
  const lignes = Array.isArray(facture.lignes) ? facture.lignes : [];
  const diagTotal = facture.diagOffert ? 0 : facture.diagQuantite * facture.diagPrix;
  const mainOeuvre = Math.round(Number(facture.heures) * facture.tauxMainOeuvre);
  const date = new Date(facture.createdAt).toLocaleDateString("fr-FR");
  let index = 1;

  const header = new Table({
    width: { size: 10800, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          plainCell(
            logo
              ? [
                  new Paragraph({
                    children: [
                      new ImageRun({
                        type: "png",
                        data: logo,
                        transformation: { width: 150, height: 75 },
                      }),
                    ],
                  }),
                ]
              : [paragraph("KPANDJI", { bold: true, size: 28 })],
            4000,
          ),
          plainCell(
            [
              paragraph("KPANDJI AUTOMOBILES", {
                bold: true,
                size: 32,
                align: AlignmentType.RIGHT,
              }),
              paragraph("Services après-vente", { align: AlignmentType.RIGHT }),
            ],
            6800,
          ),
        ],
      }),
    ],
  });

  const identity = new Table({
    width: { size: 10800, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          plainCell(
            [
              paragraph(`Dossier : ${client.numeroDossier}`, { bold: true }),
              paragraph(
                `Véhicule : ${facture.voitureSAV.model}${facture.voitureSAV.immatriculation ? ` — ${facture.voitureSAV.immatriculation}` : ""}${facture.voitureSAV.couleur ? ` — ${facture.voitureSAV.couleur}` : ""}`,
              ),
              ...(facture.voitureSAV.chassisNumber
                ? [paragraph(`Châssis : ${facture.voitureSAV.chassisNumber}`)]
                : []),
            ],
            5400,
          ),
          plainCell(
            [
              paragraph(`Client : ${client.prenom} ${client.nom}`, { align: AlignmentType.RIGHT }),
              paragraph(`Contact : ${client.contact}`, { align: AlignmentType.RIGHT }),
              ...(client.entreprise
                ? [paragraph(`Entreprise : ${client.entreprise}`, { align: AlignmentType.RIGHT })]
                : []),
              paragraph(`Compagnie d'assurance : ${facture.voitureSAV.compagnieAssurance || "—"}`, {
                align: AlignmentType.RIGHT,
              }),
              paragraph(`Type d'assurance : ${facture.voitureSAV.typeAssurance || "—"}`, {
                align: AlignmentType.RIGHT,
              }),
              paragraph(`Numéro d'assurance : ${facture.voitureSAV.numeroAssurance || "—"}`, {
                align: AlignmentType.RIGHT,
              }),
            ],
            5400,
          ),
        ],
      }),
    ],
  });

  const rows = [
    lineRow(
      index++,
      facture.diagOffert ? "Frais de diagnostic — Offert" : "Frais de diagnostic",
      "",
      String(facture.diagQuantite),
      facture.diagOffert ? "Offert" : money(facture.diagPrix),
      money(diagTotal),
    ),
    ...lignes.map((line) =>
      lineRow(
        index++,
        line.nom,
        line.detailNom,
        String(line.quantite),
        money(line.prix),
        money(line.quantite * line.prix),
      ),
    ),
    lineRow(
      index,
      "Frais de main d'œuvre",
      `${new Intl.NumberFormat("fr-FR").format(facture.tauxMainOeuvre)} FCFA / heure`,
      String(facture.heures),
      money(facture.tauxMainOeuvre),
      money(mainOeuvre),
    ),
    totalRow("Total", money(facture.totalHt), true),
    totalRow("TVA 18 %", money(facture.montantTva)),
    totalRow("TOTAL À PAYER", money(facture.totalTtc), true),
  ];

  return [
    ...(pageBreak ? [new Paragraph({ pageBreakBefore: true })] : []),
    header,
    paragraph(`Date : ${date}`, { align: AlignmentType.RIGHT, before: 200 }),
    paragraph("FACTURE PROFORMA", { bold: true, size: 32, align: AlignmentType.CENTER, before: 200, after: 200 }),
    identity,
    new Paragraph({ spacing: { before: 200 } }),
    new Table({
      width: { size: 10800, type: WidthType.DXA },
      rows: [
        new TableRow({
          tableHeader: true,
          children: ["#", "Désignation", "Qté", "Montant", "Total"].map((label, column) =>
            cell(
              [
                paragraph(label, {
                  bold: true,
                  size: 18,
                  align: column >= 3 ? AlignmentType.RIGHT : column === 2 ? AlignmentType.CENTER : AlignmentType.LEFT,
                }),
              ],
              {
                width: [700, 5200, 1200, 1800, 1900][column],
                fill: "ECFDF5",
              },
            ),
          ),
        }),
        ...rows,
      ],
    }),
    new Table({
      width: { size: 10800, type: WidthType.DXA },
      rows: [
        new TableRow({
          children: [
            plainCell(
              [paragraph(`Arrêté à la somme de ${facture.montantLettres}.`, { before: 240 })],
              7200,
            ),
            plainCell(
              [paragraph("Le Responsable SAV", { bold: true, align: AlignmentType.RIGHT, before: 240 })],
              3600,
            ),
          ],
        }),
      ],
    }),
    paragraph(
      "Abidjan, Cocody – Riviéra Palmerais – 06 BP 1255 Abidjan 06 / Tel SAV : 00225 07 14 15 34 78 / 27 28 27 95 67",
      { size: 15, color: "475569", align: AlignmentType.CENTER, before: 400 },
    ),
    paragraph(
      "Email : info@kpandji.com — RCCM : CI-ABJ-03-2022-B13-00710 / CC : 2213233 – ECOBANK : CI059 01046 121659429001 46",
      { size: 15, color: "475569", align: AlignmentType.CENTER },
    ),
    paragraph("kpandjiautomobiles@gmail.com / www.kpandji.com", {
      size: 15,
      color: "475569",
      align: AlignmentType.CENTER,
    }),
  ];
}

export async function exportFacturesWord(factures: FactureWordInput[]) {
  const logo = await logoBytes();
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 700, bottom: 700, left: 700, right: 700 },
          },
        },
        children: factures.flatMap((facture, index) => factureBlocks(facture, logo, index > 0)),
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  const stamp = new Date().toISOString().slice(0, 10);
  saveAs(blob, `facture-proforma-sav-${stamp}.docx`);
}
