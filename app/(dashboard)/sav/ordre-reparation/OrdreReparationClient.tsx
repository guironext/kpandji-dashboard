"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import FicheReceptionForm from "../dossier-client-sav/FicheReceptionForm";
import { KpandjiSheet } from "./KpandjiSheet";

type VoitureOption = {
  id: string;
  clientSAVId?: string;
  model: string;
  immatriculation: string | null;
  chassisNumber: string | null;
  couleur: string;
  ClientSAV?: {
    id?: string;
    nom: string;
    prenom: string;
    contact: string;
    email: string | null;
    localisation: string | null;
    entreprise: string | null;
  } | null;
};

export default function OrdreReparationClient() {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [voitures, setVoitures] = useState<VoitureOption[]>([]);
  const [voitureId, setVoitureId] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const voiture = voitures.find((item) => item.id === voitureId) ?? null;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/sav/voiture-sav");
        const json = await response.json();
        if (!response.ok || !json.success) throw new Error(json.error || "Véhicules indisponibles");
        if (!cancelled) setVoitures(json.data ?? []);
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Véhicules indisponibles");
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function printOrdre() {
    const source = sheetRef.current;
    if (!source) return;
    source.querySelectorAll("input").forEach((input) => {
      if (input.type === "checkbox" || input.type === "radio") {
        if (input.checked) input.setAttribute("checked", "checked");
        else input.removeAttribute("checked");
      } else {
        input.setAttribute("value", input.value);
      }
    });
    source.querySelectorAll("textarea").forEach((area) => {
      area.textContent = area.value;
    });
    const preview = window.open("", "_blank");
    if (!preview) {
      toast.error("Autorisez les fenêtres pour imprimer l'ordre");
      return;
    }
    const html = source.innerHTML.replace(/src="(\/[^"]+)"/g, `src="${window.location.origin}$1"`);
    preview.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Ordre de réparation</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #0f172a; font-family: Calibri, Arial, sans-serif; font-size: 11px; background: white; }
    .a4-sheet { display: flex; flex-direction: column; width: 100%; height: 281mm; max-height: 281mm; overflow: hidden; break-after: page; page-break-after: always; background: white; box-shadow: none; }
    .a4-last { break-after: auto; page-break-after: auto; }
    .sheet-body { flex: 1; overflow: hidden; padding: 4mm 2mm 0; }
    .no-print, .signature-print { display: none !important; }
    canvas { display: none !important; }
    .signature-print { display: block !important; height: 22mm; object-fit: contain; }
    .letterhead { display: flex; align-items: center; justify-content: center; gap: 12px; text-align: left; border-bottom: 2px solid #0f172a; padding: 2mm 4mm 3mm; }
    .letterhead img { height: 14mm; width: auto; }
    .letterhead p { margin: 0; }
    .letterhead p:first-child { font-size: 16px; font-weight: 700; }
    .letterfoot { margin-top: auto; border-top: 1px solid #cbd5e1; padding: 2mm 4mm 1mm; text-align: center; font-size: 8px; line-height: 1.35; color: #475569; }
    .letterfoot p { margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2mm 3mm; }
    .flex { display: flex; flex-wrap: wrap; gap: 1.5mm; }
    .space-y-2\\.5 > * + * { margin-top: 2mm; }
    input, textarea { border: 0; border-bottom: 1px solid #94a3b8; background: transparent; font: inherit; width: 100%; height: 6mm; padding: 0; }
    textarea { height: 14mm; }
    button { border: 1px solid #cbd5e1; background: white; border-radius: 999px; padding: 0.5mm 2mm; font: inherit; }
    h2, h3, h4 { margin: 2mm 0 1mm; }
    p { margin: 0 0 1.5mm; line-height: 1.35; }
    img { max-width: 100%; }
    .sheet-body img { max-height: 28mm; object-fit: cover; }
    .ordre-banner { background: #0f172a; color: #fff; padding: 3mm; border-radius: 2mm; }
    .ordre-banner label, .ordre-banner p { color: #cbd5e1; }
    .ordre-banner input { color: #fff; border-bottom-color: #64748b; }
    button[data-state="checked"] { background: #0f172a; color: #fff; }
  </style>
</head>
<body>${html}</body>
</html>`);
    preview.document.close();
    preview.focus();
    preview.print();
  }

  const client = voiture?.ClientSAV;

  const vehicleLabel = voiture
    ? [voiture.model, voiture.immatriculation].filter(Boolean).join(" · ")
    : "";

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_#d1fae5_0%,_#f8fafc_38%,_#f8fafc_100%)]">
      <div className="mx-auto flex w-full max-w-[230mm] flex-col gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-8">
      <header className="sticky top-16 z-20 rounded-2xl border border-white/70 bg-white/90 p-3 shadow-[0_12px_40px_-24px_rgba(15,23,42,0.45)] backdrop-blur sm:static sm:rounded-3xl sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">Atelier SAV</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Ordre de réparation</h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              {client ? `${client.prenom} ${client.nom}` : "Choisissez le véhicule, puis complétez l'ordre."}
              {vehicleLabel ? ` · ${vehicleLabel}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={printOrdre}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {loadingList ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
            Imprimer
          </button>
        </div>
        <label className="mt-3 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Véhicule
          <select
            className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-600 sm:text-sm"
            value={voitureId}
            onChange={(event) => setVoitureId(event.target.value)}
          >
            <option value="">{loadingList ? "Chargement des véhicules..." : "Choisir un véhicule"}</option>
            {voitures.map((item) => (
              <option key={item.id} value={item.id}>
                {item.model}
                {item.immatriculation ? ` — ${item.immatriculation}` : ""}
                {item.ClientSAV ? ` — ${item.ClientSAV.prenom} ${item.ClientSAV.nom}` : ""}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div ref={sheetRef} className="flex flex-col gap-6">
        <FicheReceptionForm
          key={voiture?.id ?? "ordre"}
          sheets
          initialData={{
            clientSAVId: voiture?.clientSAVId ?? client?.id,
            voitureSAVId: voiture?.id,
            nomPrenom: client ? `${client.prenom} ${client.nom}` : "",
            telephone: client?.contact ?? "",
            email: client?.email ?? "",
            adresse: client?.localisation ?? "",
            societe: client?.entreprise ?? "",
            marque: voiture ? "KPANDJI" : "",
            modele: voiture?.model ?? "",
            immatriculation: voiture?.immatriculation ?? "",
            vinChassis: voiture?.chassisNumber ?? "",
            couleur: voiture?.couleur ?? "",
          }}
          title="Ordre de réparation"
          description=""
          onSaved={() => undefined}
        />

        <KpandjiSheet page={4} label="Conditions générales" last>
          <div className="mb-3 text-center">
            <h2 className="text-base font-bold tracking-wide text-slate-950 sm:text-lg">Conditions générales de réparation</h2>
            <p className="mt-1 text-xs font-medium text-emerald-800">Kpandji Automobiles — Côte d&apos;Ivoire</p>
          </div>
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Réception</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            À la réception du véhicule, Kpandji établit un ordre de réparation qui décrit l&apos;état apparent du véhicule et
            tout équipement ou point que le client souhaite voir signalé. Cet ordre précise, selon le cas, les travaux à
            effectuer, la demande d&apos;un devis, ou la seule mise en dépôt du véhicule dans l&apos;attente d&apos;une
            commande ultérieure.
          </p>

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Devis</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            Lorsque le client souhaite connaître le montant avant toute intervention, un devis est établi et sa durée de
            validité y est indiquée. Les frais de diagnostic, de démontage et de remontage nécessaires à sa préparation
            restent à la charge du client. Ils sont déduits de la facture définitive si les travaux sont réalisés dans les
            ateliers Kpandji. Sauf accord écrit, le devis ne comprend pas le dépannage ni l&apos;acheminement du véhicule.
            Les travaux ne commencent qu&apos;après accord écrit du client. Un acompte peut alors être demandé.
          </p>

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Ordre de réparation</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            Si la réparation est demandée sans devis préalable, les travaux sont inscrits sur l&apos;ordre et signés par le
            client avant leur exécution. Le client indique s&apos;il souhaite conserver les pièces remplacées, autres que les
            pièces sous garantie et les échanges standard. Si des travaux complémentaires deviennent nécessaires, Kpandji en
            informe le client du montant et du délai prévisibles et n&apos;y procède qu&apos;avec son accord. Le client peut
            s&apos;y opposer par écrit. Kpandji n&apos;est alors pas responsable des conséquences de l&apos;interruption.
            Lorsqu&apos;un sinistre est couvert par une assurance, l&apos;ordre est également contresigné avant les travaux.
          </p>

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Mise à disposition</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            La date de mise à disposition est celle indiquée au recto, ou sur le dernier ordre en cas de travaux
            supplémentaires. Les anomalies connues qui n&apos;ont pas fait l&apos;objet d&apos;un ordre sont signalées au
            client, en particulier celles qui touchent la sécurité. En cas de refus de réparation, le client signe une
            décharge de responsabilité au profit de Kpandji.
          </p>

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Paiement</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            La facture est payable à l&apos;enlèvement du véhicule. À défaut d&apos;enlèvement dans les cinq jours suivant la
            mise à disposition, une mise en demeure peut être adressée. Sans enlèvement dans les 48 heures de sa réception,
            des frais de gardiennage journaliers peuvent être facturés. L&apos;envoi de la facture vaut mise à disposition du
            véhicule réparé.
          </p>

          <h3 className="border-l-2 border-emerald-600 pl-3 text-sm font-semibold text-slate-950">Contestations</h3>
          <p className="text-sm leading-relaxed text-slate-600">
            Le droit ivoirien s&apos;applique. Sous réserve des règles protectrices du consommateur, les tribunaux d&apos;Abidjan
            sont compétents. Le client peut écrire à Kpandji Automobiles, Abidjan, Cocody – Riviéra Palmerais, 06 BP 1255
            Abidjan 06, ou à info@kpandji.com.
          </p>
          </div>
        </KpandjiSheet>
      </div>
      </div>
    </div>
  );
}
