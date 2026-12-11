"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ClipboardList, FileText } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  JOB_FLOW,
  currentMainStepNumber,
  detailForEtape,
  isMaintenanceEtape,
  labelForEtape,
  mainStepsDone,
  isEtapeJobSav,
  normalizeEtapeJob,
  stepState,
  type EtapeJobSav,
  type JobStep,
  type StepVisualState,
} from "@/lib/sav/etapeJobSav";
import FicheReceptionForm from "./FicheReceptionForm";
import ControleVerificationPanel from "./ControleVerificationPanel";
import EquipeEnChargePanel from "./EquipeEnChargePanel";
import PreReparationPanel from "./PreReparationPanel";
import ProformaFacturePanel from "./ProformaFacturePanel";
import DemandePiecePanel from "./DemandePiecePanel";
import ValidationDemandePanel from "./ValidationDemandePanel";
import ValidationOrPanel from "./ValidationOrPanel";
import DiagnosticArriveeForm from "../diagnostique-arrivee/DiagnosticArriveeForm";

export interface VoitureProgression {
  id: string;
  model: string;
  immatriculation: string | null;
  etapeJob?: string | null;
  orValideeAt?: string | null;
  chassisNumber?: string | null;
  couleur?: string | null;
}

export interface ClientProgression {
  id: string;
  nom: string;
  prenom: string;
  email?: string | null;
  contact: string;
  entreprise?: string | null;
  localisation?: string | null;
}

const TOTAL_MAIN = JOB_FLOW.length;

function statusLabel(state: StepVisualState) {
  if (state === "done") return "Terminé";
  if (state === "current") return "En cours";
  return "À venir";
}

function statusColor(state: StepVisualState) {
  if (state === "done") return "text-emerald-600";
  if (state === "current") return "text-slate-900";
  return "text-slate-400";
}

/* ───────────── Mobile vertical marker ───────────── */
function MobileMarker({ state, index }: { state: StepVisualState; index: number }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
        state === "done" && "bg-emerald-600 text-white",
        state === "current" && "bg-slate-900 text-white ring-2 ring-emerald-400 ring-offset-2",
        state === "upcoming" && "bg-slate-100 text-slate-400 ring-1 ring-slate-200",
      )}
    >
      {state === "done" ? <Check className="h-3.5 w-3.5" /> : index}
    </span>
  );
}

/* ───────────── Desktop horizontal marker ───────────── */
function DesktopMarker({ state, index }: { state: StepVisualState; index: number }) {
  return (
    <span
      className={cn(
        "relative z-10 flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-transform",
        state === "done" && "bg-emerald-600 text-white",
        state === "current" && "bg-slate-900 text-white shadow-[0_0_0_4px_rgba(16,185,129,0.18)]",
        state === "upcoming" && "bg-white text-slate-400 ring-1 ring-slate-200",
      )}
    >
      {state === "done" ? <Check className="h-4 w-4" /> : index}
    </span>
  );
}

/* ───────────── Travaux demandés preview (from fiche de réception) ───────────── */
function TravauxPreview({ voitureSAVId }: { voitureSAVId: string }) {
  const [travaux, setTravaux] = useState<
    { demande: string; observation: string; statut: string; ficheNumero: string }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/sav/fiche-reception?voitureSAVId=${voitureSAVId}`,
        );
        const json = await res.json();
        if (cancelled) return;
        if (json.success) {
          const rows = (json.data ?? []).flatMap((f: { numero: string; travaux: { demande: string; observation: string; statut: string }[] }) =>
            (f.travaux ?? []).map((t) => ({
              ...t,
              ficheNumero: f.numero,
            })),
          );
          setTravaux(rows);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voitureSAVId]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 text-xs text-slate-400">
        Chargement des travaux demandés...
      </div>
    );
  }

  if (travaux.length === 0) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 text-xs text-slate-400">
        Aucun travail demandé dans la fiche de réception.
      </div>
    );
  }

  const statutLabel = (s: string) =>
    s === "A_FAIRE" ? "À faire" : s === "EN_COURS" ? "En cours" : s === "TERMINE" ? "Terminé" : "—";
  const statutColor = (s: string) =>
    s === "A_FAIRE"
      ? "bg-amber-100 text-amber-700"
      : s === "EN_COURS"
        ? "bg-sky-100 text-sky-700"
        : s === "TERMINE"
          ? "bg-emerald-100 text-emerald-700"
          : "bg-slate-100 text-slate-400";

  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <div className="flex items-center gap-2 border-b border-slate-50 px-3 py-2 sm:px-4">
        <ClipboardList className="h-3.5 w-3.5 text-slate-500" />
        <span className="text-xs font-bold text-slate-700">Travaux demandés</span>
        <span className="ml-auto text-[11px] text-slate-400">
          {travaux.length} travail(x)
        </span>
      </div>
      <div className="divide-y divide-slate-50">
        {travaux.map((row, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 px-3 py-2 sm:px-4"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-200 text-[10px] font-bold text-slate-500">
              {idx + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
              {row.demande || "—"}
            </span>
            {row.observation ? (
              <span className="hidden truncate text-[11px] text-slate-400 sm:block">
                {row.observation}
              </span>
            ) : null}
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
        ))}
      </div>
    </div>
  );
}

/* ───────────── Step workspace (info panel) ───────────── */
function StepWorkspace({
  etapeId,
  current,
  saving,
  onReopen,
  orValidee = false,
}: {
  etapeId: string;
  current: EtapeJobSav;
  saving: boolean;
  onReopen: (etape: EtapeJobSav) => void;
  orValidee?: boolean;
}) {
  const state = etapeId === "VALIDATION_OR" && orValidee ? "done" : stepState(etapeId, current);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {state === "current" ? null : (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                state === "done" && "bg-emerald-50 text-emerald-600",
                state === "upcoming" && "bg-slate-100 text-slate-400",
              )}
            >
              {statusLabel(state)}
            </span>
          </div>
        )}
        <h3 className={cn("text-base font-bold text-slate-900 sm:text-lg", state === "current" ? "mt-0" : "mt-2")}>
          {labelForEtape(etapeId)}
        </h3>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
          {detailForEtape(etapeId)}
        </p>
        {state === "done" && etapeId !== "MAINTENANCE" ? (
          <button
            type="button"
            onClick={() => onReopen(etapeId as EtapeJobSav)}
            disabled={saving}
            className="mt-3 text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline disabled:opacity-50"
          >
            Revenir à cette étape
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function ProgressionJob({
  voitures,
  context,
  client,
  onEtapeChange,
}: {
  voitures: VoitureProgression[];
  context?: string;
  client?: ClientProgression;
  onEtapeChange: (voitureId: string, etapeJob: EtapeJobSav) => void;
}) {
  const [voitureId, setVoitureId] = useState(voitures[0]?.id ?? "");
  const voiture = voitures.find((item) => item.id === voitureId) ?? voitures[0];
  const current = normalizeEtapeJob(voiture?.etapeJob);
  const orValidee = Boolean(voiture?.orValideeAt);
  function pointState(stepId: string): StepVisualState {
    if (stepId === "VALIDATION_OR" && orValidee) return "done";
    return stepState(stepId, current);
  }
  const [openId, setOpenId] = useState<string | null>(
    current === "CLOTURE" ? "FICHE_SORTIE" : current,
  );
  const [saving, setSaving] = useState(false);
  const [coverPhoto, setCoverPhoto] = useState("");
  const [showDiagForm] = useState(true);
  const currentStepRef = useRef<HTMLLIElement>(null);
  const currentMobileRef = useRef<HTMLButtonElement>(null);

  const etapeKey = voiture?.etapeJob ?? "";
  const activeId = voiture?.id ?? "";

  useEffect(() => {
    if (!activeId) {
      setCoverPhoto("");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/sav/fiche-reception?voitureSAVId=${activeId}`);
        const json = await response.json();
        const photos = json.data?.[0]?.photos;
        const photo = Array.isArray(photos)
          ? photos.find((item: unknown) => typeof item === "string" && item.length > 0)
          : "";
        if (!cancelled) setCoverPhoto(typeof photo === "string" ? photo : "");
      } catch {
        if (!cancelled) setCoverPhoto("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  useEffect(() => {
    if (!activeId) return;
    const etape = normalizeEtapeJob(etapeKey);
    setOpenId(etape === "CLOTURE" ? "FICHE_SORTIE" : etape);
  }, [activeId, etapeKey]);

  useEffect(() => {
    currentStepRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [current, activeId]);

  useEffect(() => {
    currentMobileRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [current, activeId]);

  if (!voiture) {
    return (
      <section className="rounded-2xl bg-white px-5 py-10 text-center text-sm text-slate-400 ring-1 ring-slate-200 sm:rounded-[28px] sm:px-6">
        La progression démarre lorsqu&apos;une voiture est rattachée à ce dossier.
      </section>
    );
  }

  const done = mainStepsDone(current);
  const position = currentMainStepNumber(current);
  const closed = current === "CLOTURE";
  const reached = closed ? 100 : (position / TOTAL_MAIN) * 100;
  const headline = closed
    ? "Travail terminé"
    : isMaintenanceEtape(current)
      ? `Maintenance · ${labelForEtape(current)}`
      : labelForEtape(current);
  const maintenance = JOB_FLOW.find((step) => step.id === "MAINTENANCE");
  const preReparation = JOB_FLOW.find(
    (step) => step.id === "DIAGNOSTIQUE_TECHNIQUE",
  );
  // Sub-steps shown below the bar, for whichever parent is currently open.
  const subsParent = [maintenance, preReparation].find(
    (step) =>
      step?.children?.length &&
      (openId === step.id ||
        step.children.some((child) => child.id === openId)),
  );
  const subsVisible = Boolean(subsParent);

  function selectStep(step: JobStep) {
    setOpenId((prev) => (prev === step.id ? null : step.id));
  }

  async function save(etape: EtapeJobSav) {
    setSaving(true);
    try {
      const res = await fetch(`/api/sav/voiture-sav/${voiture.id}/etape-job`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etapeJob: etape }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Impossible d'enregistrer l'étape");
        return;
      }
      onEtapeChange(voiture.id, etape);
    } catch {
      toast.error("Impossible d'enregistrer l'étape");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-[0_12px_40px_-20px_rgba(15,23,42,0.25)] ring-1 ring-slate-200/80 sm:rounded-[28px] sm:shadow-[0_24px_50px_-32px_rgba(15,23,42,0.55)]">
      {/* ───── Header ───── */}
      <header className="px-4 pb-2 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-start justify-between gap-3">
          {coverPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverPhoto}
              alt={voiture.model}
              className="h-16 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 sm:h-20 sm:w-28"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 sm:text-[11px]">
              Progression du travail
            </p>
            <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
              {headline}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-400 sm:mt-1 sm:text-sm">
              {context ? `${context} · ` : ""}
              {voiture.model}
              {voiture.immatriculation ? ` · ${voiture.immatriculation}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end pt-2">
            <div className="flex items-baseline leading-none">
              <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                {closed ? TOTAL_MAIN : position}
              </span>
              <span className="text-xs text-slate-300 sm:text-sm"> / {TOTAL_MAIN}</span>
            </div>
            <span className="mt-1 text-[10px] font-medium text-slate-400 sm:text-xs">
              {closed ? "Complet" : "étapes"}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={TOTAL_MAIN}
          aria-valuenow={closed ? TOTAL_MAIN : position}
          aria-label="Avancement du travail"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-[width] duration-500 ease-out"
            style={{ width: `${reached}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400 sm:text-xs">
          {closed
            ? `Les ${TOTAL_MAIN} étapes sont validées.`
            : done === 0
              ? "Aucune étape validée pour le moment."
              : `${done} étape${done > 1 ? "s" : ""} validée${done > 1 ? "s" : ""} sur ${TOTAL_MAIN}`}
        </p>

        {/* Vehicle selector */}
        {voitures.length > 1 ? (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {voitures.map((item) => {
              const active = item.id === voiture.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setVoitureId(item.id);
                    const etape = normalizeEtapeJob(item.etapeJob);
                    setOpenId(etape === "CLOTURE" ? "FICHE_SORTIE" : etape);
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                  )}
                >
                  {item.model}
                  {item.immatriculation ? ` · ${item.immatriculation}` : ""}
                </button>
              );
            })}
          </div>
        ) : null}
      </header>

      {/* ───── Desktop horizontal step bar (md+) ───── */}
      <div className="hidden md:block">
        <div className="overflow-x-auto px-4 pb-2 pt-5">
          <ol className="flex min-w-full items-start px-2">
            {JOB_FLOW.map((step, index) => {
              const state = pointState(step.id);
              const selected =
                openId === step.id ||
                Boolean(step.children?.some((child) => child.id === openId));

              return (
                <li
                  key={step.id}
                  ref={state === "current" ? currentStepRef : undefined}
                  className="relative flex min-w-0 flex-1 flex-col items-center"
                >
                  {index > 0 ? (
                    <span
                      className={cn(
                        "absolute left-0 right-1/2 top-[18px] h-0.5",
                        state === "done" || state === "current"
                          ? "bg-emerald-500"
                          : "bg-slate-200",
                      )}
                    />
                  ) : null}
                  {index < JOB_FLOW.length - 1 ? (
                    <span
                      className={cn(
                        "absolute left-1/2 right-0 top-[18px] h-0.5",
                        state === "done" ? "bg-emerald-500" : "bg-slate-200",
                      )}
                    />
                  ) : null}

                  <button
                    type="button"
                    onClick={() => selectStep(step)}
                    aria-current={state === "current" ? "step" : undefined}
                    className={cn(
                      "relative z-10 flex w-full flex-col items-center gap-2 rounded-2xl px-1 py-1 text-center transition",
                      selected && "bg-emerald-50/70",
                    )}
                  >
                    <DesktopMarker state={state} index={index + 1} />
                    <span
                      className={cn(
                        "line-clamp-2 min-h-[2.5rem] max-w-[7rem] text-[11px] leading-tight",
                        state === "upcoming" && "text-slate-400",
                        state === "done" && "font-medium text-slate-600",
                        state === "current" && "font-bold text-slate-900",
                        selected && state !== "current" && "font-bold text-slate-900",
                      )}
                    >
                      {step.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="pointer-events-none absolute inset-y-4 right-0 w-10 bg-gradient-to-l from-white to-transparent" />
      </div>

      {/* ───── Mobile vertical step list ───── */}
      <div className="border-t border-slate-100 md:hidden">
        <div className="max-h-[280px] overflow-y-auto px-4 py-3">
          <div className="space-y-0">
            {JOB_FLOW.map((step, index) => {
              const state = pointState(step.id);
              const selected =
                openId === step.id ||
                Boolean(step.children?.some((child) => child.id === openId));
              const isLast = index === JOB_FLOW.length - 1;

              return (
                <div key={step.id} className="relative">
                  {/* Vertical connector line */}
                  {!isLast ? (
                    <span
                      className={cn(
                        "absolute left-4 top-8 h-full w-0.5",
                        state === "done" ? "bg-emerald-400" : "bg-slate-100",
                      )}
                    />
                  ) : null}
                  <button
                    ref={state === "current" ? currentMobileRef : undefined}
                    type="button"
                    onClick={() => selectStep(step)}
                    className={cn(
                      "relative z-10 flex w-full items-center gap-3 rounded-xl px-1 py-2 text-left transition",
                      selected && "bg-emerald-50/70",
                    )}
                  >
                    <MobileMarker state={state} index={index + 1} />
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-sm font-semibold",
                          state === "upcoming" ? "text-slate-400" : "text-slate-900",
                          selected && "text-slate-900",
                        )}
                      >
                        {step.label}
                      </p>
                      <p className={cn("text-[11px] font-medium", statusColor(state))}>
                        {statusLabel(state)}
                      </p>
                    </div>
                    {selected ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 -rotate-90 text-slate-300" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ───── Sub-steps of the open parent (pré-réparation, maintenance) ───── */}
      {subsVisible && subsParent?.children ? (
        <div className="mx-3 mb-2 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-50 p-2 sm:mx-6 sm:grid-cols-4 sm:gap-2">
          {subsParent.children.map((child, index) => {
            const state = pointState(child.id);
            const selected = openId === child.id;
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => setOpenId((prev) => (prev === child.id ? null : child.id))}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "rounded-xl px-2.5 py-2 text-left transition sm:px-3 sm:py-2.5",
                  selected && "bg-white shadow-sm ring-1 ring-emerald-200",
                  !selected && "hover:bg-white",
                  state === "upcoming" && "text-slate-400",
                )}
              >
                <span
                  className={cn(
                    "text-[9px] font-bold uppercase tracking-[0.14em] sm:text-[10px]",
                    state === "current" ? "text-emerald-600" : "text-slate-400",
                  )}
                >
                  {index + 1} · {statusLabel(state)}
                </span>
                <span
                  className={cn(
                    "mt-0.5 block text-xs font-semibold sm:text-sm",
                    state === "upcoming" ? "text-slate-400" : "text-slate-900",
                  )}
                >
                  {child.label}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* ───── Step content area ───── */}
      {openId ? (
        <div className="border-t border-slate-100 px-3 py-4 sm:px-6 sm:py-5">
          {openId === "FICHE_RECEPTION" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <FicheReceptionForm
                  initialData={{
                    clientSAVId: client?.id,
                    voitureSAVId: voiture.id,
                    nomPrenom: client ? `${client.prenom} ${client.nom}` : "",
                    telephone: client?.contact ?? "",
                    email: client?.email ?? "",
                    adresse: client?.localisation ?? "",
                    societe: client?.entreprise ?? "",
                    marque: "KPANDJI",
                    modele: voiture.model,
                    immatriculation: voiture.immatriculation ?? "",
                    vinChassis: voiture.chassisNumber ?? "",
                    couleur: voiture.couleur ?? "",
                  }}
                  onSaved={() => void save("CONTROLE_VERIFICATION")}
                />
              </div>
            </div>
          ) : openId === "CONTROLE_VERIFICATION" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <ControleVerificationPanel voitureSAVId={voiture.id} />
              </div>
            </div>
          ) : openId === "EQUIPE_EN_CHARGE" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <EquipeEnChargePanel voitureSAVId={voiture.id} />
              </div>
            </div>
          ) : openId === "DIAGNOSTIQUE_TECHNIQUE" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <PreReparationPanel voitureSAVId={voiture.id} />
              </div>
            </div>
          ) : openId === "DEMANDE_PIECE_DIAG" ? (
            <DemandePiecePanel
              voitureSAVId={voiture.id}
              onEtapeJob={(etape) => {
                if (isEtapeJobSav(etape)) onEtapeChange(voiture.id, etape);
              }}
              stepHeader={
                <StepWorkspace
                  etapeId={openId}
                  current={current}
                  saving={saving}
                  onReopen={(etape) => void save(etape)}
                />
              }
            />
          ) : openId === "VALIDATION_DEMANDE_PIECE" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <ValidationDemandePanel voitureSAVId={voiture.id} />
              </div>
            </div>
          ) : openId === "ORDRE_MAINTENANCE" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <ValidationOrPanel voitureSAVId={voiture.id} title="Ordre de maintenance" />
              </div>
            </div>
          ) : openId === "VALIDATION_OR" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
                orValidee={orValidee}
              />
              {orValidee ? (
                <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
                  OR déjà Validé
                </p>
              ) : null}
              <section className="mt-4 space-y-3 rounded-2xl bg-emerald-50 px-4 py-4 ring-1 ring-emerald-100">
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-emerald-800">Pièces validées</h2>
                <ValidationDemandePanel voitureSAVId={voiture.id} />
              </section>
              <div className="mt-4">
                <ValidationOrPanel
                  voitureSAVId={voiture.id}
                  title="Validation OR"
                  detailed={false}
                  filledOnly
                />
              </div>
            </div>
          ) : openId === "DEMANDE_PIECE" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <DemandePiecePanel voitureSAVId={voiture.id} savedOnly />
              </div>
            </div>
          ) : openId === "PROFORMA" ? (
            <div>
              <StepWorkspace
                etapeId={openId}
                current={current}
                saving={saving}
                onReopen={(etape) => void save(etape)}
              />
              <div className="mt-4">
                <ProformaFacturePanel voitureSAVId={voiture.id} />
              </div>
            </div>
          ) : openId === "DIAGNOSTIQUE_ARRIVEE" ? (
            <div>
              {/* Travaux demandés from fiche de réception */}
              <div className="mt-4">
                <TravauxPreview voitureSAVId={voiture.id} />
              </div>

              {/* Generated diagnostic form (auto-visible) */}
              {showDiagForm ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-700 text-white shadow-sm">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-700">
                        Aperçu
                      </p>
                      <h3 className="text-sm font-bold text-slate-800">
                        Formulaire de diagnostic généré
                      </h3>
                    </div>
                  </div>
                  <DiagnosticArriveeForm
                    key={`diag-form-${voiture.id}`}
                    voitureSAVId={voiture.id}
                    autoLoad
                    voiture={{
                      model: voiture.model,
                      immatriculation: voiture.immatriculation,
                      chassisNumber: voiture.chassisNumber,
                      couleur: voiture.couleur,
                    }}
                    client={client ? {
                      nom: client.nom,
                      prenom: client.prenom,
                      contact: client.contact,
                    } : null}
                    onGenerated={() => {
                      if (current === "DIAGNOSTIQUE_ARRIVEE") {
                        void save("DIAGNOSTIQUE_TECHNIQUE");
                      }
                    }}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <StepWorkspace
              etapeId={openId}
              current={current}
              saving={saving}
              onReopen={(etape) => void save(etape)}
            />
          )}
        </div>
      ) : null}
    </section>
  );
}
