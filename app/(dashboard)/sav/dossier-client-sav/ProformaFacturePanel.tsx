"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FactureDocument, type SavedFacture } from "../proforma-sav/CreerFactureProforma";

export default function ProformaFacturePanel({ voitureSAVId }: { voitureSAVId: string }) {
  const [facture, setFacture] = useState<SavedFacture | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch(`/api/sav/proforma-demande?voitureSAVId=${voitureSAVId}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Facture introuvable");
        if (!cancelled) setFacture((json.data ?? [])[0] ?? null);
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
      <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement de la facture proforma...
      </div>
    );
  }

  if (!facture) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
        Aucune facture proforma pour ce véhicule.{" "}
        <Link href="/sav/proforma-sav" className="font-semibold text-emerald-700 underline-offset-2 hover:underline">
          Créer la facture
        </Link>
      </div>
    );
  }

  return <FactureDocument facture={facture} />;
}
