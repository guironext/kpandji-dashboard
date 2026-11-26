import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/* ─────────────────────────────────────────────────────────────
   « Équipe en charge » — affectation d'un véhicule SAV à un ou
   plusieurs groupes de personnel existants (GroupePersonnelSAV).

   Les utilisateurs ne peuvent choisir que parmi les groupes déjà
   existants : il n'y a donc pas de création d'équipe ici.

   Un véhicule peut être pris en charge par plusieurs groupes
   (ex. mécanique + carrosserie), d'où la clé primaire composite
   sur (voitureSAVId, groupePersonnelSAVId).

   La table d'affectation est créée au premier usage (DDL
   idempotente) pour fonctionner sans migration Prisma. Si une
   ancienne table mono-affectation existe, elle est remplacée.
   ───────────────────────────────────────────────────────────── */

let ready: Promise<void> | null = null;

export function ensureEquipeSavTables() {
  if (!ready) {
    ready = (async () => {
      // Legacy single-assignment table (one group per vehicle) used
      // "updatedAt" as its marker column. It cannot hold several
      // groups, so drop it before switching to the composite-key
      // version. Assignment data is transient — safe to reset.
      await prisma.$executeRawUnsafe(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'VoitureSavGroupe'
              AND column_name = 'updatedAt'
          ) THEN
            DROP TABLE "VoitureSavGroupe";
          END IF;
        END $$;
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "VoitureSavGroupe" (
          "voitureSAVId"          TEXT NOT NULL REFERENCES "VoitureSAV"("id") ON DELETE CASCADE,
          "groupePersonnelSAVId"  TEXT NOT NULL REFERENCES "GroupePersonnelSAV"("id") ON DELETE CASCADE,
          "createdAt"             TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("voitureSAVId", "groupePersonnelSAVId")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "VoitureSavGroupe_groupeId_idx"
        ON "VoitureSavGroupe"("groupePersonnelSAVId")
      `);
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/* ───────────────── Types ───────────────── */

export type MembreGroupe = {
  id: string;
  nom: string;
  prenom: string;
  specialite: string;
  email: string;
  telephone: string;
  isChef: boolean;
};

export type GroupePersonnel = {
  id: string;
  nom: string;
  chefGroupeId: string | null;
  createdAt: string;
  chefGroupe: { id: string; nom: string; prenom: string } | null;
  membres: MembreGroupe[];
  nombreMembres: number;
};

type GroupeRow = {
  id: string;
  nom: string;
  chefGroupeId: string | null;
  createdAt: Date;
};

type PersonnelRow = {
  id: string;
  nom: string;
  prenom: string;
  specialite: string;
  email: string;
  telephone: string;
  groupePersonnelSAVId: string;
};

/** Load every existing personnel group with its members. */
export async function loadGroupesPersonnel(
  groupeId?: string,
): Promise<GroupePersonnel[]> {
  const groupes = await prisma.$queryRaw<GroupeRow[]>(
    groupeId
      ? Prisma.sql`
          SELECT id, nom, "chefGroupeId", "createdAt"
          FROM "GroupePersonnelSAV"
          WHERE id = ${groupeId}
        `
      : Prisma.sql`
          SELECT id, nom, "chefGroupeId", "createdAt"
          FROM "GroupePersonnelSAV"
          ORDER BY nom ASC
        `,
  );

  return hydrateGroupes(groupes);
}

/** Load a specific set of personnel groups (by id) with their members. */
export async function loadGroupesPersonnelByIds(
  groupeIds: string[],
): Promise<GroupePersonnel[]> {
  if (groupeIds.length === 0) return [];
  const groupes = await prisma.$queryRaw<GroupeRow[]>(
    Prisma.sql`
      SELECT id, nom, "chefGroupeId", "createdAt"
      FROM "GroupePersonnelSAV"
      WHERE id IN (${Prisma.join(groupeIds)})
    `,
  );
  return hydrateGroupes(groupes);
}

/** Attach members and chief details to raw group rows. */
async function hydrateGroupes(groupes: GroupeRow[]): Promise<GroupePersonnel[]> {
  if (groupes.length === 0) return [];

  const ids = groupes.map((g) => g.id);
  const personnels = await prisma.$queryRaw<PersonnelRow[]>(
    Prisma.sql`
      SELECT id, nom, prenom, specialite, email, telephone, "groupePersonnelSAVId"
      FROM "PersonnelSAV"
      WHERE "groupePersonnelSAVId" IN (${Prisma.join(ids)})
      ORDER BY nom ASC, prenom ASC
    `,
  );

  // Chef lookup — the chef may not be listed in the group's members.
  const chefIds = groupes
    .map((g) => g.chefGroupeId)
    .filter((id): id is string => Boolean(id));
  const chefs = chefIds.length
    ? await prisma.$queryRaw<{ id: string; nom: string; prenom: string }[]>(
        Prisma.sql`
          SELECT id, nom, prenom FROM "PersonnelSAV"
          WHERE id IN (${Prisma.join(chefIds)})
        `,
      )
    : [];
  const chefById = new Map(chefs.map((c) => [c.id, c]));

  return groupes.map((g) => {
    const membres = personnels
      .filter((p) => p.groupePersonnelSAVId === g.id)
      .map((p) => ({
        id: p.id,
        nom: p.nom,
        prenom: p.prenom,
        specialite: p.specialite,
        email: p.email,
        telephone: p.telephone,
        isChef: p.id === g.chefGroupeId,
      }));

    const chefRow = g.chefGroupeId ? chefById.get(g.chefGroupeId) : undefined;

    return {
      id: g.id,
      nom: g.nom,
      chefGroupeId: g.chefGroupeId,
      createdAt: g.createdAt.toISOString(),
      chefGroupe: chefRow
        ? { id: chefRow.id, nom: chefRow.nom, prenom: chefRow.prenom }
        : null,
      membres,
      nombreMembres: membres.length,
    };
  });
}

export async function loadGroupeById(id: string): Promise<GroupePersonnel | null> {
  const [groupe] = await loadGroupesPersonnel(id);
  return groupe ?? null;
}

/** Groups currently assigned to a vehicle, in name order. */
export async function loadGroupesAssignes(
  voitureSAVId: string,
): Promise<GroupePersonnel[]> {
  const rows = await prisma.$queryRaw<{ groupePersonnelSAVId: string }[]>(
    Prisma.sql`
      SELECT "groupePersonnelSAVId" FROM "VoitureSavGroupe"
      WHERE "voitureSAVId" = ${voitureSAVId}
    `,
  );
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.groupePersonnelSAVId);
  const groupes = await loadGroupesPersonnelByIds(ids);

  // Preserve the order in which they were assigned.
  const byId = new Map(groupes.map((g) => [g.id, g]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as GroupePersonnel[];
}

/** Ids of the groups assigned to a vehicle. */
export async function loadGroupeIdsAssignes(
  voitureSAVId: string,
): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ groupePersonnelSAVId: string }[]>(
    Prisma.sql`
      SELECT "groupePersonnelSAVId" FROM "VoitureSavGroupe"
      WHERE "voitureSAVId" = ${voitureSAVId}
      ORDER BY "createdAt" ASC
    `,
  );
  return rows.map((r) => r.groupePersonnelSAVId);
}

/** Replace the whole set of groups assigned to a vehicle. */
export async function setGroupesAssignes(
  voitureSAVId: string,
  groupeIds: string[],
): Promise<string[]> {
  const unique = Array.from(new Set(groupeIds.filter(Boolean)));

  await prisma.$executeRaw(
    Prisma.sql`DELETE FROM "VoitureSavGroupe" WHERE "voitureSAVId" = ${voitureSAVId}`,
  );

  for (const groupeId of unique) {
    await prisma.$executeRaw(
      Prisma.sql`
        INSERT INTO "VoitureSavGroupe" ("voitureSAVId", "groupePersonnelSAVId")
        VALUES (${voitureSAVId}, ${groupeId})
        ON CONFLICT ("voitureSAVId", "groupePersonnelSAVId") DO NOTHING
      `,
    );
  }

  return unique;
}
