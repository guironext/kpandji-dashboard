import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function hrefForRole(
  role: string,
  facture: { id: string; validationRespoCom: string },
) {
  if (role === "COMPTABLE") return `/comptable/proforma/${facture.id}`;
  if (role === "COMMERCIAL") {
    return `/commercial/proformas?facture=${facture.id}`;
  }
  if (role === "RESPONSABLE_COMMERCIAL") {
    return facture.validationRespoCom === "VALIDATED"
      ? `/responsablecommercial/proformas-deja-valide?facture=${facture.id}`
      : `/responsablecommercial/proformas?facture=${facture.id}`;
  }
  return `/comptable/proforma/${facture.id}`;
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Non authentifié" },
        { status: 401 },
      );
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (q.length < 2) {
      return NextResponse.json({ success: true, data: [] });
    }

    const dbUser = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, role: true },
    });
    if (!dbUser) {
      return NextResponse.json(
        { success: false, error: "Utilisateur introuvable" },
        { status: 404 },
      );
    }

    const factures = await prisma.facture.findMany({
      where: {
        status_facture: "PROFORMA",
        AND: [
          {
            OR: [
              { Client: { userId: dbUser.id } },
              { Client_entreprise: { userId: dbUser.id } },
            ],
          },
          {
            OR: [
              { Client: { nom: { contains: q, mode: "insensitive" } } },
              { Client: { entreprise: { contains: q, mode: "insensitive" } } },
              { Client: { telephone: { contains: q, mode: "insensitive" } } },
              { Client: { email: { contains: q, mode: "insensitive" } } },
              {
                Client_entreprise: {
                  nom_entreprise: { contains: q, mode: "insensitive" },
                },
              },
              {
                Client_entreprise: {
                  nom_personne_contact: { contains: q, mode: "insensitive" },
                },
              },
              {
                Client_entreprise: {
                  telephone: { contains: q, mode: "insensitive" },
                },
              },
              { id: { contains: q, mode: "insensitive" } },
            ],
          },
        ],
      },
      select: {
        id: true,
        date_facture: true,
        total_ttc: true,
        validationRespoCom: true,
        Client: { select: { nom: true, entreprise: true, telephone: true } },
        Client_entreprise: {
          select: { nom_entreprise: true, telephone: true },
        },
      },
      orderBy: { date_facture: "desc" },
      take: 8,
    });

    const data = factures.map((facture) => {
      const clientName =
        facture.Client?.nom ||
        facture.Client_entreprise?.nom_entreprise ||
        "Client non renseigné";
      const organisation = facture.Client?.entreprise || null;
      return {
        id: facture.id,
        numero: facture.id.slice(-7).toUpperCase(),
        clientName,
        organisation,
        telephone:
          facture.Client?.telephone ||
          facture.Client_entreprise?.telephone ||
          null,
        date: facture.date_facture.toISOString(),
        totalTtc: Number(facture.total_ttc),
        href: hrefForRole(dbUser.role, facture),
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Search facture proforma error:", error);
    return NextResponse.json(
      { success: false, error: "Recherche impossible" },
      { status: 500 },
    );
  }
}
