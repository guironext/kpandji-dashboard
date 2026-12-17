"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deliverReservedPieces } from "@/lib/actions/piece-handoff";
import { reservePiecesForOrder } from "@/lib/actions/piece-reservation";

type Row = { id: string; quantity: number; code: string; name: string; chassis: string;
  teams: { id: string; nomEquipe: string }[];
  handoff: { id: string; status: string; equipeId: string } | null };

export default function RemisesClient({ rows, orders }: { rows: Row[]; orders: { id: string; chassis: string; version: number | null }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  async function reserve(orderId: string) {
    setBusy(orderId); setMessage("");
    try {
      const result = await reservePiecesForOrder(orderId);
      setMessage(result.success ? (result.alreadyReserved ? "Pièces déjà réservées." : "Pièces réservées.") : result.error);
      if (result.success) router.refresh();
    } catch { setMessage("Réservation impossible."); }
    finally { setBusy(null); }
  }
  async function deliver(reservationId: string, equipeId: string) {
    setBusy(reservationId); setMessage("");
    try {
      const result = await deliverReservedPieces(reservationId, equipeId);
      setMessage(result.success ? "Remise enregistrée." : result.error);
      if (result.success) router.refresh();
    } catch { setMessage("Remise impossible."); }
    finally { setBusy(null); }
  }
  return <main className="mx-auto max-w-5xl space-y-4 p-6">
    <h1 className="text-2xl font-semibold">Remise des pièces réservées</h1>
    {message && <p role="status" className="rounded border bg-white p-3">{message}</p>}
    <section className="rounded-xl border bg-white p-4">
      <h2 className="text-lg font-semibold">Réserver pour un ordre</h2>
      {!orders.length && <p className="mt-2">Aucun ordre avec une liste de pièces.</p>}
      <div className="mt-3 flex flex-wrap gap-3">{orders.map((order) => <button key={order.id} disabled={busy === order.id || order.version === null} onClick={() => reserve(order.id)} className="rounded border border-indigo-300 px-3 py-2 text-indigo-800 disabled:opacity-50">Châssis {order.chassis} · version {order.version ?? "absente"} · Réserver</button>)}</div>
    </section>
    <h2 className="text-lg font-semibold">Remises</h2>
    {!rows.length && <p>Aucune réservation active.</p>}
    {rows.map((row) => <article key={row.id} className="rounded-xl border bg-white p-4 shadow-sm">
      <h2 className="font-semibold">{row.code} · {row.name}</h2>
      <p>Châssis : {row.chassis} · Quantité : {row.quantity}</p>
      {row.handoff ? <p className="mt-2 text-indigo-700">{row.handoff.status === "RECUE" ? "Réception confirmée" : "En attente de réception"}</p>
        : row.teams.length ? <div className="mt-3 flex flex-wrap gap-2">{row.teams.map((team) => <button key={team.id} disabled={busy === row.id} onClick={() => deliver(row.id, team.id)} className="rounded bg-indigo-700 px-3 py-2 text-white disabled:opacity-50">Remettre à {team.nomEquipe}</button>)}</div>
        : <p className="mt-2 text-amber-700">Aucune équipe avec chef désigné pour cet ordre.</p>}
    </article>)}
  </main>;
}
