"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import ValidationOrPanel from "../dossier-client-sav/ValidationOrPanel";
import ValidationDemandePanel from "../dossier-client-sav/ValidationDemandePanel";

type Voiture = {
  id: string;
  model: string;
  immatriculation: string | null;
  orValideeAt?: string | null;
  ClientSAV?: { nom: string; prenom: string } | null;
};

export default function Page() {
  const [voitures, setVoitures] = useState<Voiture[]>([]);
  const [voitureId, setVoitureId] = useState("");
  const [loading, setLoading] = useState(true);
  const [validatedIds, setValidatedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/sav/voiture-sav");
        const json = await response.json();
        if (!response.ok || !json.success) throw new Error(json.error || "Véhicules indisponibles");
        if (!cancelled) {
          const rows = (json.data ?? []) as Voiture[];
          setVoitures(rows);
          setValidatedIds(rows.filter((item) => item.orValideeAt).map((item) => item.id));
        }
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Véhicules indisponibles");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const voiture = useMemo(
    () => voitures.find((item) => item.id === voitureId) ?? null,
    [voitures, voitureId],
  );
  const validated = voiture ? validatedIds.includes(voiture.id) : false;

  async function validerOr() {
    if (!voiture || validated || saving) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/sav/voiture-sav/${voiture.id}/valider-or`, { method: "POST" });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error || "Validation impossible");
      setValidatedIds((current) => (current.includes(voiture.id) ? current : [...current, voiture.id]));
      setVoitures((current) =>
        current.map((item) =>
          item.id === voiture.id ? { ...item, orValideeAt: json.data?.orValideeAt ?? new Date().toISOString() } : item,
        ),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Validation impossible");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-8">
      <header>
        {validated ? (
          <p className="mb-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
            OR déjà Validé
          </p>
        ) : null}
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">Atelier SAV</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-950 sm:text-3xl">Validation OR</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ordre de réparation enregistré pour le véhicule sélectionné.
        </p>
      </header>
      <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        Véhicule
        <select
          className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-600 sm:text-sm"
          value={voitureId}
          onChange={(event) => setVoitureId(event.target.value)}
        >
          <option value="">{loading ? "Chargement des véhicules..." : "Choisir un véhicule"}</option>
          {voitures.map((item) => (
            <option key={item.id} value={item.id}>
              {item.model}
              {item.immatriculation ? ` — ${item.immatriculation}` : ""}
              {item.ClientSAV ? ` — ${item.ClientSAV.prenom} ${item.ClientSAV.nom}` : ""}
            </option>
          ))}
        </select>
      </label>
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement...
        </div>
      ) : null}
      {voiture ? (
        <>
          {validated ? (
            <ValidationOrPanel voitureSAVId={voiture.id} title="Validation OR" detailed={false} filledOnly />
          ) : null}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">Pièces validées</h2>
            <ValidationDemandePanel voitureSAVId={voiture.id} />
          </section>
          <button
            type="button"
            onClick={() => void validerOr()}
            disabled={validated || saving}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            Valider OR
          </button>
        </>
      ) : null}
    </div>
  );
}
