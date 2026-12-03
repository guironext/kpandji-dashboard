"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Loader2,
  RefreshCw,
  Wrench,
  Package,
  Clock,
  Receipt,
} from "lucide-react";
import { cn, formatNumberWithSpaces } from "@/lib/utils";
import {
  buildLineRows,
  totalHtFromLines,
  TVA_RATE_SAV,
  type LineRow,
  type ReparationRow,
} from "@/lib/sav/savFactureLines";

/* ───────────────────────── Types ───────────────────────── */

type ReparationApi = Omit<ReparationRow, "voitureSAV">;

type VoitureApi = {
  id: string;
  model: string;
  immatriculation?: string | null;
  couleur?: string | null;
  motorisation?: string | null;
  transmission?: string | null;
  chassisNumber?: string | null;
  statut?: string | null;
  ClientSAV?: ReparationRow["voitureSAV"]["ClientSAV"] | null;
  Reparation?: ReparationApi[];
};

/* ───────────────────────── Helpers ───────────────────────── */

const money = (n: number) =>
  `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Math.round(n * 100) / 100)} FCFA`;

const qtyLabel = (q: number) =>
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(q);

function lineTone(kind: LineRow["kind"]) {
  if (kind === "detail") return "text-sky-600 bg-sky-50";
  if (kind === "piece") return "text-emerald-600 bg-emerald-50";
  return "text-violet-600 bg-violet-50";
}

function lineIcon(kind: LineRow["kind"]) {
  if (kind === "detail") return Wrench;
  if (kind === "piece") return Package;
  return Clock;
}

function StatBox({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-100">
      <div className="flex items-center gap-1.5">
        <Icon className={cn("h-3.5 w-3.5", accent ?? "text-slate-400")} />
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
      </div>
      <p className="mt-1 truncate text-sm font-bold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

/* ───────────────────────── Component ───────────────────────── */

export default function ProformaPanel({ voitureSAVId }: { voitureSAVId: string }) {
  const [voiture, setVoiture] = useState<VoitureApi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/sav/voiture-sav/${voitureSAVId}?includeDiagnostic=1`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Chargement impossible");
      }
      setVoiture(json.data as VoitureApi);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [voitureSAVId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh when the tab regains focus (data is filled elsewhere).
  useEffect(() => {
    const refresh = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      setTick((t) => t + 1);
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (tick > 0) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  /** Aggregate all reparations of the vehicle into one proforma source. */
  const merged = useMemo<ReparationRow | null>(() => {
    if (!voiture) return null;
    const reps = voiture.Reparation ?? [];
    if (reps.length === 0) return null;

    const details = reps.flatMap((r) => r.DetailDiagnostic ?? []);
    const pieces = reps.flatMap((r) => r.PieceSAV ?? []);
    const totalMo = reps.reduce(
      (s, r) => s + (Number(r.horaire_travail_prix) || 0),
      0,
    );
    const durations = [
      ...new Set(
        reps.map((r) => r.horaire_travail_duration?.trim()).filter(Boolean),
      ),
    ];
    const cats = [
      ...new Set(
        reps.map((r) => r.categorie_reparation?.trim()).filter(Boolean),
      ),
    ];
    const first = reps[0];

    return {
      id: first.id,
      statut: first.statut,
      categorie_reparation: cats.join(" / ") || "Réparation SAV",
      detail_reparation: first.detail_reparation ?? null,
      horaire_travail_prix: totalMo,
      horaire_travail_duration: durations.join(" + ") || null,
      createdAt: first.createdAt,
      voitureSAV: {
        id: voiture.id,
        model: voiture.model,
        immatriculation: voiture.immatriculation ?? "",
        couleur: voiture.couleur ?? "",
        motorisation: voiture.motorisation ?? "",
        transmission: voiture.transmission ?? "",
        ClientSAV: {
          nom: voiture.ClientSAV?.nom ?? "",
          prenom: voiture.ClientSAV?.prenom ?? "",
          contact: voiture.ClientSAV?.contact ?? "",
          email: voiture.ClientSAV?.email ?? null,
          entreprise: voiture.ClientSAV?.entreprise ?? null,
          localisation: voiture.ClientSAV?.localisation ?? null,
        },
      },
      DetailDiagnostic: details,
      PieceSAV: pieces.map((p) => ({
        id: p.id,
        nom: p.nom,
        part_code: p.part_code ?? null,
        prix_vente: p.prix_vente ?? 0,
        quantiteSortieDetail: p.quantiteSortieDetail ?? 0,
        detailDiagnosticId: p.detailDiagnosticId ?? null,
        reparationId: null,
      })),
    };
  }, [voiture]);

  const lines = useMemo(() => (merged ? buildLineRows(merged) : []), [merged]);
  const totalHt = useMemo(() => totalHtFromLines(lines), [lines]);
  const tva = useMemo(
    () => Math.round(totalHt * (TVA_RATE_SAV / 100) * 100) / 100,
    [totalHt],
  );
  const totalTtc = useMemo(
    () => Math.round((totalHt + tva) * 100) / 100,
    [totalHt, tva],
  );

  const nbDetails = lines.filter((l) => l.kind === "detail" && l.totalHt > 0).length;
  const nbPieces = lines.filter((l) => l.kind === "piece").length;

  /* ── Loading ── */
  if (loading && !voiture) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-6 text-xs text-slate-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Chargement du proforma…
      </div>
    );
  }

  /* ── Error ── */
  if (error) {
    return (
      <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-600">
        {error}
      </div>
    );
  }

  /* ── Empty: nothing to quote yet ── */
  if (!merged || lines.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
        <Receipt className="mx-auto h-6 w-6 text-slate-300" />
        <p className="mt-2 text-sm font-semibold text-slate-600">
          Aucun proforma à établir
        </p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
          Le proforma se construit automatiquement à partir des lignes de
          diagnostic de la pré-réparation et des pièces qui y sont rattachées.
          Ajoutez d&apos;abord des lignes dans l&apos;étape
          « Voiture Pré-réparation ».
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-gradient-to-r from-slate-50 to-white px-3 py-2.5 ring-1 ring-slate-100 sm:px-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs font-bold text-slate-700">
              Proforma — chiffrage des réparations
            </span>
            <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              Lecture seule
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {merged.voitureSAV.ClientSAV.prenom} {merged.voitureSAV.ClientSAV.nom}
            {" · "}
            {merged.categorie_reparation}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTick((t) => t + 1)}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
          Actualiser
        </button>
      </div>

      {/* ── Synthesis ── */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatBox
          icon={Wrench}
          label="Lignes"
          value={String(nbDetails)}
          accent="text-sky-500"
        />
        <StatBox
          icon={Package}
          label="Pièces"
          value={String(nbPieces)}
          accent="text-emerald-500"
        />
        <StatBox
          icon={Clock}
          label="Main d'œuvre"
          value={
            merged.horaire_travail_duration?.trim() ||
            (merged.horaire_travail_prix ? money(Number(merged.horaire_travail_prix)) : "—")
          }
          accent="text-violet-500"
        />
        <StatBox
          icon={FileText}
          label="Total TTC"
          value={money(totalTtc)}
          accent="text-slate-500"
        />
      </div>

      {/* ── Lines ── */}
      <div className="overflow-hidden rounded-xl ring-1 ring-slate-100">
        <div className="hidden grid-cols-[1fr_64px_110px_110px] gap-2 border-b border-slate-100 bg-slate-50 px-3 py-1.5 sm:grid">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Désignation
          </span>
          <span className="text-right text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Qté
          </span>
          <span className="text-right text-[10px] font-bold uppercase tracking-wide text-slate-400">
            PU HT
          </span>
          <span className="text-right text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Total HT
          </span>
        </div>

        <div className="divide-y divide-slate-50 bg-white">
          {lines.map((line) => {
            const Icon = lineIcon(line.kind);
            const isHeaderOnly = line.kind === "detail" && line.totalHt === 0;
            return (
              <div
                key={line.key}
                className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 px-3 py-2 sm:grid-cols-[1fr_64px_110px_110px] sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded",
                      lineTone(line.kind),
                    )}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "truncate text-xs",
                        isHeaderOnly
                          ? "font-medium text-slate-500"
                          : "font-semibold text-slate-800",
                      )}
                    >
                      {line.label}
                    </p>
                    {line.sublabel ? (
                      <p className="truncate text-[10px] text-slate-400">
                        {line.sublabel}
                      </p>
                    ) : null}
                  </div>
                </div>

                <span className="row-start-2 self-center pl-7 text-[11px] tabular-nums text-slate-400 sm:row-start-auto sm:pl-0 sm:text-right sm:text-xs sm:text-slate-600">
                  {line.qty > 0 ? qtyLabel(line.qty) : "—"}
                </span>
                <span className="hidden text-right text-xs tabular-nums text-slate-600 sm:block">
                  {line.unitHt > 0 ? formatNumberWithSpaces(line.unitHt) : "—"}
                </span>
                <span
                  className={cn(
                    "row-start-2 shrink-0 self-center pl-2 text-right text-[11px] font-semibold tabular-nums sm:row-start-auto sm:pl-0 sm:text-xs",
                    line.totalHt > 0 ? "text-slate-900" : "text-slate-300",
                  )}
                >
                  {line.totalHt > 0 ? formatNumberWithSpaces(line.totalHt) : "—"}
                </span>
              </div>
            );
          })}
        </div>

        {/* ── Totals ── */}
        <div className="space-y-1 border-t border-slate-100 bg-slate-50/70 px-3 py-2.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total HT</span>
            <span className="tabular-nums">{money(totalHt)}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>TVA {TVA_RATE_SAV} %</span>
            <span className="tabular-nums">{money(tva)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-slate-900">
            <span>Total TTC</span>
            <span className="tabular-nums">{money(totalTtc)}</span>
          </div>
        </div>
      </div>

      <p className="px-1 text-[10px] leading-relaxed text-slate-400">
        Montants indicatifs calculés à partir des lignes de pré-réparation. Le
        document officiel reste éditable dans « Proforma SAV ».
      </p>
    </div>
  );
}
