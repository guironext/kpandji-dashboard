"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Car,
  Loader2,
  ClipboardList,
  ClipboardCheck,
  Hash,
  User,
  Fuel,
  Droplets,
  Leaf,
  Zap,
  Cog,
  Palette,
  CircleDot,
  Save,
  CheckCircle2,
  ChevronDown,
  X,
  Gauge,
  ClipboardPlus,
  Wrench,
  Lightbulb,
  Cog as Gear,
  Route,
  KeyRound,
  FileText,
  TrendingUp,
  Clock,
  CircleCheck,
  Camera,
  ImagePlus,
  Trash2,
  Maximize2,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CameraCapture, {
  requestCarCamera,
} from "@/app/(dashboard)/sav/diagnostique-arrivee/CameraCapture";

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
}

/* ───────── Checklist field definitions ───────── */

const SECTION_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  0: Car,        // État extérieur
  1: CircleDot,  // Pneumatiques
  2: Wrench,     // Compartiment moteur
  3: Cog,        // Habitacle
  4: Lightbulb,  // Électricité
  5: Gear,       // Contrôle mécanique
  6: Route,      // Essai routier
  7: KeyRound,   // Accessoires
};

const CHECKLIST_SECTIONS: {
  title: string;
  icon: string;
  fields: { key: string; label: string }[];
}[] = [
  {
    title: "État extérieur",
    icon: "car",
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
    icon: "circle",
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
    icon: "wrench",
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
    icon: "cog",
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
    icon: "lightbulb",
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
    icon: "gear",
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
    icon: "road",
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
    icon: "key",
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

const NIVEAU_CARBURANT_OPTIONS = ["1/4", "1/2", "3/4", "PLEIN"] as const;

const FILTER_CHIPS = [
  { key: "ALL", label: "Tous" },
  { key: "PENDING", label: "En attente" },
  { key: "CONTROLLED", label: "Contrôlés" },
] as const;

/* ───────── Helpers ───────── */

function MotorisationIcon({ value, className }: { value: string | null; className?: string }) {
  const v = (value || "").toUpperCase();
  if (v === "ELECTRIQUE") return <Zap className={className} />;
  if (v === "ESSENCE") return <Fuel className={className} />;
  if (v === "DIESEL") return <Droplets className={className} />;
  if (v === "HYBRIDE") return <Leaf className={className} />;
  return <Cog className={className} />;
}

function getSectionIcon(idx: number, className?: string) {
  const Icon = SECTION_ICONS[idx] || ClipboardCheck;
  return <Icon className={className} />;
}

/* ───────── Progress Ring Component ───────── */

function ProgressRing({
  progress,
  size = 56,
  stroke = 5,
  label,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#progressGradient)"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs font-bold tabular-nums text-slate-700">{Math.round(progress)}%</span>
        {label ? <span className="text-[7px] font-medium uppercase tracking-wider text-slate-400">{label}</span> : null}
      </div>
    </div>
  );
}

/* ───────── Collapsible Checklist Section ───────── */

function ChecklistSection({
  index,
  title,
  fields,
  values,
  onToggle,
  defaultOpen = false,
}: {
  index: number;
  title: string;
  fields: { key: string; label: string }[];
  values: Record<string, boolean>;
  onToggle: (key: string) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const checked = fields.filter((f) => values[f.key]).length;
  const total = fields.length;
  const allChecked = checked === total;
  const progress = total > 0 ? (checked / total) * 100 : 0;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border transition-all duration-200",
        allChecked
          ? "border-emerald-200 bg-emerald-50/30"
          : open
            ? "border-sky-200 bg-white shadow-sm"
            : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition sm:px-4"
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all",
            allChecked
              ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/20"
              : open
                ? "bg-sky-600 text-white shadow-sm shadow-sky-500/20"
                : "bg-slate-100 text-slate-500",
          )}
        >
          {allChecked ? <CheckCircle2 className="h-4 w-4" /> : getSectionIcon(index, "h-4 w-4")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-800">{title}</p>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300",
                  allChecked ? "bg-emerald-500" : "bg-gradient-to-r from-sky-500 to-blue-600",
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold tabular-nums text-slate-400">
              {checked}/{total}
            </span>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="border-t border-slate-100 px-3.5 pb-3.5 pt-3 sm:px-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {fields.map((field) => {
              const isChecked = Boolean(values[field.key]);
              return (
                <label
                  key={field.key}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-all duration-150",
                    isChecked
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900 shadow-sm shadow-emerald-100"
                      : "border-slate-100 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:shadow-sm",
                  )}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => onToggle(field.key)}
                    className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                  />
                  <span className="font-medium leading-tight">{field.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ───────── Page component ───────── */

export default function ControleReceptionPage() {
  const [voitures, setVoitures] = useState<VoitureSavSimple[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterChip, setFilterChip] = useState<string>("ALL");
  const [selectedVoitureId, setSelectedVoitureId] = useState<string | null>(null);

  // Travaux data
  const [fiches, setFiches] = useState<FicheReceptionData[]>([]);
  const [travauxLoading, setTravauxLoading] = useState(false);

  // Checklist data
  const [checklistValues, setChecklistValues] = useState<Record<string, boolean>>({});
  const [checklistLoaded, setChecklistLoaded] = useState(false);
  const [niveauCarburant, setNiveauCarburant] = useState<string | null>(null);
  const [kilometrage, setKilometrage] = useState("");
  const [observations, setObservations] = useState("");
  const [saving, setSaving] = useState(false);
  const [checklistStatut, setChecklistStatut] = useState<string>("EN_ATTENTE");

  /* ── Photos du véhicule ── */
  const [photos, setPhotos] = useState<string[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [cameraDialogOpen, setCameraDialogOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [startingCamera, setStartingCamera] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deletingPhotoUrl, setDeletingPhotoUrl] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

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
      } else {
        toast.error(json.error || "Erreur lors du chargement");
      }
    } catch {
      toast.error("Impossible de charger les véhicules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVoitures();
  }, [fetchVoitures]);

  /* ── Fetch fiches + checklist when voiture is selected ── */
  useEffect(() => {
    if (!selectedVoitureId) {
      setFiches([]);
      setChecklistValues({});
      setChecklistLoaded(false);
      setPhotos([]);
      setPhotosLoading(false);
      return;
    }

    setPhotosLoading(true);
    setTravauxLoading(true);
    fetch(`/api/sav/fiche-reception?voitureSAVId=${selectedVoitureId}`)
      .then((r) => r.json())
      .then((json) => {
        setFiches(json.success ? json.data ?? [] : []);
      })
      .catch(() => setFiches([]))
      .finally(() => setTravauxLoading(false));

    fetch(`/api/sav/checklist-sav?voitureSAVId=${selectedVoitureId}&type=RECEPTION`)
      .then((r) => r.json())
      .then((json) => {
        const vals: Record<string, boolean> = {};
        if (json.success && json.data) {
          const cl = json.data;
          for (const key of ALL_BOOLEAN_KEYS) {
            vals[key] = Boolean(cl[key]);
          }
          setNiveauCarburant(cl.niveauCarburant ?? null);
          setKilometrage(cl.kilometrage?.toString() ?? "");
          setObservations(cl.observations ?? "");
          setChecklistStatut(cl.statut ?? "EN_ATTENTE");
          setPhotos(Array.isArray(cl.photos) ? (cl.photos as string[]) : []);
        } else {
          setNiveauCarburant(null);
          setKilometrage("");
          setObservations("");
          setChecklistStatut("EN_ATTENTE");
          setPhotos([]);
        }
        setChecklistValues(vals);
        setChecklistLoaded(true);
      })
      .catch(() => {
        setChecklistValues({});
        setPhotos([]);
        setChecklistLoaded(true);
      })
      .finally(() => setPhotosLoading(false));
  }, [selectedVoitureId]);

  /* Filter voitures */
  const filteredVoitures = useMemo(() => {
    return voitures.filter((v) => {
      // Search filter
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !term ||
        v.model?.toLowerCase().includes(term) ||
        v.immatriculation?.toLowerCase().includes(term) ||
        v.chassisNumber?.toLowerCase().includes(term) ||
        v.ClientSAV?.nom?.toLowerCase().includes(term) ||
        v.ClientSAV?.prenom?.toLowerCase().includes(term) ||
        v.ClientSAV?.numeroDossier?.toLowerCase().includes(term);

      // Status filter
      const isControlled = v.etapeJob && v.etapeJob !== "FICHE_RECEPTION";
      const matchesFilter =
        filterChip === "ALL" ||
        (filterChip === "PENDING" && !isControlled) ||
        (filterChip === "CONTROLLED" && isControlled);

      return matchesSearch && matchesFilter;
    });
  }, [voitures, searchTerm, filterChip]);

  const selectedVoiture = voitures.find((v) => v.id === selectedVoitureId);

  const allTravaux = fiches.flatMap((f) =>
    (f.travaux ?? []).map((t) => ({
      ...t,
      ficheNumero: f.numero,
      ficheDate: f.date,
      receptionnaire: f.receptionnaire,
    })),
  );

  function toggleCheck(key: string) {
    setChecklistValues((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  /* ── Camera helpers ── */
  const stopCameraTracks = (stream: MediaStream | null) => {
    stream?.getTracks().forEach((track) => track.stop());
  };

  const replaceCameraStream = (stream: MediaStream | null) => {
    if (cameraStreamRef.current && cameraStreamRef.current !== stream) {
      stopCameraTracks(cameraStreamRef.current);
    }
    cameraStreamRef.current = stream;
    setCameraStream(stream);
  };

  const closeLiveCamera = () => {
    setCameraOpen(false);
    replaceCameraStream(null);
  };

  const closeCameraDialog = () => {
    setCameraDialogOpen(false);
    closeLiveCamera();
  };

  const openLiveCamera = async () => {
    setStartingCamera(true);
    try {
      const stream = await requestCarCamera("environment");
      replaceCameraStream(stream);
      setCameraOpen(true);
    } catch {
      toast.error(
        "Impossible d'accéder à la caméra. Vous pouvez utiliser l'appareil photo natif.",
      );
      cameraInputRef.current?.click();
    } finally {
      setStartingCamera(false);
    }
  };

  const openCameraDialog = () => {
    setCameraDialogOpen(true);
    void openLiveCamera();
  };

  /* Stop the camera stream when the component unmounts */
  useEffect(() => {
    return () => {
      stopCameraTracks(cameraStreamRef.current);
      cameraStreamRef.current = null;
    };
  }, []);

  /* ── Upload / delete photos ── */
  const uploadCarPhoto = async (file: File) => {
    if (!selectedVoitureId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner une image");
      return;
    }
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("voitureSAVId", selectedVoitureId);
      formData.append("type", "RECEPTION");
      formData.append("image", file);
      const res = await fetch("/api/sav/checklist-sav/photo", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Enregistrement de la photo impossible");
      }
      const nextPhotos = Array.isArray(json.data?.photos)
        ? (json.data.photos as string[])
        : [...photos, json.url as string];
      setPhotos(nextPhotos);
      toast.success("Photo du véhicule enregistrée");
      closeCameraDialog();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removeCarPhoto = async (url: string) => {
    if (!selectedVoitureId) return;
    setDeletingPhotoUrl(url);
    try {
      const res = await fetch("/api/sav/checklist-sav/photo", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voitureSAVId: selectedVoitureId,
          type: "RECEPTION",
          url,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Suppression impossible");
      }
      setPhotos(
        Array.isArray(json.data?.photos)
          ? (json.data.photos as string[])
          : photos.filter((p) => p !== url),
      );
      toast.success("Photo supprimée");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur suppression");
    } finally {
      setDeletingPhotoUrl(null);
    }
  };

  const checkedCount = ALL_BOOLEAN_KEYS.filter((k) => checklistValues[k]).length;
  const totalCount = ALL_BOOLEAN_KEYS.length;
  const progressPercent = totalCount > 0 ? (checkedCount / totalCount) * 100 : 0;

  /* Save checklist */
  async function handleSaveChecklist(statut?: string) {
    if (!selectedVoitureId) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        voitureSAVId: selectedVoitureId,
        type: "RECEPTION",
        statut: statut ?? "EN_COURS",
        niveauCarburant,
        kilometrage: kilometrage ? Number(kilometrage) : null,
        observations,
        nomClient: selectedVoiture?.ClientSAV
          ? `${selectedVoiture.ClientSAV.prenom} ${selectedVoiture.ClientSAV.nom}`
          : undefined,
        telephone: selectedVoiture?.ClientSAV?.contact ?? undefined,
        modele: selectedVoiture?.model ?? undefined,
        immatriculation: selectedVoiture?.immatriculation ?? undefined,
        numeroChassis: selectedVoiture?.chassisNumber ?? undefined,
      };
      for (const key of ALL_BOOLEAN_KEYS) {
        body[key] = Boolean(checklistValues[key]);
      }

      const res = await fetch("/api/sav/checklist-sav", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Erreur lors de l'enregistrement");
        return;
      }
      setChecklistStatut(statut ?? "EN_COURS");
      toast.success(
        statut === "VALIDE"
          ? "Check-list validée — Le véhicule passe au diagnostic"
          : "Check-list enregistrée avec succès",
      );
    } catch (error) {
      console.error("Save checklist error:", error);
      toast.error("Erreur réseau lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  }

  /* Statut helpers */
  const statutLabel = (statut: string) => {
    const map: Record<string, string> = {
      EN_ATTENTE: "En attente",
      EN_COURS: "En cours",
      VALIDE: "Validé",
      TERMINEE: "Terminée",
      ECHEC: "Échec",
      ANNULE: "Annulée",
    };
    return map[statut] ?? statut;
  };

  const statutColor = (statut: string) => {
    if (statut === "VALIDE" || statut === "TERMINEE")
      return "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200";
    if (statut === "EN_COURS") return "bg-sky-100 text-sky-700 ring-1 ring-sky-200";
    if (statut === "ECHEC" || statut === "ANNULE")
      return "bg-red-100 text-red-700 ring-1 ring-red-200";
    return "bg-amber-100 text-amber-700 ring-1 ring-amber-200";
  };

  const travailStatutLabel = (s: string) =>
    s === "A_FAIRE" ? "À faire" : s === "EN_COURS" ? "En cours" : s === "TERMINE" ? "Terminé" : "—";
  const travailStatutColor = (s: string) =>
    s === "A_FAIRE"
      ? "bg-amber-100 text-amber-700 ring-1 ring-amber-200"
      : s === "EN_COURS"
        ? "bg-sky-100 text-sky-700 ring-1 ring-sky-200"
        : s === "TERMINE"
          ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200"
          : "bg-slate-100 text-slate-400";

  /* Stats */
  const totalVehicles = voitures.length;
  const pendingCount = voitures.filter((v) => !v.etapeJob || v.etapeJob === "FICHE_RECEPTION").length;
  const controlledCount = voitures.filter((v) => v.etapeJob && v.etapeJob !== "FICHE_RECEPTION").length;

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-x-hidden bg-gradient-to-b from-sky-50/40 via-slate-50 to-slate-100/60">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[min(100%,72rem)] -translate-x-1/2 rounded-full bg-sky-400/[0.06] blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute top-40 right-0 h-60 w-60 rounded-full bg-emerald-400/[0.04] blur-3xl" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        {/* ═══════════ Hero Header ═══════════ */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/40 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 px-4 py-5 shadow-xl shadow-slate-900/20 sm:px-7 sm:py-6">
          {/* Decorative grid pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" aria-hidden />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-200">
                  Service Après-Vente
                </span>
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Contrôle à la réception
                </h1>
                <p className="max-w-md text-sm leading-relaxed text-slate-400">
                  Sélectionnez un véhicule, consultez les travaux demandés puis complétez la check-list de contrôle à l&apos;arrivée.
                </p>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 backdrop-blur-sm transition hover:bg-white/[0.08]">
                <div className="mb-1 flex items-center gap-1.5">
                  <TrendingUp className="h-3 w-3 text-slate-400" />
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Total</p>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums text-white">
                  {loading ? "—" : totalVehicles}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-500/15 bg-amber-500/[0.06] px-4 py-3 backdrop-blur-sm transition hover:bg-amber-500/[0.1]">
                <div className="mb-1 flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-amber-300/70" />
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-amber-300/70">En attente</p>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">
                  {loading ? "—" : pendingCount}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.06] px-4 py-3 backdrop-blur-sm transition hover:bg-emerald-500/[0.1]">
                <div className="mb-1 flex items-center gap-1.5">
                  <CircleCheck className="h-3 w-3 text-emerald-300/70" />
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-300/70">Contrôlés</p>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums text-emerald-300">
                  {loading ? "—" : controlledCount}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════ Search + Filter Bar ═══════════ */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/5 transition focus-within:border-sky-300 focus-within:ring-2 focus-within:ring-sky-100">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher par modèle, immatriculation, client, dossier..."
                  className="h-10 w-full rounded-xl border-0 bg-transparent pl-10 pr-9 text-sm text-slate-800 placeholder-slate-400 shadow-none focus:outline-none focus:ring-0"
                />
                {searchTerm ? (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilterChip(chip.key)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-semibold transition-all",
                  filterChip === chip.key
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-700",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* ═══════════ Main Layout ═══════════ */}
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          {/* ── Left: Vehicle Selector ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Car className="h-4 w-4 text-sky-600" />
                Véhicules
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
                  {filteredVoitures.length}
                </span>
              </h2>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white py-14 shadow-sm">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 shadow-inner">
                  <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
                </div>
                <p className="text-sm font-medium text-slate-400">Chargement des véhicules...</p>
              </div>
            ) : filteredVoitures.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                  <Car className="h-8 w-8 text-slate-300" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-700">
                  {searchTerm || filterChip !== "ALL" ? "Aucun véhicule trouvé" : "Aucun véhicule enregistré"}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  {searchTerm || filterChip !== "ALL"
                    ? "Essayez un autre terme de recherche ou filtre."
                    : "Les véhicules apparaîtront ici une fois créés."}
                </p>
              </div>
            ) : (
              <div className="max-h-[calc(100vh-18rem)] space-y-2.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {filteredVoitures.map((v) => {
                  const active = v.id === selectedVoitureId;
                  const clientName = v.ClientSAV
                    ? `${v.ClientSAV.prenom} ${v.ClientSAV.nom}`
                    : "Client inconnu";
                  const initials = v.ClientSAV
                    ? `${v.ClientSAV.prenom?.[0] || ""}${v.ClientSAV.nom?.[0] || ""}`.toUpperCase()
                    : "?";
                  const isControlled = v.etapeJob && v.etapeJob !== "FICHE_RECEPTION";

                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVoitureId(v.id)}
                      className={cn(
                        "group relative flex w-full flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200",
                        active
                          ? "border-sky-500 bg-white shadow-lg shadow-sky-500/10 ring-1 ring-sky-400/30"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md",
                      )}
                    >
                      {/* Accent bar */}
                      <div
                        className={cn(
                          "absolute left-0 top-0 h-full w-1 transition-all",
                          active
                            ? "bg-gradient-to-b from-sky-500 to-blue-600"
                            : "bg-slate-200 group-hover:bg-slate-300",
                        )}
                      />

                      <div className="flex flex-col gap-2.5 p-3.5 pl-4.5">
                        {/* Top row: model + status */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all",
                                active
                                  ? "bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-md shadow-sky-500/20"
                                  : "bg-slate-100 text-slate-500 group-hover:bg-slate-200",
                              )}
                            >
                              <Car className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className={cn("truncate text-sm font-bold", active ? "text-sky-950" : "text-slate-800")}>
                                {v.model}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1">
                                <Hash className="h-2.5 w-2.5 text-slate-300" />
                                <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  {v.immatriculation || "Sans immat."}
                                </span>
                              </div>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider transition",
                              isControlled
                                ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                                : "bg-amber-50 text-amber-600 ring-1 ring-amber-200",
                            )}
                          >
                            <CircleDot className="h-2.5 w-2.5" />
                            {isControlled ? "Contrôlé" : "En attente"}
                          </span>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-slate-100" />

                        {/* Bottom row: client + tags */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                                active ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500",
                              )}
                            >
                              {initials}
                            </span>
                            <span className="truncate text-[11px] font-medium text-slate-500">{clientName}</span>
                          </div>
                          <div className="flex items-center gap-1">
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
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Right: Detail Panel ── */}
          {selectedVoiture ? (
            <div className="space-y-5">
              {/* Vehicle header banner */}
              <div className="relative overflow-hidden rounded-3xl border border-slate-800/40 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-lg shadow-slate-900/15">
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.03]"
                  style={{
                    backgroundImage:
                      "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                  aria-hidden
                />
                <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-sky-500/15 blur-3xl" aria-hidden />

                <div className="relative px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-lg shadow-sky-500/25">
                          <Car className="h-6 w-6" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="truncate text-lg font-bold text-white sm:text-xl">
                            {selectedVoiture.model}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs font-bold tracking-wider text-sky-300 ring-1 ring-sky-500/20">
                              {selectedVoiture.immatriculation || "Sans immat."}
                            </span>
                            {selectedVoiture.motorisation ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                                <MotorisationIcon value={selectedVoiture.motorisation} className="h-3 w-3" />
                                {selectedVoiture.motorisation}
                              </span>
                            ) : null}
                            {selectedVoiture.couleur ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                                <Palette className="h-3 w-3" />
                                {selectedVoiture.couleur}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      {selectedVoiture.ClientSAV ? (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-[3.75rem] text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <User className="h-3 w-3 text-slate-500" />
                            <span className="font-medium text-slate-300">
                              {selectedVoiture.ClientSAV.prenom} {selectedVoiture.ClientSAV.nom}
                            </span>
                          </span>
                          <span className="text-slate-600">|</span>
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="h-3 w-3 text-slate-500" />
                            <span className="text-slate-500">Dossier {selectedVoiture.ClientSAV.numeroDossier}</span>
                          </span>
                        </div>
                      ) : (
                        <p className="pl-[3.75rem] text-xs text-slate-500">Client inconnu</p>
                      )}
                    </div>

                    {/* Checklist statut badge */}
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Statut check-list</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold",
                            statutColor(checklistStatut),
                          )}
                        >
                          <CircleDot className="h-3 w-3" />
                          {statutLabel(checklistStatut)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ═══ Section 01: Travaux demandés ═══ */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-blue-700 text-white shadow-md shadow-sky-500/15">
                    <ClipboardList className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-600">Section 01</p>
                      <span className="h-px flex-1 bg-gradient-to-r from-sky-200 to-transparent" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800 sm:text-lg">Travaux demandés</h3>
                  </div>
                </div>

                {travauxLoading ? (
                  <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-8 shadow-sm">
                    <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
                    <p className="text-sm text-slate-400">Chargement des travaux...</p>
                  </div>
                ) : allTravaux.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                      <ClipboardList className="h-6 w-6 text-slate-300" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-400">
                      Aucun travail demandé dans la fiche de réception.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto sm:block">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/50 text-left text-xs text-slate-400">
                            <th className="py-3 pr-3 pl-5 font-semibold">#</th>
                            <th className="px-3 py-3 font-semibold">Travail demandé</th>
                            <th className="px-3 py-3 font-semibold">Observation</th>
                            <th className="px-3 py-3 font-semibold">Statut</th>
                            <th className="py-3 pl-3 pr-5 font-semibold">Fiche</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allTravaux.map((row, idx) => (
                            <tr
                              key={idx}
                              className="border-b border-slate-50 transition hover:bg-sky-50/30 last:border-0"
                            >
                              <td className="py-3 pr-3 pl-5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                                  {idx + 1}
                                </span>
                              </td>
                              <td className="px-3 py-3 font-semibold text-slate-700">{row.demande || "—"}</td>
                              <td className="px-3 py-3 text-slate-500">{row.observation || "—"}</td>
                              <td className="px-3 py-3">
                                {row.statut ? (
                                  <span
                                    className={cn(
                                      "inline-block rounded-lg px-2.5 py-0.5 text-xs font-semibold",
                                      travailStatutColor(row.statut),
                                    )}
                                  >
                                    {travailStatutLabel(row.statut)}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="py-3 pl-3 pr-5 text-xs text-slate-400">{row.ficheNumero}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {/* Mobile cards */}
                    <div className="space-y-2 p-3 sm:hidden">
                      {allTravaux.map((row, idx) => (
                        <div key={idx} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3">
                          <div className="flex items-start gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-[10px] font-bold text-slate-500">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-700">{row.demande || "—"}</p>
                              {row.observation ? (
                                <p className="mt-1 text-xs text-slate-400">{row.observation}</p>
                              ) : null}
                              <div className="mt-1.5 flex items-center gap-2">
                                {row.statut ? (
                                  <span
                                    className={cn(
                                      "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                                      travailStatutColor(row.statut),
                                    )}
                                  >
                                    {travailStatutLabel(row.statut)}
                                  </span>
                                ) : null}
                                <span className="text-[10px] text-slate-300">Fiche {row.ficheNumero}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ═══ Section 02: Contrôle à l'arrivée ═══ */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-500/15">
                      <ClipboardCheck className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">Section 02</p>
                        <span className="h-px flex-1 bg-gradient-to-r from-emerald-200 to-transparent" />
                      </div>
                      <h3 className="text-base font-bold text-slate-800 sm:text-lg">Contrôle à l&apos;arrivée</h3>
                    </div>
                  </div>
                </div>

                {!checklistLoaded ? (
                  <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-8 shadow-sm">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                    <p className="text-sm text-slate-400">Chargement de la check-list...</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    {/* Progress header */}
                    <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-slate-50 to-sky-50/30 px-4 py-4 sm:px-6">
                      <div className="flex items-center gap-4">
                        <ProgressRing progress={progressPercent} size={64} stroke={6} label="complet" />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-bold text-slate-700">Progression globale</p>
                            <p className="font-mono text-sm font-bold tabular-nums text-sky-700">
                              {checkedCount} / {totalCount}
                            </p>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-emerald-500 transition-[width] duration-500 ease-out"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {checkedCount === 0
                              ? "Aucun point vérifié pour le moment"
                              : checkedCount === totalCount
                                ? "Tous les points sont vérifiés — Vous pouvez valider"
                                : `${totalCount - checkedCount} point(s) restant(s)`}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5">
                      {/* General info fields */}
                      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                          <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <Gauge className="h-3.5 w-3.5 text-slate-400" />
                            Kilométrage (km)
                          </label>
                          <Input
                            type="number"
                            value={kilometrage}
                            onChange={(e) => setKilometrage(e.target.value)}
                            placeholder="0"
                            className="h-10 border-slate-200 bg-white text-sm font-medium tabular-nums"
                          />
                        </div>
                        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                          <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <Fuel className="h-3.5 w-3.5 text-slate-400" />
                            Niveau de carburant
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {NIVEAU_CARBURANT_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setNiveauCarburant(niveauCarburant === opt ? null : opt)}
                                className={cn(
                                  "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                                  niveauCarburant === opt
                                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                                )}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Photos du véhicule */}
                      <div className="mb-5 rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <Camera className="h-3.5 w-3.5 text-slate-400" />
                            Photos du véhicule
                            {photos.length > 0 ? (
                              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
                                {photos.length}
                              </span>
                            ) : null}
                          </label>
                          <button
                            type="button"
                            onClick={openCameraDialog}
                            disabled={startingCamera || uploadingPhoto}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-700 px-3 text-xs font-semibold text-white shadow-sm shadow-sky-500/20 transition-all hover:shadow-md active:scale-[0.98] disabled:opacity-50"
                          >
                            {startingCamera || uploadingPhoto ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Camera className="h-3.5 w-3.5" />
                            )}
                            {photos.length > 0 ? "Ajouter" : "Prendre une photo"}
                          </button>
                        </div>

                        {photosLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6">
                            <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                            <span className="text-xs text-slate-400">Chargement des photos...</span>
                          </div>
                        ) : photos.length === 0 ? (
                          <button
                            type="button"
                            onClick={openCameraDialog}
                            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-white/60 px-4 py-8 transition-all hover:border-sky-300 hover:bg-sky-50/40 active:scale-[0.99]"
                          >
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                              <ImagePlus className="h-5 w-5" />
                            </span>
                            <span className="text-xs font-semibold text-slate-600">
                              Aucune photo pour ce véhicule
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Photographiez l&apos;état du véhicule à son arrivée
                            </span>
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                            {photos.map((url) => (
                              <div
                                key={url}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={url}
                                  alt="Photo du véhicule"
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 flex items-start justify-end gap-1 bg-gradient-to-b from-slate-900/50 via-transparent to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                  <button
                                    type="button"
                                    onClick={() => setLightboxUrl(url)}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white active:scale-95"
                                    title="Agrandir"
                                  >
                                    <Maximize2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void removeCarPhoto(url)}
                                    disabled={deletingPhotoUrl === url}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-600 shadow-sm backdrop-blur transition hover:bg-red-50 active:scale-95 disabled:opacity-60"
                                    title="Supprimer"
                                  >
                                    {deletingPhotoUrl === url ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Checklist sections */}
                      <div className="space-y-2.5">
                        {CHECKLIST_SECTIONS.map((section, sIdx) => (
                          <ChecklistSection
                            key={sIdx}
                            index={sIdx}
                            title={section.title}
                            fields={section.fields}
                            values={checklistValues}
                            onToggle={toggleCheck}
                            defaultOpen={sIdx === 0}
                          />
                        ))}
                      </div>

                      {/* Observations */}
                      <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                        <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <ClipboardPlus className="h-3.5 w-3.5 text-slate-400" />
                          Observations générales
                        </label>
                        <Textarea
                          rows={3}
                          value={observations}
                          onChange={(e) => setObservations(e.target.value)}
                          placeholder="Notes et observations sur l'état général du véhicule..."
                          className="border-slate-200 bg-white text-sm"
                        />
                      </div>

                      {/* Submit bar */}
                      <div className="sticky bottom-0 z-10 mt-5 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3.5 shadow-[0_-4px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="hidden items-center gap-2 sm:flex">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "flex h-2 w-2 rounded-full",
                                progressPercent === 100 ? "bg-emerald-500" : progressPercent > 0 ? "bg-sky-500" : "bg-slate-300",
                              )}
                            />
                            <p className="text-xs font-medium text-slate-500">
                              {checkedCount} point(s) sur {totalCount}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-1 gap-2.5 sm:flex-none">
                          <button
                            type="button"
                            onClick={() => handleSaveChecklist("EN_COURS")}
                            disabled={saving}
                            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:flex-none"
                          >
                            {saving ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                            Enregistrer
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveChecklist("VALIDE")}
                            disabled={saving}
                            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 text-sm font-semibold text-white shadow-md shadow-emerald-500/20 transition-all hover:shadow-lg hover:shadow-emerald-500/25 active:scale-[0.98] disabled:opacity-50 sm:flex-none"
                          >
                            {saving ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Valider le contrôle
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white/50 px-6 py-20 text-center shadow-sm lg:flex">
              <div className="space-y-3">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200">
                  <ClipboardCheck className="h-10 w-10 text-slate-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-600">Aucun véhicule sélectionné</h3>
                  <p className="max-w-xs text-sm text-slate-400">
                    Sélectionnez un véhicule dans la liste à gauche pour commencer le contrôle.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Hidden native camera input (fallback) ── */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          if (file) void uploadCarPhoto(file);
          e.target.value = "";
        }}
      />

      {/* ── Camera / gallery dialog ── */}
      <Dialog
        open={cameraDialogOpen}
        onOpenChange={(open) => {
          if (!open) closeCameraDialog();
        }}
      >
        <DialogContent className="max-h-[min(92vh,760px)] gap-0 overflow-y-auto rounded-3xl border-slate-200/80 p-0 sm:max-w-lg">
          <div className="border-b border-slate-100 bg-gradient-to-r from-sky-50/80 via-white to-blue-50/40 px-6 py-5">
            <DialogHeader className="space-y-1 text-left">
              <DialogTitle className="text-xl font-bold text-slate-900">
                Photographier le véhicule
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600 sm:text-sm">
                {selectedVoiture
                  ? `Prenez une photo de ${selectedVoiture.model}${
                      selectedVoiture.immatriculation ? ` (${selectedVoiture.immatriculation})` : ""
                    }.`
                  : "Prenez une photo du véhicule."}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-4 px-6 py-5">
            {uploadingPhoto ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12">
                <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
                <p className="text-sm font-medium text-slate-500">Enregistrement de la photo…</p>
              </div>
            ) : cameraOpen && cameraStream ? (
              <CameraCapture
                initialStream={cameraStream}
                onCapture={(file) => {
                  void uploadCarPhoto(file);
                }}
                onCancel={closeCameraDialog}
                onStreamChange={replaceCameraStream}
                onNativeFallback={() => {
                  closeLiveCamera();
                  cameraInputRef.current?.click();
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void openLiveCamera()}
                  disabled={startingCamera}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/40 p-6 transition-all hover:bg-sky-50 active:scale-95 disabled:opacity-70"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-md">
                    {startingCamera ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Camera className="h-5 w-5" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-sky-950">
                    {startingCamera ? "Ouverture…" : "Prendre une photo"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-6 transition-all hover:border-slate-400 hover:bg-slate-100 active:scale-95"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-700 text-white shadow-md">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">Galerie / Fichier</span>
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Photo lightbox ── */}
      <Dialog open={!!lightboxUrl} onOpenChange={(open) => !open && setLightboxUrl(null)}>
        <DialogContent className="max-w-3xl overflow-hidden rounded-2xl p-2 sm:p-3">
          <DialogHeader className="sr-only">
            <DialogTitle>Aperçu photo</DialogTitle>
          </DialogHeader>
          {lightboxUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={lightboxUrl}
              alt="Photo du véhicule"
              className="max-h-[80vh] w-full rounded-xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
