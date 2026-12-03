"use client";

import { useEffect, useMemo, useState } from "react";
import { Car, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { etapeIndex, normalizeEtapeJob } from "@/lib/sav/etapeJobSav";
import DemandePiecePanel from "../dossier-client-sav/DemandePiecePanel";

type VoitureRow = {
  id: string;
  model: string;
  immatriculation: string | null;
  chassisNumber?: string | null;
  couleur?: string | null;
  statut?: string | null;
  etapeJob?: string | null;
  ClientSAV?: { nom?: string; prenom?: string; numeroDossier?: string | null } | null;
};

function preReparationValidee(voiture: VoitureRow) {
  if (voiture.statut === "PREPARATION_FINI") return true;
  const current = normalizeEtapeJob(voiture.etapeJob);
  return etapeIndex(current) >= etapeIndex("DEMANDE_PIECE_DIAG");
}

function clientName(voiture: VoitureRow) {
  const name = [voiture.ClientSAV?.prenom, voiture.ClientSAV?.nom].filter(Boolean).join(" ");
  return name || "Client non renseigné";
}

export default function DemandePieceDiagClient() {
  const [voitures, setVoitures] = useState<VoitureRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/sav/voiture-sav");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de charger les véhicules");
      }
      const eligible = ((json.data ?? []) as VoitureRow[]).filter(preReparationValidee);
      setVoitures(eligible);
      setSelectedId((current) =>
        current && eligible.some((voiture) => voiture.id === current)
          ? current
          : eligible[0]?.id ?? null,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return voitures;
    return voitures.filter((voiture) => {
      const haystack = [
        voiture.model,
        voiture.immatriculation,
        voiture.chassisNumber,
        voiture.ClientSAV?.nom,
        voiture.ClientSAV?.prenom,
        voiture.ClientSAV?.numeroDossier,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, voitures]);

  const selected = voitures.find((voiture) => voiture.id === selectedId) ?? null;
  const doneCount = voitures.filter(
    (voiture) => etapeIndex(normalizeEtapeJob(voiture.etapeJob)) > etapeIndex("DEMANDE_PIECE_DIAG"),
  ).length;

  return (
    <div className="min-h-full bg-[#f4f7f6] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Étape 6 · Atelier
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Demande de pièces
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
              Véhicules dont la pré-réparation est validée. Une pièce validée par ligne de diagnostic fait avancer l&apos;étape 6 du dossier.
            </p>
          </div>
          <div className="flex gap-2">
            <Stat label="Véhicules" value={loading ? "—" : String(voitures.length)} />
            <Stat label="Étape 6 finie" value={loading ? "—" : String(doneCount)} />
          </div>
        </header>

        <div className="grid items-start gap-4 lg:grid-cols-[18.5rem_1fr]">
          <section className="rounded-[24px] bg-white p-3 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Modèle, plaque, client"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>
            <div className="mt-3 max-h-[36rem] space-y-1.5 overflow-y-auto pr-1">
              {loading ? (
                <div className="flex items-center gap-2 px-2 py-8 text-sm text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Chargement des véhicules...
                </div>
              ) : visible.length === 0 ? (
                <p className="px-2 py-8 text-sm leading-relaxed text-slate-500">
                  Aucun véhicule n&apos;a encore validé la pré-réparation.
                </p>
              ) : (
                visible.map((voiture) => {
                  const active = voiture.id === selectedId;
                  const done =
                    etapeIndex(normalizeEtapeJob(voiture.etapeJob)) > etapeIndex("DEMANDE_PIECE_DIAG");
                  return (
                    <button
                      key={voiture.id}
                      type="button"
                      onClick={() => setSelectedId(voiture.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition",
                        active
                          ? "bg-slate-950 text-white shadow-sm"
                          : "hover:bg-slate-50",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                          active ? "bg-white/10 text-emerald-300" : "bg-emerald-50 text-emerald-700",
                        )}
                      >
                        <Car className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">{voiture.model}</span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              done
                                ? active
                                  ? "bg-emerald-400/20 text-emerald-200"
                                  : "bg-emerald-50 text-emerald-700"
                                : active
                                  ? "bg-white/10 text-slate-200"
                                  : "bg-amber-50 text-amber-800",
                            )}
                          >
                            {done ? "Terminée" : "À traiter"}
                          </span>
                        </span>
                        <span className={cn("mt-0.5 block truncate text-xs", active ? "text-slate-300" : "text-slate-500")}>
                          {voiture.immatriculation || "Sans immatriculation"}
                          {" · "}
                          {clientName(voiture)}
                        </span>
                        {voiture.ClientSAV?.numeroDossier ? (
                          <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                            Dossier {voiture.ClientSAV.numeroDossier}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <section className="rounded-[24px] bg-white p-4 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200 sm:p-6">
            {selected ? (
              <>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Véhicule sélectionné
                    </p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
                      {selected.model}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">{clientName(selected)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Fact label="Immatriculation" value={selected.immatriculation || "—"} />
                    <Fact label="Couleur" value={selected.couleur || "—"} />
                    <Fact label="Châssis" value={selected.chassisNumber || "—"} />
                  </div>
                </div>
                <DemandePiecePanel
                  key={selected.id}
                  voitureSAVId={selected.id}
                  onUpdated={() => void load()}
                />
              </>
            ) : (
              <div className="flex min-h-80 flex-col items-center justify-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Car className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-medium text-slate-800">Aucun véhicule sélectionné</p>
                <p className="mt-1 max-w-xs text-sm text-slate-500">
                  Choisissez un véhicule à gauche pour affecter une pièce à chaque ligne de diagnostic.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[7.5rem] rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200">
      <p className="text-[11px] font-medium text-slate-400">{label}</p>
      <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-950">{value}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-0.5 max-w-[10rem] truncate text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}
