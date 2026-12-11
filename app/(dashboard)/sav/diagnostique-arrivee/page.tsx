"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  ChevronDown,
  ClipboardList,
  Loader2,
  Search,
  Stethoscope,
  Car,
  CircleDot,
  Hash,
  User,
  Fuel,
  Cog,
  Palette,
  Zap,
  Droplets,
  Leaf,
  Wrench,
  CheckCircle2,
  FileText,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import DiagnostiqueArriveePanel from "./DiagnostiqueArriveePanel";
import DiagnosticArriveeForm from "./DiagnosticArriveeForm";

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
  "CONTROLE_VERIFICATION",
  "EQUIPE_EN_CHARGE",
  "DIAGNOSTIQUE_ARRIVEE",
  "DIAGNOSTIQUE_TECHNIQUE",
  "ORDRE_REPARATION",
  "DEMANDE_PIECE_DIAG",
  "VALIDATION_DEMANDE_PIECE",
  "PROFORMA",
  "ORDRE_MAINTENANCE",
  "VALIDATION_OR",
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

/* ───────── Motorisation icon helper ───────── */

function MotorisationIcon({ value, className }: { value: string | null; className?: string }) {
  const v = (value || "").toUpperCase();
  if (v === "ELECTRIQUE") return <Zap className={className} />;
  if (v === "ESSENCE") return <Fuel className={className} />;
  if (v === "DIESEL") return <Droplets className={className} />;
  if (v === "HYBRIDE") return <Leaf className={className} />;
  return <Cog className={className} />;
}

/* ───────── Section header component ───────── */

function SectionHeader({
  step,
  icon: Icon,
  title,
  badge,
  action,
}: {
  step: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white shadow-sm">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-700">
            {step}
          </p>
          <h3 className="text-sm font-bold text-slate-800 sm:text-base">{title}</h3>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {badge}
        {action}
      </div>
    </div>
  );
}

/* ───────── Travaux section ───────── */

function TravauxDemandesSection({ fiches }: { fiches: FicheReceptionData[] }) {
  const [open, setOpen] = useState(true);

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
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
          <ClipboardList className="h-5 w-5 text-slate-300" />
        </div>
        <p className="text-xs font-medium text-slate-400">
          Aucun travail demandé dans la fiche de réception pour ce véhicule.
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
    if (statut === "A_FAIRE") return "bg-amber-100 text-amber-700 ring-1 ring-amber-200";
    if (statut === "EN_COURS") return "bg-sky-100 text-sky-700 ring-1 ring-sky-200";
    if (statut === "TERMINE") return "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200";
    return "bg-slate-100 text-slate-400";
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
          <ClipboardList className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-800">Travaux demandés</p>
          <p className="text-[11px] text-slate-400">
            {allTravaux.length} travail{allTravaux.length > 1 ? "x" : ""} &middot; Issu{allTravaux.length > 1 ? "s" : ""} de la fiche de réception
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
        <div className="border-t border-slate-100">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-400">
                  <th className="py-2.5 pr-3 pl-4 font-semibold sm:pl-5">#</th>
                  <th className="px-2 py-2.5 font-semibold">Travail demandé</th>
                  <th className="px-2 py-2.5 font-semibold">Observation</th>
                  <th className="px-2 py-2.5 font-semibold">Statut</th>
                  <th className="py-2.5 pl-3 pr-4 font-semibold sm:pr-5">Fiche</th>
                </tr>
              </thead>
              <tbody>
                {allTravaux.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-50 last:border-0 transition hover:bg-slate-50/50">
                    <td className="py-2.5 pr-3 pl-4 font-bold text-slate-300 sm:pl-5">{idx + 1}</td>
                    <td className="px-2 py-2.5 font-semibold text-slate-700">{row.demande || "—"}</td>
                    <td className="px-2 py-2.5 text-slate-500">{row.observation || "—"}</td>
                    <td className="px-2 py-2.5">
                      {row.statut ? (
                        <span className={cn("inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold", statutColor(row.statut))}>
                          {statutLabel(row.statut)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-[11px] text-slate-400 sm:pr-5">{row.ficheNumero}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <div className="space-y-2 p-3 sm:hidden">
            {allTravaux.map((row, idx) => (
              <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-start gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-[10px] font-bold text-slate-500">
                    {idx + 1}
                  </span>
                  <p className="flex-1 text-xs font-semibold text-slate-700">{row.demande || "—"}</p>
                  {row.statut ? (
                    <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold", statutColor(row.statut))}>
                      {statutLabel(row.statut)}
                    </span>
                  ) : null}
                </div>
                {row.observation ? <p className="mt-1.5 pl-8 text-[11px] text-slate-400">{row.observation}</p> : null}
                <p className="mt-1 pl-8 text-[10px] text-slate-300">Fiche {row.ficheNumero}</p>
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
  const [showGeneratedForm, setShowGeneratedForm] = useState(true);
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

  /* ── Fetch fiches + diagnostics when voiture is selected ── */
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

  /* Filter voitures */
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
  const diagnosticStatus = selectedVoiture ? getDiagnosticStatus(selectedVoiture.etapeJob) : "ouvert";
  const hasExistingDiagnostics = savedDiagnostics.length > 0 && savedDiagnostics.some((da) => da.DetailDiagnostic.length > 0);

  const stats = {
    total: voitures.length,
    ouverts: voitures.filter((v) => getDiagnosticStatus(v.etapeJob) === "ouvert").length,
    traites: voitures.filter((v) => getDiagnosticStatus(v.etapeJob) === "traite").length,
  };

  return (
    <div className="min-h-full bg-[#eef3f6] pb-12 sm:pb-16">
      <div className="mx-auto max-w-5xl px-2.5 pt-3 sm:px-6 sm:pt-6">
        {/* ═══════════ Hero Header ═══════════ */}
        <section className="relative overflow-hidden rounded-[24px] border border-sky-900/30 bg-gradient-to-br from-sky-950 via-slate-900 to-slate-950 px-4 py-6 shadow-[0_20px_50px_-20px_rgba(8,47,73,0.5)] sm:px-7 sm:py-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
            }}
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-200/90">
                <Sparkles className="h-3 w-3 text-sky-300" />
                Service après-vente
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Diagnostic d&apos;arrivée
              </h1>
              <p className="max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
                Sélectionnez un véhicule, consultez les travaux demandés puis créez le diagnostic d&apos;arrivée.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-center backdrop-blur-sm">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Total</p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white sm:text-xl">{loading ? "—" : stats.total}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-center backdrop-blur-sm">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-amber-300/80">Ouverts</p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300 sm:text-xl">{loading ? "—" : stats.ouverts}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-center backdrop-blur-sm">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-300/80">Traités</p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-300 sm:text-xl">{loading ? "—" : stats.traites}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════ Search ═══════════ */}
        <div className="relative z-10 mt-4 mb-4">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-lg shadow-slate-900/5 ring-1 ring-slate-200/80">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher (modèle, immat, client, dossier)..."
                className="h-11 w-full rounded-xl border-0 bg-transparent pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-none focus:outline-none focus:ring-0"
              />
            </div>
            <span className="hidden shrink-0 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold tabular-nums text-slate-500 sm:inline-flex">
              {loading ? "…" : `${filteredVoitures.length} véhicule${filteredVoitures.length > 1 ? "s" : ""}`}
            </span>
          </div>
        </div>

        {/* ═══════════ Vehicle selector carousel ═══════════ */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 shadow-inner">
              <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
            </div>
            <p className="text-sm font-medium text-slate-400">Chargement des véhicules...</p>
          </div>
        ) : filteredVoitures.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-200/80">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <Car className="h-8 w-8 text-slate-300" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-700">
              {searchTerm ? "Aucun véhicule trouvé" : "Aucun véhicule enregistré"}
            </h3>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              {searchTerm ? "Essayez un autre terme de recherche." : "Les véhicules apparaîtront ici une fois créés."}
            </p>
          </div>
        ) : (
          <div ref={scrollRef} className="mb-5 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {filteredVoitures.map((v) => {
              const active = v.id === selectedVoitureId;
              const status = getDiagnosticStatus(v.etapeJob);
              const clientName = v.ClientSAV ? `${v.ClientSAV.prenom} ${v.ClientSAV.nom}` : "Client inconnu";
              const initials = v.ClientSAV ? `${v.ClientSAV.prenom?.[0] || ""}${v.ClientSAV.nom?.[0] || ""}`.toUpperCase() : "?";

              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVoitureId(v.id)}
                  className={cn(
                    "group flex shrink-0 flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200",
                    active
                      ? "border-sky-500 bg-white shadow-lg shadow-sky-500/10 ring-2 ring-sky-400/40"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md",
                    "w-52",
                  )}
                >
                  <div className={cn("h-1.5 w-full transition-colors", active ? "bg-gradient-to-r from-sky-500 to-blue-600" : "bg-slate-100 group-hover:bg-slate-200")} />
                  <div className="flex flex-col gap-2 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors", active ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200")}>
                          <Car className="h-4 w-4" />
                        </span>
                        <span className={cn("truncate text-sm font-bold", active ? "text-sky-950" : "text-slate-800")}>{v.model}</span>
                      </div>
                      <span className={cn("flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider", status === "ouvert" ? "bg-amber-50 text-amber-600 ring-1 ring-amber-200" : "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200")}>
                        <CircleDot className="h-2.5 w-2.5" />
                        {status === "ouvert" ? "Ouvert" : "Traité"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Hash className="h-3 w-3 shrink-0 text-slate-300" />
                      <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                        {v.immatriculation || "Sans immat."}
                      </span>
                    </div>

                    <div className="border-t border-slate-100" />

                    <div className="flex items-center gap-2">
                      <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold", active ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500")}>
                        {initials}
                      </span>
                      <span className="truncate text-[11px] font-medium text-slate-500">{clientName}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {v.motorisation ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 ring-1 ring-slate-100">
                          <MotorisationIcon value={v.motorisation} className="h-2.5 w-2.5" />
                          {v.motorisation}
                        </span>
                      ) : null}
                      {v.couleur ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 ring-1 ring-slate-100">
                          <Palette className="h-2.5 w-2.5" />
                          {v.couleur}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ═══════════ Selected vehicle detail ═══════════ */}
        {selectedVoiture ? (
          <div className="space-y-5">
            {/* Vehicle header banner */}
            <div className="overflow-hidden rounded-[20px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-lg shadow-slate-900/15 ring-1 ring-slate-800/50">
              <div className="relative px-4 py-4 sm:px-6 sm:py-5">
                <div className="pointer-events-none absolute -right-8 -top-12 h-32 w-32 rounded-full bg-sky-500/10 blur-2xl" />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-md shadow-sky-500/20">
                        <Car className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold text-white sm:text-lg">{selectedVoiture.model}</h2>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-sky-300 ring-1 ring-sky-500/20">
                            {selectedVoiture.immatriculation || "Sans immat."}
                          </span>
                          {selectedVoiture.motorisation ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                              <MotorisationIcon value={selectedVoiture.motorisation} className="h-3 w-3" />
                              {selectedVoiture.motorisation}
                            </span>
                          ) : null}
                          {selectedVoiture.couleur ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                              <Palette className="h-3 w-3" />
                              {selectedVoiture.couleur}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-12.5 text-xs text-slate-400">
                      {selectedVoiture.ClientSAV ? (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3 w-3 text-slate-500" />
                          <span className="font-medium text-slate-300">{selectedVoiture.ClientSAV.prenom} {selectedVoiture.ClientSAV.nom}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-500">Dossier {selectedVoiture.ClientSAV.numeroDossier}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">Client inconnu</span>
                      )}
                      {selectedVoiture.chassisNumber ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Wrench className="h-3 w-3 text-slate-600" />
                          <span className="font-mono text-slate-500">VIN: {selectedVoiture.chassisNumber}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ring-1", diagnosticStatus === "ouvert" ? "bg-amber-500/15 text-amber-400 ring-amber-500/25" : "bg-emerald-500/15 text-emerald-400 ring-emerald-500/25")}>
                    <CircleDot className="h-3 w-3" />
                    {diagnosticStatus === "ouvert" ? "Diagnostic ouvert" : "Déjà traité"}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Section 01: Travaux demandés ── */}
            <div className="space-y-2.5">
              <SectionHeader step="01" icon={ClipboardList} title="Travaux demandés — Fiche de réception" />
              {detailLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-6 ring-1 ring-slate-200/80">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
                  <p className="text-xs text-slate-400">Chargement...</p>
                </div>
              ) : (
                <TravauxDemandesSection fiches={fiches} />
              )}
            </div>

            {/* ── Section 02: Diagnostic d'arrivée ── */}
            <div className="space-y-2.5">
              <SectionHeader
                step="02"
                icon={Stethoscope}
                title={hasExistingDiagnostics ? "Mettre à jour le diagnostic d'arrivée" : "Créer un diagnostic d'arrivée"}
                badge={
                  hasExistingDiagnostics ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Diagnostic existant
                    </span>
                  ) : null
                }
                action={
                  <button
                    type="button"
                    onClick={() => setShowGeneratedForm((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shadow-sm transition sm:text-sm",
                      showGeneratedForm ? "bg-slate-200 text-slate-700 hover:bg-slate-300" : "bg-sky-700 text-white hover:bg-sky-800",
                    )}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {showGeneratedForm ? "Masquer" : "Générer"}
                  </button>
                }
              />

              {/* Checklist panel */}
              <div className="overflow-hidden rounded-[20px] bg-white shadow-sm ring-1 ring-slate-200/80">
                <div className="p-3 sm:p-5">
                  <DiagnostiqueArriveePanel
                    key={`diag-${selectedVoiture.id}-${refreshKey}`}
                    voitureSAVId={selectedVoiture.id}
                    onSaved={() => {
                      setRefreshKey((k) => k + 1);
                      fetchVoitures();
                      setShowGeneratedForm(true);
                      toast.success("Diagnostic enregistré — synchronisé avec le dossier client.");
                    }}
                  />
                </div>
              </div>

              {/* Generated diagnostic form — auto-visible at step 2 */}
              {showGeneratedForm ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-600">
                    <ArrowRight className="h-3 w-3" />
                    Formulaire généré automatiquement
                  </div>
                  <DiagnosticArriveeForm
                    key={`form-${selectedVoiture.id}-${refreshKey}`}
                    voitureSAVId={selectedVoiture.id}
                    autoLoad
                    voiture={{
                      model: selectedVoiture.model,
                      immatriculation: selectedVoiture.immatriculation,
                      chassisNumber: selectedVoiture.chassisNumber,
                      couleur: selectedVoiture.couleur,
                      motorisation: selectedVoiture.motorisation,
                    }}
                    client={selectedVoiture.ClientSAV ? {
                      nom: selectedVoiture.ClientSAV.nom,
                      prenom: selectedVoiture.ClientSAV.prenom,
                      contact: selectedVoiture.ClientSAV.contact,
                      numeroDossier: selectedVoiture.ClientSAV.numeroDossier,
                    } : null}
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-200/80">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <Car className="h-8 w-8 text-slate-300" />
            </div>
            <h3 className="text-sm font-bold text-slate-700">Aucun véhicule sélectionné</h3>
            <p className="mt-1 text-xs text-slate-400">Sélectionnez un véhicule dans la liste ci-dessus.</p>
          </div>
        )}
      </div>
    </div>
  );
}
