"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { assignTeamToOrder } from "@/lib/actions/piece-handoff";

export default function AssignmentForm({ teams, orders, chiefs }: {
  teams: { id: string; nomEquipe: string; ordreMontageId: string | null; chefUserId: string | null }[];
  orders: { id: string; chassis: string }[];
  chiefs: { clerkId: string; firstName: string; lastName: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setMessage("");
    try {
      const result = await assignTeamToOrder(String(data.get("team")), String(data.get("order")), String(data.get("chief")));
      setMessage(result.success ? "Équipe affectée à l'ordre." : result.error);
      if (result.success) router.refresh();
    } catch { setMessage("Affectation impossible."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-3xl space-y-5 p-6">
    <h1 className="text-2xl font-semibold">Affecter une équipe aux pièces</h1>
    <p>Choisissez l’ordre, l’équipe et le compte du chef qui confirmera les remises.</p>
    <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-white p-5">
      <label>Équipe<select name="team" required defaultValue="" className="mt-1 block w-full rounded border p-2"><option value="" disabled>Choisir</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.nomEquipe}</option>)}</select></label>
      <label>Ordre de montage<select name="order" required defaultValue="" className="mt-1 block w-full rounded border p-2"><option value="" disabled>Choisir</option>{orders.map((order) => <option key={order.id} value={order.id}>{order.chassis}</option>)}</select></label>
      <label>Compte du chef d’équipe<select name="chief" required defaultValue="" className="mt-1 block w-full rounded border p-2"><option value="" disabled>Choisir</option>{chiefs.map((chief) => <option key={chief.clerkId} value={chief.clerkId}>{chief.firstName} {chief.lastName}</option>)}</select></label>
      <button disabled={busy || !teams.length || !orders.length || !chiefs.length} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">Affecter</button>
      {message && <p role="status">{message}</p>}
    </form>
  </main>;
}
