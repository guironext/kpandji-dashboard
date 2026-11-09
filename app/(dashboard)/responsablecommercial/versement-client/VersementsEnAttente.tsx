"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Wallet } from "lucide-react";
import { validerAutreVersement } from "@/lib/actions/bondecommande";
import type { VersementEnAttente } from "@/lib/actions/versement";
import { formatCFA } from "@/lib/utils";

const MODES: Record<string, string> = {
  CB: "Carte",
  CHEQUE: "Chèque",
  VIREMENT: "Virement",
  CASH: "Espèces",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function ValiderButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="h-9 w-full rounded-lg bg-[#111] px-2 text-sm font-semibold text-[#e7b84a] disabled:opacity-50 cursor-pointer"
    >
      {busy ? "Validation…" : "Valider"}
    </button>
  );
}

function ClientDetails({ item }: { item: VersementEnAttente }) {
  return (
    <div className="min-w-0">
      <p className="break-words font-semibold text-[#2c2112]">{item.clientNom}</p>
      <p className="mt-0.5 break-words text-xs leading-5 text-[#8a6420]">
        {item.clientType === "ENTREPRISE" ? "Entreprise" : "Particulier"}
        {" · "}
        {item.commercial}
        {item.dossierId ? (
          <>
            {" · "}
            <Link
              href={`/responsablecommercial/dossier-clientele/${item.dossierId}`}
              className="font-semibold text-[#3a2808] underline-offset-2 hover:underline"
            >
              {item.dossierNumero ?? "Dossier"}
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}

export default function VersementsEnAttente({ versements }: { versements: VersementEnAttente[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [valides, setValides] = useState<Set<string>>(() => new Set());
  const [erreur, setErreur] = useState<string | null>(null);

  const enAttente = useMemo(
    () => versements.filter((item) => !valides.has(item.id)),
    [valides, versements],
  );

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return enAttente;
    return enAttente.filter((item) =>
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
  }, [enAttente, query]);

  const total = filtered.reduce((sum, item) => sum + item.montant, 0);
  const totalEnAttente = enAttente.reduce((sum, item) => sum + item.montant, 0);

  const valider = async (id: string) => {
    setPendingId(id);
    setErreur(null);
    const result = await validerAutreVersement(id);
    setPendingId(null);
    if (!result.success) {
      setErreur(result.error);
      return;
    }
    setValides((current) => new Set(current).add(id));
    window.dispatchEvent(new Event("versements-a-valider-changed"));
    router.refresh();
  };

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
              <h1 className="text-xl font-bold leading-tight sm:text-2xl">Versements en attente</h1>
              <p className="mt-1 text-sm leading-5 text-gray-300">
                Tous les versements clients dont le statut est en attente de validation.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl bg-white/10 px-3 py-2 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e7b84a]">
              {enAttente.length} en attente
            </p>
            <p className="text-sm font-semibold">{formatCFA(totalEnAttente)}</p>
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

        {erreur ? <p className="px-5 pt-4 text-sm font-medium text-red-700">{erreur}</p> : null}

        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#8a6420]">
            {enAttente.length === 0
              ? "Aucun versement en attente."
              : "Aucun versement ne correspond à la recherche."}
          </p>
        ) : (
          <>
            <ul className="space-y-3 p-3 lg:hidden">
              {filtered.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[#ead7a2] bg-[#fffaf0] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6420]">
                        {formatDate(item.date)}
                      </p>
                      <div className="mt-1">
                        <ClientDetails item={item} />
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">
                      En attente
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div className="min-w-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">Pièce</dt>
                      <dd className="break-words text-[#2c2112]">{item.piece}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">Reçu</dt>
                      <dd className="break-words font-medium text-[#2c2112]">{item.recu ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">Mode</dt>
                      <dd className="text-[#2c2112]">{MODES[item.mode] ?? item.mode}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">Reste</dt>
                      <dd className="break-words text-[#2c2112]">{formatCFA(item.reste)}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6420]">Montant</dt>
                      <dd className="text-base font-bold text-[#2c2112]">{formatCFA(item.montant)}</dd>
                    </div>
                  </dl>
                  <div className="mt-3">
                    <ValiderButton busy={pendingId === item.id} onClick={() => valider(item.id)} />
                  </div>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 px-1 pt-1 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8a6420]">
                  {filtered.length} versement{filtered.length > 1 ? "s" : ""}
                </span>
                <span className="font-bold text-[#2c2112]">{formatCFA(total)}</span>
              </li>
            </ul>

            <div className="hidden lg:block">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-[#ead7a2] text-left text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6420]">
                    <th className="w-[7.5rem] px-3 py-3">Date</th>
                    <th className="w-[26%] px-3 py-3">Client</th>
                    <th className="px-3 py-3">Pièce</th>
                    <th className="w-[9.5rem] px-3 py-3 text-right">Montant</th>
                    <th className="w-[6.5rem] px-3 py-3">Statut</th>
                    <th className="w-[6.75rem] px-3 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className="border-b border-[#f3e6c8] align-top last:border-0">
                      <td className="px-3 py-3 text-[#2c2112]">{formatDate(item.date)}</td>
                      <td className="px-3 py-3">
                        <ClientDetails item={item} />
                      </td>
                      <td className="px-3 py-3">
                        <p className="break-words font-medium text-[#2c2112]">{item.piece}</p>
                        <p className="mt-0.5 break-words text-xs leading-5 text-[#8a6420]">
                          {item.recu ?? "Sans reçu"}
                          {" · "}
                          {MODES[item.mode] ?? item.mode}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <p className="break-words font-semibold text-[#2c2112]">{formatCFA(item.montant)}</p>
                        <p className="mt-0.5 break-words text-xs leading-5 text-[#8a6420]">
                          Reste {formatCFA(item.reste)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950">
                          En attente
                        </span>
                      </td>
                      <td className="px-3 py-3 ">
                        <ValiderButton busy={pendingId === item.id} onClick={() => valider(item.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#ead7a2] bg-[#fffaf0]">
                    <td colSpan={3} className="px-3 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#8a6420]">
                      {filtered.length} versement{filtered.length > 1 ? "s" : ""}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-[#2c2112]">{formatCFA(total)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
