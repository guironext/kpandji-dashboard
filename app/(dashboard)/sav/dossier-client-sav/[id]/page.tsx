import DossierDetailClient from "@/app/(dashboard)/sav/dossier-client-sav/DossierDetailClient";

export default async function DossierClientSavDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DossierDetailClient id={id} />;
}
