"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronDown, Search, UserRound, Wallet } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  creerPaiementVersement,
  getVersementsClient,
  type ClientVersement,
  type PieceVersement,
} from "@/lib/actions/versement";
import { formatCFA } from "@/lib/utils";

const MODES = [
  { value: "VIREMENT", label: "Virement" },
  { value: "CASH", label: "Espèces" },
  { value: "CHEQUE", label: "Chèque" },
  { value: "CB", label: "Carte" },
] as const;

const STATUTS: Record<string, string> = {
  EN_ATTENTE: "En attente",
  PAYE: "Payé",
  ANNULE: "Annulé",
  CB: "Carte bancaire",
  CHEQUE: "Chèque",
  VIREMENT: "Virement",
  CASH: "Espèces",
};

function label(value: string) {
  return STATUTS[value] ?? value;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function clientKey(client: ClientVersement) {
  return `${client.type}:${client.id}`;
}

function initials(nom: string) {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function statutClass(statut: string) {
  if (statut === "PAYE") return "bg-emerald-100 text-emerald-900";
  if (statut === "ANNULE") return "bg-stone-200 text-stone-600";
  return "bg-amber-100 text-amber-950";
}

export default function VersementSuivi({ clients }: { clients: ClientVersement[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [listeOuverte, setListeOuverte] = useState(true);
  const [pieces, setPieces] = useState<PieceVersement[]>([]);
  const [loading, setLoading] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [factureId, setFactureId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [montant, setMontant] = useState("");
  const [mode, setMode] = useState<(typeof MODES)[number]["value"]>("VIREMENT");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return clients;
    return clients.filter((client) =>
      fold([client.nom, client.telephone, client.email ?? "", client.type === "ENTREPRISE" ? "entreprise" : "particulier"].join(" ")).includes(q),
    );
  }, [clients, query]);

  const selected = clients.find((client) => clientKey(client) === selectedKey) ?? null;
  const selectedType = selected?.type;
  const selectedId = selected?.id;

  useEffect(() => {
    if (!selectedType || !selectedId) {
      setPieces([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getVersementsClient(selectedType, selectedId).then((rows) => {
      if (cancelled) return;
      setPieces(rows);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedType, selectedId, refreshKey]);

  const totaux = useMemo(() => {
    const reste = pieces.reduce((sum, piece) => sum + piece.reste, 0);
    const verse = pieces.reduce(
      (sum, piece) => sum + piece.paiements.filter((item) => item.statut !== "ANNULE").reduce((inner, item) => inner + item.avance, 0),
      0,
    );
    return { reste, verse, count: pieces.reduce((sum, piece) => sum + piece.paiements.length, 0) };
  }, [pieces]);

  const choisir = (client: ClientVersement) => {
    setSelectedKey(clientKey(client));
    setListeOuverte(false);
    setQuery("");
  };

  const ouvrirPaiement = () => {
    setErreur(null);
    setMontant("");
    setFactureId(pieces[0]?.factureId ?? "");
    setOuvert(true);
  };

  const envoyer = async () => {
    if (!selected) return;
    setEnvoi(true);
    setErreur(null);
    const result = await creerPaiementVersement({
      type: selected.type,
      clientId: selected.id,
      factureId,
      date,
      montant,
      mode,
    });
    setEnvoi(false);
    if (!result.success) {
      setErreur(result.error);
      return;
    }
    setOuvert(false);
    setRefreshKey((value) => value + 1);
    router.refresh();
  };

  const pieceChoisie = pieces.find((piece) => piece.factureId === factureId) ?? null;

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <header className="overflow-hidden rounded-3xl bg-[#111] text-white shadow-sm">
        <div className="bg-[#e7b84a] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#3a2808] sm:px-6">
          Rapports
        </div>
        <div className="flex items-start gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e7b84a] text-[#3a2808]">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Suivi versement</h1>
            <p className="mt-1 text-sm leading-5 text-gray-300">
              Retrouvez un client, puis consultez les paiements de ses pièces de vente.
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-3xl border border-[#ead7a2] bg-white p-3 shadow-sm sm:p-5">
        <label className="block text-sm font-semibold text-[#2c2112]">
          Rechercher un client
          <span className="relative mt-2 block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a6420]" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setListeOuverte(true);
              }}
              placeholder="Nom, téléphone ou email"
              className="h-12 w-full rounded-2xl border border-[#ead7a2] bg-[#fffaf0] pl-11 pr-3 text-base text-[#2c2112] outline-none placeholder:text-[#b08948] focus:border-[#e7b84a] focus:ring-2 focus:ring-[#e7b84a]"
            />
          </span>
        </label>

        {selected && !listeOuverte ? (
          <button
            type="button"
            onClick={() => setListeOuverte(true)}
            className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl border border-[#e7b84a] bg-[#fff6df] px-3 py-2 text-left"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#3a2808] text-xs font-bold text-[#f6e7c1]">
              {initials(selected.nom)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-[#2c2112]">{selected.nom}</span>
              <span className="block truncate text-xs text-[#8a6420]">{selected.telephone}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#3a2808]">
              Changer
              <ChevronDown className="h-4 w-4" />
            </span>
          </button>
        ) : (
          <div className="mt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8a6420]">
              {filtered.length === 0
                ? "Aucun client"
                : `${filtered.length} client${filtered.length > 1 ? "s" : ""}`}
            </p>
            {filtered.length === 0 ? (
              <p className="rounded-2xl bg-[#fffaf0] px-4 py-8 text-center text-sm text-[#6d5428]">
                Aucun client ne correspond à cette recherche.
              </p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-80">
                {filtered.map((client) => {
                  const actif = clientKey(client) === selectedKey;
                  const Icon = client.type === "ENTREPRISE" ? Building2 : UserRound;
                  return (
                    <li key={clientKey(client)}>
                      <button
                        type="button"
                        onClick={() => choisir(client)}
                        className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition ${
                          actif
                            ? "border-[#3a2808] bg-[#3a2808] text-[#f6e7c1]"
                            : "border-[#f3e6c4] bg-[#fffaf0] text-[#2c2112] active:bg-[#fff6df]"
                        }`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${actif ? "bg-[#e7b84a] text-[#3a2808]" : "bg-white text-[#3a2808]"}`}>
                          {initials(client.nom)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{client.nom}</span>
                          <span className={`block truncate text-xs ${actif ? "text-[#f6e7c1]/80" : "text-[#8a6420]"}`}>
                            {client.telephone}
                            {client.email ? ` · ${client.email}` : ""}
                          </span>
                        </span>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${actif ? "bg-white/10" : "bg-white text-[#6d5428]"}`}>
                          <Icon className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">{client.type === "ENTREPRISE" ? "Entreprise" : "Particulier"}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      {!selected ? (
        <div className="rounded-3xl border border-dashed border-[#ead7a2] bg-[#fffaf0] px-5 py-10 text-center sm:py-14">
          <p className="font-semibold text-[#2c2112]">Choisissez un client</p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-5 text-[#6d5428]">
            La recherche filtre la liste. Touchez un client pour voir ses paiements.
          </p>
        </div>
      ) : (
        <section className="space-y-3 sm:space-y-4">
          <div className="rounded-3xl border border-[#ead7a2] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6420]">
                  {selected.type === "ENTREPRISE" ? "Entreprise" : "Particulier"}
                </p>
                <h2 className="truncate text-lg font-bold text-[#2c2112] sm:text-xl">{selected.nom}</h2>
                <p className="truncate text-sm text-[#6d5428]">
                  {[selected.telephone, selected.email].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={ouvrirPaiement}
                disabled={loading || pieces.length === 0}
                className="h-12 w-full shrink-0 rounded-2xl bg-[#111] px-4 text-sm font-semibold text-[#e7b84a] disabled:opacity-50 sm:w-auto"
              >
                Nouveau paiement
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#fff6df] px-3 py-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#8a6420]">Versé</dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#2c2112] sm:text-base">{formatCFA(totaux.verse)}</dd>
              </div>
              <div className="rounded-2xl bg-[#fff6df] px-3 py-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#8a6420]">Reste</dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#2c2112] sm:text-base">{formatCFA(totaux.reste)}</dd>
              </div>
              <div className="col-span-2 rounded-2xl bg-[#3a2808] px-3 py-3 text-[#f6e7c1] sm:col-span-1">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#e7b84a]">Paiements</dt>
                <dd className="mt-1 text-sm font-bold tabular-nums sm:text-base">{totaux.count}</dd>
              </div>
            </dl>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-28 animate-pulse rounded-3xl bg-[#fff6df]" />
              <div className="h-28 animate-pulse rounded-3xl bg-[#fff6df]" />
            </div>
          ) : pieces.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#ead7a2] bg-[#fffaf0] px-5 py-10 text-center">
              <p className="font-semibold text-[#2c2112]">Aucune pièce de vente</p>
              <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-[#6d5428]">
                Les paiements apparaissent à partir d’un bon de commande, d’un contrat de vente, d’un bon pour accord ou d’une lettre de commande.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pieces.map((piece) => (
                <article key={piece.factureId} className="overflow-hidden rounded-3xl border border-[#ead7a2] bg-white shadow-sm">
                  <header className="space-y-3 border-b border-[#f3e6c4] bg-[#fffaf0] px-4 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {piece.sources.map((source) => (
                        <span key={source.type} className="rounded-full bg-[#3a2808] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#f6e7c1] sm:text-[11px]">
                          {source.label}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold leading-5 text-[#2c2112]">
                          {piece.sources.map((source) => source.numero).join(" · ")}
                        </p>
                        <p className="text-xs text-[#8a6420]">Pièce du {formatDate(piece.date)}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:block sm:text-right">
                        <p className="text-sm font-bold tabular-nums text-[#2c2112]">{formatCFA(piece.totalTtc)}</p>
                        <p className="text-xs text-[#8a6420] sm:text-sm">Reste {formatCFA(piece.reste)}</p>
                      </div>
                    </div>
                  </header>
                  {piece.paiements.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-[#6d5428]">Aucun paiement pour cette pièce.</p>
                  ) : (
                    <ul className="space-y-2 p-3 sm:p-4">
                      {piece.paiements.map((paiement) => (
                        <li key={paiement.id} className="rounded-2xl bg-[#fffaf0] px-3 py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#2c2112]">{formatDate(paiement.date)}</p>
                              <p className="mt-0.5 truncate text-xs text-[#8a6420]">
                                {label(paiement.mode)} · {paiement.recu ?? "Sans reçu"}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-bold tabular-nums text-[#2c2112]">{formatCFA(paiement.avance)}</p>
                              <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${statutClass(paiement.statut)}`}>
                                {label(paiement.statut)}
                              </span>
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-[#6d5428]">Reste après ce paiement : {formatCFA(paiement.reste)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto border-[#ead7a2] bg-[#fffaf0] p-4 sm:max-w-lg sm:p-6">
          <DialogTitle className="pr-8 text-[#2c2112]">Nouveau paiement</DialogTitle>
          <div className="space-y-4">
            {selected ? <p className="text-sm text-[#6d5428]">{selected.nom}</p> : null}
            <label className="block text-sm font-medium text-[#2c2112]">
              Pièce de vente
              <select
                value={factureId}
                onChange={(event) => setFactureId(event.target.value)}
                className="mt-1 h-12 w-full rounded-2xl border border-[#ead7a2] bg-white px-3 text-base"
              >
                {pieces.map((piece) => (
                  <option key={piece.factureId} value={piece.factureId}>
                    {piece.sources.map((source) => source.label).join(", ")} · {formatCFA(piece.reste)}
                  </option>
                ))}
              </select>
            </label>
            {pieceChoisie ? (
              <p className="rounded-2xl bg-white px-3 py-2 text-sm text-[#6d5428]">
                Total {formatCFA(pieceChoisie.totalTtc)} · reste {formatCFA(pieceChoisie.reste)}
              </p>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-[#2c2112]">
                Date
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1 h-12 w-full rounded-2xl border border-[#ead7a2] bg-white px-3 text-base"
                />
              </label>
              <label className="block text-sm font-medium text-[#2c2112]">
                Montant
                <input
                  inputMode="decimal"
                  value={montant}
                  onChange={(event) => setMontant(event.target.value)}
                  placeholder="0"
                  className="mt-1 h-12 w-full rounded-2xl border border-[#ead7a2] bg-white px-3 text-base"
                />
              </label>
            </div>
            <fieldset>
              <legend className="text-sm font-medium text-[#2c2112]">Mode de paiement</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MODES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMode(item.value)}
                    className={`h-11 rounded-2xl border text-sm font-semibold ${
                      mode === item.value
                        ? "border-[#3a2808] bg-[#3a2808] text-[#f6e7c1]"
                        : "border-[#ead7a2] bg-white text-[#2c2112]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>
            {erreur ? <p className="text-sm font-medium text-red-700">{erreur}</p> : null}
            <button
              type="button"
              onClick={envoyer}
              disabled={envoi || !factureId}
              className="h-12 w-full rounded-2xl bg-[#111] text-sm font-semibold text-[#e7b84a] disabled:opacity-50"
            >
              {envoi ? "Enregistrement…" : "Enregistrer le paiement"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
