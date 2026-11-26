"use client";

import { useEffect, useRef, useState } from "react";
import {
  Stethoscope,
  Loader2,
  FileText,
  Printer,
  Car,
  User,
  Calendar,
  Hash,
  CheckCircle2,
  Wrench,
  Palette,
  Fuel,
  Droplets,
  Leaf,
  Zap,
  Cog,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Types ───────── */

interface SavedDetailDiagnostic {
  id: string;
  nom: string;
  description?: string | null;
  prix_unitaire?: string | number | null;
}

interface SavedDiagnosticArrivee {
  id: string;
  voitureSAVId: string;
  catergorieDiagnosticId: string;
  catergorieDiagnostic: { id: string; nom: string; description?: string | null };
  DetailDiagnostic: SavedDetailDiagnostic[];
  createdAt: string;
  updatedAt: string;
}

interface VoitureInfo {
  model: string;
  immatriculation?: string | null;
  chassisNumber?: string | null;
  couleur?: string | null;
  motorisation?: string | null;
}

interface ClientInfo {
  nom?: string;
  prenom?: string;
  contact?: string;
  numeroDossier?: string;
}

/* ───────── Helpers ───────── */

function MotorisationIcon({ value, className }: { value: string | null; className?: string }) {
  const v = (value || "").toUpperCase();
  if (v === "ELECTRIQUE") return <Zap className={className} />;
  if (v === "ESSENCE") return <Fuel className={className} />;
  if (v === "DIESEL") return <Droplets className={className} />;
  if (v === "HYBRIDE") return <Leaf className={className} />;
  return <Cog className={className} />;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPrice(value: string | number | null | undefined): string {
  if (!value || Number(value) === 0) return "";
  return `${Number(value).toLocaleString("fr-FR")} FCFA`;
}

/* ───────── Component ───────── */

export default function DiagnosticArriveeForm({
  voitureSAVId,
  voiture,
  client,
  autoLoad = false,
  diagnostics: externalDiagnostics,
  onGenerated,
}: {
  voitureSAVId: string;
  voiture?: VoitureInfo | null;
  client?: ClientInfo | null;
  /** When true, automatically fetches and displays on mount */
  autoLoad?: boolean;
  /** Optionally pass pre-fetched diagnostics instead of fetching */
  diagnostics?: SavedDiagnosticArrivee[];
  /** Called when diagnostics are loaded and at least one point exists */
  onGenerated?: () => void;
}) {
  const [diagnostics, setDiagnostics] = useState<SavedDiagnosticArrivee[]>(externalDiagnostics ?? []);
  const [loading, setLoading] = useState(!externalDiagnostics && autoLoad);

  useEffect(() => {
    if (externalDiagnostics) {
      setDiagnostics(externalDiagnostics);
      setLoading(false);
      return;
    }
    if (!autoLoad || !voitureSAVId) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/sav/diagnostic-arrivee?voitureSAVId=${voitureSAVId}`);
        const json = await res.json();
        if (cancelled) return;
        if (json.success) {
          setDiagnostics(json.data ?? []);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [voitureSAVId, autoLoad, externalDiagnostics]);

  // Use external diagnostics if provided
  const allDiagnostics = externalDiagnostics ?? diagnostics;

  const totalPoints = allDiagnostics.reduce(
    (sum, da) => sum + da.DetailDiagnostic.length,
    0,
  );

  // Notify parent when diagnostics are generated (loaded and have data)
  const onGeneratedRef = useRef(onGenerated);
  onGeneratedRef.current = onGenerated;
  const hasNotifiedRef = useRef(false);

  useEffect(() => {
    if (!loading && allDiagnostics.length > 0 && totalPoints > 0 && !hasNotifiedRef.current) {
      hasNotifiedRef.current = true;
      onGeneratedRef.current?.();
    }
    // Reset notification flag when voiture changes so it can fire again
    if (loading) {
      hasNotifiedRef.current = false;
    }
  }, [loading, allDiagnostics.length, totalPoints]);

  const totalPrice = allDiagnostics.reduce(
    (sum, da) =>
      sum +
      da.DetailDiagnostic.reduce(
        (s, d) => s + (d.prix_unitaire ? Number(d.prix_unitaire) : 0),
        0,
      ),
    0,
  );

  const firstCreatedAt = allDiagnostics[0]?.createdAt;
  const lastUpdatedAt = allDiagnostics[0]?.updatedAt;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
        </div>
        <p className="text-xs font-medium text-slate-400">Génération du formulaire...</p>
      </div>
    );
  }

  if (allDiagnostics.length === 0 || totalPoints === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-5 py-10 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
          <FileText className="h-5 w-5 text-slate-300" />
        </div>
        <p className="text-sm font-semibold text-slate-500">Aucun diagnostic à afficher</p>
        <p className="mt-1 text-xs text-slate-400">
          Enregistrez d&apos;abord un diagnostic d&apos;arrivée pour générer le formulaire.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:shadow-none print:border-slate-300">
      {/* ── Form header ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-900 via-slate-900 to-slate-950 px-5 py-5 text-white sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/15 blur-2xl" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-sky-200/90">
              <Stethoscope className="h-3 w-3 text-sky-300" />
              Formulaire de diagnostic d&apos;arrivée
            </div>
            <h3 className="text-lg font-bold tracking-tight sm:text-xl">
              {voiture?.model || "Véhicule"}
            </h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
              {voiture?.immatriculation ? (
                <span className="inline-flex items-center gap-1">
                  <Hash className="h-3 w-3" />
                  <span className="font-mono font-semibold uppercase tracking-wider">{voiture.immatriculation}</span>
                </span>
              ) : null}
              {voiture?.motorisation ? (
                <span className="inline-flex items-center gap-1">
                  <MotorisationIcon value={voiture.motorisation} className="h-3 w-3" />
                  {voiture.motorisation}
                </span>
              ) : null}
              {voiture?.couleur ? (
                <span className="inline-flex items-center gap-1">
                  <Palette className="h-3 w-3" />
                  {voiture.couleur}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
            {client?.nom || client?.prenom ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <User className="h-3 w-3 text-slate-400" />
                {client.prenom} {client.nom}
              </span>
            ) : null}
            {client?.numeroDossier ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <FileText className="h-3 w-3" />
                Dossier {client.numeroDossier}
              </span>
            ) : null}
            {firstCreatedAt ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Calendar className="h-3 w-3" />
                {formatDate(firstCreatedAt)}
              </span>
            ) : null}
          </div>
        </div>

        {/* Summary bar */}
        <div className="relative mt-4 flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/20 text-[11px] font-bold text-sky-300">
              {totalPoints}
            </span>
            <span className="text-[11px] font-medium text-slate-300">
              point{totalPoints > 1 ? "s" : ""} diagnostic
            </span>
          </div>
          {totalPrice > 0 ? (
            <>
              <div className="h-4 w-px bg-white/10" />
              <span className="text-[11px] font-medium text-slate-300">
                Coût total estimé:{" "}
                <span className="font-bold text-emerald-300">{formatPrice(totalPrice)}</span>
              </span>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => window.print()}
            className="ml-auto hidden items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20 sm:inline-flex print:hidden"
          >
            <Printer className="h-3 w-3" />
            Imprimer
          </button>
        </div>
      </div>

      {/* ── VIN / chassis info bar ── */}
      {voiture?.chassisNumber ? (
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-5 py-2.5 sm:px-6">
          <Wrench className="h-3 w-3 text-slate-400" />
          <span className="text-[11px] font-medium text-slate-400">VIN / Châssis:</span>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            {voiture.chassisNumber}
          </span>
        </div>
      ) : null}

      {/* ── Diagnostic categories ── */}
      <div className="divide-y divide-slate-100">
        {allDiagnostics.map((da, idx) => {
          if (da.DetailDiagnostic.length === 0) return null;
          return (
            <div key={da.id} className="px-5 py-4 sm:px-6">
              {/* Category header */}
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-700 text-[11px] font-bold text-white shadow-sm">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-800">
                    {da.catergorieDiagnostic.nom}
                  </p>
                  {da.catergorieDiagnostic.description ? (
                    <p className="truncate text-[11px] text-slate-400">
                      {da.catergorieDiagnostic.description}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                  {da.DetailDiagnostic.length} point{da.DetailDiagnostic.length > 1 ? "s" : ""}
                </span>
              </div>

              {/* Details list */}
              <div className="space-y-1.5 pl-9.5">
                {da.DetailDiagnostic.map((detail, dIdx) => (
                  <div
                    key={detail.id}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-50 bg-slate-50/40 px-3 py-2.5 transition hover:bg-slate-50"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-700">
                        {detail.nom}
                      </p>
                      {detail.description ? (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                          {detail.description}
                        </p>
                      ) : null}
                    </div>
                    {detail.prix_unitaire && Number(detail.prix_unitaire) > 0 ? (
                      <span className="shrink-0 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-100">
                        {formatPrice(detail.prix_unitaire)}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Footer ── */}
      <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <Calendar className="h-3 w-3" />
          {firstCreatedAt ? (
            <span>Créé le {formatDate(firstCreatedAt)} à {formatTime(firstCreatedAt)}</span>
          ) : null}
          {lastUpdatedAt && lastUpdatedAt !== firstCreatedAt ? (
            <span className="text-slate-300">&middot; MàJ: {formatDate(lastUpdatedAt)}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {totalPrice > 0 ? (
            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              Total: {formatPrice(totalPrice)}
            </span>
          ) : null}
          <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 ring-1 ring-sky-200">
            {totalPoints} point{totalPoints > 1 ? "s" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
