import { getVersementsPayes } from "@/lib/actions/versement";
import VersementsDejaValides from "./VersementsDejaValides";

export const dynamic = "force-dynamic";

export default async function VersementsDejaValidesPage() {
  const versements = await getVersementsPayes();
  return <VersementsDejaValides versements={versements} />;
}
