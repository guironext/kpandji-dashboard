import type { Prisma, PrismaClient } from "@prisma/client";

type NumeroDb = Prisma.TransactionClient | PrismaClient;

export async function nextNumeroDossierSav(db: NumeroDb): Promise<string> {
  const latest = await db.clientSAV.findFirst({
    orderBy: { numeroDossier: "desc" },
    select: { numeroDossier: true },
  });
  const current = Number.parseInt(latest?.numeroDossier ?? "1000000", 10);
  const base = Number.isFinite(current) ? Math.max(current, 1000000) : 1000000;
  const next = base + 1;
  if (next > 9999999) {
    throw new Error("La série des numéros de dossier est épuisée");
  }
  return String(next).padStart(7, "0");
}

export function isNumeroDossierConflict(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  const code = (error as { code?: string }).code;
  if (code !== "P2002") return false;
  const target = "meta" in error ? (error as { meta?: { target?: unknown } }).meta?.target : undefined;
  if (Array.isArray(target)) return target.some((item) => String(item).includes("numeroDossier"));
  if (typeof target === "string") return target.includes("numeroDossier");
  return true;
}
