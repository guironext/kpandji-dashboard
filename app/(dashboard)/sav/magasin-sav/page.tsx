"use client";

import { useState } from "react";
import { Package, PackageOpen, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  {
    id: "demandees",
    label: "Pièces demandées",
    hint: "Demandes en attente de sortie",
    icon: Package,
    tone: "bg-amber-50",
    strip: "bg-amber-100",
    ink: "text-amber-800",
    ring: "ring-amber-200",
    columns: ["Véhicule", "Pièce", "Quantité", "Statut"],
    empty: "Aucune pièce demandée pour le moment.",
  },
  {
    id: "sorties",
    label: "Pièces sorties",
    hint: "Pièces déjà remises à l'atelier",
    icon: PackageOpen,
    tone: "bg-sky-50",
    strip: "bg-sky-100",
    ink: "text-sky-800",
    ring: "ring-sky-200",
    columns: ["Véhicule", "Pièce", "Référence", "Quantité"],
    empty: "Aucune pièce sortie du magasin pour le moment.",
  },
  {
    id: "equipe",
    label: "Équipe engagée",
    hint: "Groupes affectés aux véhicules",
    icon: UsersRound,
    tone: "bg-violet-50",
    strip: "bg-violet-100",
    ink: "text-violet-800",
    ring: "ring-violet-200",
    columns: ["Véhicule", "Groupe", "Membres", "Intervention"],
    empty: "Aucune équipe engagée pour le moment.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function MagasinSavPage() {
  const [tab, setTab] = useState<TabId>("demandees");
  const current = TABS.find((item) => item.id === tab) ?? TABS[0];
  const Icon = current.icon;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 py-4 sm:px-6 sm:py-8">
      <header className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
        <div className="flex flex-col gap-4 border-b-2 border-slate-950 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Kpandji" className="h-12 w-auto" />
            <div>
              <p className="text-sm font-bold tracking-wide text-slate-950">KPANDJI AUTOMOBILES</p>
              <p className="text-xs text-slate-500">Magasin pièces et équipes atelier</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Inventaire</p>
            <h1 className="text-xl font-semibold text-slate-950">Magasin SAV</h1>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-px bg-slate-200 sm:grid-cols-3">
          {TABS.map((item) => {
            const ItemIcon = item.icon;
            const selected = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex items-center gap-3 px-5 py-4 text-left transition",
                  selected ? item.strip : "bg-white hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                    selected ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-500",
                  )}
                >
                  <ItemIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-950">{item.label}</span>
                  <span className={cn("block truncate text-xs", selected ? item.ink : "text-slate-500")}>
                    {item.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <section className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
        <div className={cn("flex items-center gap-3 px-5 py-4 sm:px-6", current.tone)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-950">{current.label}</h2>
            <p className={cn("text-xs", current.ink)}>{current.hint}</p>
          </div>
        </div>

        <div className="hidden grid-cols-4 gap-3 border-b border-slate-100 px-6 py-3 sm:grid">
          {current.columns.map((column) => (
            <p key={column} className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {column}
            </p>
          ))}
        </div>

        <div className={cn("mx-4 my-4 rounded-2xl px-4 py-14 text-center sm:mx-6", current.tone, "ring-1", current.ring)}>
          <p className="text-sm font-semibold text-slate-950">{current.empty}</p>
          <p className="mt-1 text-sm text-slate-500">La liste se remplira à partir des véhicules en maintenance.</p>
        </div>
      </section>
    </div>
  );
}
