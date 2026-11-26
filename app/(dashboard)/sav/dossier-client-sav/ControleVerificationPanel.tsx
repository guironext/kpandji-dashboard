"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  ClipboardCheck,
  CheckCircle2,
  Car,
  CircleDot,
  Wrench,
  Cog,
  Lightbulb,
  Route,
  KeyRound,
  Info,
  Gauge,
  Fuel,
  Calendar,
  Camera,
  ImagePlus,
  Maximize2,
  X,
  User,
  Phone,
  Hash,
  FileText,
  Palette,
  Settings2,
  StickyNote,
  CheckCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Checklist section definitions (same as controle-reception page) ───────── */

const SECTION_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  0: Car,
  1: CircleDot,
  2: Wrench,
  3: Cog,
  4: Lightbulb,
  5: Settings2,
  6: Route,
  7: KeyRound,
};

const CHECKLIST_SECTIONS: {
  title: string;
  fields: { key: string; label: string }[];
}[] = [
  {
    title: "État extérieur",
    fields: [
      { key: "pareBrise", label: "Pare-brise" },
      { key: "vitresLaterales", label: "Vitres latérales" },
      { key: "lunetteArriere", label: "Lunette arrière" },
      { key: "capot", label: "Capot" },
      { key: "pareChocsAvant", label: "Pare-chocs avant" },
      { key: "pareChocsArriere", label: "Pare-chocs arrière" },
      { key: "ailesAvant", label: "Ailes avant" },
      { key: "ailesArriere", label: "Ailes arrière" },
      { key: "portes", label: "Portes" },
      { key: "toit", label: "Toit" },
      { key: "coffre", label: "Coffre" },
      { key: "retroviseurs", label: "Rétroviseurs" },
      { key: "essuieGlaces", label: "Essuie-glaces" },
      { key: "eclairageAvantArriere", label: "Éclairage avant/arrière" },
      { key: "plaquesImmatriculation", label: "Plaques d'immatriculation" },
    ],
  },
  {
    title: "Pneumatiques",
    fields: [
      { key: "pressionCorrecte", label: "Pression correcte" },
      { key: "usureReguliere", label: "Usure régulière" },
      { key: "roueSecoursPresente", label: "Roue de secours présente" },
      { key: "cricPresent", label: "Cric présent" },
      { key: "cleRouePresente", label: "Clé de roue présente" },
    ],
  },
  {
    title: "Compartiment moteur",
    fields: [
      { key: "niveauHuileMoteur", label: "Niveau d'huile moteur" },
      { key: "liquideRefroidissement", label: "Liquide de refroidissement" },
      { key: "liquideFrein", label: "Liquide de frein" },
      { key: "liquideDirectionAssistee", label: "Liquide direction assistée" },
      { key: "liquideLaveGlace", label: "Liquide lave-glace" },
      { key: "batterie", label: "Batterie" },
      { key: "courroies", label: "Courroies" },
      { key: "absenceFuite", label: "Absence de fuite" },
    ],
  },
  {
    title: "Habitacle",
    fields: [
      { key: "tableauBord", label: "Tableau de bord" },
      { key: "temoinsAllumes", label: "Témoins allumés" },
      { key: "climatisation", label: "Climatisation" },
      { key: "chauffage", label: "Chauffage" },
      { key: "klaxon", label: "Klaxon" },
      { key: "ceinturesSecurite", label: "Ceintures de sécurité" },
      { key: "sieges", label: "Sièges" },
      { key: "leveVitres", label: "Lève-vitres" },
      { key: "verrouillageCentralise", label: "Verrouillage centralisé" },
      { key: "autoradio", label: "Autoradio" },
    ],
  },
  {
    title: "Électricité",
    fields: [
      { key: "feuxPosition", label: "Feux de position" },
      { key: "feuxCroisement", label: "Feux de croisement" },
      { key: "feuxRoute", label: "Feux de route" },
      { key: "clignotants", label: "Clignotants" },
      { key: "feuxStop", label: "Feux stop" },
      { key: "feuxRecul", label: "Feux de recul" },
      { key: "feuxAntibrouillard", label: "Feux antibrouillard" },
    ],
  },
  {
    title: "Contrôle mécanique",
    fields: [
      { key: "controleMoteur", label: "Moteur" },
      { key: "controleEmbrayage", label: "Embrayage" },
      { key: "controleBoiteVitesses", label: "Boîte de vitesses" },
      { key: "controleDirection", label: "Direction" },
      { key: "controleSuspension", label: "Suspension" },
      { key: "controleFreinage", label: "Freinage" },
      { key: "controleTransmission", label: "Transmission" },
    ],
  },
  {
    title: "Essai routier",
    fields: [
      { key: "demarrageNormal", label: "Démarrage normal" },
      { key: "accelerationCorrecte", label: "Accélération correcte" },
      { key: "freinageEfficace", label: "Freinage efficace" },
      { key: "directionStable", label: "Direction stable" },
      { key: "absenceVibrations", label: "Absence de vibrations" },
      { key: "absenceBruitAnormal", label: "Absence de bruit anormal" },
    ],
  },
  {
    title: "Accessoires remis par le client",
    fields: [
      { key: "cle1", label: "Clé 1" },
      { key: "cle2", label: "Clé 2" },
      { key: "carteGrise", label: "Carte grise" },
      { key: "accessoireRoueSecours", label: "Roue de secours" },
      { key: "accessoireCric", label: "Cric" },
      { key: "trousseOutils", label: "Trousse à outils" },
      { key: "giletSecurite", label: "Gilet de sécurité" },
      { key: "triangleSignalisation", label: "Triangle de signalisation" },
    ],
  },
];

const ALL_BOOLEAN_KEYS = CHECKLIST_SECTIONS.flatMap((s) => s.fields.map((f) => f.key));

const STATUT_LABELS: Record<string, string> = {
  EN_ATTENTE: "En attente",
  EN_COURS: "En cours",
  VALIDE: "Validé",
  TERMINEE: "Terminée",
  ECHEC: "Échec",
  ANNULE: "Annulée",
};

const STATUT_COLORS: Record<string, string> = {
  EN_ATTENTE: "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
  EN_COURS: "bg-sky-100 text-sky-700 ring-1 ring-sky-200",
  VALIDE: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200",
  TERMINEE: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200",
  ECHEC: "bg-red-100 text-red-700 ring-1 ring-red-200",
  ANNULE: "bg-red-100 text-red-700 ring-1 ring-red-200",
};

type ChecklistRow = Record<string, unknown>;

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function SectionBlock({
  index,
  title,
  checkedItems,
  totalFields,
}: {
  index: number;
  title: string;
  checkedItems: { key: string; label: string }[];
  totalFields: number;
}) {
  const Icon = SECTION_ICONS[index] || ClipboardCheck;
  const allChecked = checkedItems.length === totalFields;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <div className="flex items-center gap-2.5 border-b border-slate-50 bg-slate-50/50 px-3 py-2.5 sm:px-4">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="flex-1 text-xs font-bold text-slate-800">{title}</span>
        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-emerald-600">
          {checkedItems.length}/{totalFields}
        </span>
      </div>

      <div className="px-3 py-2.5 sm:px-4">
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {checkedItems.map((field) => (
            <div
              key={field.key}
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-2 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span className="font-medium text-emerald-900">{field.label}</span>
            </div>
          ))}
        </div>
        {allChecked ? (
          <p className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600">
            <CheckCheck className="h-3 w-3" />
            Tous les points de cette section sont vérifiés
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ───────── Component ───────── */

export default function ControleVerificationPanel({
  voitureSAVId,
}: {
  voitureSAVId: string;
}) {
  const [checklist, setChecklist] = useState<ChecklistRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  /* Incremented when the parent re-opens the tab, so the latest saved data is
     pulled again (photos and checkboxes can change on the réception page). */
  const [refreshTick, setRefreshTick] = useState(0);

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
    setLightboxUrl(null);
    (async () => {
      try {
        const res = await fetch(
          `/api/sav/checklist-sav?voitureSAVId=${voitureSAVId}&type=RECEPTION&t=${Date.now()}`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (cancelled) return;
        if (json.success && json.data) {
          setChecklist(json.data as ChecklistRow);
        } else {
          setChecklist(null);
        }
      } catch {
        if (!cancelled) setChecklist(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voitureSAVId, refreshTick]);

  /* ── Derived values ── */
  const stats = useMemo(() => {
    const perSection = CHECKLIST_SECTIONS.map((section) => {
      const checked = section.fields.filter((f) => Boolean(checklist?.[f.key])).length;
      return { checked, total: section.fields.length };
    });
    const checked = perSection.reduce((acc, s) => acc + s.checked, 0);
    const total = ALL_BOOLEAN_KEYS.length;
    return {
      perSection,
      checked,
      total,
      percent: total > 0 ? (checked / total) * 100 : 0,
    };
  }, [checklist]);

  const photos = Array.isArray(checklist?.photos)
    ? (checklist.photos as string[]).filter((p) => typeof p === "string" && p.length > 0)
    : [];

  const statut = (checklist?.statut as string) ?? "EN_ATTENTE";
  const kilometrage = checklist?.kilometrage as number | null | undefined;
  const niveauCarburant = checklist?.niveauCarburant as string | null | undefined;
  const observations = checklist?.observations as string | null | undefined;
  const dateControle = checklist?.date as string | null | undefined;
  const numeroOR = checklist?.numeroOrdreReparation as string | null | undefined;
  const nomClient = checklist?.nomClient as string | null | undefined;
  const telephone = checklist?.telephone as string | null | undefined;
  const marque = checklist?.marque as string | null | undefined;
  const modele = checklist?.modele as string | null | undefined;
  const immatriculation = checklist?.immatriculation as string | null | undefined;
  const numeroChassis = checklist?.numeroChassis as string | null | undefined;

  /* ── Loading state ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-100 bg-white px-4 py-8">
        <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
        <span className="text-sm text-slate-400">
          Chargement du contrôle à l&apos;arrivée...
        </span>
      </div>
    );
  }

  /* ── No checklist at all ── */
  if (!checklist) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
          <ClipboardCheck className="h-4 w-4 shrink-0 text-sky-600" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-sky-900">Contrôle à l&apos;arrivée</p>
            <p className="mt-0.5 text-[11px] text-sky-700/80">
              Récapitulatif des informations enregistrées lors de la réception du véhicule.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 shadow-inner">
            <ImagePlus className="h-8 w-8 text-slate-300" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-slate-700">Rien à signaler</h3>
          <p className="mt-1 max-w-xs text-xs text-slate-400">
            Aucune check-list de contrôle n&apos;a été enregistrée pour ce véhicule. Le
            contrôle se fait depuis la page « Contrôle à la réception ».
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ═══ Header banner ═══ */}
      <div className="flex items-center gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
        <ClipboardCheck className="h-4 w-4 shrink-0 text-sky-600" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-sky-900">Contrôle à l&apos;arrivée</p>
          <p className="mt-0.5 text-[11px] text-sky-700/80">
            {stats.checked} point(s) vérifié(s) sur {stats.total} ·{" "}
            {photos.length} photo(s) · Enregistré le {formatDate(dateControle)}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold",
            STATUT_COLORS[statut] ?? STATUT_COLORS.EN_ATTENTE,
          )}
        >
          {STATUT_LABELS[statut] ?? statut}
        </span>
      </div>

      {/* ═══ Global progress ═══ */}
      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Progression du contrôle
          </p>
          <p className="font-mono text-xs font-bold tabular-nums text-sky-700">
            {stats.checked} / {stats.total}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-emerald-500 transition-[width] duration-500 ease-out"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
        <p className="mt-1.5 text-[10px] text-slate-400">
          {stats.checked === 0
            ? "Aucun point de contrôle n'a été coché lors de la vérification."
            : stats.checked === stats.total
              ? "Tous les points de contrôle sont vérifiés."
              : `${stats.checked} point(s) coché(s) sur ${stats.total}.`}
        </p>
      </div>

      {/* ═══ Informations générales ═══ */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <p className="mb-2 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <FileText className="h-3 w-3" />
          Informations générales
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow
            icon={Calendar}
            label="Date du contrôle"
            value={formatDate(dateControle)}
          />
          <InfoRow
            icon={Hash}
            label="N° ordre de réparation"
            value={numeroOR || "—"}
            mono
          />
          <InfoRow icon={Gauge} label="Kilométrage" value={
            kilometrage != null ? `${kilometrage.toLocaleString("fr-FR")} km` : "—"
          } />
          <InfoRow icon={Fuel} label="Niveau de carburant" value={niveauCarburant || "—"} />
          <InfoRow icon={User} label="Client" value={nomClient || "—"} />
          <InfoRow icon={Phone} label="Téléphone" value={telephone || "—"} mono />
          <InfoRow
            icon={Car}
            label="Véhicule"
            value={[marque, modele].filter(Boolean).join(" ") || "—"}
          />
          <InfoRow icon={Palette} label="Immatriculation" value={immatriculation || "—"} mono />
          <InfoRow icon={Settings2} label="N° de châssis" value={numeroChassis || "—"} mono />
        </div>
      </div>

      {/* ═══ Photos du véhicule ═══ */}
      <div className="rounded-xl border border-slate-100 bg-white p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Camera className="h-3 w-3" />
            Photos du véhicule
            {photos.length > 0 ? (
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
                {photos.length}
              </span>
            ) : null}
          </p>
        </div>
        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-7 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-300">
              <ImagePlus className="h-4.5 w-4.5" />
            </span>
            <p className="text-[11px] font-semibold text-slate-500">
              Aucune photo enregistrée pour ce véhicule
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setLightboxUrl(url)}
                className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm"
                title="Agrandir"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt="Photo du véhicule"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-lg bg-white/90 text-slate-700 opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ═══ Checklist sections — only checked points ═══ */}
      {stats.checked === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 shadow-inner">
            <CheckCircle2 className="h-7 w-7 text-emerald-500" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-slate-700">Rien à signaler</h3>
          <p className="mt-1 max-w-xs text-xs text-slate-400">
            Aucun point de contrôle n&apos;a été coché lors de la vérification du véhicule.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {CHECKLIST_SECTIONS.map((section, idx) => {
            const checkedItems = section.fields.filter((f) =>
              Boolean(checklist[f.key]),
            );
            if (checkedItems.length === 0) return null;
            return (
              <SectionBlock
                key={section.title}
                index={idx}
                title={section.title}
                checkedItems={checkedItems}
                totalFields={section.fields.length}
              />
            );
          })}
        </div>
      )}

      {/* ═══ Observations ═══ */}
      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
        <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <StickyNote className="h-3 w-3" />
          Observations générales
        </p>
        <p
          className={cn(
            "text-xs leading-relaxed",
            observations ? "text-slate-600" : "italic text-slate-300",
          )}
        >
          {observations || "Aucune observation enregistrée."}
        </p>
      </div>

      {/* ═══ Footer note ═══ */}
      <div className="flex items-start gap-2 rounded-xl bg-slate-50/60 px-3.5 py-2.5">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p className="text-[11px] leading-relaxed text-slate-400">
          Ces informations proviennent de la check-list de contrôle remplie depuis la page
          « Contrôle à la réception » et sont en lecture seule.
        </p>
      </div>

      {/* ═══ Lightbox ═══ */}
      {lightboxUrl ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
          role="presentation"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Photo du véhicule"
            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}
