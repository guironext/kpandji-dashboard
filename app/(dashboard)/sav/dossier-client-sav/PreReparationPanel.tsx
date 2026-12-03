"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Wrench,
  Package,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
  Car,
  Palette,
  Gauge,
  Cog,
  Hash,
  ClipboardList,
  ShieldCheck,
  Lock,
  ListChecks,
  Boxes,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Garantie offerte lock (mirrors lib/sav/garantieOffertMatch) ───────── */

type GarantieOffertMatch = {
  nom_garantie?: string | null;
  statut?: string | null;
  voitureSAVId?: string | null;
};

const STATUT_GARANTIE_TERMINEE = "GARANTIESAV_TERMINE";

function normalizeLibelle(value: string) {
  return value.trim().toLowerCase();
}

function garantieTokens(nom_garantie?: string | null): string[] {
  if (!nom_garantie?.trim()) return [];
  const keys = new Set<string>();
  for (const line of nom_garantie.split(/[\n;]+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    keys.add(normalizeLibelle(trimmed));
    for (const part of trimmed.split(/\s+[—–\-]\s+/)) {
      const token = normalizeLibelle(part);
      if (token) keys.add(token);
    }
  }
  return [...keys];
}

function matchesGarantie(nom: string, garanties?: GarantieOffertMatch[]): boolean {
  const key = normalizeLibelle(nom);
  if (!key) return false;
  return (garanties ?? [])
    .filter((g) => g.statut !== "ANNULE")
    .some((g) => {
      const exact = normalizeLibelle(g.nom_garantie ?? "") === key;
      return exact || garantieTokens(g.nom_garantie).includes(key);
    });
}

function isDetailLocked(
  statutGarantie: string | null | undefined,
  detail: { nom: string; garantieSAVId?: string | null },
  vehicleGaranties: GarantieOffertMatch[] | undefined,
  catalog: GarantieOffertMatch[],
) {
  if (statutGarantie === STATUT_GARANTIE_TERMINEE) return false;
  if (detail.garantieSAVId) return true;
  return (
    matchesGarantie(detail.nom, vehicleGaranties) ||
    matchesGarantie(detail.nom, catalog)
  );
}

/* ───────── Types (same shape as /sav/voiture-reparation) ───────── */

interface DetailRow {
  id: string;
  nom: string;
  description?: string | null;
  prix_unitaire?: string | null;
  reparationId?: string | null;
  garantieSAVId?: string | null;
}

interface PieceRow {
  id: string;
  nom: string;
  part_code: string | null;
  marque_piece?: string | null;
  detailDiagnosticId: string | null;
  quantiteSortieDetail: number;
}

interface DiagnosticRow {
  id: string;
  createdAt: string;
  catergorieDiagnostic: { id: string; nom: string; description?: string | null };
  DetailDiagnostic: DetailRow[];
  PieceSAV?: PieceRow[];
}

interface VoitureRow {
  id: string;
  model: string;
  immatriculation: string | null;
  couleur?: string | null;
  motorisation?: string | null;
  transmission?: string | null;
  chassisNumber?: string | null;
  statut?: string | null;
  StatutGarantie?: string | null;
  sousGarantie?: boolean;
  diagnosticArrivee?: DiagnosticRow[];
  GarantieSAV?: GarantieOffertMatch[];
}

const CATEGORY_ACCENTS = [
  "from-violet-500 to-purple-600",
  "from-teal-500 to-emerald-600",
  "from-sky-500 to-blue-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
];

function formatPrice(value: string | null | undefined) {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (n === 0) return "0";
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/* ───────── Small building blocks ───────── */

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-100 bg-white px-2.5 py-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p
          className={cn(
            "truncate text-xs font-semibold text-slate-700",
            mono && "font-mono tabular-nums",
          )}
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function StatPill({
  icon: Icon,
  label,
  value,
  tone = "slate",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  tone?: "slate" | "teal" | "emerald" | "amber";
}) {
  const tones = {
    slate: "bg-slate-50 text-slate-700 ring-slate-200",
    teal: "bg-teal-50 text-teal-700 ring-teal-200",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
  } as const;
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 py-2 ring-1",
        tones[tone],
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" />
      <div className="min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-wider opacity-70">
          {label}
        </p>
        <p className="truncate font-mono text-sm font-bold tabular-nums">{value}</p>
      </div>
    </div>
  );
}

/* ───────── Component ───────── */

export default function PreReparationPanel({
  voitureSAVId,
}: {
  voitureSAVId: string;
}) {
  const [voiture, setVoiture] = useState<VoitureRow | null>(null);
  const [catalog, setCatalog] = useState<GarantieOffertMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  /* Refresh when the user comes back to this tab (pieces may be added elsewhere). */
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setRefreshTick((t) => t + 1);
    };
    const onFocus = () => setRefreshTick((t) => t + 1);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [vRes, cRes] = await Promise.all([
          fetch(
            `/api/sav/voiture-sav/${voitureSAVId}?includeDiagnostic=1&includeGarantie=1&t=${Date.now()}`,
            { cache: "no-store" },
          ),
          fetch("/api/sav/garantie-sav", { cache: "no-store" }),
        ]);
        const vJson = await vRes.json();
        const cJson = await cRes.json().catch(() => null);
        if (cancelled) return;
        setVoiture(vJson.success ? ((vJson.data ?? null) as VoitureRow | null) : null);
        setCatalog(
          cJson?.success ? ((cJson.data ?? []) as GarantieOffertMatch[]) : [],
        );
      } catch {
        if (!cancelled) setVoiture(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voitureSAVId, refreshTick]);

  /* ── Derived ── */
  const diagnostics = useMemo(
    () => voiture?.diagnosticArrivee ?? [],
    [voiture],
  );
  const statutGarantie = voiture?.StatutGarantie;

  const totals = useMemo(() => {
    let details = 0;
    let pieces = 0;
    let qty = 0;
    let locked = 0;
    let saved = 0;
    let missing = 0;
    for (const da of diagnostics) {
      for (const d of da.DetailDiagnostic ?? []) {
        details += 1;
        const detailPieces = (da.PieceSAV ?? []).filter(
          (p) => p.detailDiagnosticId === d.id,
        );
        if (detailPieces.length === 0) missing += 1;
        if (d.reparationId) saved += 1;
        if (isDetailLocked(statutGarantie, d, voiture?.GarantieSAV, catalog)) {
          locked += 1;
        }
      }
      for (const p of da.PieceSAV ?? []) {
        pieces += 1;
        qty += p.quantiteSortieDetail || 0;
      }
    }
    return { details, pieces, qty, locked, saved, missing };
  }, [diagnostics, catalog, statutGarantie, voiture?.GarantieSAV]);

  const allSaved = totals.details > 0 && totals.saved === totals.details;

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-100 bg-white px-4 py-8">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        <span className="text-sm text-slate-400">
          Chargement de la pré-réparation...
        </span>
      </div>
    );
  }

  /* ── No diagnostic at all ── */
  if (diagnostics.length === 0) {
    return (
      <div className="space-y-4">
        <BannerHeader subtitle="Aucun diagnostic enregistré pour ce véhicule." />
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 shadow-inner">
            <ClipboardList className="h-8 w-8 text-slate-300" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-slate-700">
            Rien à afficher
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            Aucune ligne de diagnostic d&apos;arrivée n&apos;a été enregistrée pour ce
            véhicule. La préparation se prépare depuis la page « Voiture Pré-réparation »
            une fois le diagnostic terminé.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ═══ Header banner ═══ */}
      <div className="flex items-center gap-2.5 rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3">
        <Wrench className="h-4 w-4 shrink-0 text-teal-600" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-teal-900">Pré-réparation</p>
          <p className="mt-0.5 text-[11px] text-teal-700/80">
            {diagnostics.length} catégorie{diagnostics.length > 1 ? "s" : ""} ·{" "}
            {totals.details} ligne{totals.details > 1 ? "s" : ""} ·{" "}
            {totals.pieces} pièce{totals.pieces > 1 ? "s" : ""}
          </p>
        </div>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold",
            allSaved
              ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200"
              : "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
          )}
        >
          {allSaved ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <AlertTriangle className="h-3 w-3" />
          )}
          {allSaved ? "Préparation enregistrée" : "En attente"}
        </span>
      </div>

      {/* ═══ Synthesis ═══ */}
      <div className="flex flex-wrap gap-2">
        <StatPill icon={ListChecks} label="Lignes" value={totals.details} tone="teal" />
        <StatPill icon={Boxes} label="Pièces" value={totals.pieces} tone="emerald" />
        <StatPill icon={Package} label="Qté sortie" value={totals.qty} tone="slate" />
        {totals.missing > 0 ? (
          <StatPill
            icon={AlertTriangle}
            label="Sans pièce"
            value={totals.missing}
            tone="amber"
          />
        ) : null}
        {totals.locked > 0 ? (
          <StatPill
            icon={Lock}
            label="Garantie"
            value={totals.locked}
            tone="amber"
          />
        ) : null}
      </div>

      {/* ═══ Informations véhicule ═══ */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <p className="mb-2 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <Car className="h-3 w-3" />
          Véhicule concerné
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow icon={Car} label="Modèle" value={voiture?.model || "—"} />
          <InfoRow
            icon={Hash}
            label="Immatriculation"
            value={voiture?.immatriculation || "—"}
            mono
          />
          <InfoRow
            icon={Tag}
            label="N° de châssis"
            value={voiture?.chassisNumber || "—"}
            mono
          />
          <InfoRow icon={Palette} label="Couleur" value={voiture?.couleur || "—"} />
          <InfoRow icon={Gauge} label="Motorisation" value={voiture?.motorisation || "—"} />
          <InfoRow icon={Cog} label="Transmission" value={voiture?.transmission || "—"} />
        </div>
      </div>

      {/* ═══ Diagnostic lines grouped by category ═══ */}
      <div className="space-y-3">
        {diagnostics.map((da, idx) => {
          const catNom = da.catergorieDiagnostic?.nom ?? "Catégorie";
          const details = da.DetailDiagnostic ?? [];
          const pieces = da.PieceSAV ?? [];
          const accent = CATEGORY_ACCENTS[idx % CATEGORY_ACCENTS.length];
          return (
            <div
              key={da.id}
              className="overflow-hidden rounded-xl border border-slate-100 bg-white"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-50 bg-slate-50/60 px-3 py-2.5 sm:px-4">
                <span
                  className={cn(
                    "h-6 w-1 shrink-0 rounded-full bg-gradient-to-b",
                    accent,
                  )}
                />
                <span className="flex-1 text-xs font-bold text-slate-800">{catNom}</span>
                <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
                  {details.length} ligne{details.length > 1 ? "s" : ""}
                </span>
                {pieces.length > 0 ? (
                  <span className="shrink-0 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-teal-700">
                    {pieces.length} pièce{pieces.length > 1 ? "s" : ""}
                  </span>
                ) : null}
              </div>

              <div className="divide-y divide-slate-50">
                {details.length === 0 ? (
                  <p className="px-4 py-3 text-xs italic text-slate-400">
                    Aucun détail pour cette catégorie.
                  </p>
                ) : (
                  details.map((d) => {
                    const detailPieces = pieces.filter(
                      (p) => p.detailDiagnosticId === d.id,
                    );
                    const locked = isDetailLocked(
                      statutGarantie,
                      d,
                      voiture?.GarantieSAV,
                      catalog,
                    );
                    const prix = formatPrice(d.prix_unitaire);
                    return (
                      <div key={d.id} className="px-3 py-2.5 sm:px-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-start gap-2">
                            <span
                              className={cn(
                                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg",
                                locked
                                  ? "bg-rose-100 text-rose-500"
                                  : d.reparationId
                                    ? "bg-emerald-100 text-emerald-600"
                                    : "bg-slate-100 text-slate-400",
                              )}
                            >
                              {locked ? (
                                <Lock className="h-3 w-3" />
                              ) : d.reparationId ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <Wrench className="h-3 w-3" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold leading-snug text-slate-800">
                                {d.nom}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px]">
                                {locked ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700 ring-1 ring-rose-200">
                                    <ShieldCheck className="h-2.5 w-2.5" />
                                    Garantie offerte
                                  </span>
                                ) : null}
                                {d.reparationId ? (
                                  <span className="font-semibold text-emerald-700">
                                    Réparation enregistrée
                                  </span>
                                ) : null}
                                {prix ? (
                                  <span className="font-mono tabular-nums text-slate-500">
                                    {prix} FCFA
                                  </span>
                                ) : null}
                              </div>
                              {d.description ? (
                                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                                  {d.description}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        {/* Pieces pulled for this line */}
                        {detailPieces.length === 0 ? (
                          <p className="ml-8 mt-1.5 inline-flex items-center gap-1 text-[10px] italic text-slate-300">
                            <Package className="h-2.5 w-2.5" />
                            Aucune pièce liée
                          </p>
                        ) : (
                          <div className="ml-8 mt-1.5 space-y-1">
                            {detailPieces.map((p) => (
                              <div
                                key={p.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-100 bg-teal-50/40 px-2.5 py-1.5"
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <Package className="h-3 w-3 shrink-0 text-teal-600" />
                                  <span className="truncate text-[11px] font-semibold text-slate-800">
                                    {p.nom}
                                  </span>
                                  {p.part_code ? (
                                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[9px] text-slate-500 ring-1 ring-slate-200">
                                      {p.part_code}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-teal-700 ring-1 ring-teal-200">
                                  Qté {p.quantiteSortieDetail}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══ Footer note ═══ */}
      <div className="flex items-start gap-2 rounded-xl bg-slate-50/60 px-3.5 py-2.5">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p className="text-[11px] leading-relaxed text-slate-400">
          Ces informations proviennent de la page « Voiture Pré-réparation » (sorties de
          pièces et enregistrement de la préparation) et sont en lecture seule.
          {totals.saved > 0 ? (
            <span className="ml-1 inline-flex items-center gap-1 font-semibold text-emerald-600">
              <Calendar className="h-2.5 w-2.5" />
              {totals.saved}/{totals.details} ligne(s) rattachée(s) à une réparation.
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}

/* ───────── Header used for the empty state ───────── */

function BannerHeader({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3">
      <Wrench className="h-4 w-4 shrink-0 text-teal-600" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-teal-900">Pré-réparation</p>
        <p className="mt-0.5 text-[11px] text-teal-700/80">{subtitle}</p>
      </div>
    </div>
  );
}
