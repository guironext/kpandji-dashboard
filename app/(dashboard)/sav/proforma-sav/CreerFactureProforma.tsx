"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Loader2, Printer } from "lucide-react";
import { exportFacturesWord } from "@/lib/sav/exportFactureProformaWord";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Image from "next/image";
import { formatNumberWithSpaces } from "@/lib/utils";
import { montantEnLettres } from "@/lib/sav/montantEnLettres";

const TAUX_MAIN_OEUVRE = 7500;
const TVA_RATE = 0.18;

type PieceLine = {
  id: string;
  nom: string;
  quantite: number;
  detailNom: string;
};

type VoitureFacture = {
  id: string;
  model: string;
  immatriculation: string | null;
  client: string;
  pieces: PieceLine[];
};

type PieceDraft = { quantite: string; prix: string };

type SavedLine = { id: string; nom: string; detailNom: string; quantite: number; prix: number };

export type SavedFacture = {
  id: string;
  createdAt: string;
  diagQuantite: number;
  diagPrix: number;
  diagOffert: boolean;
  heures: number;
  tauxMainOeuvre: number;
  lignes: SavedLine[];
  totalHt: number;
  montantTva: number;
  totalTtc: number;
  montantLettres: string;
  voitureSAV: {
    model: string;
    immatriculation: string | null;
    couleur: string;
    chassisNumber: string | null;
    ClientSAV: {
      nom: string;
      prenom: string;
      contact: string;
      entreprise: string | null;
      numeroDossier: string;
    };
    compagnieAssurance?: string | null;
    typeAssurance?: string | null;
    numeroAssurance?: string | null;
  };
};

const fieldClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-600 sm:text-sm";

function money(value: number) {
  return `${formatNumberWithSpaces(value)} FCFA`;
}

function parseAmount(value: string) {
  const amount = Number(value.replace(",", "."));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export default function CreerFactureProforma() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [voitures, setVoitures] = useState<VoitureFacture[]>([]);
  const [voitureId, setVoitureId] = useState("");
  const [diagQty, setDiagQty] = useState("1");
  const [diagPrix, setDiagPrix] = useState("");
  const [diagOffert, setDiagOffert] = useState(false);
  const [pieces, setPieces] = useState<Record<string, PieceDraft>>({});
  const [heures, setHeures] = useState("1");
  const [factures, setFactures] = useState<SavedFacture[]>([]);
  const [saving, setSaving] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/sav/proforma-demande");
        const json = await res.json();
        if (res.ok && json.success) setFactures(json.data ?? []);
      } catch {
        toast.error("Impossible de charger les factures");
      }
    })();
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch("/api/sav/proforma-demande?eligible=1");
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Chargement impossible");
        if (cancelled) return;
        const rows = (json.data ?? []) as VoitureFacture[];
        setVoitures(rows);
        setVoitureId((current) => current || rows[0]?.id || "");
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Chargement impossible");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const voiture = voitures.find((item) => item.id === voitureId) ?? null;

  useEffect(() => {
    if (!voiture) return;
    setPieces(
      Object.fromEntries(
        voiture.pieces.map((piece) => [piece.id, { quantite: String(piece.quantite), prix: "" }]),
      ),
    );
  }, [voiture]);

  const diagTotal = diagOffert ? 0 : parseAmount(diagQty) * parseAmount(diagPrix);
  const piecesTotal = voiture
    ? voiture.pieces.reduce((sum, piece) => {
        const draft = pieces[piece.id];
        return sum + parseAmount(draft?.quantite ?? "") * parseAmount(draft?.prix ?? "");
      }, 0)
    : 0;
  const mainOeuvre = parseAmount(heures) * TAUX_MAIN_OEUVRE;
  const total = Math.round(diagTotal + piecesTotal + mainOeuvre);
  const tva = Math.round(total * TVA_RATE);
  const totalAPayer = total + tva;
  const lettres = useMemo(() => montantEnLettres(totalAPayer), [totalAPayer]);

  async function validateFacture() {
    if (!voiture) return;
    if (!diagOffert && parseAmount(diagPrix) <= 0) {
      toast.error("Indiquez le prix du diagnostic ou choisissez Offert");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/sav/proforma-demande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voitureSAVId: voiture.id,
          diagQuantite: diagQty,
          diagPrix,
          diagOffert,
          heures,
          pieces: voiture.pieces.map((piece) => {
            const draft = pieces[piece.id] ?? { quantite: String(piece.quantite), prix: "" };
            return {
              id: piece.id,
              nom: piece.nom,
              detailNom: piece.detailNom,
              quantite: draft.quantite,
              prix: draft.prix,
            };
          }),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Validation impossible");
        return;
      }
      setFactures((prev) => [json.data as SavedFacture, ...prev.filter((item) => item.id !== json.data.id)]);
      setOpen(false);
      toast.success("Facture validée");
    } catch {
      toast.error("Validation impossible");
    } finally {
      setSaving(false);
    }
  }

  function printFactures() {
    const source = printRef.current;
    if (!source || factures.length === 0) {
      toast.error("Aucune facture à imprimer");
      return;
    }
    const preview = window.open("", "_blank");
    if (!preview) {
      toast.error("Autorisez les fenêtres pour imprimer la facture");
      return;
    }
    const html = source.innerHTML.replace(/src="(\/[^"]+)"/g, `src="${window.location.origin}$1"`);
    preview.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Facture proforma SAV</title>
  <style>
    @page { size: A4 portrait; margin: 18mm 16mm 20mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; background: #fff; color: #0f172a; font-family: Calibri, "Segoe UI", Arial, sans-serif; }
    article {
      display: flex;
      flex-direction: column;
      min-height: 255mm;
      break-after: page;
    }
    article:last-child { break-after: auto; }
    p { margin: 0; }
    img { height: 24mm; width: auto; display: block; }
    article > div:nth-child(1) {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      border-bottom: 4px solid #047857;
      padding-bottom: 8px;
    }
    article > div:nth-child(1) h2 { margin: 0; font-size: 20px; letter-spacing: 0.04em; text-align: right; }
    article > div:nth-child(1) p { text-align: right; font-size: 12px; color: #047857; }
    article > div:nth-child(2) { margin-top: 10px; text-align: right; font-size: 12px; }
    article > div:nth-child(3) { margin: 14px 0 16px; text-align: center; }
    article > div:nth-child(3) h3 {
      display: inline-block;
      margin: 0;
      border: 1.5px solid #0f172a;
      border-radius: 8px;
      padding: 6px 18px;
      font-size: 16px;
      letter-spacing: 0.14em;
    }
    article > div:nth-child(4) {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 14px;
      font-size: 12px;
      line-height: 1.45;
    }
    article > div:nth-child(4) > div:last-child { text-align: right; }
    article > div:nth-child(5) { overflow: visible; }
    table { width: 100%; min-width: 0; border-collapse: collapse; font-size: 11.5px; }
    thead th {
      background: #047857;
      color: #fff;
      font-weight: 700;
      text-align: left;
      padding: 7px 8px;
    }
    th:nth-child(3), td:nth-child(3) { text-align: center; width: 12%; }
    th:nth-child(4), th:nth-child(5), td:nth-child(4), td:nth-child(5) { text-align: right; white-space: nowrap; }
    td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tbody tr:nth-child(even) td { background: #f8fafc; }
    tfoot td { border-bottom: 0; background: #f0fdf4; }
    tfoot tr:last-child td { background: #064e3b; color: #fff; font-size: 13px; }
    article > div:nth-child(6) {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      margin-top: 16px;
      font-size: 12px;
    }
    article > div:nth-child(6) p:last-child {
      min-width: 48mm;
      margin-top: 22mm;
      padding-top: 6px;
      border-top: 1px solid #0f172a;
      text-align: center;
      font-weight: 700;
    }
    footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #94a3b8;
      text-align: center;
      font-size: 8.5px;
      line-height: 1.45;
      color: #334155;
    }
  </style>
</head>
<body>${html}</body>
</html>`);
    preview.document.close();
    const images = Array.from(preview.document.images);
    const launch = () => {
      preview.focus();
      preview.print();
    };
    if (images.length === 0 || images.every((image) => image.complete)) {
      launch();
      return;
    }
    let pending = images.length;
    const done = () => {
      pending -= 1;
      if (pending <= 0) launch();
    };
    images.forEach((image) => {
      if (image.complete) done();
      else {
        image.onload = done;
        image.onerror = done;
      }
    });
  }

  async function exportWord() {
    if (factures.length === 0) {
      toast.error("Aucune facture à exporter");
      return;
    }
    try {
      await exportFacturesWord(factures);
    } catch {
      toast.error("Export Word impossible");
    }
  }

  return (
    <div className="proforma-page min-h-full bg-[#f4f7f6] px-3 py-4 sm:px-6 sm:py-8">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 18mm 16mm 20mm; }
          html, body { background: white !important; height: auto !important; overflow: visible !important; }
          .h-screen, .overflow-hidden, .overflow-y-auto, main {
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
            margin: 0 !important;
            padding-top: 0 !important;
          }
          .fixed, .no-print, [data-slot="dialog-overlay"], [data-slot="dialog-content"] { display: none !important; }
          .proforma-page { background: white !important; padding: 0 !important; }
          .proforma-sheet {
            box-shadow: none !important;
            border-radius: 0 !important;
            break-inside: avoid;
            page-break-after: always;
          }
          .proforma-sheet:last-child { page-break-after: auto; }
          .proforma-sheet, .proforma-sheet * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
      <div className="mx-auto max-w-4xl">
        <header className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Étape 8 · Facturation
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Proforma SAV</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
              Facture des véhicules dont la demande de pièces est validée.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={printFactures}
              className="h-11 w-full rounded-xl sm:w-auto"
            >
              <Printer className="h-4 w-4" />
              Imprimer
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void exportWord()}
              className="h-11 w-full rounded-xl sm:w-auto"
            >
              <FileText className="h-4 w-4" />
              Export to Word
            </Button>
            <Button
              type="button"
              onClick={() => setOpen(true)}
              className="h-11 w-full rounded-xl bg-slate-900 hover:bg-slate-800 sm:w-auto"
            >
              Créer facture
            </Button>
          </div>
        </header>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 top-0 left-0 sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[min(92dvh,880px)] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
            <DialogHeader className="shrink-0 border-b border-slate-100 px-4 py-4 pr-12 text-left sm:px-6">
              <DialogTitle className="text-lg">Créer facture</DialogTitle>
              <DialogDescription className="text-sm leading-relaxed">
                Choisissez un véhicule avec une demande de pièces validée, puis renseignez les montants.
              </DialogDescription>
            </DialogHeader>

            {loading ? (
              <div className="flex flex-1 items-center gap-2 px-4 py-10 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Chargement des véhicules...
              </div>
            ) : voitures.length === 0 ? (
              <p className="flex-1 px-4 py-10 text-sm leading-relaxed text-slate-500 sm:px-6">
                Aucun véhicule n&apos;a encore une demande de pièces validée.
              </p>
            ) : (
              <>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-500">Véhicule</span>
                    <select
                      value={voitureId}
                      onChange={(event) => setVoitureId(event.target.value)}
                      className={fieldClass}
                    >
                      {voitures.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.model}
                          {item.immatriculation ? ` · ${item.immatriculation}` : ""} · {item.client}
                        </option>
                      ))}
                    </select>
                  </label>

                  <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
                    <h3 className="text-sm font-semibold text-slate-900">Frais de diagnostic</h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[7.5rem_1fr_auto] sm:items-end">
                      <label className="block">
                        <span className="mb-1.5 block text-xs text-slate-500">Quantité</span>
                        <input
                          type="number"
                          min={1}
                          inputMode="numeric"
                          value={diagQty}
                          onChange={(event) => setDiagQty(event.target.value)}
                          className={fieldClass}
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-xs text-slate-500">Montant unitaire</span>
                        <input
                          type="number"
                          min={0}
                          inputMode="decimal"
                          disabled={diagOffert}
                          value={diagOffert ? "" : diagPrix}
                          placeholder={diagOffert ? "Offert" : "Prix"}
                          onChange={(event) => setDiagPrix(event.target.value)}
                          className={`${fieldClass} disabled:bg-slate-50`}
                        />
                      </label>
                      <label className="col-span-2 flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-700 sm:col-span-1">
                        <input
                          type="checkbox"
                          checked={diagOffert}
                          onChange={(event) => setDiagOffert(event.target.checked)}
                          className="h-4 w-4"
                        />
                        Offert
                      </label>
                    </div>
                    <p className="mt-3 text-right text-sm font-semibold text-slate-800">{money(diagTotal)}</p>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
                    <h3 className="text-sm font-semibold text-slate-900">Pièces</h3>
                    <div className="mt-3 space-y-3">
                      {voiture?.pieces.map((piece) => {
                        const draft = pieces[piece.id] ?? { quantite: String(piece.quantite), prix: "" };
                        const line = parseAmount(draft.quantite) * parseAmount(draft.prix);
                        return (
                          <div key={piece.id} className="rounded-2xl bg-slate-50 p-3">
                            <p className="text-sm font-semibold text-slate-950">{piece.nom}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{piece.detailNom}</p>
                            <div className="mt-3 grid grid-cols-2 gap-3">
                              <label className="block">
                                <span className="mb-1.5 block text-xs text-slate-500">Quantité</span>
                                <input
                                  type="number"
                                  min={1}
                                  inputMode="numeric"
                                  value={draft.quantite}
                                  onChange={(event) =>
                                    setPieces((prev) => ({
                                      ...prev,
                                      [piece.id]: { ...draft, quantite: event.target.value },
                                    }))
                                  }
                                  className={fieldClass}
                                />
                              </label>
                              <label className="block">
                                <span className="mb-1.5 block text-xs text-slate-500">Montant</span>
                                <input
                                  type="number"
                                  min={0}
                                  inputMode="decimal"
                                  value={draft.prix}
                                  onChange={(event) =>
                                    setPieces((prev) => ({
                                      ...prev,
                                      [piece.id]: { ...draft, prix: event.target.value },
                                    }))
                                  }
                                  className={fieldClass}
                                />
                              </label>
                            </div>
                            <p className="mt-2 text-right text-sm font-semibold text-slate-800">{money(line)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">Frais de main d&apos;œuvre</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatNumberWithSpaces(TAUX_MAIN_OEUVRE)} FCFA par heure
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{money(mainOeuvre)}</p>
                    </div>
                    <label className="mt-3 block max-w-[12rem]">
                      <span className="mb-1.5 block text-xs text-slate-500">Nombre d&apos;heures</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        inputMode="decimal"
                        value={heures}
                        onChange={(event) => setHeures(event.target.value)}
                        className={fieldClass}
                      />
                    </label>
                  </section>
                </div>

                <footer className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4 text-slate-500">
                      <dt>Total</dt>
                      <dd className="font-medium text-slate-900">{money(total)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 text-slate-500">
                      <dt>TVA 18 %</dt>
                      <dd className="font-medium text-slate-900">{money(tva)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-slate-100 pt-2 text-base">
                      <dt className="font-semibold text-slate-950">Total à payer</dt>
                      <dd className="font-semibold text-slate-950">{money(totalAPayer)}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-xs capitalize leading-relaxed text-emerald-800">
                    Arrêté à la somme de {lettres}.
                  </p>
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => void validateFacture()}
                    className="mt-3 h-11 w-full rounded-xl bg-emerald-700 hover:bg-emerald-800"
                  >
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Valider la facture
                  </Button>
                </footer>
              </>
            )}
          </DialogContent>
        </Dialog>

        <div ref={printRef} className="proforma-print mt-6 space-y-6">
          {factures.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <FileText className="h-5 w-5" />
              </span>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
                Aucune facture validée. Utilisez « Créer facture » pour en établir une.
              </p>
            </div>
          ) : (
            factures.map((facture) => <FactureDocument key={facture.id} facture={facture} />)
          )}
        </div>
      </div>
    </div>
  );
}

export function FactureDocument({ facture }: { facture: SavedFacture }) {
  const client = facture.voitureSAV.ClientSAV;
  const lignes = Array.isArray(facture.lignes) ? facture.lignes : [];
  const diagTotal = facture.diagOffert ? 0 : facture.diagQuantite * facture.diagPrix;
  const mainOeuvre = Math.round(Number(facture.heures) * facture.tauxMainOeuvre);
  let row = 0;

  return (
    <article className="proforma-sheet overflow-hidden rounded-3xl bg-white px-4 py-6 text-black shadow-[0_16px_40px_-28px_rgba(15,23,42,0.45)] ring-1 ring-slate-200 sm:px-8 sm:py-8">
      <div className="flex flex-col gap-4 border-b-4 border-emerald-600 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <Image src="/logo.png" alt="Kpandji" width={220} height={110} priority className="h-20 w-auto sm:h-28" />
        <div className="sm:text-right">
          <h2 className="text-lg font-bold sm:text-2xl">KPANDJI AUTOMOBILES</h2>
          <p className="text-sm">Services après-vente</p>
        </div>
      </div>

      <div className="mt-4 flex justify-start text-sm sm:justify-end">
        <span className="font-semibold">Date :</span>
        <span className="ml-2">
          {new Date(facture.createdAt).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </span>
      </div>

      <div className="my-4 flex justify-center">
        <h3 className="rounded-lg border border-black px-3 py-2 text-center text-base font-bold sm:px-4 sm:text-xl">
          FACTURE PROFORMA
        </h3>
      </div>

      <div className="mb-5 grid gap-4 text-sm sm:grid-cols-2">
        <div className="space-y-1">
          <p>
            <span className="font-semibold">Dossier : </span>
            {client.numeroDossier}
          </p>
          <p>
            <span className="font-semibold">Véhicule : </span>
            {facture.voitureSAV.model}
            {facture.voitureSAV.immatriculation ? ` — ${facture.voitureSAV.immatriculation}` : ""}
            {facture.voitureSAV.couleur ? ` — ${facture.voitureSAV.couleur}` : ""}
          </p>
          {facture.voitureSAV.chassisNumber ? (
            <p>
              <span className="font-semibold">Châssis : </span>
              {facture.voitureSAV.chassisNumber}
            </p>
          ) : null}
        </div>
        <div className="space-y-1 sm:text-right">
          <p>
            <span className="font-semibold">Client : </span>
            {client.prenom} {client.nom}
          </p>
          <p>
            <span className="font-semibold">Contact : </span>
            {client.contact}
          </p>
          {client.entreprise ? (
            <p>
              <span className="font-semibold">Entreprise : </span>
              {client.entreprise}
            </p>
          ) : null}
          <p>
            <span className="font-semibold">Compagnie d&apos;assurance : </span>
            {facture.voitureSAV.compagnieAssurance || "—"}
          </p>
          <p>
            <span className="font-semibold">Type d&apos;assurance : </span>
            {facture.voitureSAV.typeAssurance || "—"}
          </p>
          <p>
            <span className="font-semibold">Numéro d&apos;assurance : </span>
            {facture.voitureSAV.numeroAssurance || "—"}
          </p>
        </div>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-emerald-200 bg-emerald-50 text-left">
            <th className="px-3 py-2 font-bold">#</th>
            <th className="px-3 py-2 font-bold">Désignation</th>
            <th className="px-3 py-2 text-center font-bold">Qté</th>
            <th className="px-3 py-2 text-right font-bold">Montant</th>
            <th className="px-3 py-2 text-right font-bold">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-slate-100">
            <td className="px-3 py-2">{++row}</td>
            <td className="px-3 py-2 font-medium">Frais de diagnostic{facture.diagOffert ? " — Offert" : ""}</td>
            <td className="px-3 py-2 text-center">{facture.diagQuantite}</td>
            <td className="px-3 py-2 text-right">{facture.diagOffert ? "Offert" : money(facture.diagPrix)}</td>
            <td className="px-3 py-2 text-right">{money(diagTotal)}</td>
          </tr>
          {lignes.map((line) => (
            <tr key={line.id} className="border-b border-slate-100">
              <td className="px-3 py-2">{++row}</td>
              <td className="px-3 py-2">
                <p className="font-medium">{line.nom}</p>
                {line.detailNom ? <p className="text-xs text-slate-500">{line.detailNom}</p> : null}
              </td>
              <td className="px-3 py-2 text-center">{line.quantite}</td>
              <td className="px-3 py-2 text-right">{money(line.prix)}</td>
              <td className="px-3 py-2 text-right">{money(line.quantite * line.prix)}</td>
            </tr>
          ))}
          <tr className="border-b border-slate-100">
            <td className="px-3 py-2">{++row}</td>
            <td className="px-3 py-2 font-medium">
              Frais de main d&apos;œuvre
              <p className="text-xs font-normal text-slate-500">
                {formatNumberWithSpaces(facture.tauxMainOeuvre)} FCFA / heure
              </p>
            </td>
            <td className="px-3 py-2 text-center">{facture.heures}</td>
            <td className="px-3 py-2 text-right">{money(facture.tauxMainOeuvre)}</td>
            <td className="px-3 py-2 text-right">{money(mainOeuvre)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr className="bg-emerald-50">
            <td colSpan={4} className="px-3 py-2 text-right font-semibold">Total</td>
            <td className="px-3 py-2 text-right font-semibold">{money(facture.totalHt)}</td>
          </tr>
          <tr>
            <td colSpan={4} className="px-3 py-2 text-right">TVA 18 %</td>
            <td className="px-3 py-2 text-right">{money(facture.montantTva)}</td>
          </tr>
          <tr className="bg-emerald-50">
            <td colSpan={4} className="px-3 py-2 text-right font-semibold uppercase">Total à payer</td>
            <td className="px-3 py-2 text-right font-semibold">{money(facture.totalTtc)}</td>
          </tr>
        </tfoot>
      </table>
      </div>

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-xl text-sm capitalize leading-relaxed">
          Arrêté à la somme de {facture.montantLettres}.
        </p>
        <p className="shrink-0 text-right text-sm font-semibold text-slate-900">Le Responsable SAV</p>
      </div>

      <footer className="mt-8 border-t border-slate-200 pt-4 text-center text-[11px] leading-relaxed text-slate-600 sm:text-xs">
        <p>Abidjan, Cocody – Riviéra Palmerais – 06 BP 1255 Abidjan 06 / Tel SAV : 00225 07 14 15 34 78 / 27 28 27 95 67</p>
        <p>Email : info@kpandji.com — RCCM : CI-ABJ-03-2022-B13-00710 / CC : 2213233 – ECOBANK : CI059 01046 121659429001 46</p>
        <p>kpandjiautomobiles@gmail.com / www.kpandji.com</p>
      </footer>
    </article>
  );
}
