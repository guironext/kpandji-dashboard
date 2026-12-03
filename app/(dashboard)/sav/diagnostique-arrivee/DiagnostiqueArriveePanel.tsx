"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  Loader2,
  Plus,
  Search,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

/* ───────── Types ───────── */

interface CatergorieDiagnostic {
  id: string;
  nom: string;
  description?: string | null;
}

interface DetailDiagnosticTemplate {
  id: string;
  nom: string;
  description?: string | null;
  prix_unitaire?: string | number | null;
  catergorieDiagnosticId: string;
  catergorieDiagnostic?: CatergorieDiagnostic;
}

interface SavedDetailDiagnostic {
  id: string;
  nom: string;
  description?: string | null;
  prix_unitaire?: string | number | null;
  diagnosticArriveeId: string | null;
  catergorieDiagnosticId: string;
}

interface SavedDiagnosticArrivee {
  id: string;
  voitureSAVId: string;
  catergorieDiagnosticId: string;
  catergorieDiagnostic: CatergorieDiagnostic;
  DetailDiagnostic: SavedDetailDiagnostic[];
  createdAt: string;
  updatedAt: string;
}

/* ───────── Collapsible category section ───────── */
function CategorySection({
  category,
  details,
  checkedIds,
  onToggle,
  searchTerm,
}: {
  category: CatergorieDiagnostic;
  details: DetailDiagnosticTemplate[];
  checkedIds: Set<string>;
  onToggle: (id: string) => void;
  searchTerm: string;
}) {
  const [open, setOpen] = useState(true);
  const filtered = details.filter((d) =>
    d.nom.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  if (filtered.length === 0 && searchTerm) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-slate-50 sm:px-4"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-[11px] font-bold text-sky-700">
          {filtered.filter((d) => checkedIds.has(d.id)).length}
        </span>
        <span className="flex-1 text-sm font-bold text-slate-800">{category.nom}</span>
        {category.description ? (
          <span className="hidden text-xs text-slate-400 sm:block">{category.description}</span>
        ) : null}
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="border-t border-slate-50 px-3 pb-3 pt-2 sm:px-4">
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {filtered.map((detail) => {
              const checked = checkedIds.has(detail.id);
              return (
                <label
                  key={detail.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition",
                    checked
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-slate-100 bg-white text-slate-600 hover:border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggle(detail.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-tight">{detail.nom}</p>
                    {detail.description ? (
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                        {detail.description}
                      </p>
                    ) : null}
                    {detail.prix_unitaire && Number(detail.prix_unitaire) > 0 ? (
                      <p className="mt-0.5 text-[11px] font-medium text-sky-600">
                        {Number(detail.prix_unitaire).toLocaleString("fr-FR")} FCFA
                      </p>
                    ) : null}
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ───────── Read-only saved category card (for selectedOnly mode) ───────── */
function SavedCategoryCard({
  categoryName,
  details,
}: {
  categoryName: string;
  details: SavedDetailDiagnostic[];
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-slate-50 sm:px-4"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[11px] font-bold text-emerald-700">
          {details.length}
        </span>
        <span className="flex-1 text-sm font-bold text-slate-800">{categoryName}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="border-t border-slate-50 px-3 pb-3 pt-2 sm:px-4">
          <ul className="space-y-1.5">
            {details.map((d) => (
              <li
                key={d.id}
                className="flex items-start gap-2 rounded-lg bg-slate-50/60 px-2.5 py-2 text-xs"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-tight text-slate-700">{d.nom}</p>
                  {d.description ? (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {d.description}
                    </p>
                  ) : null}
                </div>
                {d.prix_unitaire && Number(d.prix_unitaire) > 0 ? (
                  <span className="shrink-0 text-[11px] font-medium text-sky-600">
                    {Number(d.prix_unitaire).toLocaleString("fr-FR")} FCFA
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/* ───────── Main shared component ───────── */

export default function DiagnostiqueArriveePanel({
  voitureSAVId,
  embedded = false,
  selectedOnly = false,
  onSaved,
}: {
  voitureSAVId: string;
  embedded?: boolean;
  /** When true, only shows already-saved diagnostic items (read-only list, no catalog/checkboxes). */
  selectedOnly?: boolean;
  onSaved?: () => void;
}) {
  const [categories, setCategories] = useState<CatergorieDiagnostic[]>([]);
  const [templates, setTemplates] = useState<DetailDiagnosticTemplate[]>([]);
  const [savedDiagnostics, setSavedDiagnostics] = useState<SavedDiagnosticArrivee[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  /* ── Fetch catalog (categories + template details) ── */
  const fetchCatalog = useCallback(
    async (): Promise<{
      categories: CatergorieDiagnostic[];
      templates: DetailDiagnosticTemplate[];
    }> => {
      try {
        const [catRes, detRes] = await Promise.all([
          fetch("/api/sav/categorie-diagnostic"),
          fetch("/api/sav/detail-diagnostic?catalog=1"),
        ]);
        const catJson = await catRes.json();
        const detJson = await detRes.json();
        const categories: CatergorieDiagnostic[] = catJson.success
          ? (catJson.data ?? [])
          : [];
        const templates: DetailDiagnosticTemplate[] = detJson.success
          ? (detJson.data ?? [])
          : [];
        if (catJson.success) setCategories(categories);
        if (detJson.success) setTemplates(templates);
        return { categories, templates };
      } catch {
        toast.error("Impossible de charger le catalogue");
        return { categories: [], templates: [] };
      }
    },
    [],
  );

  /* ── Fetch saved diagnostics for this voiture ── */
  const fetchSaved = useCallback(async () => {
    if (!voitureSAVId) return;
    try {
      const res = await fetch(
        `/api/sav/diagnostic-arrivee?voitureSAVId=${voitureSAVId}`,
      );
      const json = await res.json();
      if (json.success) {
        const data: SavedDiagnosticArrivee[] = json.data ?? [];
        setSavedDiagnostics(data);
      }
    } catch {
      toast.error("Impossible de charger les diagnostics");
    }
  }, [voitureSAVId]);

  /* ── Initial load: fetch catalog then saved diagnostics ── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      if (selectedOnly) {
        await fetchSaved();
      } else {
        const { templates: tpls } = await fetchCatalog();
        // Fetch saved diagnostics and pre-check matching templates
        if (!cancelled && voitureSAVId) {
          try {
            const res = await fetch(
              `/api/sav/diagnostic-arrivee?voitureSAVId=${voitureSAVId}`,
            );
            const json = await res.json();
            if (cancelled) return;
            if (json.success) {
              const data: SavedDiagnosticArrivee[] = json.data ?? [];
              setSavedDiagnostics(data);
              const matched = new Set<string>();
              for (const da of data) {
                for (const detail of da.DetailDiagnostic) {
                  const tpl = tpls.find(
                    (t) =>
                      t.catergorieDiagnosticId === detail.catergorieDiagnosticId &&
                      t.nom === detail.nom,
                  );
                  if (tpl) matched.add(tpl.id);
                }
              }
              setCheckedIds(matched);
            }
          } catch {
            // silent
          }
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voitureSAVId, selectedOnly]);

  function toggleDetail(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSave() {
    if (!voitureSAVId) {
      toast.error("Aucun véhicule sélectionné");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/sav/diagnostic-arrivee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voitureSAVId,
          checkedDetailIds: [...checkedIds],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Erreur lors de l'enregistrement");
        return;
      }
      setSavedDiagnostics(json.data ?? []);
      toast.success("Diagnostic enregistré");
      onSaved?.();
    } catch (error) {
      console.error("handleSave error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur réseau lors de l'enregistrement"
      );
    } finally {
      setSaving(false);
    }
  }

  /* Group templates by category */
  const templatesByCategory = categories.map((cat) => ({
    category: cat,
    details: templates.filter((t) => t.catergorieDiagnosticId === cat.id),
  }));

  /* Saved diagnostics summary */
  const totalSavedDetails = savedDiagnostics.reduce(
    (sum, da) => sum + da.DetailDiagnostic.length,
    0,
  );

  const filteredCategories = templatesByCategory.filter(({ details }) => {
    if (!searchTerm) return details.length > 0;
    return details.some((d) =>
      d.nom.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  });

  /* ── selectedOnly mode: render only saved items, no catalog ── */
  if (selectedOnly) {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 py-10">
          <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
          <p className="text-sm text-slate-400">Chargement des diagnostics...</p>
        </div>
      );
    }

    if (savedDiagnostics.length === 0 || totalSavedDetails === 0) {
      return (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
          <Stethoscope className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-400">
            Aucun diagnostic enregistré pour ce véhicule.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Créez un diagnostic depuis la page Diagnostic d&apos;arrivée.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {/* Summary header */}
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50/60 px-3 py-2">
          <Stethoscope className="h-4 w-4 text-emerald-600" />
          <span className="text-xs font-bold text-emerald-800">
            {totalSavedDetails} point(s) diagnostic enregistré(s)
          </span>
        </div>

        {/* Saved items grouped by category */}
        {savedDiagnostics.map((da) => {
          if (da.DetailDiagnostic.length === 0) return null;
          return (
            <SavedCategoryCard
              key={da.id}
              categoryName={da.catergorieDiagnostic.nom}
              details={da.DetailDiagnostic}
            />
          );
        })}
      </div>
    );
  }

  /* ── Full mode (default): catalog + checkboxes + search ── */
  return (
    <div className={cn("space-y-3", embedded && "space-y-2.5")}>
      {/* ── Saved diagnostics summary ── */}
      {savedDiagnostics.length > 0 ? (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-800 sm:text-sm">
                {totalSavedDetails} point(s) diagnostic enregistré(s)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className="text-[11px] font-medium text-emerald-600 underline-offset-2 hover:underline"
            >
              {showSavedOnly ? "Voir tout" : "Voir le détail"}
            </button>
          </div>
          {showSavedOnly ? (
            <div className="mt-3 space-y-2">
              {savedDiagnostics.map((da) => (
                <div
                  key={da.id}
                  className="rounded-lg bg-white/80 p-2.5 ring-1 ring-emerald-100"
                >
                  <p className="text-xs font-bold text-slate-700">
                    {da.catergorieDiagnostic.nom}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {da.DetailDiagnostic.map((d) => (
                      <li
                        key={d.id}
                        className="flex items-start gap-1.5 text-[11px] text-slate-600"
                      >
                        <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        <span>{d.nom}</span>
                        {d.prix_unitaire && Number(d.prix_unitaire) > 0 ? (
                          <span className="ml-auto font-medium text-sky-600">
                            {Number(d.prix_unitaire).toLocaleString("fr-FR")} FCFA
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ── Search bar ── */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Rechercher un point de diagnostic..."
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 transition focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
        />
      </div>

      {/* ── Catalog ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10">
          <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
          <p className="text-sm text-slate-400">Chargement du catalogue...</p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
          <p className="text-sm text-slate-400">
            {searchTerm
              ? "Aucun résultat pour cette recherche."
              : "Aucun point de diagnostic configuré. Ajoutez des catégories et détails dans Configuration SAV."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredCategories.map(({ category, details }) => (
            <CategorySection
              key={category.id}
              category={category}
              details={details}
              checkedIds={checkedIds}
              onToggle={toggleDetail}
              searchTerm={searchTerm}
            />
          ))}
        </div>
      )}

      {/* ── Submit bar ── */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-3 shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:px-4">
        <p className="hidden text-xs text-slate-400 sm:block">
          {checkedIds.size} point(s) sélectionné(s)
        </p>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-800 active:scale-[0.98] disabled:opacity-50 sm:flex-none"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Enregistrer le diagnostic
        </button>
      </div>
    </div>
  );
}
