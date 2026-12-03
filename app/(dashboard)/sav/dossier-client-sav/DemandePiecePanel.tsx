"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DetailLine = {
  id: string;
  nom: string;
  categorie: string;
};

type PieceOption = {
  id: string;
  nom: string;
  part_code: string | null;
  marque_piece: string | null;
  quantite_restante: number;
};

type Demande = {
  id: string;
  detailDiagnosticId: string;
  pieceSAVId: string;
  quantite: number;
  statut: "EN_ATTENTE" | "VALIDEE" | "REFUSEE";
  pieceSAV: { id: string; nom: string; part_code: string | null; marque_piece: string | null };
};

const STATUT_LABEL = {
  EN_ATTENTE: "Demande en attente de validation",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
} as const;

function pieceLabel(piece: { nom: string; part_code: string | null; marque_piece: string | null }) {
  return [piece.nom, piece.marque_piece, piece.part_code].filter(Boolean).join(" · ");
}

export default function DemandePiecePanel({
  voitureSAVId,
  onUpdated,
  onEtapeJob,
  stepHeader,
}: {
  voitureSAVId: string;
  onUpdated?: () => void;
  onEtapeJob?: (etapeJob: string) => void;
  stepHeader?: ReactNode;
}) {
  const [lines, setLines] = useState<DetailLine[]>([]);
  const [pieces, setPieces] = useState<PieceOption[]>([]);
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { pieceId: string; quantite: string }>>({});
  const [loading, setLoading] = useState(true);
  const [savingForm, setSavingForm] = useState(false);

  const latestByDetail = useMemo(() => {
    const map = new Map<string, Demande>();
    for (const demande of demandes) {
      if (!map.has(demande.detailDiagnosticId)) map.set(demande.detailDiagnosticId, demande);
    }
    return map;
  }, [demandes]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [voitureRes, pieceRes, demandeRes] = await Promise.all([
        fetch(`/api/sav/voiture-sav/${voitureSAVId}?includeDiagnostic=1`),
        fetch("/api/sav/piece-sav"),
        fetch(`/api/sav/demande-piece?voitureSAVId=${voitureSAVId}`),
      ]);
      const [voitureJson, pieceJson, demandeJson] = await Promise.all([
        voitureRes.json(),
        pieceRes.json(),
        demandeRes.json(),
      ]);
      if (!voitureRes.ok || !voitureJson.success) {
        throw new Error(voitureJson.error || "Diagnostic introuvable");
      }
      if (!pieceRes.ok || !pieceJson.success) {
        throw new Error(pieceJson.error || "Pièces introuvables");
      }
      if (!demandeRes.ok || !demandeJson.success) {
        throw new Error(demandeJson.error || "Demandes introuvables");
      }

      const nextLines: DetailLine[] = (voitureJson.data?.diagnosticArrivee ?? []).flatMap(
        (diagnostic: {
          catergorieDiagnostic?: { nom?: string };
          DetailDiagnostic?: { id: string; nom: string }[];
        }) =>
          (diagnostic.DetailDiagnostic ?? []).map((detail) => ({
            id: detail.id,
            nom: detail.nom,
            categorie: diagnostic.catergorieDiagnostic?.nom || "Diagnostic",
          })),
      );
      setLines(nextLines);
      setPieces(pieceJson.data ?? []);
      setDemandes(demandeJson.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [voitureSAVId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitDemande() {
    const openLines = lines.filter((line) => latestByDetail.get(line.id)?.statut !== "VALIDEE");
    if (openLines.length === 0) {
      toast.error("Toutes les lignes sont déjà validées");
      return;
    }
    const lignes = openLines.map((line) => {
      const current = latestByDetail.get(line.id);
      const draft = drafts[line.id] ?? {
        pieceId: current?.statut === "EN_ATTENTE" ? current.pieceSAVId : "",
        quantite: String(current?.quantite ?? 1),
      };
      return {
        detailDiagnosticId: line.id,
        pieceSAVId: draft.pieceId,
        quantite: Number(draft.quantite || 1),
      };
    });
    if (lignes.some((line) => !line.pieceSAVId || !Number.isInteger(line.quantite) || line.quantite <= 0)) {
      toast.error("Choisissez une pièce et une quantité pour chaque ligne");
      return;
    }

    setSavingForm(true);
    try {
      const res = await fetch("/api/sav/demande-piece", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voitureSAVId, lignes }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Demande impossible");
        return;
      }
      toast.success("Demande en attente de validation — étape 6 du dossier mise à jour");
      if (typeof json.etapeJob === "string") onEtapeJob?.(json.etapeJob);
      setDemandes((prev) => {
        const incoming = (json.data ?? []) as Demande[];
        const ids = new Set(incoming.map((item) => item.id));
        return [...incoming, ...prev.filter((item) => !ids.has(item.id))];
      });
      onUpdated?.();
    } catch {
      toast.error("Demande impossible");
    } finally {
      setSavingForm(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {stepHeader}
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement des lignes de diagnostic...
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="space-y-4">
        {stepHeader}
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          Aucune ligne de diagnostic sur ce véhicule. Complétez le diagnostic avant de demander des pièces.
        </div>
      </div>
    );
  }

  const validatedCount = lines.filter((line) => latestByDetail.get(line.id)?.statut === "VALIDEE").length;
  const pendingCount = lines.filter((line) => latestByDetail.get(line.id)?.statut === "EN_ATTENTE").length;
  const progress = Math.round((validatedCount / lines.length) * 100);
  const demandeButton = (
    <Button
      type="button"
      disabled={savingForm || validatedCount === lines.length}
      onClick={() => void submitDemande()}
      className="h-10 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800"
    >
      {savingForm ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      Demande de pièce
    </Button>
  );

  return (
    <div className="space-y-4">
      {stepHeader}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Diagnostic
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {pendingCount > 0
                ? "Demande en attente de validation"
                : `${validatedCount} ligne${validatedCount > 1 ? "s" : ""} validée${validatedCount > 1 ? "s" : ""} sur ${lines.length}`}
            </p>
          </div>
          {stepHeader ? null : demandeButton}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {lines.map((line, index) => {
        const demande = latestByDetail.get(line.id);
        const locked = demande?.statut === "VALIDEE";
        const draft = drafts[line.id] ?? {
          pieceId: demande?.statut === "EN_ATTENTE" ? demande.pieceSAVId : "",
          quantite: String(demande?.quantite ?? 1),
        };
        return (
          <article
            key={line.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {line.categorie}
                </p>
                <h4 className="truncate text-sm font-semibold text-slate-950">{line.nom}</h4>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
                  demande?.statut === "VALIDEE" && "bg-emerald-50 text-emerald-700",
                  demande?.statut === "EN_ATTENTE" && "bg-amber-50 text-amber-800",
                  demande?.statut === "REFUSEE" && "bg-rose-50 text-rose-700",
                  !demande && "bg-slate-100 text-slate-500",
                )}
              >
                {demande ? STATUT_LABEL[demande.statut] : "À demander"}
              </span>
            </div>

            <div className="space-y-3 px-4 py-3">
              {demande ? (
                <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <Package className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="min-w-0 truncate">{pieceLabel(demande.pieceSAV)}</span>
                  <span className="ml-auto shrink-0 text-xs font-medium text-slate-500">
                    × {demande.quantite}
                  </span>
                </p>
              ) : null}

              {locked ? null : (
                <div className="grid gap-2 sm:grid-cols-[1fr_5.5rem] sm:items-end">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500">Pièce</span>
                    <select
                      value={draft.pieceId}
                      onChange={(event) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [line.id]: { ...draft, pieceId: event.target.value },
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800"
                    >
                      <option value="">Choisir une pièce</option>
                      {pieces.map((piece) => (
                        <option key={piece.id} value={piece.id}>
                          {pieceLabel(piece)} · stock {piece.quantite_restante}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500">Qté</span>
                    <input
                      type="number"
                      min={1}
                      value={draft.quantite}
                      onChange={(event) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [line.id]: { ...draft, quantite: event.target.value },
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                      aria-label="Quantité"
                    />
                  </label>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
