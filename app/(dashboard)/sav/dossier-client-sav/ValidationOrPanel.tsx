"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Camera, Car, ClipboardList, Loader2, PenLine, Shield, User, Wrench } from "lucide-react";
import { toast } from "sonner";
import { mergeFicheReceptionRows } from "@/lib/sav/mergeFicheReception";

type Fiche = {
  numero?: string | null;
  date?: string | null;
  heure?: string | null;
  receptionnaire?: string | null;
  nomPrenom?: string | null;
  telephone?: string | null;
  email?: string | null;
  societe?: string | null;
  adresse?: string | null;
  marque?: string | null;
  modele?: string | null;
  versionAnnee?: string | null;
  immatriculation?: string | null;
  vinChassis?: string | null;
  couleur?: string | null;
  compagnieAssurance?: string | null;
  typeAssurance?: string | null;
  numeroAssurance?: string | null;
  kilometrage?: number | null;
  carburant?: string | null;
  niveauCarburant?: string | null;
  motifs?: unknown;
  motifAutre?: string | null;
  symptomes?: string | null;
  accessoires?: unknown;
  autresAccessoires?: string | null;
  photos?: unknown;
  photosAuteur?: string | null;
  nomReceptionnaire?: string | null;
  fonctionReceptionnaire?: string | null;
  nomClientValidation?: string | null;
  signatureReceptionnaire?: string | null;
  signatureClient?: string | null;
};

const MOTIFS: Record<string, string> = {
  ENTRETIEN: "Entretien périodique",
  REVISION: "Révision",
  DIAGNOSTIC: "Diagnostic",
  REPARATION: "Réparation",
  AUTRE: "Autre",
};

const ACCESSOIRES: Record<string, string> = {
  clePrincipale: "Clé principale",
  doubleCle: "Double de clé",
  carteGrise: "Carte grise",
  assurance: "Assurance",
  cric: "Cric",
  roueSecours: "Roue de secours",
  extincteur: "Extincteur",
  trousse: "Trousse de secours",
  triangle: "Triangle",
  gilet: "Gilet",
  manuel: "Manuel utilisateur",
};

function text(value: unknown) {
  if (value == null || value === "") return "—";
  return String(value);
}

function items(value: unknown, labels: Record<string, string>) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => labels[String(item)] ?? String(item)).filter(Boolean);
}

function photosOf(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function shown(value: string, filledOnly: boolean) {
  return !filledOnly || (value !== "—" && value.trim() !== "");
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-slate-100 pb-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}

function Chips({ values }: { values: string[] }) {
  if (values.length === 0) return <p className="text-sm text-slate-400">Aucun</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <span key={value} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
          {value}
        </span>
      ))}
    </div>
  );
}

function Section({
  icon,
  title,
  tone,
  children,
}: {
  icon: ReactNode;
  title: string;
  tone: string;
  children: ReactNode;
}) {
  return (
    <section className={`mx-3 my-3 rounded-2xl px-4 py-4 sm:mx-4 sm:px-5 ${tone}`}>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950 text-white">{icon}</span>
        <h3 className="text-sm font-bold text-slate-950">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export default function ValidationOrPanel({
  voitureSAVId,
  title = "Ordre de réparation",
  detailed = true,
  filledOnly = false,
}: {
  voitureSAVId: string;
  title?: string;
  detailed?: boolean;
  filledOnly?: boolean;
}) {
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch(`/api/sav/fiche-reception?voitureSAVId=${voitureSAVId}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Ordre introuvable");
        const merged = mergeFicheReceptionRows((json.data ?? []) as Fiche[]);
        if (!cancelled) setFiche(merged);
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Chargement impossible");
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
      <div className="flex items-center gap-2 rounded-3xl bg-slate-50 px-4 py-8 text-sm text-slate-400 ring-1 ring-slate-200">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement de l&apos;ordre...
      </div>
    );
  }

  if (!fiche) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">Aucun ordre enregistré pour ce véhicule.</p>
        <Link
          href="/sav/ordre-reparation"
          className="mt-3 inline-flex h-10 items-center rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Ouvrir l&apos;ordre de réparation
        </Link>
      </div>
    );
  }

  const photos = photosOf(fiche.photos);
  const date = fiche.date ? new Date(fiche.date).toLocaleDateString("fr-FR") : "—";
  const plate = text(fiche.immatriculation);
  const vehicleName = [fiche.marque, fiche.modele].filter(Boolean).join(" ") || "Véhicule";

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
      <header className="flex flex-col gap-4 border-b-2 border-slate-950 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Kpandji" className="h-12 w-auto" />
          <div>
            <p className="text-sm font-bold tracking-wide text-slate-950">KPANDJI AUTOMOBILES</p>
            <p className="text-xs text-slate-500">Constructeur et Assembleur Automobile</p>
          </div>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">{title}</p>
          <p className="text-lg font-semibold text-slate-950">{text(fiche.numero)}</p>
          <p className="text-xs text-slate-500">{date}{fiche.heure ? ` · ${fiche.heure}` : ""}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-px bg-white sm:grid-cols-3">
        {[
          ["Client", text(fiche.nomPrenom), "bg-sky-100"],
          ["Véhicule", vehicleName, "bg-amber-100"],
          ["Immatriculation", plate, "bg-emerald-100"],
        ]
          .filter(([, value]) => shown(value, filledOnly))
          .map(([label, value, tone]) => (
          <div key={label} className={`${tone} px-4 py-3 sm:px-6`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">{label}</p>
            <p className="truncate text-sm font-semibold text-slate-950">{value}</p>
          </div>
        ))}
      </div>

      <Section icon={<User className="h-3.5 w-3.5" />} title="Client" tone="bg-sky-50">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            ["Nom et prénom", text(fiche.nomPrenom)],
            ["Téléphone", text(fiche.telephone)],
            ["E-mail", text(fiche.email)],
            ["Société", text(fiche.societe)],
            ["Adresse", text(fiche.adresse)],
          ]
            .filter(([, value]) => shown(value, filledOnly))
            .map(([label, value]) => (
              <Field key={label} label={label} value={value} />
            ))}
        </div>
      </Section>

      <Section icon={<Car className="h-3.5 w-3.5" />} title="Véhicule" tone="bg-amber-50">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Marque", text(fiche.marque)],
            ["Modèle", text(fiche.modele)],
            ["Version / année", text(fiche.versionAnnee)],
            ["Immatriculation", plate],
            ["VIN / châssis", text(fiche.vinChassis)],
            ["Couleur", text(fiche.couleur)],
            ["Kilométrage", fiche.kilometrage == null ? "—" : `${fiche.kilometrage} km`],
            ["Carburant", text(fiche.carburant)],
            ["Niveau", text(fiche.niveauCarburant)],
          ]
            .filter(([, value]) => shown(value, filledOnly))
            .map(([label, value]) => (
              <Field key={label} label={label} value={value} />
            ))}
        </div>
      </Section>

      {detailed && (!filledOnly || [fiche.compagnieAssurance, fiche.typeAssurance, fiche.numeroAssurance].some((value) => shown(text(value), true))) ? (
      <Section icon={<Shield className="h-3.5 w-3.5" />} title="Assurance" tone="bg-violet-50">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ["Compagnie", text(fiche.compagnieAssurance)],
            ["Type", text(fiche.typeAssurance)],
            ["Numéro", text(fiche.numeroAssurance)],
          ]
            .filter(([, value]) => shown(value, filledOnly))
            .map(([label, value]) => (
              <Field key={label} label={label} value={value} />
            ))}
        </div>
      </Section>
      ) : null}

      {!(filledOnly && items(fiche.motifs, MOTIFS).length === 0 && !shown(text(fiche.motifAutre), true) && !shown(text(fiche.symptomes), true)) ? (
      <Section icon={<ClipboardList className="h-3.5 w-3.5" />} title="Motif de la visite" tone="bg-emerald-50">
        <Chips values={items(fiche.motifs, MOTIFS)} />
        <div className="mt-3 grid grid-cols-1 gap-3">
          {shown(text(fiche.motifAutre), filledOnly) ? <Field label="Autre motif" value={text(fiche.motifAutre)} /> : null}
          {shown(text(fiche.symptomes), filledOnly) ? <Field label="Symptômes / réclamation" value={text(fiche.symptomes)} /> : null}
        </div>
      </Section>
      ) : null}

      {detailed ? (
      <>
      <Section icon={<Wrench className="h-3.5 w-3.5" />} title="Accessoires et documents remis" tone="bg-orange-50">
        <Chips values={items(fiche.accessoires, ACCESSOIRES)} />
        <div className="mt-3">
          <Field label="Autres accessoires" value={text(fiche.autresAccessoires)} />
        </div>
      </Section>

      <Section icon={<Camera className="h-3.5 w-3.5" />} title="Photos du véhicule" tone="bg-cyan-50">
        {fiche.photosAuteur ? <p className="mb-2 text-xs text-slate-400">Prises par {fiche.photosAuteur}</p> : null}
        {photos.length === 0 ? (
          <p className="text-sm text-slate-400">Aucune photo.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {photos.map((url, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt={`Photo ${index + 1}`} className="aspect-[4/3] w-full rounded-2xl object-cover ring-1 ring-slate-200" />
            ))}
          </div>
        )}
      </Section>

      <Section icon={<PenLine className="h-3.5 w-3.5" />} title="Signatures" tone="bg-rose-50">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Réceptionnaire</p>
            <p className="mt-1 text-sm font-semibold text-slate-950">{text(fiche.nomReceptionnaire)}</p>
            <p className="text-xs text-slate-500">{text(fiche.fonctionReceptionnaire)}</p>
            {fiche.signatureReceptionnaire ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fiche.signatureReceptionnaire} alt="Signature du réceptionnaire" className="mt-2 h-16 object-contain" />
            ) : (
              <p className="mt-3 text-sm text-slate-400">Signature absente</p>
            )}
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Client</p>
            <p className="mt-1 text-sm font-semibold text-slate-950">{text(fiche.nomClientValidation)}</p>
            {fiche.signatureClient ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fiche.signatureClient} alt="Signature du client" className="mt-2 h-16 object-contain" />
            ) : (
              <p className="mt-3 text-sm text-slate-400">Signature absente</p>
            )}
          </div>
        </div>
      </Section>
      </>
      ) : null}

      <footer className="border-t border-slate-200 px-4 py-3 text-center text-[10px] leading-relaxed text-slate-500 sm:px-6">
        <p>Abidjan, Cocody – Riviéra Palmerais – 06 BP 1255 Abidjan 06 / Tel : 00225 01 01 04 77 03</p>
        <p>Email: info@kpandji.com · www.kpandji.com</p>
      </footer>
    </article>
  );
}
