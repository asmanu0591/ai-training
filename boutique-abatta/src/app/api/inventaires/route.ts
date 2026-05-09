import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { generateReference } from '@/lib/formatters'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const inventaires = await prisma.inventaire.findMany({
    include: {
      gerant: { select: { id: true, nom: true } },
      _count: { select: { lignes: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return NextResponse.json(inventaires)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { notes, categorieId } = body

  const reference = generateReference('INV')

  // Get products for inventory
  const where: Record<string, unknown> = { actif: true }
  if (categorieId) where.categorieId = parseInt(categorieId)

  const produits = await prisma.produit.findMany({ where, orderBy: { nom: 'asc' } })

  const inventaire = await prisma.inventaire.create({
    data: {
      reference,
      gerantId: session.userId,
      notes: notes || null,
      lignes: {
        create: produits.map(p => ({
          produitId: p.id,
          stockTheorique: p.stockActuel,
          stockReel: 0,
          ecart: -p.stockActuel,
        })),
      },
    },
    include: {
      gerant: { select: { id: true, nom: true } },
      lignes: {
        include: { produit: { select: { id: true, nom: true, unite: true, categorie: { select: { nom: true } } } } },
      },
    },
  })

  return NextResponse.json(inventaire, { status: 201 })
}
