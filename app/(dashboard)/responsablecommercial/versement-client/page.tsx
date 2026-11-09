import { getVersementsEnAttente } from "@/lib/actions/versement";
import VersementsEnAttente from "./VersementsEnAttente";

export const dynamic = "force-dynamic";

export default async function VersementsEnAttentePage() {
  const versements = await getVersementsEnAttente();
  return <VersementsEnAttente versements={versements} />;
}
