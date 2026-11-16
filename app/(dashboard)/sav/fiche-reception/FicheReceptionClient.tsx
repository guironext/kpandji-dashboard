"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Car,
  ClipboardPlus,
  Loader2,
  Search,
  User,
} from "lucide-react";

type Motorisation = "ELECTRIQUE" | "ESSENCE" | "DIESEL" | "HYBRIDE";
type Carburant = Motorisation;
type Niveau = "1/4" | "1/2" | "3/4" | "PLEIN";
type Motif = "ENTRETIEN" | "REVISION" | "DIAGNOSTIC" | "REPARATION" | "AUTRE";
type StatutTravail = "A_FAIRE" | "EN_COURS" | "TERMINE";
type StatutDevis = "ACCEPTE" | "REFUSE" | "EN_ATTENTE";
type EtatPoint = "" | "OK" | "ANOM" | "NA";

const POINTS = [
  { key: "carrosserie", label: "Carrosserie" },
  { key: "pareBrise", label: "Pare-brise" },
  { key: "pneus", label: "Pneus" },
  { key: "jantes", label: "Jantes" },
  { key: "eclairage", label: "Éclairage" },
  { key: "batterie", label: "Batterie" },
  { key: "climatisation", label: "Climatisation" },
  { key: "essuieGlaces", label: "Essuie-glaces" },
  { key: "freins", label: "Freins" },
  { key: "direction", label: "Direction" },
  { key: "suspension", label: "Suspension" },
  { key: "interieur", label: "Intérieur" },
] as const;

const ACCESSOIRES = [
  { key: "clePrincipale", label: "Clé principale" },
  { key: "doubleCle", label: "Double de clé" },
  { key: "carteGrise", label: "Carte grise" },
  { key: "assurance", label: "Assurance" },
  { key: "cric", label: "Cric" },
  { key: "roueSecours", label: "Roue de secours" },
  { key: "extincteur", label: "Extincteur" },
  { key: "trousse", label: "Trousse de secours" },
  { key: "triangle", label: "Triangle" },
  { key: "gilet", label: "Gilet" },
  { key: "manuel", label: "Manuel utilisateur" },
] as const;

const MOTIFS: { value: Motif; label: string }[] = [
  { value: "ENTRETIEN", label: "Entretien périodique" },
  { value: "REVISION", label: "Révision" },
  { value: "DIAGNOSTIC", label: "Diagnostic" },
  { value: "REPARATION", label: "Réparation" },
  { value: "AUTRE", label: "Autre" },
];

const CARBURANTS: { value: Carburant; label: string }[] = [
  { value: "ESSENCE", label: "Essence" },
  { value: "DIESEL", label: "Diesel" },
  { value: "HYBRIDE", label: "Hybride" },
  { value: "ELECTRIQUE", label: "Électrique" },
];

const NIVEAUX: { value: Niveau; label: string }[] = [
  { value: "1/4", label: "1/4" },
  { value: "1/2", label: "1/2" },
  { value: "3/4", label: "3/4" },
  { value: "PLEIN", label: "Plein" },
];

const STATUTS_TRAVAIL: { value: StatutTravail; label: string }[] = [
  { value: "A_FAIRE", label: "À faire" },
  { value: "EN_COURS", label: "En cours" },
  { value: "TERMINE", label: "Terminé" },
];

type PointKey = (typeof POINTS)[number]["key"];
type AccessoireKey = (typeof ACCESSOIRES)[number]["key"];

interface VoitureDossier {
  id: string;
  model: string;
  motorisation: Motorisation;
  couleur: string;
  immatriculation: string | null;
  chassisNumber: string | null;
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
  VoitureSAV: VoitureDossier[];
}

interface FicheListItem {
  id: string;
  numero: string;
  date: string;
  heure: string | null;
  nomPrenom: string | null;
  telephone: string | null;
  modele: string | null;
  immatriculation: string | null;
  total: number | null;
  ClientSAV: {
    numeroDossier: string;
    nom: string;
    prenom: string;
  } | null;
  VoitureSAV: {
    model: string;
    immatriculation: string | null;
  } | null;
}

type PointState = { etat: EtatPoint; observation: string };
type Travail = { demande: string; observation: string; statut: "" | StatutTravail };
type Piece = { designation: string; quantite: string };

type FormState = {
  date: string;
  heure: string;
  receptionnaire: string;
  nomPrenom: string;
  telephone: string;
  email: string;
  adresse: string;
  societe: string;
  marque: string;
  modele: string;
  versionAnnee: string;
  immatriculation: string;
  vinChassis: string;
  couleur: string;
  kilometrage: string;
  carburant: "" | Carburant;
  niveauCarburant: "" | Niveau;
  motifs: Motif[];
  motifAutre: string;
  symptomes: string;
  controles: Record<PointKey, PointState>;
  accessoires: AccessoireKey[];
  autresAccessoires: string;
  travaux: Travail[];
  diagnosticTechnicien: string;
  pieces: Piece[];
  mainOeuvre: string;
  montantPieces: string;
  divers: string;
  statutDevis: "" | StatutDevis;
  dateDebut: string;
  dateLivraison: string;
  heureLivraison: string;
  nomReceptionnaire: string;
  fonctionReceptionnaire: string;
  nomClientValidation: string;
};

const fieldClass =
  "h-10 rounded-lg border-slate-200 bg-white shadow-sm focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function emptyControles(): Record<PointKey, PointState> {
  return Object.fromEntries(
    POINTS.map((point) => [point.key, { etat: "", observation: "" }])
  ) as Record<PointKey, PointState>;
}

function emptyForm(): FormState {
  return {
    date: today(),
    heure: nowTime(),
    receptionnaire: "",
    nomPrenom: "",
    telephone: "",
    email: "",
    adresse: "",
    societe: "",
    marque: "",
    modele: "",
    versionAnnee: "",
    immatriculation: "",
    vinChassis: "",
    couleur: "",
    kilometrage: "",
    carburant: "",
    niveauCarburant: "",
    motifs: [],
    motifAutre: "",
    symptomes: "",
    controles: emptyControles(),
    accessoires: [],
    autresAccessoires: "",
    travaux: Array.from({ length: 5 }, () => ({
      demande: "",
      observation: "",
      statut: "",
    })),
    diagnosticTechnicien: "",
    pieces: Array.from({ length: 3 }, () => ({ designation: "", quantite: "" })),
    mainOeuvre: "",
    montantPieces: "",
    divers: "",
    statutDevis: "",
    dateDebut: "",
    dateLivraison: "",
    heureLivraison: "",
    nomReceptionnaire: "",
    fonctionReceptionnaire: "",
    nomClientValidation: "",
  };
}

function money(value: string) {
  const amount = Number(value.replace(/\s/g, ""));
  if (!value.trim() || !Number.isFinite(amount)) return 0;
  return Math.max(0, Math.round(amount));
}

function formatFcfa(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${new Intl.NumberFormat("fr-FR").format(value)} FCFA`;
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

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-[12px] font-medium text-slate-600">{label}</Label>
      {children}
    </div>
  );
}

function Section({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
          {step}
        </p>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2 text-left text-[13px] font-medium transition",
        selected
          ? "border-emerald-700 bg-emerald-700 text-white"
          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
      )}
    >
      {children}
    </button>
  );
}

export default function FicheReceptionClient() {
  const [fiches, setFiches] = useState<FicheListItem[]>([]);
  const [dossiers, setDossiers] = useState<DossierClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"select" | "form">("select");
  const [query, setQuery] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [voitureId, setVoitureId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fichesRes, dossiersRes] = await Promise.all([
        fetch("/api/sav/fiche-reception"),
        fetch("/api/sav/dossier-client-sav"),
      ]);
      const fichesJson = await fichesRes.json();
      const dossiersJson = await dossiersRes.json();
      if (!fichesRes.ok || !fichesJson.success) {
        throw new Error(fichesJson.error || "Impossible de charger les fiches");
      }
      if (!dossiersRes.ok || !dossiersJson.success) {
        throw new Error(dossiersJson.error || "Impossible de charger les dossiers");
      }
      setFiches(fichesJson.data ?? []);
      setDossiers(dossiersJson.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dossiers;
    return dossiers.filter((dossier) =>
      [
        dossier.numeroDossier,
        dossier.nom,
        dossier.prenom,
        dossier.contact,
        dossier.email,
        dossier.entreprise,
      ].some((value) => value?.toLowerCase().includes(q))
    );
  }, [dossiers, query]);

  const voitures = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dossiers.flatMap((dossier) =>
      dossier.VoitureSAV.filter((voiture) => {
        if (clientId && dossier.id !== clientId) return false;
        if (!q) return true;
        return [voiture.model, voiture.immatriculation, voiture.chassisNumber, voiture.couleur]
          .some((value) => value?.toLowerCase().includes(q));
      }).map((voiture) => ({ ...voiture, clientId: dossier.id, clientLabel: `${dossier.prenom} ${dossier.nom}` }))
    );
  }, [dossiers, clientId, query]);

  const selectedClient = dossiers.find((dossier) => dossier.id === clientId) ?? null;
  const selectedVoiture =
    dossiers
      .flatMap((dossier) => dossier.VoitureSAV.map((voiture) => ({ ...voiture, clientId: dossier.id })))
      .find((voiture) => voiture.id === voitureId) ?? null;

  const total =
    money(form.mainOeuvre) + money(form.montantPieces) + money(form.divers);
  const hasMontant = [form.mainOeuvre, form.montantPieces, form.divers].some((value) => value.trim());

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openModal() {
    setStep("select");
    setQuery("");
    setClientId(null);
    setVoitureId(null);
    setForm(emptyForm());
    setOpen(true);
  }

  function chooseClient(id: string) {
    setClientId((current) => {
      const next = current === id ? null : id;
      if (!next) setVoitureId(null);
      else if (selectedVoiture && selectedVoiture.clientId !== next) setVoitureId(null);
      return next;
    });
  }

  function chooseVoiture(id: string, ownerId: string) {
    if (voitureId === id) {
      setVoitureId(null);
      return;
    }
    setVoitureId(id);
    setClientId(ownerId);
  }

  function continueToForm() {
    if (!clientId && !voitureId) {
      toast.error("Sélectionnez un client ou une voiture");
      return;
    }
    const client = dossiers.find((dossier) => dossier.id === clientId);
    const voiture = client?.VoitureSAV.find((item) => item.id === voitureId);
    setForm((current) => ({
      ...current,
      nomPrenom: client ? `${client.prenom} ${client.nom}`.trim() : current.nomPrenom,
      telephone: client?.contact ?? current.telephone,
      email: client?.email ?? "",
      adresse: client?.localisation ?? "",
      societe: client?.entreprise ?? "",
      nomClientValidation: client ? `${client.prenom} ${client.nom}`.trim() : "",
      marque: voiture ? "KPANDJI" : current.marque,
      modele: voiture?.model ?? "",
      immatriculation: voiture?.immatriculation ?? "",
      vinChassis: voiture?.chassisNumber ?? "",
      couleur: voiture?.couleur ?? "",
      carburant: voiture?.motorisation ?? "",
    }));
    setStep("form");
  }

  function toggleMotif(motif: Motif) {
    setForm((current) => ({
      ...current,
      motifs: current.motifs.includes(motif)
        ? current.motifs.filter((item) => item !== motif)
        : [...current.motifs, motif],
    }));
  }

  function toggleAccessoire(key: AccessoireKey) {
    setForm((current) => ({
      ...current,
      accessoires: current.accessoires.includes(key)
        ? current.accessoires.filter((item) => item !== key)
        : [...current.accessoires, key],
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/sav/fiche-reception", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          clientSAVId: clientId,
          voitureSAVId: voitureId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Enregistrement impossible");
      }
      toast.success(`Fiche ${json.data?.numero ?? ""} enregistrée`);
      setOpen(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Service après-vente
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Fiche de réception
          </h1>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Identifiez le client et le véhicule, puis remplissez la fiche de réception KPANDJI.
          </p>
        </div>
        <Button
          type="button"
          onClick={openModal}
          className="h-11 rounded-xl bg-emerald-800 px-4 text-white hover:bg-emerald-900"
        >
          <ClipboardPlus className="h-4 w-4" />
          Remplir Fiche reception
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">Fiches enregistrées</p>
          <p className="text-xs text-slate-400">{fiches.length}</p>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement…
          </div>
        ) : fiches.length === 0 ? (
          <p className="px-4 py-10 text-sm text-slate-500">
            Aucune fiche pour le moment. Utilisez « Remplir Fiche reception » pour en créer une.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {fiches.map((fiche) => {
              const client =
                fiche.nomPrenom ||
                (fiche.ClientSAV
                  ? `${fiche.ClientSAV.prenom} ${fiche.ClientSAV.nom}`
                  : "Client non renseigné");
              const voiture =
                fiche.immatriculation ||
                fiche.VoitureSAV?.immatriculation ||
                fiche.modele ||
                fiche.VoitureSAV?.model ||
                "Véhicule non renseigné";
              return (
                <li key={fiche.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {fiche.numero}
                      <span className="ml-2 font-medium text-slate-500">{client}</span>
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {voiture}
                      {fiche.ClientSAV ? ` · Dossier ${fiche.ClientSAV.numeroDossier}` : ""}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">
                      {formatDate(fiche.date)}
                      {fiche.heure ? ` · ${fiche.heure}` : ""}
                    </p>
                    <p className="text-sm font-medium text-slate-800">{formatFcfa(fiche.total)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={open} onOpenChange={(next) => !submitting && setOpen(next)}>
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
          <div className="border-b border-slate-100 px-6 py-4 pr-12">
            <DialogTitle className="text-lg text-slate-900">
              {step === "select" ? "Choisir le client et la voiture" : "Fiche de réception de véhicule"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-500">
              {step === "select"
                ? "Sélectionnez un client, une voiture, ou les deux, avant de remplir la fiche."
                : "Les champs sont préremplis à partir du dossier choisi. Vous pouvez les modifier."}
            </DialogDescription>
          </div>

          {step === "select" ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="px-6 pt-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Rechercher un client, un dossier, une immatriculation…"
                    className={cn(fieldClass, "pl-9")}
                  />
                </div>
              </div>
              <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-6 py-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <User className="h-3.5 w-3.5" /> Clients
                  </p>
                  <div className="space-y-2">
                    {filteredClients.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-sm text-slate-400">
                        Aucun client trouvé.
                      </p>
                    ) : (
                      filteredClients.map((dossier) => (
                        <button
                          key={dossier.id}
                          type="button"
                          onClick={() => chooseClient(dossier.id)}
                          className={cn(
                            "w-full rounded-xl border px-3 py-3 text-left transition",
                            clientId === dossier.id
                              ? "border-emerald-700 bg-emerald-50"
                              : "border-slate-200 bg-white hover:border-emerald-300"
                          )}
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            {dossier.prenom} {dossier.nom}
                          </p>
                          <p className="text-xs text-slate-500">
                            Dossier {dossier.numeroDossier} · {dossier.contact}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Car className="h-3.5 w-3.5" /> Voitures
                    {clientId ? <span className="normal-case tracking-normal text-emerald-700">du client</span> : null}
                  </p>
                  <div className="space-y-2">
                    {voitures.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-sm text-slate-400">
                        Aucune voiture trouvée.
                      </p>
                    ) : (
                      voitures.map((voiture) => (
                        <button
                          key={voiture.id}
                          type="button"
                          onClick={() => chooseVoiture(voiture.id, voiture.clientId)}
                          className={cn(
                            "w-full rounded-xl border px-3 py-3 text-left transition",
                            voitureId === voiture.id
                              ? "border-emerald-700 bg-emerald-50"
                              : "border-slate-200 bg-white hover:border-emerald-300"
                          )}
                        >
                          <p className="text-sm font-semibold text-slate-900">{voiture.model}</p>
                          <p className="text-xs text-slate-500">
                            {voiture.immatriculation || "Sans immatriculation"}
                            {voiture.chassisNumber ? ` · ${voiture.chassisNumber}` : ""}
                            {" · "}
                            {voiture.clientLabel}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                <p className="text-xs text-slate-500">
                  {selectedClient
                    ? `${selectedClient.prenom} ${selectedClient.nom}`
                    : "Aucun client"}
                  {" · "}
                  {selectedVoiture ? selectedVoiture.model : "Aucune voiture"}
                </p>
                <Button
                  type="button"
                  onClick={continueToForm}
                  disabled={!clientId && !voitureId}
                  className="rounded-xl bg-emerald-800 text-white hover:bg-emerald-900"
                >
                  Continuer
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Date">
                    <Input type="date" className={fieldClass} value={form.date} onChange={(e) => update("date", e.target.value)} />
                  </Field>
                  <Field label="Heure">
                    <Input type="time" className={fieldClass} value={form.heure} onChange={(e) => update("heure", e.target.value)} />
                  </Field>
                  <Field label="Réceptionnaire">
                    <Input className={fieldClass} value={form.receptionnaire} onChange={(e) => update("receptionnaire", e.target.value)} />
                  </Field>
                </div>

                <Section step="1" title="Identification du client">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nom et prénom">
                      <Input className={fieldClass} value={form.nomPrenom} onChange={(e) => update("nomPrenom", e.target.value)} />
                    </Field>
                    <Field label="Téléphone">
                      <Input className={fieldClass} value={form.telephone} onChange={(e) => update("telephone", e.target.value)} />
                    </Field>
                    <Field label="E-mail">
                      <Input className={fieldClass} value={form.email} onChange={(e) => update("email", e.target.value)} />
                    </Field>
                    <Field label="Société">
                      <Input className={fieldClass} value={form.societe} onChange={(e) => update("societe", e.target.value)} />
                    </Field>
                    <Field label="Adresse" className="sm:col-span-2">
                      <Input className={fieldClass} value={form.adresse} onChange={(e) => update("adresse", e.target.value)} />
                    </Field>
                  </div>
                </Section>

                <Section step="2" title="Identification du véhicule">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Marque">
                      <Input className={fieldClass} value={form.marque} onChange={(e) => update("marque", e.target.value)} />
                    </Field>
                    <Field label="Modèle">
                      <Input className={fieldClass} value={form.modele} onChange={(e) => update("modele", e.target.value)} />
                    </Field>
                    <Field label="Version / année">
                      <Input className={fieldClass} value={form.versionAnnee} onChange={(e) => update("versionAnnee", e.target.value)} />
                    </Field>
                    <Field label="Immatriculation">
                      <Input className={fieldClass} value={form.immatriculation} onChange={(e) => update("immatriculation", e.target.value)} />
                    </Field>
                    <Field label="VIN / châssis">
                      <Input className={fieldClass} value={form.vinChassis} onChange={(e) => update("vinChassis", e.target.value)} />
                    </Field>
                    <Field label="Couleur">
                      <Input className={fieldClass} value={form.couleur} onChange={(e) => update("couleur", e.target.value)} />
                    </Field>
                    <Field label="Kilométrage">
                      <Input inputMode="numeric" className={fieldClass} value={form.kilometrage} onChange={(e) => update("kilometrage", e.target.value)} />
                    </Field>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[12px] font-medium text-slate-600">Carburant</p>
                    <div className="flex flex-wrap gap-2">
                      {CARBURANTS.map((item) => (
                        <Chip key={item.value} selected={form.carburant === item.value} onClick={() => update("carburant", form.carburant === item.value ? "" : item.value)}>
                          {item.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[12px] font-medium text-slate-600">Niveau carburant</p>
                    <div className="flex flex-wrap gap-2">
                      {NIVEAUX.map((item) => (
                        <Chip key={item.value} selected={form.niveauCarburant === item.value} onClick={() => update("niveauCarburant", form.niveauCarburant === item.value ? "" : item.value)}>
                          {item.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </Section>

                <Section step="3" title="Motif de la visite / demande du client">
                  <div className="flex flex-wrap gap-2">
                    {MOTIFS.map((item) => (
                      <Chip key={item.value} selected={form.motifs.includes(item.value)} onClick={() => toggleMotif(item.value)}>
                        {item.label}
                      </Chip>
                    ))}
                  </div>
                  {form.motifs.includes("AUTRE") ? (
                    <Field label="Autre motif">
                      <Input className={fieldClass} value={form.motifAutre} onChange={(e) => update("motifAutre", e.target.value)} />
                    </Field>
                  ) : null}
                  <Field label="Symptômes / réclamation">
                    <textarea
                      value={form.symptomes}
                      onChange={(e) => update("symptomes", e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500"
                    />
                  </Field>
                </Section>

                <Section step="4" title="Contrôle à la réception">
                  <div className="grid gap-3 lg:grid-cols-2">
                    {POINTS.map((point) => {
                      const row = form.controles[point.key];
                      return (
                        <div key={point.key} className="rounded-xl border border-slate-200 bg-white p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-800">{point.label}</p>
                            <div className="flex gap-1">
                              {(["OK", "ANOM", "NA"] as const).map((etat) => (
                                <button
                                  key={etat}
                                  type="button"
                                  onClick={() =>
                                    update("controles", {
                                      ...form.controles,
                                      [point.key]: {
                                        ...row,
                                        etat: row.etat === etat ? "" : etat,
                                      },
                                    })
                                  }
                                  className={cn(
                                    "rounded-md px-2 py-1 text-[11px] font-semibold",
                                    row.etat === etat
                                      ? "bg-emerald-800 text-white"
                                      : "bg-slate-100 text-slate-600"
                                  )}
                                >
                                  {etat === "ANOM" ? "ANOM." : etat === "NA" ? "N/A" : "OK"}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Input
                            placeholder="Observation"
                            className={cn(fieldClass, "mt-2")}
                            value={row.observation}
                            onChange={(e) =>
                              update("controles", {
                                ...form.controles,
                                [point.key]: { ...row, observation: e.target.value },
                              })
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </Section>

                <Section step="5" title="Accessoires et documents remis">
                  <div className="flex flex-wrap gap-2">
                    {ACCESSOIRES.map((item) => (
                      <Chip
                        key={item.key}
                        selected={form.accessoires.includes(item.key)}
                        onClick={() => toggleAccessoire(item.key)}
                      >
                        {item.label}
                      </Chip>
                    ))}
                  </div>
                  <Field label="Autres">
                    <Input className={fieldClass} value={form.autresAccessoires} onChange={(e) => update("autresAccessoires", e.target.value)} />
                  </Field>
                </Section>

                <Section step="6" title="Travaux demandés / ordre de travail">
                  <div className="space-y-3">
                    {form.travaux.map((travail, index) => (
                      <div key={index} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 lg:grid-cols-[2rem_1fr_1fr]">
                        <p className="text-sm font-semibold text-emerald-800">{index + 1}</p>
                        <Input
                          placeholder="Travaux demandés"
                          className={fieldClass}
                          value={travail.demande}
                          onChange={(e) => {
                            const travaux = [...form.travaux];
                            travaux[index] = { ...travail, demande: e.target.value };
                            update("travaux", travaux);
                          }}
                        />
                        <Input
                          placeholder="Observations / diagnostic"
                          className={fieldClass}
                          value={travail.observation}
                          onChange={(e) => {
                            const travaux = [...form.travaux];
                            travaux[index] = { ...travail, observation: e.target.value };
                            update("travaux", travaux);
                          }}
                        />
                        <div className="flex flex-wrap gap-1 lg:col-start-2 lg:col-span-2">
                          {STATUTS_TRAVAIL.map((item) => (
                            <Chip
                              key={item.value}
                              selected={travail.statut === item.value}
                              onClick={() => {
                                const travaux = [...form.travaux];
                                travaux[index] = {
                                  ...travail,
                                  statut: travail.statut === item.value ? "" : item.value,
                                };
                                update("travaux", travaux);
                              }}
                            >
                              {item.label}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>

                <Section step="7" title="Diagnostic / observations du technicien">
                  <textarea
                    value={form.diagnosticTechnicien}
                    onChange={(e) => update("diagnosticTechnicien", e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-emerald-500"
                  />
                </Section>

                <Section step="8" title="Pièces à remplacer">
                  <div className="space-y-2">
                    {form.pieces.map((piece, index) => (
                      <div key={index} className="grid grid-cols-[1fr_6rem] gap-2">
                        <Input
                          placeholder="Désignation"
                          className={fieldClass}
                          value={piece.designation}
                          onChange={(e) => {
                            const pieces = [...form.pieces];
                            pieces[index] = { ...piece, designation: e.target.value };
                            update("pieces", pieces);
                          }}
                        />
                        <Input
                          placeholder="Qté"
                          className={fieldClass}
                          value={piece.quantite}
                          onChange={(e) => {
                            const pieces = [...form.pieces];
                            pieces[index] = { ...piece, quantite: e.target.value };
                            update("pieces", pieces);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </Section>

                <Section step="9" title="Devis estimatif">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Main-d'œuvre (FCFA)">
                      <Input inputMode="numeric" className={fieldClass} value={form.mainOeuvre} onChange={(e) => update("mainOeuvre", e.target.value)} />
                    </Field>
                    <Field label="Pièces (FCFA)">
                      <Input inputMode="numeric" className={fieldClass} value={form.montantPieces} onChange={(e) => update("montantPieces", e.target.value)} />
                    </Field>
                    <Field label="Divers (FCFA)">
                      <Input inputMode="numeric" className={fieldClass} value={form.divers} onChange={(e) => update("divers", e.target.value)} />
                    </Field>
                    <Field label="Total">
                      <div className={cn(fieldClass, "flex items-center px-3 text-sm font-semibold text-slate-900")}>
                        {hasMontant ? formatFcfa(total) : "—"}
                      </div>
                    </Field>
                  </div>
                </Section>

                <Section step="10" title="Délai / statut">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["ACCEPTE", "Accepté"],
                        ["REFUSE", "Refusé"],
                        ["EN_ATTENTE", "En attente"],
                      ] as const
                    ).map(([value, label]) => (
                      <Chip
                        key={value}
                        selected={form.statutDevis === value}
                        onClick={() => update("statutDevis", form.statutDevis === value ? "" : value)}
                      >
                        {label}
                      </Chip>
                    ))}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Début">
                      <Input type="date" className={fieldClass} value={form.dateDebut} onChange={(e) => update("dateDebut", e.target.value)} />
                    </Field>
                    <Field label="Livraison">
                      <Input type="date" className={fieldClass} value={form.dateLivraison} onChange={(e) => update("dateLivraison", e.target.value)} />
                    </Field>
                    <Field label="Heure">
                      <Input type="time" className={fieldClass} value={form.heureLivraison} onChange={(e) => update("heureLivraison", e.target.value)} />
                    </Field>
                  </div>
                </Section>

                <Section step="11" title="Validation et signatures">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nom du réceptionnaire">
                      <Input className={fieldClass} value={form.nomReceptionnaire} onChange={(e) => update("nomReceptionnaire", e.target.value)} />
                    </Field>
                    <Field label="Fonction">
                      <Input className={fieldClass} value={form.fonctionReceptionnaire} onChange={(e) => update("fonctionReceptionnaire", e.target.value)} />
                    </Field>
                    <Field label="Nom du client" className="sm:col-span-2">
                      <Input className={fieldClass} value={form.nomClientValidation} onChange={(e) => update("nomClientValidation", e.target.value)} />
                    </Field>
                  </div>
                  <p className="text-xs text-slate-500">
                    Le client reconnaît l’état du véhicule constaté à la réception. Les signatures manuscrites restent sur l’exemplaire papier.
                  </p>
                </Section>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                <Button type="button" variant="outline" onClick={() => setStep("select")} disabled={submitting}>
                  Retour
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-800 text-white hover:bg-emerald-900"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Enregistrer la fiche
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
