import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CARBURANTS = ["ESSENCE", "DIESEL", "HYBRIDE", "ELECTRIQUE"] as const;
const NIVEAUX = ["1/4", "1/2", "3/4", "PLEIN"] as const;
const MOTIFS = ["ENTRETIEN", "REVISION", "DIAGNOSTIC", "REPARATION", "AUTRE"] as const;
const ACCESSOIRES = [
  "clePrincipale",
  "doubleCle",
  "carteGrise",
  "assurance",
  "cric",
  "roueSecours",
  "extincteur",
  "trousse",
  "triangle",
  "gilet",
  "manuel",
] as const;
const POINTS = [
  "carrosserie",
  "pareBrise",
  "pneus",
  "jantes",
  "eclairage",
  "batterie",
  "climatisation",
  "essuieGlaces",
  "freins",
  "direction",
  "suspension",
  "interieur",
] as const;
const STATUTS_TRAVAIL = ["A_FAIRE", "EN_COURS", "TERMINE"] as const;
const STATUTS_DEVIS = ["ACCEPTE", "REFUSE", "EN_ATTENTE"] as const;

const ficheInclude = {
  ClientSAV: {
    select: {
      id: true,
      numeroDossier: true,
      nom: true,
      prenom: true,
      contact: true,
      entreprise: true,
    },
  },
  VoitureSAV: {
    select: {
      id: true,
      model: true,
      immatriculation: true,
      chassisNumber: true,
      couleur: true,
      motorisation: true,
    },
  },
} satisfies Prisma.FicheReceptionInclude;

function text(value: unknown, max = 240): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function optionalText(value: unknown, max = 240): string | null {
  const trimmed = text(value, max);
  return trimmed.length ? trimmed : null;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  const trimmed = text(value, 40);
  return (allowed as readonly string[]).includes(trimmed) ? (trimmed as T) : null;
}

function positiveInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const raw = typeof value === "number" ? value : Number(String(value).replace(/\s/g, ""));
  if (!Number.isFinite(raw) || raw < 0) return null;
  return Math.round(raw);
}

function parseDate(value: unknown): Date | null {
  const trimmed = text(value, 40);
  if (!trimmed) return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

function photoUrls(value: unknown): { photos: string[] } | { error: string } {
  if (value == null) return { photos: [] };
  if (!Array.isArray(value)) return { error: "Photos invalides" };
  const photos: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return { error: "Photos invalides" };
    const url = item.trim();
    if (!url) continue;
    const allowed =
      url.startsWith("/externes/fiche-reception/") || url.startsWith("https://");
    if (!allowed || url.length > 500) return { error: "Photo non reconnue" };
    photos.push(url);
  }
  if (photos.length > 4) return { error: "Quatre photos maximum" };
  return { photos };
}

function stringList(value: unknown, allowed: readonly string[]): string[] {
  if (!Array.isArray(value)) return [];
  const set = new Set<string>();
  for (const item of value) {
    const key = text(item, 40);
    if ((allowed as readonly string[]).includes(key)) set.add(key);
  }
  return [...set];
}

function controles(value: unknown): Prisma.InputJsonObject {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const result: Record<string, { etat: string; observation: string }> = {};
  for (const key of POINTS) {
    const row = (source as Record<string, unknown>)[key];
    const etat =
      row && typeof row === "object"
        ? oneOf((row as { etat?: unknown }).etat, ["OK", "ANOM", "NA"] as const)
        : null;
    const observation =
      row && typeof row === "object"
        ? text((row as { observation?: unknown }).observation, 180)
        : "";
    result[key] = { etat: etat ?? "", observation };
  }
  return result as unknown as Prisma.InputJsonObject;
}

function travaux(value: unknown): Prisma.InputJsonArray {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 8)
    .map((row) => {
      const item = row && typeof row === "object" ? (row as Record<string, unknown>) : {};
      return {
        demande: text(item.demande, 240),
        observation: text(item.observation, 240),
        statut: oneOf(item.statut, STATUTS_TRAVAIL) ?? "",
      };
    })
    .filter((row) => row.demande || row.observation || row.statut);
}

function pieces(value: unknown): Prisma.InputJsonArray {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 8)
    .map((row) => {
      const item = row && typeof row === "object" ? (row as Record<string, unknown>) : {};
      return {
        designation: text(item.designation, 180),
        quantite: text(item.quantite, 12),
      };
    })
    .filter((row) => row.designation || row.quantite);
}

async function nextNumero(): Promise<string> {
  const latest = await prisma.ficheReception.findFirst({
    orderBy: { numero: "desc" },
    select: { numero: true },
  });
  const current = Number.parseInt((latest?.numero ?? "FR-00000").replace(/\D/g, ""), 10);
  const base = Number.isFinite(current) ? current : 0;
  return `FR-${String(base + 1).padStart(5, "0")}`;
}

function isNumeroConflict(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  return (error as { code?: string }).code === "P2002";
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const voitureSAVId = searchParams.get("voitureSAVId");

    const fiches = await prisma.ficheReception.findMany({
      where: voitureSAVId ? { voitureSAVId } : undefined,
      orderBy: { createdAt: "desc" },
      include: ficheInclude,
    });
    return NextResponse.json({ success: true, data: fiches });
  } catch (error) {
    console.error("API getFicheReception error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors du chargement",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let clientSAVId = optionalText(body?.clientSAVId, 80);
    const voitureSAVId = optionalText(body?.voitureSAVId, 80);

    if (!clientSAVId && !voitureSAVId) {
      return NextResponse.json(
        { success: false, error: "Sélectionnez un client ou une voiture" },
        { status: 400 }
      );
    }

    if (clientSAVId) {
      const client = await prisma.clientSAV.findUnique({
        where: { id: clientSAVId },
        select: { id: true },
      });
      if (!client) {
        return NextResponse.json(
          { success: false, error: "Client introuvable" },
          { status: 404 }
        );
      }
    }

    if (voitureSAVId) {
      const voiture = await prisma.voitureSAV.findUnique({
        where: { id: voitureSAVId },
        select: { id: true, clientSAVId: true },
      });
      if (!voiture) {
        return NextResponse.json(
          { success: false, error: "Voiture introuvable" },
          { status: 404 }
        );
      }
      if (clientSAVId && clientSAVId !== voiture.clientSAVId) {
        return NextResponse.json(
          { success: false, error: "Cette voiture n'appartient pas au client sélectionné" },
          { status: 400 }
        );
      }
      clientSAVId = voiture.clientSAVId;
    }

    const parsedPhotos = photoUrls(body?.photos);
    if ("error" in parsedPhotos) {
      return NextResponse.json({ success: false, error: parsedPhotos.error }, { status: 400 });
    }
    let auteur: string | null = null;
    if (parsedPhotos.photos.length > 0) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ success: false, error: "Connexion requise" }, { status: 401 });
      }
      const user = await currentUser();
      auteur =
        [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
        user?.username ||
        "Utilisateur";
    }

    const mainOeuvre = positiveInt(body?.mainOeuvre);
    const montantPieces = positiveInt(body?.montantPieces);
    const divers = positiveInt(body?.divers);
    const hasMontant = [mainOeuvre, montantPieces, divers].some((value) => value !== null);
    const total = hasMontant
      ? (mainOeuvre ?? 0) + (montantPieces ?? 0) + (divers ?? 0)
      : null;

    const data: Prisma.FicheReceptionCreateInput = {
      numero: "FR-00000",
      date: parseDate(body?.date) ?? new Date(),
      heure: optionalText(body?.heure, 8),
      receptionnaire: optionalText(body?.receptionnaire),
      ...(clientSAVId ? { ClientSAV: { connect: { id: clientSAVId } } } : {}),
      ...(voitureSAVId ? { VoitureSAV: { connect: { id: voitureSAVId } } } : {}),
      nomPrenom: optionalText(body?.nomPrenom),
      telephone: optionalText(body?.telephone, 40),
      email: optionalText(body?.email),
      adresse: optionalText(body?.adresse, 400),
      societe: optionalText(body?.societe),
      marque: optionalText(body?.marque),
      modele: optionalText(body?.modele),
      versionAnnee: optionalText(body?.versionAnnee, 80),
      immatriculation: optionalText(body?.immatriculation, 40),
      vinChassis: optionalText(body?.vinChassis, 40),
      couleur: optionalText(body?.couleur, 80),
      compagnieAssurance: optionalText(body?.compagnieAssurance),
      typeAssurance: optionalText(body?.typeAssurance),
      numeroAssurance: optionalText(body?.numeroAssurance, 80),
      kilometrage: positiveInt(body?.kilometrage),
      carburant: oneOf(body?.carburant, CARBURANTS),
      niveauCarburant: oneOf(body?.niveauCarburant, NIVEAUX),
      motifs: stringList(body?.motifs, MOTIFS),
      motifAutre: optionalText(body?.motifAutre),
      symptomes: optionalText(body?.symptomes, 4000),
      controles: controles(body?.controles),
      accessoires: stringList(body?.accessoires, ACCESSOIRES),
      autresAccessoires: optionalText(body?.autresAccessoires),
      photos: parsedPhotos.photos,
      ...(parsedPhotos.photos.length > 0 ? { photosAuteur: auteur } : {}),
      travaux: travaux(body?.travaux),
      diagnosticTechnicien: optionalText(body?.diagnosticTechnicien, 4000),
      pieces: pieces(body?.pieces),
      mainOeuvre,
      montantPieces,
      divers,
      total,
      statutDevis: oneOf(body?.statutDevis, STATUTS_DEVIS),
      dateDebut: parseDate(body?.dateDebut),
      dateLivraison: parseDate(body?.dateLivraison),
      heureLivraison: optionalText(body?.heureLivraison, 8),
      nomReceptionnaire: optionalText(body?.nomReceptionnaire),
      fonctionReceptionnaire: optionalText(body?.fonctionReceptionnaire),
      nomClientValidation: optionalText(body?.nomClientValidation),
      signatureReceptionnaire: optionalText(body?.signatureReceptionnaire, 50000),
      signatureClient: optionalText(body?.signatureClient, 50000),
    };

    let fiche = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      data.numero = await nextNumero();
      try {
        fiche = await prisma.ficheReception.create({ data, include: ficheInclude });
        break;
      } catch (error) {
        if (isNumeroConflict(error) && attempt < 4) continue;
        throw error;
      }
    }

    return NextResponse.json({ success: true, data: fiche });
  } catch (error) {
    console.error("API createFicheReception error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors de l'enregistrement",
      },
      { status: 500 }
    );
  }
}
