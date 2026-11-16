"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  ChevronDown,
  ClipboardList,
  Loader2,
  Plus,
  Search,
  Stethoscope,
  Car,
  CircleDot,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import DiagnostiqueArriveePanel from "./DiagnostiqueArriveePanel";

/* ───────── Types ───────── */

interface VoitureSavSimple {
  id: string;
  model: string;
  immatriculation: string | null;
  chassisNumber: string | null;
  couleur: string | null;
  motorisation: string | null;
  etapeJob: string | null;
  createdAt: string;
  ClientSAV: {
    id: string;
    nom: string;
    prenom: string;
    contact: string;
    numeroDossier: string;
  } | null;
}

interface TravauxRow {
  demande: string;
  observation: string;
  statut: string;
}

interface FicheReceptionData {
  id: string;
  numero: string;
  travaux: TravauxRow[];
  receptionnaire: string | null;
  date: string | null;
  createdAt: string;
}

interface SavedDiagnosticArrivee {
  id: string;
  voitureSAVId: string;
  catergorieDiagnosticId: string;
  catergorieDiagnostic: { id: string; nom: string; description?: string | null };
  DetailDiagnostic: {
    id: string;
    nom: string;
    description?: string | null;
    prix_unitaire?: string | number | null;
  }[];
  createdAt: string;
  updatedAt: string;
}

/* ───────── Status helpers ───────── */

const STEP_ORDER = [
  "FICHE_RECEPTION",
  "DIAGNOSTIQUE_ARRIVEE",
  "DIAGNOSTIQUE_TECHNIQUE",
  "ORDRE_REPARATION",
  "DEMANDE_PIECE",
  "RECEPTION_PIECES",
  "EQUIPE_INTERVENTION",
  "TESTE_FINAL",
  "FACTURE",
  "AUTORISATION_REMISE",
  "FICHE_SORTIE",
  "CLOTURE",
];

function getDiagnosticStatus(etapeJob: string | null): "ouvert" | "traite" {
  if (!etapeJob) return "ouvert";
  const currentIdx = STEP_ORDER.indexOf(etapeJob);
  const diagIdx = STEP_ORDER.indexOf("DIAGNOSTIQUE_ARRIVEE");
  if (currentIdx === -1) return "ouvert";
  return currentIdx > diagIdx ? "traite" : "ouvert";
}

/* ───────── Travaux section (read-only display from fiche de réception) ───────── */
function TravauxDemandesSection({ fiches }: { fiches: FicheReceptionData[] }) {
  const [open, setOpen] = useState(true);

  // Flatten all travaux rows from all fiches for this vehicle
  const allTravaux = fiches.flatMap((f) =>
    (f.travaux ?? []).map((t) => ({
      ...t,
      ficheNumero: f.numero,
      ficheDate: f.date,
      receptionnaire: f.receptionnaire,
    })),
  );

  if (allTravaux.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-5 text-center">
        <ClipboardList className="mx-auto h-6 w-6 text-slate-300" />
        <p className="mt-1.5 text-xs text-slate-400">
          Aucun travail demandé enregistré dans la fiche de réception pour ce véhicule.
        </p>
      </div>
    );
  }

  const statutLabel = (statut: string) => {
    if (statut === "A_FAIRE") return "À faire";
    if (statut === "EN_COURS") return "En cours";
    if (statut === "TERMINE") return "Terminé";
    return "—";
  };
  const statutColor = (statut: string) => {
    if (statut === "A_FAIRE") return "bg-amber-100 text-amber-700";
    if (statut === "EN_COURS") return "bg-sky-100 text-sky-700";
    if (statut === "TERMINE") return "bg-emerald-100 text-emerald-700";
    return "bg-slate-100 text-slate-400";
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-slate-50 sm:px-4"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
          <ClipboardList className="h-3.5 w-3.5" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-800">Travaux demandés</p>
          <p className="text-[11px] text-slate-400">
            {allTravaux.length} travail(x) · Issu(s) de la fiche de réception
          </p>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="border-t border-slate-50">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-400">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="px-2 py-2 font-medium">Travail demandé</th>
                  <th className="px-2 py-2 font-medium">Observation</th>
                  <th className="px-2 py-2 font-medium">Statut</th>
                  <th className="py-2 pl-3 font-medium">Fiche</th>
                </tr>
              </thead>
              <tbody>
                {allTravaux.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 pr-3 font-bold text-slate-400">{idx + 1}</td>
                    <td className="px-2 py-2 font-medium text-slate-700">
                      {row.demande || "—"}
                    </td>
                    <td className="px-2 py-2 text-slate-500">
                      {row.observation || "—"}
                    </td>
                    <td className="px-2 py-2">
                      {row.statut ? (
                        <span
                          className={cn(
                            "inline-block rounded-md px-2 py-0.5 text-[11px] font-medium",
                            statutColor(row.statut),
                          )}
                        >
                          {statutLabel(row.statut)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2 pl-3 text-[11px] text-slate-400">
                      {row.ficheNumero}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <div className="space-y-2 p-3 sm:hidden">
            {allTravaux.map((row, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5"
              >
                <div className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-200 text-[10px] font-bold text-slate-500">
                    {idx + 1}
                  </span>
                  <p className="flex-1 text-xs font-medium text-slate-700">
                    {row.demande || "—"}
                  </p>
                  {row.statut ? (
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                        statutColor(row.statut),
                      )}
                    >
                      {statutLabel(row.statut)}
                    </span>
                  ) : null}
                </div>
                {row.observation ? (
                  <p className="mt-1 pl-7 text-[11px] text-slate-400">
                    {row.observation}
                  </p>
                ) : null}
                <p className="mt-1 pl-7 text-[10px] text-slate-300">
                  Fiche {row.ficheNumero}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ───────── Page component ───────── */

export default function DiagnostiqueArriveePage() {
  const [voitures, setVoitures] = useState<VoitureSavSimple[]>([]);
  const [fiches, setFiches] = useState<FicheReceptionData[]>([]);
  const [savedDiagnostics, setSavedDiagnostics] = useState<SavedDiagnosticArrivee[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVoitureId, setSelectedVoitureId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  /* ── Fetch all voitures ── */
  const fetchVoitures = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sav/voiture-sav");
      const json = await res.json();
      if (json.success) {
        const data: VoitureSavSimple[] = (json.data ?? []).map((v: VoitureSavSimple) => ({
          ...v,
          createdAt: v.createdAt ?? new Date().toISOString(),
        }));
        // Sort newest first
        data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setVoitures(data);
        if (data.length > 0 && !selectedVoitureId) {
          setSelectedVoitureId(data[0].id);
        }
      } else {
        toast.error(json.error || "Erreur lors du chargement");
      }
    } catch {
      toast.error("Impossible de charger les véhicules");
    } finally {
      setLoading(false);
    }
  }, [selectedVoitureId]);

  useEffect(() => {
    fetchVoitures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Fetch fiches de réception + diagnostics when voiture is selected ── */
  useEffect(() => {
    if (!selectedVoitureId) {
      setFiches([]);
      setSavedDiagnostics([]);
      return;
    }
    setDetailLoading(true);
    Promise.all([
      fetch(`/api/sav/fiche-reception?voitureSAVId=${selectedVoitureId}`).then((r) => r.json()),
      fetch(`/api/sav/diagnostic-arrivee?voitureSAVId=${selectedVoitureId}`).then((r) => r.json()),
    ])
      .then(([ficheJson, diagJson]) => {
        setFiches(ficheJson.success ? (ficheJson.data ?? []) : []);
        setSavedDiagnostics(diagJson.success ? (diagJson.data ?? []) : []);
      })
      .catch(() => {
        setFiches([]);
        setSavedDiagnostics([]);
      })
      .finally(() => setDetailLoading(false));
  }, [selectedVoitureId, refreshKey]);

  /* Filter voitures by search term */
  const filteredVoitures = voitures.filter((v) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      v.model?.toLowerCase().includes(term) ||
      v.immatriculation?.toLowerCase().includes(term) ||
      v.chassisNumber?.toLowerCase().includes(term) ||
      v.ClientSAV?.nom?.toLowerCase().includes(term) ||
      v.ClientSAV?.prenom?.toLowerCase().includes(term) ||
      v.ClientSAV?.numeroDossier?.toLowerCase().includes(term)
    );
  });

  const selectedVoiture = voitures.find((v) => v.id === selectedVoitureId);
  const diagnosticStatus = selectedVoiture
    ? getDiagnosticStatus(selectedVoiture.etapeJob)
    : "ouvert";

  // Check if the selected voiture already has saved diagnostics
  const hasExistingDiagnostics =
    savedDiagnostics.length > 0 &&
    savedDiagnostics.some((da) => da.DetailDiagnostic.length > 0);

  return (
    <div className="min-h-full bg-[#f0f4f3] pb-12 sm:pb-16">
      <div className="mx-auto max-w-5xl px-2.5 pt-3 sm:px-6 sm:pt-6">
        {/* ───── Header ───── */}
        <div className="mb-3 sm:mb-4">
          <h1 className="text-lg font-bold text-slate-900 sm:text-2xl">
            Diagnostic d&apos;arrivée
          </h1>
          <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
            Sélectionnez un véhicule, consultez les travaux demandés puis créez le diagnostic.
          </p>
        </div>

        {/* ───── Search bar ───── */}
        <div className="relative mb-3 sm:mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un véhicule (modèle, immat, client, dossier)..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 transition focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </div>

        {/* ───── Horizontally scrollable car cards ───── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
            <p className="text-sm text-slate-400">Chargement des véhicules...</p>
          </div>
        ) : filteredVoitures.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
              <Car className="h-7 w-7 text-slate-400" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-700">
              {searchTerm ? "Aucun véhicule trouvé" : "Aucun véhicule enregistré"}
            </h3>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              {searchTerm ? "Essayez un autre terme de recherche." : "Les véhicules apparaîtront ici une fois créés."}
            </p>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="mb-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {filteredVoitures.map((v) => {
              const active = v.id === selectedVoitureId;
              const status = getDiagnosticStatus(v.etapeJob);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVoitureId(v.id)}
                  className={cn(
                    "flex shrink-0 flex-col gap-1 rounded-xl border p-3 text-left transition sm:w-56",
                    active
                      ? "border-sky-400 bg-sky-50 ring-1 ring-sky-300"
                      : "border-slate-200 bg-white hover:border-slate-300",
                    "w-44",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <Car
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        active ? "text-sky-600" : "text-slate-400",
                      )}
                    />
                    <span
                      className={cn(
                        "truncate text-xs font-bold",
                        active ? "text-sky-900" : "text-slate-700",
                      )}
                    >
                      {v.model}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-slate-400">
                    {v.immatriculation || "Sans immatriculation"}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {v.ClientSAV
                      ? `${v.ClientSAV.prenom} ${v.ClientSAV.nom}`
                      : "Client inconnu"}
                  </p>
                  <div className="mt-1 flex items-center gap-1">
                    <CircleDot
                      className={cn(
                        "h-2.5 w-2.5 shrink-0",
                        status === "ouvert" ? "text-amber-500" : "text-emerald-500",
                      )}
                    />
                    <span
                      className={cn(
                        "text-[10px] font-medium",
                        status === "ouvert" ? "text-amber-600" : "text-emerald-600",
                      )}
                    >
                      {status === "ouvert" ? "Ouvert" : "Déjà traité"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ───── Selected vehicle detail ───── */}
        {selectedVoiture ? (
          <div className="space-y-3">
            {/* Vehicle header banner */}
            <div className="rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-3 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Car className="h-4 w-4 shrink-0 text-sky-400" />
                    <h2 className="truncate text-sm font-bold sm:text-base">
                      {selectedVoiture.model}
                    </h2>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-300">
                    {selectedVoiture.immatriculation
                      ? `Immat: ${selectedVoiture.immatriculation}`
                      : "Sans immatriculation"}
                    {selectedVoiture.chassisNumber ? ` · VIN: ${selectedVoiture.chassisNumber}` : ""}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-300">
                    {selectedVoiture.ClientSAV
                      ? `${selectedVoiture.ClientSAV.prenom} ${selectedVoiture.ClientSAV.nom} · Dossier ${selectedVoiture.ClientSAV.numeroDossier}`
                      : "Client inconnu"}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                    diagnosticStatus === "ouvert"
                      ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/30"
                      : "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30",
                  )}
                >
                  <CircleDot className="h-3 w-3" />
                  {diagnosticStatus === "ouvert" ? "Ouvert" : "Déjà traité"}
                </span>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-10">
                <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
                <p className="text-xs text-slate-400">Chargement des données...</p>
              </div>
            ) : (
              <>
                {/* ── Section 1: Travaux demandés (from fiche de réception) ── */}
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-slate-600" />
                    <h3 className="text-sm font-bold text-slate-800">
                      Travaux demandés — Fiche de réception
                    </h3>
                  </div>
                  <TravauxDemandesSection fiches={fiches} />
                </div>

                {/* ── Section 2: Diagnostique à l'arrivée form ── */}
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-sky-600" />
                    <h3 className="text-sm font-bold text-slate-800">
                      {hasExistingDiagnostics
                        ? "Mettre à jour le diagnostic d'arrivée"
                        : "Créer un diagnostic d'arrivée"}
                    </h3>
                  </div>
                  <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80 sm:p-4">
                    <DiagnostiqueArriveePanel
                      key={`diag-${selectedVoiture.id}-${refreshKey}`}
                      voitureSAVId={selectedVoiture.id}
                      onSaved={() => {
                        // Refresh fiches + diagnostics + voitures (etapeJob may have changed)
                        setRefreshKey((k) => k + 1);
                        fetchVoitures();
                        toast.success("Diagnostic enregistré — synchronisé avec le dossier client.");
                      }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
            <Car className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-slate-400">
              Sélectionnez un véhicule dans la liste ci-dessus.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
