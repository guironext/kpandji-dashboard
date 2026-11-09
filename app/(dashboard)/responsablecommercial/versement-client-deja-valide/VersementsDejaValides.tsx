"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Wallet } from "lucide-react";
import type { VersementEnAttente } from "@/lib/actions/versement";
import { formatCFA } from "@/lib/utils";

const MODES: Record<string, string> = {
  CB: "Carte",
  CHEQUE: "Chèque",
  VIREMENT: "Virement",
  CASH: "Espèces",
};

type PaiementClient = {
  key: string;
  piece: string;
  versements: VersementEnAttente[];
  total: number;
};

type GroupeClient = {
  key: string;
  clientNom: string;
  clientType: "CLIENT" | "ENTREPRISE";
  commerciaux: string[];
  dossierId: string | null;
  dossierNumero: string | null;
  paiements: PaiementClient[];
  total: number;
  count: number;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function grouper(versements: VersementEnAttente[]): GroupeClient[] {
  const clients = new Map<string, GroupeClient>();
  for (const item of versements) {
    const clientKey = `${item.clientType}:${item.clientId}`;
    let client = clients.get(clientKey);
    if (!client) {
      client = {
        key: clientKey,
        clientNom: item.clientNom,
        clientType: item.clientType,
        commerciaux: [],
        dossierId: item.dossierId,
        dossierNumero: item.dossierNumero,
        paiements: [],
        total: 0,
        count: 0,
      };
      clients.set(clientKey, client);
    }
    if (!client.commerciaux.includes(item.commercial)) client.commerciaux.push(item.commercial);
    if (!client.dossierId && item.dossierId) {
      client.dossierId = item.dossierId;
      client.dossierNumero = item.dossierNumero;
    }

    let paiement = client.paiements.find((row) => row.key === item.factureId);
    if (!paiement) {
      paiement = { key: item.factureId, piece: item.piece, versements: [], total: 0 };
      client.paiements.push(paiement);
    }
    paiement.versements.push(item);
    paiement.total += item.montant;
    client.total += item.montant;
    client.count += 1;
  }

  return [...clients.values()].sort((a, b) => a.clientNom.localeCompare(b.clientNom, "fr"));
}

function ClientHeading({ groupe }: { groupe: GroupeClient }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="break-words text-base font-bold text-[#2c2112]">{groupe.clientNom}</p>
        <p className="mt-0.5 break-words text-xs leading-5 text-[#8a6420]">
          {groupe.clientType === "ENTREPRISE" ? "Entreprise" : "Particulier"}
          {" · "}
          {groupe.commerciaux.join(", ")}
          {groupe.dossierId ? (
            <>
              {" · "}
              <Link
                href={`/responsablecommercial/dossier-clientele/${groupe.dossierId}`}
                className="font-semibold text-[#3a2808] underline-offset-2 hover:underline"
              >
                {groupe.dossierNumero ?? "Dossier"}
              </Link>
            </>
          ) : null}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">
          {groupe.count} versement{groupe.count > 1 ? "s" : ""} payé{groupe.count > 1 ? "s" : ""}
        </p>
        <p className="font-bold text-[#2c2112]">{formatCFA(groupe.total)}</p>
      </div>
    </div>
  );
}

function VersementLigne({ item }: { item: VersementEnAttente }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[7.5rem_1fr_auto] sm:items-center">
      <p className="text-sm text-[#2c2112]">{formatDate(item.date)}</p>
      <p className="min-w-0 break-words text-sm text-[#2c2112]">
        <span className="font-medium">{item.recu ?? "Sans reçu"}</span>
        <span className="text-[#8a6420]"> · {MODES[item.mode] ?? item.mode}</span>
        <span className="text-[#8a6420]"> · Reste {formatCFA(item.reste)}</span>
      </p>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <p className="font-semibold text-[#2c2112]">{formatCFA(item.montant)}</p>
        <span className="inline-flex rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-900">
          Payé
        </span>
      </div>
    </div>
  );
}

export default function VersementsDejaValides({ versements }: { versements: VersementEnAttente[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return versements;
    return versements.filter((item) =>
      fold(
        [
          item.clientNom,
          item.commercial,
          item.piece,
          item.recu ?? "",
          item.dossierNumero ?? "",
          item.clientType === "ENTREPRISE" ? "entreprise" : "particulier",
        ].join(" "),
      ).includes(q),
    );
  }, [query, versements]);

  const groupes = useMemo(() => grouper(filtered), [filtered]);
  const total = filtered.reduce((sum, item) => sum + item.montant, 0);

  return (
    <div className="mx-auto w-full min-w-0 space-y-4 px-3 py-4 sm:space-y-5 sm:px-5 sm:py-6">
      <header className="overflow-hidden rounded-3xl bg-[#111] text-white shadow-sm">
        <div className="bg-[#e7b84a] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#3a2808] sm:px-6">
          Versements clients
        </div>
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e7b84a] text-[#3a2808]">
              <Wallet className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold leading-tight sm:text-2xl">Versements déjà validés</h1>
              <p className="mt-1 text-sm leading-5 text-gray-300">
                Tous les versements au statut Payé, regroupés par paiement du client.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl bg-white/10 px-3 py-2 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e7b84a]">
              {versements.length} payé{versements.length > 1 ? "s" : ""}
            </p>
            <p className="text-sm font-semibold">
              {formatCFA(versements.reduce((sum, item) => sum + item.montant, 0))}
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-3xl border border-[#ead7a2] bg-white shadow-sm">
        <div className="border-b border-[#ead7a2] p-3 sm:p-5">
          <label className="block text-sm font-semibold text-[#2c2112]">
            Rechercher
            <span className="relative mt-2 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a6420]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Client, commercial, pièce ou reçu"
                className="h-12 w-full rounded-2xl border border-[#ead7a2] bg-[#fffaf0] pl-11 pr-3 text-base text-[#2c2112] outline-none placeholder:text-[#b08948] focus:border-[#e7b84a] focus:ring-2 focus:ring-[#e7b84a]"
              />
            </span>
          </label>
        </div>

        {groupes.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#8a6420]">
            {versements.length === 0 ? "Aucun versement payé." : "Aucun versement ne correspond à la recherche."}
          </p>
        ) : (
          <div className="space-y-4 p-3 sm:p-5">
            {groupes.map((groupe) => (
              <article key={groupe.key} className="overflow-hidden rounded-2xl border border-[#ead7a2] bg-[#fffaf0]">
                <div className="border-b border-[#ead7a2] bg-white px-4 py-3">
                  <ClientHeading groupe={groupe} />
                </div>
                <div className="space-y-3 p-3">
                  {groupe.paiements.map((paiement) => (
                    <section key={paiement.key} className="rounded-xl border border-[#ead7a2] bg-white px-3 py-3">
                      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6420]">
                            Paiement du client
                          </p>
                          <p className="break-words font-semibold text-[#2c2112]">{paiement.piece}</p>
                        </div>
                        <p className="font-semibold text-[#2c2112]">{formatCFA(paiement.total)}</p>
                      </div>
                      <ul className="space-y-3">
                        {paiement.versements.map((item) => (
                          <li key={item.id} className="border-t border-[#f3e6c8] pt-3 first:border-0 first:pt-0">
                            <VersementLigne item={item} />
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </article>
            ))}
            <p className="flex items-center justify-between gap-3 px-1 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8a6420]">
                {filtered.length} versement{filtered.length > 1 ? "s" : ""} · {groupes.length} client
                {groupes.length > 1 ? "s" : ""}
              </span>
              <span className="font-bold text-[#2c2112]">{formatCFA(total)}</span>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
