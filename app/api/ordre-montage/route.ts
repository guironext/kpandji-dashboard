import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hasActiveRole } from '@/lib/require-active-role'
import { UserRole } from '@prisma/client'
import { z } from 'zod'

const createOrderSchema = z.object({
  commandeId: z.string().trim().min(1),
  numeroChassisId: z.string().trim().min(1),
  partListVersionId: z.string().trim().min(1).optional(),
})

class OrderCreationError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export async function GET() {
  try {
    if (!(await hasActiveRole([UserRole.CHEFUSINE, UserRole.MANAGER]))) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }
    const ordreMontages = await prisma.ordreMontage.findMany({
      where: {
        ordreMontageFlag: 'VALIDE'
      },
      include: {
        NumeroChassis: true,
        Commande: {
          include: {
            VoitureModel: true,
            Client: true,
            Client_entreprise: true
          }
        },
        Voiture: {
          include: {
            VoitureModel: true
          }
        }
      }
    })

    return NextResponse.json(ordreMontages)
  } catch (error) {
    console.error('Error fetching ordre montages:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des ordres de montage' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await hasActiveRole([UserRole.MANAGER]))) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }
    const body: unknown = await request.json().catch(() => null)
    const parsed = createOrderSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Commande et châssis requis' }, { status: 400 })
    const { commandeId, numeroChassisId, partListVersionId } = parsed.data

    const ordreMontage = await prisma.$transaction(async (tx) => {
      const commande = await tx.commande.findUnique({
        where: { id: commandeId },
        include: { Voiture: { orderBy: { createdAt: 'asc' } } },
      })
      if (!commande) throw new OrderCreationError('Commande non trouvée', 404)
      if (!commande.voitureModelId) throw new OrderCreationError('Modèle de véhicule absent de la commande', 400)
      if (partListVersionId) {
        const selectedVersion = await tx.modelPartListVersion.findUnique({
          where: { id: partListVersionId }, select: { voitureModelId: true },
        })
        if (!selectedVersion || selectedVersion.voitureModelId !== commande.voitureModelId) {
          throw new OrderCreationError('Version de liste incompatible avec le modèle', 400)
        }
      }

      const claimed = await tx.numeroChassis.updateMany({
        where: { id: numeroChassisId, chassisFlag: 'DISPONIBLE' },
        data: { chassisFlag: 'OCCUPE', updatedAt: new Date() },
      })
      if (claimed.count !== 1) throw new OrderCreationError('Châssis introuvable ou déjà occupé', 409)

      let voitureId = commande.Voiture[0]?.id
      if (!voitureId) {
        const voiture = await tx.voiture.create({
          data: {
            id: crypto.randomUUID(),
            commandeId: commande.id,
            voitureModelId: commande.voitureModelId,
            clientId: commande.clientId,
            clientEntrepriseId: commande.clientEntrepriseId,
            couleur: commande.couleur || 'Non spécifiée',
            nbr_portes: commande.nbr_portes || '5',
            transmission: commande.transmission || 'AUTOMATIQUE',
            motorisation: commande.motorisation || 'ESSENCE',
            etatVoiture: 'MONTAGE',
            updatedAt: new Date(),
          },
        })
        voitureId = voiture.id
      }

      return tx.ordreMontage.create({
        data: { id: crypto.randomUUID(), commandeId, voitureId, numeroChassisId, partListVersionId, updatedAt: new Date() },
        include: {
          NumeroChassis: true,
          Commande: { include: { VoitureModel: true, Client: true, Client_entreprise: true } },
          Voiture: { include: { VoitureModel: true } },
        },
      })
    })

    return NextResponse.json(ordreMontage, { status: 201 })
  } catch (error) {
    if (error instanceof OrderCreationError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error('Error creating ordre montage:', error)
    return NextResponse.json(
      { error: "Erreur lors de la création de l'ordre de montage" },
      { status: 500 }
    )
  }
}
