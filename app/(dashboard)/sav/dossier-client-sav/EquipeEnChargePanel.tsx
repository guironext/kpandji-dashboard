"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Users,
  UsersRound,
  UserCheck,
  Crown,
  Mail,
  Phone,
  Wrench,
  AlertCircle,
  BadgeCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────────────── Types ───────────────── */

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

/* ───────────────── Component ───────────────── */

export default function EquipeEnChargePanel({
  voitureSAVId,
}: {
  voitureSAVId: string;
}) {
  const [groupes, setGroupes] = useState<GroupePersonnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  /* Pull the latest saved data when the tab regains focus — the assignment
     is done from the « Équipe en charge » page in another tab. */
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
    (async () => {
      try {
        const res = await fetch(
          `/api/sav/equipe-en-charge?voitureSAVId=${voitureSAVId}&t=${Date.now()}`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (cancelled) return;
        if (json.success) {
          setGroupes((json.data?.groupes ?? []) as GroupePersonnel[]);
        } else {
          setGroupes([]);
        }
      } catch {
        if (!cancelled) setGroupes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voitureSAVId, refreshTick]);

  /* ── Derived: unique people across every assigned group ── */
  const roster = useMemo(() => {
    const seen = new Map<string, MembreGroupe>();
    for (const groupe of groupes) {
      for (const membre of groupe.membres) {
        if (!seen.has(membre.id)) seen.set(membre.id, membre);
      }
    }
    return Array.from(seen.values()).sort((a, b) =>
      `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr"),
    );
  }, [groupes]);

  /* ── Loading state ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-100 bg-white px-4 py-8">
        <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
        <span className="text-sm text-slate-400">
          Chargement de l&apos;équipe en charge...
        </span>
      </div>
    );
  }

  /* ── No group assigned ── */
  if (groupes.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
          <Users className="h-4 w-4 shrink-0 text-sky-600" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-sky-900">Équipe en charge</p>
            <p className="mt-0.5 text-[11px] text-sky-700/80">
              Groupes de personnel affectés à ce véhicule pour l&apos;intervention.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 shadow-inner">
            <UsersRound className="h-8 w-8 text-slate-300" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-slate-700">
            Aucune équipe affectée
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            Aucun groupe de personnel n&apos;est encore en charge de ce véhicule.
            L&apos;affectation se fait depuis la page « Équipe en charge ».
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ═══ Header banner — the group name(s) as the headline ═══ */}
      <div className="rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
        <div className="flex flex-wrap items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <Users className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-700">
              Équipe en charge
            </p>
            <p className="mt-0.5 text-base font-bold leading-tight text-sky-950 sm:text-lg">
              {groupes.map((g) => g.nom).join(" · ")}
            </p>
            <p className="mt-1 text-[11px] text-sky-700/80">
              {groupes.length} groupe{groupes.length > 1 ? "s" : ""} affecté
              {groupes.length > 1 ? "s" : ""} · {roster.length} personne
              {roster.length > 1 ? "s" : ""} mobilisée
              {roster.length > 1 ? "s" : ""}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
            <BadgeCheck className="h-3 w-3" />
            Affecté
          </span>
        </div>
      </div>

      {/* ═══ Groups ═══ */}
      <div className="space-y-2">
        {groupes.map((groupe) => {
          const chef =
            groupe.membres.find((m) => m.isChef) ??
            (groupe.chefGroupe
              ? {
                  id: groupe.chefGroupe.id,
                  nom: groupe.chefGroupe.nom,
                  prenom: groupe.chefGroupe.prenom,
                  specialite: "",
                  email: "",
                  telephone: "",
                  isChef: true,
                }
              : null);

          return (
            <div
              key={groupe.id}
              className="overflow-hidden rounded-xl border border-slate-100 bg-white"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-50 bg-slate-50/50 px-3 py-2.5 sm:px-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <UsersRound className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900">
                    {groupe.nom}
                  </span>
                  {chef ? (
                    <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                      <Crown className="h-2.5 w-2.5 text-amber-500" />
                      Chef&nbsp;: {chef.prenom} {chef.nom}
                    </span>
                  ) : (
                    <span className="mt-0.5 block text-[10px] italic text-slate-400">
                      Chef non désigné
                    </span>
                  )}
                </span>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
                  {groupe.nombreMembres} membre
                  {groupe.nombreMembres > 1 ? "s" : ""}
                </span>
              </div>

              <div className="px-3 py-2.5 sm:px-4">
                {groupe.membres.length === 0 ? (
                  <p className="text-[11px] italic text-slate-400">
                    Aucun membre dans ce groupe.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {groupe.membres.map((m) => (
                      <MemberRow key={m.id} membre={m} />
                    ))}
                  </div>
                )}

                {/* Chief contact, when not already listed as a member */}
                {chef && !groupe.membres.some((m) => m.id === chef.id) && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-[10px] text-amber-800">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Crown className="h-2.5 w-2.5" />
                      {chef.prenom} {chef.nom}
                    </span>
                    {chef.telephone ? (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-2.5 w-2.5" />
                        {chef.telephone}
                      </span>
                    ) : null}
                    {chef.email ? (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-2.5 w-2.5" />
                        {chef.email}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══ Consolidated roster ═══ */}
      {groupes.length > 1 && roster.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
          <div className="flex items-center gap-2.5 border-b border-slate-50 bg-slate-50/50 px-3 py-2.5 sm:px-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
              <UserCheck className="h-3.5 w-3.5" />
            </span>
            <span className="flex-1 text-xs font-bold text-slate-800">
              Personnel mobilisé
            </span>
            <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-sky-700">
              {roster.length}
            </span>
          </div>
          <div className="px-3 py-2.5 sm:px-4">
            <div className="flex flex-wrap gap-1.5">
              {roster.map((m) => (
                <span
                  key={m.id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold",
                    m.isChef
                      ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
                      : "bg-slate-100 text-slate-600",
                  )}
                  title={[m.specialite, m.email].filter(Boolean).join(" · ") || undefined}
                >
                  {m.isChef ? <Crown className="h-2.5 w-2.5" /> : null}
                  {m.prenom} {m.nom}
                  {m.specialite ? (
                    <span className="font-normal text-slate-400">
                      · {m.specialite}
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* ═══ Footer note ═══ */}
      <p className="flex items-start gap-1.5 px-1 text-[10px] leading-relaxed text-slate-400">
        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
        Cette affectation est enregistrée depuis la page « Équipe en charge ».
        Modification ou retrait depuis cette page.
      </p>
    </div>
  );
}

/* ───────────────── Member row ───────────────── */

function MemberRow({ membre }: { membre: MembreGroupe }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border px-2.5 py-2",
        membre.isChef
          ? "border-amber-200 bg-amber-50/50"
          : "border-slate-100 bg-white",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold uppercase",
          membre.isChef
            ? "bg-amber-200 text-amber-800"
            : "bg-slate-100 text-slate-500",
        )}
      >
        {membre.prenom?.charAt(0) ?? ""}
        {membre.nom?.charAt(0) ?? ""}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-xs font-semibold text-slate-800">
          {membre.isChef ? (
            <Crown className="h-2.5 w-2.5 shrink-0 text-amber-500" />
          ) : null}
          <span className="truncate">
            {membre.prenom} {membre.nom}
          </span>
        </p>
        {membre.specialite ? (
          <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-slate-400">
            <Wrench className="h-2.5 w-2.5 shrink-0" />
            {membre.specialite}
          </p>
        ) : null}
      </div>
      {membre.telephone ? (
        <span className="hidden shrink-0 items-center gap-1 text-[10px] text-slate-400 sm:flex">
          <Phone className="h-2.5 w-2.5" />
          {membre.telephone}
        </span>
      ) : null}
    </div>
  );
}
