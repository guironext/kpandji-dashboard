"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmPieceReceipt } from "@/lib/actions/piece-handoff";

type Row = { id: string; quantity: number; status: string; team: string; code: string; name: string; chassis: string };

export default function ReceptionsClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  async function confirm(id: string) {
    setBusy(id); setMessage("");
    try {
      const result = await confirmPieceReceipt(id);
      setMessage(result.success ? "Réception confirmée." : result.error);
      if (result.success) router.refresh();
    } catch { setMessage("Confirmation impossible."); }
    finally { setBusy(null); }
  }
  return <main className="mx-auto max-w-5xl space-y-4 p-6">
    <h1 className="text-2xl font-semibold">Réception des pièces</h1>
    {message && <p role="status" className="rounded border bg-white p-3">{message}</p>}
    {!rows.length && <p>Aucune remise destinée à tes équipes.</p>}
    {rows.map((row) => <article key={row.id} className="rounded-xl border bg-white p-4 shadow-sm">
      <h2 className="font-semibold">{row.code} · {row.name}</h2>
      <p>{row.team} · Châssis : {row.chassis} · Quantité : {row.quantity}</p>
      {row.status === "RECUE" ? <p className="mt-2 text-emerald-700">Réception confirmée</p>
        : <button disabled={busy === row.id} onClick={() => confirm(row.id)} className="mt-3 rounded bg-indigo-700 px-3 py-2 text-white disabled:opacity-50">Confirmer la réception</button>}
    </article>)}
  </main>;
}
