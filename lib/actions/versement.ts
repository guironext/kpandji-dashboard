"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUserId, currentUserRole, isResponsableCommercial } from "@/lib/bon-commande-lecture";
import { prisma } from "@/lib/prisma";

const PATH = "/commercial/versement";

export type ClientVersement = {
  id: string;
  type: "CLIENT" | "ENTREPRISE";
  nom: string;
  telephone: string;
  email: string | null;
};

export type SourceVersement = {
  type: "BON_DE_COMMANDE" | "CONTRAT_DE_VENTE" | "BON_POUR_ACCORD" | "LETTRE_DE_COMMANDE";
  label: string;
  numero: string;
};

export type PaiementVersement = {
  id: string;
  date: string;
  mode: string;
  statut: string;
  avance: number;
  reste: number;
  recu: string | null;
};

export type PieceVersement = {
  factureId: string;
  date: string;
  totalTtc: number;
  reste: number;
  sources: SourceVersement[];
  paiements: PaiementVersement[];
};

function money(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function parseMoney(value: string) {
  const cleaned = value.replace(/\s/g, "").replace(",", ".");
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : 0;
}

async function ownedClient(type: "CLIENT" | "ENTREPRISE", id: string, userId: string) {
  if (type === "CLIENT") {
    return prisma.client.findFirst({ where: { id, userId }, select: { id: true } });
  }
  return prisma.client_entreprise.findFirst({ where: { id, userId }, select: { id: true } });
}

export async function getClientsVersement(): Promise<ClientVersement[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  const [clients, entreprises] = await Promise.all([
    prisma.client.findMany({
      where: { userId },
      select: { id: true, nom: true, telephone: true, email: true },
      orderBy: { nom: "asc" },
    }),
    prisma.client_entreprise.findMany({
      where: { userId },
      select: { id: true, nom_entreprise: true, telephone: true, email: true },
      orderBy: { nom_entreprise: "asc" },
    }),
  ]);
  return [
    ...clients.map((client) => ({
      id: client.id,
      type: "CLIENT" as const,
      nom: client.nom,
      telephone: client.telephone,
      email: client.email,
    })),
    ...entreprises.map((client) => ({
      id: client.id,
      type: "ENTREPRISE" as const,
      nom: client.nom_entreprise,
      telephone: client.telephone,
      email: client.email,
    })),
  ].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

export async function getVersementsClient(type: "CLIENT" | "ENTREPRISE", id: string): Promise<PieceVersement[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  const owner = await ownedClient(type, id, userId);
  if (!owner) return [];

  const factures = await prisma.facture.findMany({
    where: {
      ...(type === "CLIENT" ? { clientId: id } : { clientEntrepriseId: id }),
      OR: [
        { BonDeCommande: { isNot: null } },
        { ContratDeVente: { isNot: null } },
        { BonPourAccord: { isNot: null } },
        { LettreCommande: { isNot: null } },
      ],
    },
    orderBy: { date_facture: "desc" },
    include: {
      BonDeCommande: { select: { numero: true, prefix_numero: true } },
      ContratDeVente: { select: { id: true } },
      BonPourAccord: { select: { numero_bon_pour_accord: true } },
      LettreCommande: { select: { numero_lettre_commande: true } },
      Paiement: {
        include: { NumeroEntreeCaisse: { select: { prefix_numero: true, numero: true } } },
        orderBy: { date_paiement: "desc" },
      },
    },
  });

  return factures.map((facture) => {
    const sources: SourceVersement[] = [];
    if (facture.BonDeCommande) {
      sources.push({
        type: "BON_DE_COMMANDE",
        label: "Bon de commande",
        numero: `${facture.BonDeCommande.prefix_numero} ${facture.BonDeCommande.numero}`.trim(),
      });
    }
    if (facture.ContratDeVente) {
      sources.push({ type: "CONTRAT_DE_VENTE", label: "Contrat de vente", numero: "Contrat de vente" });
    }
    if (facture.BonPourAccord) {
      sources.push({
        type: "BON_POUR_ACCORD",
        label: "Bon pour accord",
        numero: facture.BonPourAccord.numero_bon_pour_accord,
      });
    }
    if (facture.LettreCommande) {
      sources.push({
        type: "LETTRE_DE_COMMANDE",
        label: "Lettre de commande",
        numero: facture.LettreCommande.numero_lettre_commande,
      });
    }
    return {
      factureId: facture.id,
      date: facture.date_facture.toISOString(),
      totalTtc: money(facture.total_ttc),
      reste: money(facture.reste_payer),
      sources,
      paiements: facture.Paiement.map((paiement) => ({
        id: paiement.id,
        date: paiement.date_paiement.toISOString(),
        mode: paiement.mode_paiement,
        statut: paiement.status_paiement,
        avance: money(paiement.avance_payee),
        reste: money(paiement.reste_payer),
        recu: paiement.NumeroEntreeCaisse
          ? `${paiement.NumeroEntreeCaisse.prefix_numero}${paiement.NumeroEntreeCaisse.numero}`
          : null,
      })),
    };
  });
}

const paiementSchema = z.object({
  type: z.enum(["CLIENT", "ENTREPRISE"]),
  clientId: z.string().min(1),
  factureId: z.string().min(1),
  date: z.string().min(1, "La date est requise"),
  montant: z.string().min(1, "Le montant est requis"),
  mode: z.enum(["CB", "CHEQUE", "VIREMENT", "CASH"]),
});

async function prochainNumeroRecu() {
  const latest = await prisma.numeroEntreeCaisse.findFirst({
    orderBy: { createdAt: "desc" },
    select: { numero: true },
  });
  const lastNumber = latest ? parseInt(latest.numero, 10) : 0;
  let nextNumber = Number.isFinite(lastNumber) ? lastNumber + 1 : 1;
  let numero = String(nextNumber).padStart(7, "0");
  while (await prisma.numeroEntreeCaisse.findUnique({ where: { numero }, select: { id: true } })) {
    nextNumber += 1;
    numero = String(nextNumber).padStart(7, "0");
  }
  return numero;
}

export async function creerPaiementVersement(input: z.input<typeof paiementSchema>) {
  const userId = await currentUserId();
  if (!userId) return { success: false as const, error: "Non authentifié" };
  const parsed = paiementSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: parsed.error.issues[0].message };

  const data = parsed.data;
  const owner = await ownedClient(data.type, data.clientId, userId);
  if (!owner) return { success: false as const, error: "Client introuvable" };

  const montant = parseMoney(data.montant);
  if (montant <= 0) return { success: false as const, error: "Indiquez un montant valide" };
  const date = new Date(`${data.date}T12:00:00`);
  if (Number.isNaN(date.getTime())) return { success: false as const, error: "Indiquez la date du paiement" };

  const facture = await prisma.facture.findFirst({
    where: {
      id: data.factureId,
      ...(data.type === "CLIENT" ? { clientId: data.clientId } : { clientEntrepriseId: data.clientId }),
      OR: [
        { BonDeCommande: { isNot: null } },
        { ContratDeVente: { isNot: null } },
        { BonPourAccord: { isNot: null } },
        { LettreCommande: { isNot: null } },
      ],
    },
    include: { Paiement: { select: { avance_payee: true } } },
  });
  if (!facture) return { success: false as const, error: "Aucune pièce de vente pour ce client" };

  const total = money(facture.total_ttc);
  const dejaVerse = facture.Paiement.reduce((sum, item) => sum + money(item.avance_payee), 0);
  const reste = Math.max(0, total - dejaVerse);
  if (montant > reste) return { success: false as const, error: "Le montant dépasse le reste à payer" };

  const paiementId = crypto.randomUUID();
  const nouveauReste = Math.max(0, reste - montant);
  await prisma.$transaction([
    prisma.paiement.create({
      data: {
        id: paiementId,
        factureId: facture.id,
        clientId: facture.clientId,
        clientEntrepriseId: facture.clientEntrepriseId,
        userId,
        avance_payee: montant,
        reste_payer: nouveauReste,
        date_paiement: date,
        mode_paiement: data.mode,
        status_paiement: "EN_ATTENTE",
        updatedAt: new Date(),
      },
    }),
    prisma.numeroEntreeCaisse.create({
      data: {
        id: crypto.randomUUID(),
        numero: await prochainNumeroRecu(),
        prefix_numero: "VS",
        paiementId,
        updatedAt: new Date(),
      },
    }),
    prisma.facture.update({
      where: { id: facture.id },
      data: {
        avance_payee: dejaVerse + montant,
        reste_payer: nouveauReste,
        status_facture: nouveauReste === 0 ? "PAYEE" : facture.status_facture,
        updatedAt: new Date(),
      },
    }),
  ]);

  revalidatePath(PATH);
  return { success: true as const };
}

export type VersementEnAttente = {
  id: string;
  date: string;
  montant: number;
  reste: number;
  mode: string;
  recu: string | null;
  clientId: string;
  clientNom: string;
  clientType: "CLIENT" | "ENTREPRISE";
  commercial: string;
  factureId: string;
  piece: string;
  dossierId: string | null;
  dossierNumero: string | null;
};

function pieceVersement(facture: {
  BonDeCommande: { prefix_numero: string; numero: string } | null;
  ContratDeVente: { id: string } | null;
  BonPourAccord: { numero_bon_pour_accord: string } | null;
  LettreCommande: { numero_lettre_commande: string } | null;
}) {
  if (facture.BonDeCommande) {
    return `Bon de commande ${facture.BonDeCommande.prefix_numero} ${facture.BonDeCommande.numero}`.trim();
  }
  if (facture.BonPourAccord) return `Bon pour accord ${facture.BonPourAccord.numero_bon_pour_accord}`;
  if (facture.LettreCommande) return `Lettre de commande ${facture.LettreCommande.numero_lettre_commande}`;
  if (facture.ContratDeVente) return "Contrat de vente";
  return "Facture";
}

export async function countVersementsEnAttente() {
  const role = await currentUserRole();
  if (!isResponsableCommercial(role)) return 0;
  return prisma.paiement.count({ where: { status_paiement: "EN_ATTENTE" } });
}

async function chargerVersements(statut: "EN_ATTENTE" | "PAYE"): Promise<VersementEnAttente[]> {
  const role = await currentUserRole();
  if (!isResponsableCommercial(role)) return [];

  const paiements = await prisma.paiement.findMany({
    where: { status_paiement: statut },
    orderBy: { date_paiement: "desc" },
    include: {
      NumeroEntreeCaisse: { select: { prefix_numero: true, numero: true } },
      Client: { select: { nom: true } },
      Client_entreprise: { select: { nom_entreprise: true } },
      User: { select: { firstName: true, lastName: true } },
      Facture: {
        select: {
          BonDeCommande: { select: { prefix_numero: true, numero: true } },
          ContratDeVente: { select: { id: true } },
          BonPourAccord: { select: { numero_bon_pour_accord: true } },
          LettreCommande: { select: { numero_lettre_commande: true } },
        },
      },
    },
  });

  const clientIds = [...new Set(paiements.map((item) => item.clientId).filter((id): id is string => Boolean(id)))];
  const entrepriseIds = [
    ...new Set(paiements.map((item) => item.clientEntrepriseId).filter((id): id is string => Boolean(id))),
  ];
  const dossiers =
    clientIds.length || entrepriseIds.length
      ? await prisma.dossierClientele.findMany({
          where: {
            OR: [
              ...(clientIds.length ? [{ prospectType: "CLIENT", prospectId: { in: clientIds } }] : []),
              ...(entrepriseIds.length ? [{ prospectType: "ENTREPRISE", prospectId: { in: entrepriseIds } }] : []),
            ],
          },
          select: { id: true, numero: true, prospectId: true, prospectType: true },
        })
      : [];
  const dossierParProspect = new Map(dossiers.map((dossier) => [`${dossier.prospectType}:${dossier.prospectId}`, dossier]));

  return paiements.map((paiement) => {
    const entreprise = Boolean(paiement.clientEntrepriseId && !paiement.clientId);
    const prospectId = entreprise ? paiement.clientEntrepriseId : paiement.clientId;
    const prospectType = entreprise ? "ENTREPRISE" : "CLIENT";
    const dossier = prospectId ? dossierParProspect.get(`${prospectType}:${prospectId}`) : undefined;
    const commercial = `${paiement.User.firstName} ${paiement.User.lastName}`.trim();
    return {
      id: paiement.id,
      date: paiement.date_paiement.toISOString(),
      montant: money(paiement.avance_payee),
      reste: money(paiement.reste_payer),
      mode: paiement.mode_paiement,
      recu: paiement.NumeroEntreeCaisse
        ? `${paiement.NumeroEntreeCaisse.prefix_numero}${paiement.NumeroEntreeCaisse.numero}`
        : null,
      clientId: prospectId ?? paiement.id,
      clientNom: paiement.Client?.nom ?? paiement.Client_entreprise?.nom_entreprise ?? "Client",
      clientType: entreprise ? "ENTREPRISE" : "CLIENT",
      commercial: commercial || "Commercial",
      factureId: paiement.factureId,
      piece: pieceVersement(paiement.Facture),
      dossierId: dossier?.id ?? null,
      dossierNumero: dossier?.numero ?? null,
    };
  });
}

export async function getVersementsEnAttente(): Promise<VersementEnAttente[]> {
  return chargerVersements("EN_ATTENTE");
}

export async function getVersementsPayes(): Promise<VersementEnAttente[]> {
  return chargerVersements("PAYE");
}
