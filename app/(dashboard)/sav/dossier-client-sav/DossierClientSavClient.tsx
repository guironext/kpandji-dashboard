"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DossierJaune } from "./DossierJaune";
import {
  Building2,
  Car,
  Cog,
  Droplets,
  FolderPlus,
  Fuel,
  Gauge,
  Leaf,
  Loader2,
  Mail,
  MapPin,
  Palette,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
  Zap,
} from "lucide-react";

type Motorisation = "ELECTRIQUE" | "ESSENCE" | "DIESEL" | "HYBRIDE";
type Transmission = "AUTOMATIQUE" | "MANUEL";

interface VoitureDossier {
  id: string;
  model: string;
  motorisation: Motorisation;
  transmission: Transmission;
  couleur: string;
  nbr_portes: string;
  immatriculation: string | null;
  chassisNumber: string | null;
  createdAt: string;
}

interface DossierClient {
  id: string;
  numeroDossier: string;
  nom: string;
  prenom: string;
  email?: string | null;
  contact: string;
  entreprise?: string | null;
  localisation?: string | null;
  secteur_activite?: string | null;
  createdAt: string;
  VoitureSAV: VoitureDossier[];
}

const emptyForm = {
  nom: "",
  prenom: "",
  contact: "",
  email: "",
  entreprise: "",
  localisation: "",
  secteur_activite: "",
  chassisNumber: "",
  immatriculation: "",
  model: "",
  motorisation: "" as "" | Motorisation,
  transmission: "" as "" | Transmission,
  couleur: "",
  nbr_portes: "",
};

const MOTORISATIONS: {
  value: Motorisation;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "ELECTRIQUE", label: "Électrique", icon: Zap },
  { value: "ESSENCE", label: "Essence", icon: Fuel },
  { value: "DIESEL", label: "Diesel", icon: Droplets },
  { value: "HYBRIDE", label: "Hybride", icon: Leaf },
];

const TRANSMISSIONS: {
  value: Transmission;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "AUTOMATIQUE", label: "Automatique", icon: Cog },
  { value: "MANUEL", label: "Manuel", icon: Gauge },
];

const DOOR_OPTIONS = ["2", "3", "4", "5"];

const fieldClass =
  "h-11 rounded-xl border-slate-200/90 bg-white shadow-sm focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20";

const REQUIRED_FIELDS: (keyof typeof emptyForm)[] = [
  "nom",
  "prenom",
  "contact",
  "chassisNumber",
  "immatriculation",
  "model",
  "motorisation",
  "transmission",
  "couleur",
  "nbr_portes",
];

function initials(prenom?: string | null, nom?: string | null) {
  const value = `${prenom?.[0] || ""}${nom?.[0] || ""}`.toUpperCase();
  return value || "SA";
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ChoiceChip({
  selected,
  onClick,
  icon: Icon,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold transition",
        selected
          ? "border-emerald-700 bg-emerald-700 text-white shadow-md shadow-emerald-900/15"
          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
      )}
    >
      {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" /> : null}
      {label}
    </button>
  );
}

function Field({
  id,
  label,
  required,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-slate-600">
        {label}
        {required ? <span className="ml-0.5 text-emerald-700">*</span> : null}
      </Label>
      {children}
    </div>
  );
}

function Plate({ value, muted = false }: { value: string; muted?: boolean }) {
  return (
    <div className="flex h-11 min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex w-8 shrink-0 flex-col items-center justify-center bg-emerald-800 text-[9px] font-bold leading-none tracking-wide text-white">
        <span>CI</span>
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center justify-center px-2 font-mono text-sm font-semibold uppercase tracking-[0.18em]",
          muted ? "text-slate-300" : "text-slate-900"
        )}
      >
        <span className="truncate">{value}</span>
      </div>
    </div>
  );
}

function SectionLabel({
  step,
  icon: Icon,
  title,
  hint,
}: {
  step: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
          {step}
        </p>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
      </div>
      <p className="ml-auto hidden text-xs text-slate-400 sm:block">{hint}</p>
    </div>
  );
}

export default function DossierClientSavClient() {
  const [dossiers, setDossiers] = useState<DossierClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<DossierClient | null>(null);
  const [deleting, setDeleting] = useState(false);

  // New dossier from existing state
  const [creatingFrom, setCreatingFrom] = useState<DossierClient | null>(null);

  const loadDossiers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sav/dossier-client-sav");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Impossible de charger les dossiers");
      }
      setDossiers(json.data ?? []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Impossible de charger les dossiers"
      );
      setDossiers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDossiers();
  }, [loadDossiers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dossiers;
    return dossiers.filter((dossier) => {
      const clientBits = [
        dossier.numeroDossier,
        dossier.nom,
        dossier.prenom,
        dossier.contact,
        dossier.email,
        dossier.entreprise,
        dossier.localisation,
        dossier.secteur_activite,
      ];
      const carBits = dossier.VoitureSAV.flatMap((v) => [
        v.model,
        v.immatriculation,
        v.chassisNumber,
        v.couleur,
      ]);
      return [...clientBits, ...carBits].some((value) =>
        value?.toLowerCase().includes(q)
      );
    });
  }, [dossiers, query]);

  const stats = useMemo(() => {
    const voitures = dossiers.reduce((sum, dossier) => sum + dossier.VoitureSAV.length, 0);
    const organisations = new Set(
      dossiers.map((dossier) => dossier.entreprise?.trim()).filter(Boolean)
    ).size;
    return { dossiers: dossiers.length, voitures, organisations };
  }, [dossiers]);

  const filledRequired = REQUIRED_FIELDS.filter((key) => String(form[key]).trim()).length;
  const progress = Math.round((filledRequired / REQUIRED_FIELDS.length) * 100);
  const previewName =
    [form.prenom, form.nom].filter((part) => part.trim()).join(" ") || "Nouveau client";
  const previewPlate = form.immatriculation.trim() || "MATRICULE";

  function update<K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function closeModal() {
    if (submitting) return;
    setOpen(false);
    setForm(emptyForm);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (filledRequired < REQUIRED_FIELDS.length) {
      toast.error("Renseignez tous les champs obligatoires du client et de la voiture");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/sav/dossier-client-sav", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: {
            nom: form.nom,
            prenom: form.prenom,
            contact: form.contact,
            email: form.email,
            entreprise: form.entreprise,
            localisation: form.localisation,
            secteur_activite: form.secteur_activite,
          },
          voiture: {
            chassisNumber: form.chassisNumber,
            immatriculation: form.immatriculation,
            model: form.model,
            motorisation: form.motorisation,
            transmission: form.transmission,
            couleur: form.couleur,
            nbr_portes: form.nbr_portes,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erreur lors de l'enregistrement");
      }
      toast.success(
        json.data?.numeroDossier
          ? `Dossier n° ${json.data.numeroDossier} enregistré`
          : "Dossier client SAV enregistré"
      );
      setOpen(false);
      setForm(emptyForm);
      await loadDossiers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de l'enregistrement"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/sav/dossier-client-sav/${deleteTarget.id}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erreur lors de la suppression");
      }
      toast.success(
        `Dossier ${deleteTarget.numeroDossier} supprimé`
      );
      setDeleteTarget(null);
      await loadDossiers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la suppression"
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateFromExisting(dossier: DossierClient) {
    setCreatingFrom(dossier);
    try {
      const res = await fetch(`/api/sav/dossier-client-sav/${dossier.id}`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(
          json.error || "Erreur lors de la création du nouveau dossier"
        );
      }
      toast.success(
        json.data?.numeroDossier
          ? `Nouveau dossier n° ${json.data.numeroDossier} créé pour ${dossier.prenom} ${dossier.nom}`
          : "Nouveau dossier créé"
      );
      await loadDossiers();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la création du nouveau dossier"
      );
    } finally {
      setCreatingFrom(null);
    }
  }

  return (
    <div className="min-h-full bg-[#eef3f1] pb-12">
      <div className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[28px] border border-emerald-900/40 bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 px-5 py-7 shadow-[0_28px_60px_-24px_rgba(6,78,59,0.55)] sm:px-8 sm:py-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
            }}
          />
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-teal-400/15 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-100/90">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                Service après-vente
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Dossier Client SAV
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                Un dossier relie le client et la voiture qui entre à l&apos;atelier. Tout se crée en une seule fois.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setOpen(true)}
              className="h-12 shrink-0 rounded-2xl border-0 bg-gradient-to-r from-emerald-300 to-teal-400 px-5 text-base font-semibold text-emerald-950 shadow-lg shadow-emerald-950/40 hover:from-emerald-200 hover:to-teal-300"
            >
              <Plus className="mr-2 h-5 w-5" />
              Créer Dossier
            </Button>
          </div>

          <div className="relative mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Dossiers", value: stats.dossiers, icon: FolderPlus },
              { label: "Véhicules", value: stats.voitures, icon: Car },
              { label: "Organisations", value: stats.organisations, icon: Building2 },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-200">
                  <stat.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                    {loading ? "—" : stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="relative z-10 mb-5 mt-5">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-lg shadow-slate-900/5 ring-1 ring-slate-200/80">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Numéro, client, organisation, matricule ou châssis"
                aria-label="Rechercher un dossier"
                className="h-11 border-0 bg-transparent pl-10 pr-10 shadow-none focus-visible:ring-0"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Effacer la recherche"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <span className="hidden shrink-0 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold tabular-nums text-slate-500 sm:inline-flex">
              {loading ? "…" : `${filtered.length} affiché${filtered.length > 1 ? "s" : ""}`}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-56 animate-pulse rounded-[28px] bg-white ring-1 ring-slate-200/70"
              />
            ))}
          </div>
        ) : dossiers.length === 0 ? (
          <div className="rounded-[28px] bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-200/80">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-950 text-emerald-200">
              <FolderPlus className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Aucun dossier pour le moment</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Le premier dossier enregistre le client et la voiture qui entre au service après-vente.
            </p>
            <Button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-6 h-11 rounded-xl bg-emerald-800 hover:bg-emerald-900"
            >
              <Plus className="mr-2 h-4 w-4" />
              Créer Dossier
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[28px] bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-200/80">
            <h2 className="text-lg font-semibold text-slate-900">Aucun résultat</h2>
            <p className="mt-2 text-sm text-slate-500">
              Aucun dossier ne correspond à « {query} ».
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((dossier) => (
              <div
                key={dossier.id}
                className="group relative rounded-2xl focus-within:outline-none"
              >
                {/* Action buttons overlay */}
                <div className="absolute right-2 top-2 z-20 flex gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCreateFromExisting(dossier);
                    }}
                    disabled={creatingFrom?.id === dossier.id}
                    title="Créer un nouveau dossier pour ce client et cette voiture"
                    aria-label="Créer un nouveau dossier"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {creatingFrom?.id === dossier.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDeleteTarget(dossier);
                    }}
                    title="Supprimer ce dossier"
                    aria-label="Supprimer le dossier"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white shadow-md transition hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <Link
                  href={`/sav/dossier-client-sav/${dossier.id}`}
                  aria-label={`Ouvrir le dossier ${dossier.numeroDossier}`}
                  className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
                >
                <DossierJaune
                  numero={dossier.numeroDossier}
                  className="transition duration-200 group-hover:-translate-y-1"
                >
                  <div className="rounded-xl bg-[#fffaf0]/95 p-4 text-slate-800 shadow-sm ring-1 ring-amber-900/10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold tracking-tight text-slate-950">
                          {dossier.prenom} {dossier.nom}
                        </h2>
                        <p className="mt-0.5 truncate text-xs text-amber-950/70">
                          {dossier.entreprise || dossier.secteur_activite || "Client particulier"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-950">
                        {formatDate(dossier.createdAt)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-amber-950">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 ring-1 ring-amber-200">
                        <Phone className="h-3 w-3" />
                        {dossier.contact}
                      </span>
                      {dossier.localisation ? (
                        <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-2 py-1 ring-1 ring-amber-200">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{dossier.localisation}</span>
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 space-y-2">
                      {dossier.VoitureSAV.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucune voiture rattachée</p>
                      ) : (
                        dossier.VoitureSAV.map((voiture) => (
                          <div
                            key={voiture.id}
                            className="rounded-lg bg-slate-950 px-3 py-2.5 text-white"
                          >
                            <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                              <Car className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                              {voiture.model}
                            </p>
                            <p className="mt-1 truncate font-mono text-[11px] uppercase tracking-wider text-slate-400">
                              {voiture.immatriculation || "—"} · {voiture.chassisNumber || "—"}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </DossierJaune>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) closeModal();
          else setOpen(true);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[min(94dvh,900px)] w-[calc(100%-1rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-[28px] border-0 bg-[#f6f8f7] p-0 shadow-2xl sm:max-w-5xl"
        >
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 px-5 py-5 text-white sm:px-6">
            <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  Nouveau dossier
                </p>
                <DialogTitle className="mt-1 text-2xl font-semibold tracking-tight text-white">
                  Créer un dossier client
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-slate-300">
                  Le client et la voiture sont enregistrés ensemble.
                </DialogDescription>
              </div>
              <DialogClose className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20">
                <X className="h-4 w-4" />
                <span className="sr-only">Fermer</span>
              </DialogClose>
            </div>

            <div className="relative mt-5 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-bold">
                  {initials(form.prenom, form.nom)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{previewName}</p>
                  <p className="truncate text-xs text-slate-300">
                    {form.model.trim() || "Modèle à renseigner"}
                    {form.couleur.trim() ? ` · ${form.couleur.trim()}` : ""}
                  </p>
                </div>
              </div>
              <div className="sm:w-48">
                <Plate value={previewPlate} muted={!form.immatriculation.trim()} />
              </div>
            </div>

            <div className="relative mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>Champs obligatoires</span>
                <span className="tabular-nums">
                  {filledRequired}/{REQUIRED_FIELDS.length}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="space-y-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 sm:p-5">
                  <SectionLabel
                    step="01"
                    icon={User}
                    title="Client"
                    hint="Identité et contact"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field id="dossier-nom" label="Nom" required>
                      <Input
                        id="dossier-nom"
                        value={form.nom}
                        onChange={(e) => update("nom", e.target.value)}
                        placeholder="Kouassi"
                        className={fieldClass}
                        required
                      />
                    </Field>
                    <Field id="dossier-prenom" label="Prénoms" required>
                      <Input
                        id="dossier-prenom"
                        value={form.prenom}
                        onChange={(e) => update("prenom", e.target.value)}
                        placeholder="Jean Paul"
                        className={fieldClass}
                        required
                      />
                    </Field>
                  </div>
                  <Field id="dossier-contact" label="Contact" required>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="dossier-contact"
                        value={form.contact}
                        onChange={(e) => update("contact", e.target.value)}
                        placeholder="+225 07 00 00 00 00"
                        className={cn(fieldClass, "pl-10")}
                        required
                      />
                    </div>
                  </Field>
                  <Field id="dossier-email" label="Email">
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="dossier-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => update("email", e.target.value)}
                        placeholder="client@entreprise.com"
                        className={cn(fieldClass, "pl-10")}
                      />
                    </div>
                  </Field>
                  <Field id="dossier-entreprise" label="Entreprise / organisation">
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="dossier-entreprise"
                        value={form.entreprise}
                        onChange={(e) => update("entreprise", e.target.value)}
                        placeholder="Nom de l'organisation"
                        className={cn(fieldClass, "pl-10")}
                      />
                    </div>
                  </Field>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field id="dossier-localisation" label="Localisation">
                      <Input
                        id="dossier-localisation"
                        value={form.localisation}
                        onChange={(e) => update("localisation", e.target.value)}
                        placeholder="Abidjan, Cocody"
                        className={fieldClass}
                      />
                    </Field>
                    <Field id="dossier-secteur" label="Secteur d'activité">
                      <Input
                        id="dossier-secteur"
                        value={form.secteur_activite}
                        onChange={(e) => update("secteur_activite", e.target.value)}
                        placeholder="Transport, BTP..."
                        className={fieldClass}
                      />
                    </Field>
                  </div>
                </section>

                <section className="space-y-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 sm:p-5">
                  <SectionLabel step="02" icon={Car} title="Voiture" hint="Identification atelier" />
                  <Field id="dossier-chassis" label="Numéro de châssis" required>
                    <Input
                      id="dossier-chassis"
                      value={form.chassisNumber}
                      onChange={(e) => update("chassisNumber", e.target.value.toUpperCase())}
                      placeholder="VF3XXXXXXXXXXXXXX"
                      className={cn(fieldClass, "font-mono uppercase tracking-wide")}
                      autoComplete="off"
                      required
                    />
                  </Field>
                  <Field id="dossier-matricule" label="Matricule" required>
                    <Input
                      id="dossier-matricule"
                      value={form.immatriculation}
                      onChange={(e) => update("immatriculation", e.target.value.toUpperCase())}
                      placeholder="AB-123-CD"
                      className={cn(fieldClass, "font-mono uppercase tracking-[0.14em]")}
                      required
                    />
                  </Field>
                  <Field id="dossier-modele" label="Modèle" required>
                    <Input
                      id="dossier-modele"
                      value={form.model}
                      onChange={(e) => update("model", e.target.value)}
                      placeholder="Kpandji Urban"
                      className={fieldClass}
                      required
                    />
                  </Field>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-medium text-slate-600">
                      Motorisation <span className="text-emerald-700">*</span>
                    </Label>
                    <div className="grid grid-cols-2 gap-2">
                      {MOTORISATIONS.map((item) => (
                        <ChoiceChip
                          key={item.value}
                          selected={form.motorisation === item.value}
                          onClick={() => update("motorisation", item.value)}
                          icon={item.icon}
                          label={item.label}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-medium text-slate-600">
                      Transmission <span className="text-emerald-700">*</span>
                    </Label>
                    <div className="grid grid-cols-2 gap-2">
                      {TRANSMISSIONS.map((item) => (
                        <ChoiceChip
                          key={item.value}
                          selected={form.transmission === item.value}
                          onClick={() => update("transmission", item.value)}
                          icon={item.icon}
                          label={item.label}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
                    <Field id="dossier-couleur" label="Couleur" required>
                      <div className="relative">
                        <Palette className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="dossier-couleur"
                          value={form.couleur}
                          onChange={(e) => update("couleur", e.target.value)}
                          placeholder="Blanc"
                          className={cn(fieldClass, "pl-10")}
                          required
                        />
                      </div>
                    </Field>
                    <div className="space-y-1.5">
                      <Label className="text-[13px] font-medium text-slate-600">
                        Portes <span className="text-emerald-700">*</span>
                      </Label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {DOOR_OPTIONS.map((count) => (
                          <ChoiceChip
                            key={count}
                            selected={form.nbr_portes === count}
                            onClick={() => update("nbr_portes", count)}
                            label={count}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-slate-400">
                Les champs marqués <span className="text-emerald-700">*</span> sont obligatoires.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeModal}
                  disabled={submitting}
                  className="h-11 flex-1 rounded-xl sm:flex-none"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-11 flex-1 rounded-xl bg-emerald-800 px-5 hover:bg-emerald-900 sm:flex-none"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    "Enregistrer le dossier"
                  )}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-2xl">
          <div className="bg-red-600 px-5 py-4 text-white">
            <DialogTitle className="text-lg font-semibold">
              Supprimer le dossier
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-red-100">
              Cette action est irréversible.
            </DialogDescription>
          </div>
          <div className="space-y-4 px-5 py-5">
            <div className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
              <p className="text-sm text-red-900">
                Vous êtes sur le point de supprimer le dossier{" "}
                <span className="font-semibold">
                  {deleteTarget?.numeroDossier}
                </span>{" "}
                de{" "}
                <span className="font-semibold">
                  {deleteTarget?.prenom} {deleteTarget?.nom}
                </span>
                .
              </p>
              <p className="mt-2 text-xs text-red-700">
                Le client, la voiture et toutes les données rattachées seront
                définitivement supprimés.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="h-10 rounded-xl"
              >
                Annuler
              </Button>
              <Button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="h-10 rounded-xl bg-red-600 px-5 hover:bg-red-700"
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Supprimer
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
