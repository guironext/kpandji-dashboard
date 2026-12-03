"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Package } from "lucide-react";
import { toast } from "sonner";

type Demande = {
  id: string;
  detailDiagnosticId: string;
  quantite: number;
  statut: "EN_ATTENTE" | "VALIDEE" | "REFUSEE";
  valideeAt?: string | null;
  pieceSAV: { nom: string; part_code: string | null; marque_piece: string | null };
  detailDiagnostic?: { nom: string } | null;
  valideePar?: { firstName: string; lastName: string } | null;
};

function pieceLabel(piece: Demande["pieceSAV"]) {
  return [piece.nom, piece.marque_piece, piece.part_code].filter(Boolean).join(" · ");
}

export default function ValidationDemandePanel({ voitureSAVId }: { voitureSAVId: string }) {
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sav/demande-piece?voitureSAVId=${voitureSAVId}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Demandes introuvables");
      setDemandes(json.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [voitureSAVId]);

  useEffect(() => {
    void load();
  }, [load]);

  const validated = useMemo(() => {
    const seen = new Set<string>();
    return demandes.filter((demande) => {
      if (demande.statut !== "VALIDEE" || seen.has(demande.detailDiagnosticId)) return false;
      seen.add(demande.detailDiagnosticId);
      return true;
    });
  }, [demandes]);

  const validator = validated.find((demande) => demande.valideePar)?.valideePar;

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement des pièces validées...
      </div>
    );
  }

  if (validated.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
        Aucune pièce validée pour ce véhicule. La liste apparaît après validation sur la page Validation des pièces.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">
        {validated.length} pièce{validated.length > 1 ? "s" : ""} validée{validated.length > 1 ? "s" : ""}
        {validator ? ` par ${validator.firstName} ${validator.lastName}` : ""}.
      </p>
      {validated.map((demande, index) => (
        <article
          key={demande.id}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-950">
              {demande.detailDiagnostic?.nom || "Ligne de diagnostic"}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
              <Package className="h-3.5 w-3.5 shrink-0" />
              {pieceLabel(demande.pieceSAV)}
            </p>
          </div>
          <span className="shrink-0 text-xs font-medium text-slate-500">× {demande.quantite}</span>
          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
            Validée
          </span>
        </article>
      ))}
    </div>
  );
}
