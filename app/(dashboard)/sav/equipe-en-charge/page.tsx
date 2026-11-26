"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Car,
  Loader2,
  Users,
  Check,
  X,
  Crown,
  BadgeCheck,
  AlertCircle,
  ChevronRight,
  Hash,
  UsersRound,
  Mail,
  Phone,
  Link2Off,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ───────────────── Types ───────────────── */

interface VoitureSav {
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

interface MembreGroupe {
  id: string;
  nom: string;
  prenom: string;
  specialite: string;
  email: string;
  telephone: string;
  isChef: boolean;
}

interface GroupePersonnel {
  id: string;
  nom: string;
  chefGroupeId: string | null;
  createdAt: string;
  chefGroupe: { id: string; nom: string; prenom: string } | null;
  membres: MembreGroupe[];
  nombreMembres: number;
}

/* ───────────────── Page ───────────────── */

export default function EquipeEnChargePage() {
  /* Data */
  const [voitures, setVoitures] = useState<VoitureSav[]>([]);
  const [groupes, setGroupes] = useState<GroupePersonnel[]>([]);
  const [loading, setLoading] = useState(true);

  /* Selection */
  const [selectedVoitureId, setSelectedVoitureId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  /* Groups assigned to the selected vehicle (persisted) */
  const [assignedIds, setAssignedIds] = useState<string[]>([]);
  const [assignedLoading, setAssignedLoading] = useState(false);

  /* Pending multi-selection (not yet saved) */
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  /* Search within the group list */
  const [groupSearch, setGroupSearch] = useState("");

  /* ── Load vehicles + existing groups ── */
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, gRes] = await Promise.all([
        fetch("/api/sav/voiture-sav", { cache: "no-store" }),
        fetch("/api/sav/equipe-en-charge", { cache: "no-store" }),
      ]);
      const vJson = await vRes.json();
      const gJson = await gRes.json();

      if (vJson.success) {
        const data: VoitureSav[] = (vJson.data ?? []).map((v: VoitureSav) => ({
          ...v,
          createdAt: v.createdAt ?? new Date().toISOString(),
        }));
        data.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setVoitures(data);
        setSelectedVoitureId((prev) => prev ?? data[0]?.id ?? null);
      } else {
        toast.error(vJson.error || "Impossible de charger les véhicules");
      }

      if (gJson.success) {
        setGroupes((gJson.data ?? []) as GroupePersonnel[]);
      } else {
        toast.error(gJson.error || "Impossible de charger les groupes");
      }
    } catch {
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  /* ── Load the groups assigned to the selected vehicle ── */
  useEffect(() => {
    if (!selectedVoitureId) {
      setAssignedIds([]);
      setDraftIds([]);
      return;
    }
    let cancelled = false;
    setAssignedLoading(true);
    (async () => {
      try {
        const res = await fetch(
          `/api/sav/equipe-en-charge?voitureSAVId=${selectedVoitureId}`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (cancelled) return;
        const ids: string[] = json.success
          ? (json.data?.groupePersonnelSAVIds ?? [])
          : [];
        setAssignedIds(ids);
        setDraftIds(ids);
      } catch {
        if (!cancelled) {
          setAssignedIds([]);
          setDraftIds([]);
        }
      } finally {
        if (!cancelled) setAssignedLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedVoitureId]);

  /* ── Derived ── */
  const filteredVoitures = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return voitures;
    return voitures.filter((v) => {
      const hay = [
        v.model,
        v.immatriculation,
        v.chassisNumber,
        v.ClientSAV?.nom,
        v.ClientSAV?.prenom,
        v.ClientSAV?.numeroDossier,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [voitures, searchTerm]);

  const filteredGroupes = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    if (!q) return groupes;
    return groupes.filter((g) => {
      const hay = [
        g.nom,
        g.chefGroupe ? `${g.chefGroupe.prenom} ${g.chefGroupe.nom}` : "",
        ...g.membres.map((m) => `${m.prenom} ${m.nom} ${m.specialite}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [groupes, groupSearch]);

  const selectedVoiture =
    voitures.find((v) => v.id === selectedVoitureId) ?? null;

  const assignedGroupes = useMemo(
    () =>
      assignedIds
        .map((id) => groupes.find((g) => g.id === id))
        .filter(Boolean) as GroupePersonnel[],
    [assignedIds, groupes],
  );

  const draftGroupes = useMemo(
    () =>
      draftIds
        .map((id) => groupes.find((g) => g.id === id))
        .filter(Boolean) as GroupePersonnel[],
    [draftIds, groupes],
  );

  const dirty =
    draftIds.length !== assignedIds.length ||
    draftIds.some((id) => !assignedIds.includes(id));

  const totalMembres = useMemo(
    () =>
      new Set(
        draftGroupes.flatMap((g) => g.membres.map((m) => m.id)),
      ).size,
    [draftGroupes],
  );

  /* ── Toggle one group in the pending selection ── */
  function toggleGroupe(id: string) {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function clearDraft() {
    setDraftIds([]);
  }

  function resetDraft() {
    setDraftIds(assignedIds);
  }

  /* ── Persist the selection ── */
  async function saveSelection() {
    if (!selectedVoitureId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/sav/equipe-en-charge", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voitureSAVId: selectedVoitureId,
          groupePersonnelSAVIds: draftIds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Affectation impossible");
      }
      const ids: string[] = json.data?.groupePersonnelSAVIds ?? draftIds;
      setAssignedIds(ids);
      setDraftIds(ids);
      toast.success(
        ids.length === 0
          ? "Aucun groupe n'est plus en charge de ce véhicule"
          : `${ids.length} groupe${ids.length > 1 ? "s" : ""} affecté${ids.length > 1 ? "s" : ""} au véhicule`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur lors de l'affectation");
    } finally {
      setSaving(false);
    }
  }

  /* ═══════════════════ Render ═══════════════════ */

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5 sm:py-6">
      {/* ── Hero header ── */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 px-5 py-6 shadow-xl sm:px-7 sm:py-7">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300/80">
                Affectation atelier
              </p>
            </div>
            <h1 className="mt-1.5 flex items-center gap-2.5 text-xl font-bold text-white sm:text-2xl">
              <Users className="h-6 w-6 text-sky-400" />
              Équipe en charge
            </h1>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-400 sm:text-sm">
              Sélectionnez un véhicule du dossier SAV, puis désignez un ou plusieurs
              groupes de personnel existants pour prendre en charge l&apos;intervention.
            </p>
          </div>

          <div className="flex gap-2">
            <StatCard label="Véhicules" value={voitures.length} />
            <StatCard label="Groupes" value={groupes.length} accent="emerald" />
            <StatCard label="Sélection" value={draftIds.length} accent="sky" />
          </div>
        </div>
      </header>

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
          <span className="text-sm text-slate-400">Chargement...</span>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          {/* ═══ Left: vehicle selector ═══ */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Car className="h-4 w-4 text-sky-600" />
                Véhicules
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
                  {filteredVoitures.length}
                </span>
              </h2>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Modèle, immatriculation, client, dossier..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-800 placeholder-slate-400 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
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

            <div className="max-h-[calc(100vh-22rem)] space-y-2 overflow-y-auto pr-1">
              {filteredVoitures.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
                  <Car className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-xs font-medium text-slate-400">
                    Aucun véhicule trouvé
                  </p>
                </div>
              ) : (
                filteredVoitures.map((v) => {
                  const active = v.id === selectedVoitureId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVoitureId(v.id)}
                      className={cn(
                        "group relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border bg-white p-3 text-left transition-all",
                        active
                          ? "border-sky-300 shadow-md shadow-sky-500/10 ring-1 ring-sky-200"
                          : "border-slate-200 shadow-sm hover:border-slate-300 hover:shadow",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute inset-y-0 left-0 w-1 transition-colors",
                          active
                            ? "bg-gradient-to-b from-sky-500 to-blue-600"
                            : "bg-slate-100",
                        )}
                      />
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                          active
                            ? "bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-sm"
                            : "bg-slate-100 text-slate-400",
                        )}
                      >
                        <Car className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-slate-800">
                            {v.model}
                          </span>
                          <ChevronRight
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 transition-transform",
                              active ? "text-sky-500" : "text-slate-300",
                            )}
                          />
                        </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                          {v.immatriculation ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-500">
                              {v.immatriculation}
                            </span>
                          ) : null}
                          <span className="truncate">
                            {v.ClientSAV
                              ? `${v.ClientSAV.prenom} ${v.ClientSAV.nom}`
                              : "Client inconnu"}
                          </span>
                        </span>                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* ═══ Right: assignment + existing groups ═══ */}
          <section className="space-y-4">
            {!selectedVoiture ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                  <Car className="h-8 w-8 text-slate-300" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-600">
                  Sélectionnez un véhicule
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Choisissez un véhicule dans la liste de gauche pour lui affecter un
                  ou plusieurs groupes.
                </p>
              </div>
            ) : (
              <>
                {/* ── Vehicle banner ── */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-sky-950 px-5 py-4 shadow-lg">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.08]"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
                      backgroundSize: "28px 28px",
                    }}
                  />
                  <div className="relative flex flex-wrap items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-sky-300 ring-1 ring-white/15 backdrop-blur">
                      <Car className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300/70">
                        Véhicule sélectionné
                      </p>
                      <h2 className="truncate text-lg font-bold text-white">
                        {selectedVoiture.model}
                        {selectedVoiture.immatriculation ? (
                          <span className="ml-2 rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-200">
                            {selectedVoiture.immatriculation}
                          </span>
                        ) : null}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {selectedVoiture.ClientSAV
                          ? `${selectedVoiture.ClientSAV.prenom} ${selectedVoiture.ClientSAV.nom} · Dossier ${selectedVoiture.ClientSAV.numeroDossier}`
                          : "Client inconnu"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 rounded-xl bg-white/8 px-3 py-2 ring-1 ring-white/10">
                      <Hash className="h-3.5 w-3.5 text-sky-400" />
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Châssis
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-slate-200">
                          {selectedVoiture.chassisNumber || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Current assignment (saved) ── */}
                <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
                        <BadgeCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                          Affectation enregistrée
                        </p>
                        <h3 className="text-sm font-bold text-slate-800">
                          Groupes en charge
                        </h3>
                      </div>
                    </div>
                    {assignedGroupes.length > 0 ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold tabular-nums text-emerald-700 ring-1 ring-emerald-200">
                        {assignedGroupes.length} groupe
                        {assignedGroupes.length > 1 ? "s" : ""}
                      </span>
                    ) : null}
                  </div>

                  {assignedLoading ? (
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-4">
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                      <span className="text-xs text-slate-400">
                        Chargement de l&apos;affectation...
                      </span>
                    </div>
                  ) : assignedGroupes.length === 0 ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50/60 px-3.5 py-3">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div>
                        <p className="text-xs font-bold text-amber-800">
                          Aucun groupe affecté
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-amber-700/80">
                          Sélectionnez un ou plusieurs groupes existants ci-dessous,
                          puis enregistrez pour les mettre en charge de ce véhicule.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {assignedGroupes.map((g) => (
                        <AssignedCard
                          key={g.id}
                          groupe={g}
                          onRemove={() =>
                            setDraftIds((prev) => prev.filter((x) => x !== g.id))
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* ── Group picker (multi-select) ── */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                      <UsersRound className="h-4 w-4 text-slate-500" />
                      Groupes existants
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
                        {groupes.length}
                      </span>
                    </h3>
                    {draftIds.length > 0 ? (
                      <button
                        type="button"
                        onClick={clearDraft}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-3 w-3" />
                        Tout désélectionner
                      </button>
                    ) : null}
                  </div>

                  {groupes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
                      <UsersRound className="h-8 w-8 text-slate-300" />
                      <p className="mt-2 text-xs font-medium text-slate-400">
                        Aucun groupe de personnel enregistré
                      </p>
                      <p className="mt-1 max-w-xs text-[11px] text-slate-400">
                        Créez d&apos;abord un groupe depuis la page Groupes personnel
                        pour pouvoir affecter un véhicule.
                      </p>
                    </div>
                  ) : (
                    <>
                      {groupes.length > 4 ? (
                        <div className="relative mb-2">
                          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            value={groupSearch}
                            onChange={(e) => setGroupSearch(e.target.value)}
                            placeholder="Rechercher un groupe ou un membre..."
                            className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-800 placeholder-slate-400 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                          />
                          {groupSearch ? (
                            <button
                              type="button"
                              onClick={() => setGroupSearch("")}
                              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {filteredGroupes.map((g) => {
                          const selected = draftIds.includes(g.id);
                          const saved = assignedIds.includes(g.id);
                          return (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => toggleGroupe(g.id)}
                              aria-pressed={selected}
                              className={cn(
                                "flex flex-col rounded-2xl border bg-white p-3.5 text-left shadow-sm transition active:scale-[0.995]",
                                selected
                                  ? "border-sky-300 ring-1 ring-sky-200"
                                  : "border-slate-200 hover:border-slate-300 hover:shadow",
                              )}
                            >
                              <div className="flex w-full items-start justify-between gap-2">
                                <div className="flex min-w-0 items-start gap-2">
                                  <span
                                    className={cn(
                                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition",
                                      selected
                                        ? "border-sky-600 bg-sky-600 text-white"
                                        : "border-slate-300 bg-white",
                                    )}
                                  >
                                    {selected ? (
                                      <Check className="h-3 w-3" strokeWidth={3} />
                                    ) : null}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-800">
                                      <span className="truncate">{g.nom}</span>
                                      {saved ? (
                                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
                                          affecté
                                        </span>
                                      ) : null}
                                    </span>
                                    <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                                      <Crown className="h-3 w-3 text-amber-500" />
                                      {g.chefGroupe
                                        ? `${g.chefGroupe.prenom} ${g.chefGroupe.nom}`
                                        : "Chef non désigné"}
                                    </span>
                                  </span>
                                </div>
                                <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold tabular-nums text-slate-500">
                                  {g.nombreMembres} membre
                                  {g.nombreMembres > 1 ? "s" : ""}
                                </span>
                              </div>

                              {/* Members */}
                              <div className="mt-2.5 flex w-full flex-wrap gap-1.5">
                                {g.membres.length === 0 ? (
                                  <span className="text-[11px] italic text-slate-300">
                                    Aucun membre
                                  </span>
                                ) : (
                                  g.membres.map((m) => (
                                    <span
                                      key={m.id}
                                      title={
                                        [m.specialite, m.email, m.telephone]
                                          .filter(Boolean)
                                          .join(" · ") || undefined
                                      }
                                      className={cn(
                                        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold",
                                        m.isChef
                                          ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
                                          : "bg-slate-100 text-slate-600",
                                      )}
                                    >
                                      {m.isChef ? (
                                        <Crown className="h-2.5 w-2.5" />
                                      ) : null}
                                      {m.prenom} {m.nom}
                                    </span>
                                  ))
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {filteredGroupes.length === 0 ? (
                        <div className="mt-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                          <p className="text-xs font-medium text-slate-400">
                            Aucun groupe ne correspond à « {groupSearch} »
                          </p>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                {/* ── Sticky save bar ── */}
                <div className="sticky bottom-3 z-10">
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur transition",
                      dirty
                        ? "border-sky-200 bg-white/95"
                        : "border-slate-200 bg-white/80",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-700">
                        {draftIds.length === 0
                          ? "Aucun groupe sélectionné"
                          : `${draftIds.length} groupe${draftIds.length > 1 ? "s" : ""} sélectionné${draftIds.length > 1 ? "s" : ""}`}
                        {totalMembres > 0 ? (
                          <span className="ml-1.5 font-normal text-slate-400">
                            · {totalMembres} personne
                            {totalMembres > 1 ? "s" : ""} mobilisée
                            {totalMembres > 1 ? "s" : ""}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {dirty
                          ? "Modifications non enregistrées"
                          : "Affectation à jour"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {dirty ? (
                        <button
                          type="button"
                          onClick={resetDraft}
                          disabled={saving}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          Annuler
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void saveSelection()}
                        disabled={!dirty || saving}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition active:scale-[0.99]",
                          dirty
                            ? "bg-slate-900 text-white hover:bg-slate-800"
                            : "bg-slate-100 text-slate-400",
                        )}
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Enregistrer
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/* ───────────────── Sub-components ───────────────── */

function StatCard({
  label,
  value,
  accent = "slate",
}: {
  label: string;
  value: number;
  accent?: "slate" | "emerald" | "sky";
}) {
  const tone =
    accent === "emerald"
      ? "text-emerald-300"
      : accent === "sky"
        ? "text-sky-300"
        : "text-white";
  return (
    <div className="min-w-[72px] rounded-2xl bg-white/8 px-3 py-2 ring-1 ring-white/10 backdrop-blur">
      <p className={cn("font-mono text-lg font-bold tabular-nums", tone)}>{value}</p>
      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
    </div>
  );
}

function AssignedCard({
  groupe,
  onRemove,
}: {
  groupe: GroupePersonnel;
  onRemove: () => void;
}) {
  const chef = groupe.membres.find((m) => m.isChef) ?? null;
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            {groupe.nom}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-emerald-700/80">
            <span className="inline-flex items-center gap-1">
              <Crown className="h-3 w-3 text-amber-500" />
              {groupe.chefGroupe
                ? `${groupe.chefGroupe.prenom} ${groupe.chefGroupe.nom}`
                : "Chef non désigné"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              {groupe.nombreMembres} membre
              {groupe.nombreMembres > 1 ? "s" : ""}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-red-600 shadow-sm ring-1 ring-red-100 transition hover:bg-red-50"
        >
          <Link2Off className="h-3 w-3" />
          Retirer
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {groupe.membres.length === 0 ? (
          <span className="text-[11px] italic text-emerald-700/60">
            Aucun membre dans ce groupe
          </span>
        ) : (
          groupe.membres.map((m) => (
            <span
              key={m.id}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold",
                m.isChef
                  ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
                  : "bg-white text-slate-600 ring-1 ring-slate-200",
              )}
            >
              {m.isChef ? <Crown className="h-2.5 w-2.5" /> : null}
              {m.prenom} {m.nom}
              {m.specialite ? (
                <span className="font-normal text-slate-400">· {m.specialite}</span>
              ) : null}
            </span>
          ))
        )}
      </div>

      {/* Contact details of the group chief */}
      {chef?.telephone ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-emerald-200/70 pt-2 text-[10px] text-emerald-800/80">
          <span className="inline-flex items-center gap-1">
            <Phone className="h-2.5 w-2.5" />
            {chef.telephone}
          </span>
          <span className="inline-flex items-center gap-1">
            <Mail className="h-2.5 w-2.5" />
            {chef.email}
          </span>
        </div>
      ) : null}
    </div>
  );
}
