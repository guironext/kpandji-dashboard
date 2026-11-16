"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { ChevronDown, Loader2, Save, Eraser, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export interface FicheReceptionFormData {
  clientSAVId?: string;
  voitureSAVId?: string;
  nomPrenom?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  societe?: string;
  marque?: string;
  modele?: string;
  immatriculation?: string;
  vinChassis?: string;
  couleur?: string;
}

const MOTIF_OPTIONS = [
  { key: "ENTRETIEN", label: "Entretien périodique" },
  { key: "REVISION", label: "Révision" },
  { key: "DIAGNOSTIC", label: "Diagnostic" },
  { key: "REPARATION", label: "Réparation" },
] as const;

const CARBURANT_OPTIONS = [
  { key: "ESSENCE", label: "Essence" },
  { key: "DIESEL", label: "Diesel" },
  { key: "HYBRIDE", label: "Hybride" },
  { key: "ELECTRIQUE", label: "Électrique" },
] as const;

const NIVEAU_OPTIONS = [
  { key: "1/4", label: "1/4" },
  { key: "1/2", label: "1/2" },
  { key: "3/4", label: "3/4" },
  { key: "PLEIN", label: "Plein" },
] as const;

const ACCESSOIRE_OPTIONS = [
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

const CONTROLE_POINTS = [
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

const ETAT_OPTIONS = [
  { key: "OK", label: "OK" },
  { key: "ANOM", label: "Anom." },
  { key: "NA", label: "N/A" },
] as const;

/* ─── Collapsible section ─── */
function CollapsibleSection({
  num,
  title,
  children,
  defaultOpen = false,
}: {
  num: number;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-slate-50 sm:px-4"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold text-white">
          {num}
        </span>
        <span className="flex-1 text-sm font-bold text-slate-800">{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="border-t border-slate-50 px-3 pb-4 pt-3 sm:px-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function EtatBadge({
  value,
  active,
  onClick,
}: {
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md px-2.5 py-1 text-[11px] font-medium transition sm:text-xs",
        active
          ? value === "OK"
            ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
            : value === "ANOM"
              ? "bg-red-100 text-red-700 ring-1 ring-red-300"
              : "bg-slate-200 text-slate-600 ring-1 ring-slate-300"
          : "bg-slate-50 text-slate-300 hover:bg-slate-100",
      )}
    >
      {value === "ANOM" ? "Anom." : value}
    </button>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="mb-1 block text-[11px] font-medium text-slate-500 sm:text-xs">
      {children}
    </Label>
  );
}

function ChipButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
        active
          ? "border-slate-900 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
      )}
    >
      {children}
    </button>
  );
}

function CheckChip({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition sm:py-1.5",
        checked
          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
      )}
    >
      <Checkbox checked={checked} onCheckedChange={onChange} />
      {label}
    </label>
  );
}

/* ─── Electronic signature pad (canvas) ─── */
function SignaturePad({
  value,
  onChange,
  label,
}: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [hasStrokes, setHasStrokes] = useState(Boolean(value));

  // Restore existing signature image when value is set externally
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas resolution for crisp drawing
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";

    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getPointerPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPointerPos(e);
  }

  function draw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const point = getPointerPos(e);
    const last = lastPointRef.current;
    if (last) {
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
    lastPointRef.current = point;
    if (!hasStrokes) setHasStrokes(true);
  }

  function endDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    drawingRef.current = false;
    lastPointRef.current = null;
    // Save to data URL
    const canvas = canvasRef.current;
    if (canvas && hasStrokes) {
      onChange(canvas.toDataURL("image/png"));
    }
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setHasStrokes(false);
    onChange(null);
  }

  function confirm() {
    const canvas = canvasRef.current;
    if (canvas && hasStrokes) {
      onChange(canvas.toDataURL("image/png"));
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <FieldLabel>{label}</FieldLabel>
        {hasStrokes ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={confirm}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600 transition hover:bg-emerald-100"
            >
              <Check className="h-3 w-3" />
              Confirmer
            </button>
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100"
            >
              <Eraser className="h-3 w-3" />
              Effacer
            </button>
          </div>
        ) : null}
      </div>
      <div
        className={cn(
          "relative rounded-lg border-2 border-dashed transition",
          hasStrokes
            ? "border-emerald-300 bg-emerald-50/20"
            : "border-slate-200 bg-slate-50/40",
        )}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={startDraw}
          onPointerMove={draw}
          onPointerUp={endDraw}
          onPointerLeave={endDraw}
          className="block h-28 w-full cursor-crosshair touch-none rounded-lg sm:h-32"
        />
        {!hasStrokes ? (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-300">
            Signez ici avec votre doigt ou la souris
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function FicheReceptionForm({
  initialData,
  onSaved,
}: {
  initialData: FicheReceptionFormData;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const { user, isLoaded } = useUser();

  // Header
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [heure, setHeure] = useState(
    new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
  );
  const [receptionnaire, setReceptionnaire] = useState("");

  // Auto-fill receptionnaire with the connected user's name
  useEffect(() => {
    if (isLoaded && user) {
      const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      if (fullName) setReceptionnaire(fullName);
    }
  }, [isLoaded, user]);

  // Section 1 — Client
  const [nomPrenom, setNomPrenom] = useState(initialData.nomPrenom ?? "");
  const [telephone, setTelephone] = useState(initialData.telephone ?? "");
  const [email, setEmail] = useState(initialData.email ?? "");
  const [adresse, setAdresse] = useState(initialData.adresse ?? "");
  const [societe, setSociete] = useState(initialData.societe ?? "");

  // Section 2 — Vehicle
  const [marque, setMarque] = useState(initialData.marque ?? "KPANDJI");
  const [modele, setModele] = useState(initialData.modele ?? "");
  const [versionAnnee, setVersionAnnee] = useState("");
  const [immatriculation, setImmatriculation] = useState(initialData.immatriculation ?? "");
  const [vinChassis, setVinChassis] = useState(initialData.vinChassis ?? "");
  const [couleur, setCouleur] = useState(initialData.couleur ?? "");
  const [kilometrage, setKilometrage] = useState("");
  const [carburant, setCarburant] = useState<string | null>(null);
  const [niveauCarburant, setNiveauCarburant] = useState<string | null>(null);

  // Section 3 — Motif
  const [motifs, setMotifs] = useState<string[]>([]);
  const [motifAutre, setMotifAutre] = useState("");
  const [symptomes, setSymptomes] = useState("");

  // Section 4 — Controles
  const [controles, setControles] = useState<Record<string, { etat: string; observation: string }>>(
    () => {
      const init: Record<string, { etat: string; observation: string }> = {};
      for (const p of CONTROLE_POINTS) init[p.key] = { etat: "", observation: "" };
      return init;
    },
  );

  // Section 5 — Accessoires
  const [accessoires, setAccessoires] = useState<string[]>([]);
  const [autresAccessoires, setAutresAccessoires] = useState("");

  // Section 6 — Travaux
  const [travaux, setTravaux] = useState<{ demande: string; observation: string; statut: string }[]>(
    Array.from({ length: 5 }, () => ({ demande: "", observation: "", statut: "" })),
  );

  // Section 7 — Validation
  const [nomReceptionnaire, setNomReceptionnaire] = useState("");
  const [fonctionReceptionnaire, setFonctionReceptionnaire] = useState("");
  const [signatureReceptionnaire, setSignatureReceptionnaire] = useState<string | null>(null);
  const [nomClientValidation, setNomClientValidation] = useState(
    initialData.nomPrenom ?? "",
  );
  const [signatureClient, setSignatureClient] = useState<string | null>(null);

  // Auto-fill nomReceptionnaire (validation section) with the connected user's name
  useEffect(() => {
    if (isLoaded && user) {
      const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      if (fullName) setNomReceptionnaire(fullName);
    }
  }, [isLoaded, user]);

  function toggleArrayItem(arr: string[], value: string): string[] {
    return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
  }

  function toggleControleEtat(key: string, etat: string) {
    setControles((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        etat: prev[key]?.etat === etat ? "" : etat,
      },
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const body = {
      clientSAVId: initialData.clientSAVId,
      voitureSAVId: initialData.voitureSAVId,
      date,
      heure,
      receptionnaire,
      nomPrenom,
      telephone,
      email,
      adresse,
      societe,
      marque,
      modele,
      versionAnnee,
      immatriculation,
      vinChassis,
      couleur,
      kilometrage: kilometrage || undefined,
      carburant,
      niveauCarburant,
      motifs,
      motifAutre,
      symptomes,
      controles,
      accessoires,
      autresAccessoires,
      travaux: travaux.filter((t) => t.demande || t.observation),
      nomReceptionnaire,
      fonctionReceptionnaire,
      signatureReceptionnaire,
      nomClientValidation,
      signatureClient,
    };

    try {
      const res = await fetch("/api/sav/fiche-reception", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Erreur lors de l'enregistrement");
        return;
      }
      toast.success("Fiche de réception enregistrée");
      onSaved();
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      {/* ── Form header banner ── */}
      <div className="rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-4 text-white">
        <h3 className="text-sm font-bold sm:text-base">Fiche de réception véhicule</h3>
        <p className="mt-0.5 text-xs text-slate-300">
          Renseignez les sections ci-dessous puis validez pour activer cette étape.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Heure
            </label>
            <input
              value={heure}
              onChange={(e) => setHeure(e.target.value)}
              placeholder="HH:MM"
              className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Réceptionnaire
            </label>
            <input
              value={receptionnaire}
              onChange={(e) => setReceptionnaire(e.target.value)}
              placeholder="Nom"
              className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* ── Section 1 — Client ── */}
      <CollapsibleSection num={1} title="Identification du client" defaultOpen>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel>Nom et prénom</FieldLabel>
            <Input value={nomPrenom} onChange={(e) => setNomPrenom(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Téléphone</FieldLabel>
            <Input value={telephone} onChange={(e) => setTelephone(e.target.value)} />
          </div>
          <div>
            <FieldLabel>E-mail</FieldLabel>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Société</FieldLabel>
            <Input value={societe} onChange={(e) => setSociete(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Adresse</FieldLabel>
            <Input value={adresse} onChange={(e) => setAdresse(e.target.value)} />
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Section 2 — Vehicle ── */}
      <CollapsibleSection num={2} title="Identification du véhicule" defaultOpen>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <FieldLabel>Marque</FieldLabel>
            <Input value={marque} onChange={(e) => setMarque(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Modèle</FieldLabel>
            <Input value={modele} onChange={(e) => setModele(e.target.value)} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <FieldLabel>Version / Année</FieldLabel>
            <Input value={versionAnnee} onChange={(e) => setVersionAnnee(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Immatriculation</FieldLabel>
            <Input value={immatriculation} onChange={(e) => setImmatriculation(e.target.value)} />
          </div>
          <div>
            <FieldLabel>VIN / Châssis</FieldLabel>
            <Input value={vinChassis} onChange={(e) => setVinChassis(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Couleur</FieldLabel>
            <Input value={couleur} onChange={(e) => setCouleur(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Kilométrage (km)</FieldLabel>
            <Input
              type="number"
              value={kilometrage}
              onChange={(e) => setKilometrage(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="col-span-2">
            <FieldLabel>Carburant</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {CARBURANT_OPTIONS.map((opt) => (
                <ChipButton
                  key={opt.key}
                  active={carburant === opt.key}
                  onClick={() => setCarburant(carburant === opt.key ? null : opt.key)}
                >
                  {opt.label}
                </ChipButton>
              ))}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <FieldLabel>Niveau carburant</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {NIVEAU_OPTIONS.map((opt) => (
                <ChipButton
                  key={opt.key}
                  active={niveauCarburant === opt.key}
                  onClick={() => setNiveauCarburant(niveauCarburant === opt.key ? null : opt.key)}
                >
                  {opt.label}
                </ChipButton>
              ))}
            </div>
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Section 3 — Motif ── */}
      <CollapsibleSection num={3} title="Motif de la visite">
        <div className="flex flex-wrap gap-2">
          {MOTIF_OPTIONS.map((opt) => (
            <CheckChip
              key={opt.key}
              checked={motifs.includes(opt.key)}
              onChange={() => setMotifs((prev) => toggleArrayItem(prev, opt.key))}
              label={opt.label}
            />
          ))}
        </div>
        <div className="mt-3">
          <FieldLabel>Autre motif</FieldLabel>
          <Input value={motifAutre} onChange={(e) => setMotifAutre(e.target.value)} />
        </div>
        <div className="mt-3">
          <FieldLabel>Symptômes / réclamation</FieldLabel>
          <Textarea
            rows={2}
            value={symptomes}
            onChange={(e) => setSymptomes(e.target.value)}
            placeholder="Description détaillée des symptômes signalés par le client..."
          />
        </div>
      </CollapsibleSection>

      {/* ── Section 4 — Contrôle ── */}
      <CollapsibleSection num={4} title="Contrôle à la réception">
        {/* Mobile: card layout */}
        <div className="space-y-2 sm:hidden">
          {CONTROLE_POINTS.map((point) => (
            <div key={point.key} className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">{point.label}</span>
                <div className="flex gap-1">
                  {ETAT_OPTIONS.map((etat) => (
                    <EtatBadge
                      key={etat.key}
                      value={etat.key}
                      active={controles[point.key]?.etat === etat.key}
                      onClick={() => toggleControleEtat(point.key, etat.key)}
                    />
                  ))}
                </div>
              </div>
              <Input
                value={controles[point.key]?.observation ?? ""}
                onChange={(e) =>
                  setControles((prev) => ({
                    ...prev,
                    [point.key]: { ...prev[point.key], observation: e.target.value },
                  }))
                }
                placeholder="Observation..."
                className="mt-2 h-8 text-xs"
              />
            </div>
          ))}
        </div>
        {/* Desktop: table layout */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-400">
                <th className="py-1.5 pr-3 font-medium">Point</th>
                <th className="px-1 py-1.5 font-medium">État</th>
                <th className="py-1.5 pl-3 font-medium">Observations</th>
              </tr>
            </thead>
            <tbody>
              {CONTROLE_POINTS.map((point) => (
                <tr key={point.key} className="border-b border-slate-50">
                  <td className="py-1.5 pr-3 font-medium text-slate-700">{point.label}</td>
                  <td className="px-1 py-1.5">
                    <div className="flex gap-1">
                      {ETAT_OPTIONS.map((etat) => (
                        <EtatBadge
                          key={etat.key}
                          value={etat.key}
                          active={controles[point.key]?.etat === etat.key}
                          onClick={() => toggleControleEtat(point.key, etat.key)}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-1.5 pl-3">
                    <Input
                      value={controles[point.key]?.observation ?? ""}
                      onChange={(e) =>
                        setControles((prev) => ({
                          ...prev,
                          [point.key]: { ...prev[point.key], observation: e.target.value },
                        }))
                      }
                      placeholder="—"
                      className="h-7 text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      {/* ── Section 5 — Accessoires ── */}
      <CollapsibleSection num={5} title="Accessoires et documents remis">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {ACCESSOIRE_OPTIONS.map((opt) => (
            <CheckChip
              key={opt.key}
              checked={accessoires.includes(opt.key)}
              onChange={() => setAccessoires((prev) => toggleArrayItem(prev, opt.key))}
              label={opt.label}
            />
          ))}
        </div>
        <div className="mt-3">
          <FieldLabel>Autres accessoires</FieldLabel>
          <Input
            value={autresAccessoires}
            onChange={(e) => setAutresAccessoires(e.target.value)}
            placeholder="Préciser..."
          />
        </div>
      </CollapsibleSection>

      {/* ── Section 6 — Travaux ── */}
      <CollapsibleSection num={6} title="Travaux demandés / Ordre de travail">
        <div className="space-y-1.5">
          {travaux.map((row, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-1.5 rounded-lg bg-slate-50/50 p-2 sm:grid sm:grid-cols-12 sm:items-center sm:gap-1.5 sm:px-2 sm:py-1"
            >
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-200 text-[10px] font-bold text-slate-500">
                  {idx + 1}
                </span>
                <Input
                  value={row.demande}
                  onChange={(e) =>
                    setTravaux((prev) =>
                      prev.map((t, i) => (i === idx ? { ...t, demande: e.target.value } : t)),
                    )
                  }
                  placeholder="Travail demandé..."
                  className="h-8 flex-1 text-xs"
                />
              </div>
              <Input
                value={row.observation}
                onChange={(e) =>
                  setTravaux((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, observation: e.target.value } : t)),
                  )
                }
                placeholder="Obs. / diagnostic..."
                className="h-8 text-xs sm:col-span-5"
              />
              <select
                value={row.statut}
                onChange={(e) =>
                  setTravaux((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, statut: e.target.value } : t)),
                  )
                }
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs sm:col-span-3"
              >
                <option value="">— Statut —</option>
                <option value="A_FAIRE">À faire</option>
                <option value="EN_COURS">En cours</option>
                <option value="TERMINE">Terminé</option>
              </select>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* ── Section 7 — Validation et signatures ── */}
      <CollapsibleSection num={7} title="Validation et signatures" defaultOpen>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Left — Réceptionnaire */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-900 text-[10px] font-bold text-white">
                R
              </span>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Réceptionnaire
              </h4>
            </div>
            <div className="space-y-2.5">
              <div>
                <FieldLabel>Nom du réceptionnaire</FieldLabel>
                <Input
                  value={nomReceptionnaire}
                  onChange={(e) => setNomReceptionnaire(e.target.value)}
                  placeholder="Nom et prénom"
                />
              </div>
              <div>
                <FieldLabel>Fonction</FieldLabel>
                <Input
                  value={fonctionReceptionnaire}
                  onChange={(e) => setFonctionReceptionnaire(e.target.value)}
                  placeholder="Ex. Chef d'atelier"
                />
              </div>
              <SignaturePad
                label="Signature du réceptionnaire"
                value={signatureReceptionnaire}
                onChange={setSignatureReceptionnaire}
              />
            </div>
          </div>

          {/* Right — Client */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-700 text-[10px] font-bold text-white">
                C
              </span>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Client
              </h4>
            </div>
            <div className="space-y-2.5">
              <div>
                <FieldLabel>Nom du client</FieldLabel>
                <Input
                  value={nomClientValidation}
                  onChange={(e) => setNomClientValidation(e.target.value)}
                  placeholder="Nom et prénom du client"
                />
              </div>
              <div className="h-[38px]" aria-hidden="true" />
              {/* Spacer to align with the "Fonction" field on the left */}
              <SignaturePad
                label="Signature du client"
                value={signatureClient}
                onChange={setSignatureClient}
              />
            </div>
          </div>
        </div>

        {/* Validation note */}
        <div className="mt-3 rounded-lg bg-amber-50/60 px-3 py-2">
          <p className="text-[11px] leading-relaxed text-amber-700">
            En signant électroniquement, les deux parties reconnaissent avoir
            vérifié l&apos;état du véhicule et les informations consignées dans
            la présente fiche de réception.
          </p>
        </div>
      </CollapsibleSection>

      {/* ── Submit bar ── */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-3 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:px-4">
        <p className="hidden text-xs text-slate-400 sm:block">
          L&apos;enregistrement validera cette étape et passera à la suivante.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-50 sm:flex-none"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Enregistrer et valider
        </button>
      </div>
    </form>
  );
}
