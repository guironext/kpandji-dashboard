"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useUser } from "@clerk/nextjs";
import { ChevronDown, Loader2, Save, Eraser, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import PhotosReception from "./PhotosReception";
import { mergeFicheReceptionRows } from "@/lib/sav/mergeFicheReception";
import { KpandjiSheet } from "../ordre-reparation/KpandjiSheet";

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

/* ─── Collapsible section ─── */

function CollapsibleSection({
  num,
  title,
  children,
  defaultOpen = false,
  expanded = false,
}: {
  num: number;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  expanded?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const shown = expanded || open;
  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <button
        type="button"
        onClick={() => {
          if (!expanded) setOpen((value) => !value);
        }}
        className={cn(
          "flex w-full items-center gap-2.5 text-left transition hover:bg-slate-50",
          expanded ? "px-2.5 py-1.5" : "px-3 py-2.5 sm:px-4",
        )}
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold text-white">
          {num}
        </span>
        <span className="flex-1 text-sm font-bold text-slate-800">{title}</span>
        {expanded ? null : (
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        )}
      </button>
      {shown ? (
        <div className={cn("border-t border-slate-50", expanded ? "px-2.5 pb-2 pt-2" : "px-3 pb-4 pt-3 sm:px-4")}>
          {children}
        </div>
      ) : null}
    </div>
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
  compact = false,
}: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  label: string;
  compact?: boolean;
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
          className={cn(
            "block w-full cursor-crosshair touch-none rounded-lg",
            compact ? "h-16" : "h-28 sm:h-32",
          )}
        />
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="signature-print hidden h-28 w-full object-contain" />
        ) : null}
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
  title = "Fiche de réception véhicule",
  description = "Renseignez les sections ci-dessous puis validez pour activer cette étape.",
  sheets = false,
}: {
  initialData: FicheReceptionFormData;
  onSaved: () => void;
  title?: string;
  description?: string;
  sheets?: boolean;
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
      if (fullName) setReceptionnaire((current) => current.trim() || fullName);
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
  const [compagnieAssurance, setCompagnieAssurance] = useState("");
  const [typeAssurance, setTypeAssurance] = useState("");
  const [numeroAssurance, setNumeroAssurance] = useState("");
  const [kilometrage, setKilometrage] = useState("");
  const [carburant, setCarburant] = useState<string | null>(null);
  const [niveauCarburant, setNiveauCarburant] = useState<string | null>(null);

  // Section 3 — Motif
  const [motifs, setMotifs] = useState<string[]>([]);
  const [motifAutre, setMotifAutre] = useState("");
  const [symptomes, setSymptomes] = useState("");

  // Section 4 — Accessoires
  const [accessoires, setAccessoires] = useState<string[]>([]);
  const [autresAccessoires, setAutresAccessoires] = useState("");
  const [photos, setPhotos] = useState<string[]>(["", "", "", ""]);

  // Section 5 — Validation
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
      if (fullName) setNomReceptionnaire((current) => current.trim() || fullName);
    }
  }, [isLoaded, user]);

  useEffect(() => {
    const voitureSAVId = initialData.voitureSAVId;
    if (!voitureSAVId) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/sav/fiche-reception?voitureSAVId=${voitureSAVId}`);
        const json = await response.json();
        if (!response.ok || !json.success || cancelled) return;
        const fiche = mergeFicheReceptionRows<Record<string, unknown>>(json.data ?? []);
        if (!fiche || cancelled) return;
        const text = (value: unknown) => (typeof value === "string" ? value : "");
        const list = (value: unknown) =>
          Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
        if (typeof fiche.date === "string") setDate(fiche.date.slice(0, 10));
        if (text(fiche.heure)) setHeure(text(fiche.heure));
        if (text(fiche.receptionnaire)) setReceptionnaire(text(fiche.receptionnaire));
        if (text(fiche.nomPrenom)) setNomPrenom(text(fiche.nomPrenom));
        if (text(fiche.telephone)) setTelephone(text(fiche.telephone));
        if (text(fiche.email)) setEmail(text(fiche.email));
        if (text(fiche.adresse)) setAdresse(text(fiche.adresse));
        if (text(fiche.societe)) setSociete(text(fiche.societe));
        if (text(fiche.marque)) setMarque(text(fiche.marque));
        if (text(fiche.modele)) setModele(text(fiche.modele));
        if (text(fiche.versionAnnee)) setVersionAnnee(text(fiche.versionAnnee));
        if (text(fiche.immatriculation)) setImmatriculation(text(fiche.immatriculation));
        if (text(fiche.vinChassis)) setVinChassis(text(fiche.vinChassis));
        if (text(fiche.couleur)) setCouleur(text(fiche.couleur));
        if (text(fiche.compagnieAssurance)) setCompagnieAssurance(text(fiche.compagnieAssurance));
        if (text(fiche.typeAssurance)) setTypeAssurance(text(fiche.typeAssurance));
        if (text(fiche.numeroAssurance)) setNumeroAssurance(text(fiche.numeroAssurance));
        if (typeof fiche.kilometrage === "number") setKilometrage(String(fiche.kilometrage));
        if (text(fiche.carburant)) setCarburant(text(fiche.carburant));
        if (text(fiche.niveauCarburant)) setNiveauCarburant(text(fiche.niveauCarburant));
        if (list(fiche.motifs).length) setMotifs(list(fiche.motifs));
        if (text(fiche.motifAutre)) setMotifAutre(text(fiche.motifAutre));
        if (text(fiche.symptomes)) setSymptomes(text(fiche.symptomes));
        if (list(fiche.accessoires).length) setAccessoires(list(fiche.accessoires));
        if (text(fiche.autresAccessoires)) setAutresAccessoires(text(fiche.autresAccessoires));
        const photos = list(fiche.photos).slice(0, 4);
        if (photos.length) setPhotos([photos[0] ?? "", photos[1] ?? "", photos[2] ?? "", photos[3] ?? ""]);
        if (text(fiche.nomReceptionnaire)) setNomReceptionnaire(text(fiche.nomReceptionnaire));
        if (text(fiche.fonctionReceptionnaire)) setFonctionReceptionnaire(text(fiche.fonctionReceptionnaire));
        if (text(fiche.nomClientValidation)) setNomClientValidation(text(fiche.nomClientValidation));
        if (text(fiche.signatureReceptionnaire)) setSignatureReceptionnaire(text(fiche.signatureReceptionnaire));
        if (text(fiche.signatureClient)) setSignatureClient(text(fiche.signatureClient));
      } catch {
        /* The empty form stays usable when the fiche cannot be loaded. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialData.voitureSAVId]);

  function toggleArrayItem(arr: string[], value: string): string[] {
    return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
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
      compagnieAssurance,
      typeAssurance,
      numeroAssurance,
      kilometrage: kilometrage || undefined,
      carburant,
      niveauCarburant,
      motifs,
      motifAutre,
      symptomes,
      accessoires,
      autresAccessoires,
      photos: photos.filter((url) => url.length > 0),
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

  const page = (number: 1 | 2, label: string, content: ReactNode) =>
    sheets ? (
      <KpandjiSheet page={number} total={2} label={label}>
        {content}
      </KpandjiSheet>
    ) : (
      content
    );

  return (
    <form onSubmit={handleSubmit} className={sheets ? "flex flex-col gap-6" : "space-y-2.5"}>
      {page(1, "Client et véhicule", <div className="space-y-2.5">
      {/* ── Form header banner ── */}
      <div className="ordre-banner rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-4 text-white">
        <h3 className="text-sm font-bold sm:text-base">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-slate-300">{description}</p> : null}
        <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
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
      <CollapsibleSection num={1} title="Identification du client" defaultOpen expanded={sheets}>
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
      <CollapsibleSection num={2} title="Identification du véhicule" defaultOpen expanded={sheets}>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
          <div>
            <FieldLabel>Marque</FieldLabel>
            <Input value={marque} onChange={(e) => setMarque(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Modèle</FieldLabel>
            <Input value={modele} onChange={(e) => setModele(e.target.value)} />
          </div>
          <div className="min-[420px]:col-span-2 sm:col-span-1">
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
            <FieldLabel>Compagnie d&apos;assurance</FieldLabel>
            <Input value={compagnieAssurance} onChange={(e) => setCompagnieAssurance(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Type d&apos;assurance</FieldLabel>
            <Input value={typeAssurance} onChange={(e) => setTypeAssurance(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Numéro d&apos;assurance</FieldLabel>
            <Input value={numeroAssurance} onChange={(e) => setNumeroAssurance(e.target.value)} />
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
          <div className="min-[420px]:col-span-2">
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
          <div className="min-[420px]:col-span-2 sm:col-span-1">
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
      </div>)}

      {page(2, "Motif, photos et signatures", <div className="space-y-1.5">
      {/* ── Section 3 — Motif ── */}
      <CollapsibleSection num={3} title="Motif de la visite" expanded={sheets} defaultOpen={sheets}>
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

      {/* ── Section 4 — Accessoires ── */}
      <CollapsibleSection num={4} title="Accessoires et documents remis" expanded={sheets} defaultOpen={sheets}>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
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

      <PhotosReception
        photos={photos}
        onChange={setPhotos}
        auteur={
          user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || "" : ""
        }
        compact={sheets}
      />

      {/* ── Section 5 — Validation et signatures ── */}
      <CollapsibleSection num={5} title="Validation et signatures" defaultOpen expanded={sheets}>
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
                compact={sheets}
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
              <div className="hidden h-[38px] sm:block" aria-hidden="true" />
              {/* Spacer to align with the "Fonction" field on the left */}
              <SignaturePad
                label="Signature du client"
                value={signatureClient}
                onChange={setSignatureClient}
                compact={sheets}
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

      {sheets ? null : (
      <div className="no-print sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-3 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:px-4">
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
      )}
      </div>)}
    </form>
  );
}
