import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { UserRole } from '@prisma/client'
import { hasActiveRole } from '@/lib/require-active-role'

export async function GET() {
  try {
    if (!(await hasActiveRole([UserRole.CHEFUSINE]))) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    const montages = await prisma.montage.findMany({
      where: {
        etapeMontage: 'EXECUTION'
      },
      select: {
        id: true,
        no_chassis: true,
        etapeMontage: true,
        createdAt: true,
        Commande_Montage_commandeIdToCommande: {
          select: {
            Client: { select: { nom: true } },
            Client_entreprise: { select: { nom_entreprise: true } },
            VoitureModel: { select: { model: true } },
            OrdreMontage: {
              select: { NumeroChassis: { select: { chassisNumber: true } } }
            }
          }
        },
        Equipe: {
          where: {
            stautsEquipe: 'ACTIVE'
          },
          select: {
            id: true,
            nomEquipe: true,
            mission: true,
            stautsEquipe: true,
            Employee: { select: { nom: true, prenoms: true } },
            EquipeMembre: {
              select: { Employee: { select: { nom: true, prenoms: true, specialite: true } } }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(montages.map((montage) => {
      const commande = montage.Commande_Montage_commandeIdToCommande
      return {
        id: montage.id,
        no_chassis: montage.no_chassis ?? '',
        etapeMontage: montage.etapeMontage,
        createdAt: montage.createdAt,
        commande: {
          client: commande?.Client ?? null,
          clientEntreprise: commande?.Client_entreprise ?? null,
          voitureModel: commande?.VoitureModel ?? null,
          ordreMontages: commande?.OrdreMontage.map((ordre) => ({
            numeroChassis: ordre.NumeroChassis
          })) ?? []
        },
        equipes: montage.Equipe.map((equipe) => ({
          id: equipe.id,
          nomEquipe: equipe.nomEquipe,
          mission: equipe.mission,
          stautsEquipe: equipe.stautsEquipe,
          chefEquipe: equipe.Employee,
          membres: equipe.EquipeMembre.map((membre) => ({ employee: membre.Employee }))
        }))
      }
    }))
  } catch (error) {
    console.error('Error fetching montage operations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch montage operations' },
      { status: 500 }
    )
  }
}
