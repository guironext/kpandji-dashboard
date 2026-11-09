import { getClientsVersement } from "@/lib/actions/versement";
import VersementSuivi from "./VersementSuivi";

export const dynamic = "force-dynamic";

export default async function VersementPage() {
  const clients = await getClientsVersement();
  return <VersementSuivi clients={clients} />;
}
