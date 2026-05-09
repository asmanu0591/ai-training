import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { generateReference } from '@/lib/formatters'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search') || ''
  const categorieId = searchParams.get('categorieId')
  const alertesOnly = searchParams.get('alertes') === '1'
  const actif = searchParams.get('actif') !== 'false'

  const where: Record<string, unknown> = { actif }

  if (search) {
    where.OR = [
      { nom: { contains: search } },
      { reference: { contains: search } },
    ]
  }
  if (categorieId) where.categorieId = parseInt(categorieId)
  if (alertesOnly) {
    where.stockActuel = { lte: prisma.produit.fields.seuilAlerte }
  }

  const produits = await prisma.produit.findMany({
    where,
    include: {
      categorie: { select: { id: true, nom: true, icone: true } },
      fournisseur: { select: { id: true, nom: true } },
    },
    orderBy: { nom: 'asc' },
  })

  // Filter stock alerts client-side (Prisma SQLite limitation with column comparison)
  const result = alertesOnly
    ? produits.filter(p => p.stockActuel <= p.seuilAlerte)
    : produits

  return NextResponse.json(result)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const body = await request.json()
  const { nom, categorieId, fournisseurId, unite, prixAchat, prixVente, stockActuel, seuilAlerte, stockMaximal, description } = body

  if (!nom || !categorieId || prixAchat == null || prixVente == null) {
    return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 })
  }

  const reference = generateReference('PRD')

  const produit = await prisma.produit.create({
    data: {
      nom,
      reference,
      categorieId: parseInt(categorieId),
      fournisseurId: fournisseurId ? parseInt(fournisseurId) : null,
      unite: unite || 'PIECE',
      prixAchat: parseFloat(prixAchat),
      prixVente: parseFloat(prixVente),
      stockActuel: parseFloat(stockActuel ?? 0),
      seuilAlerte: parseFloat(seuilAlerte ?? 5),
      stockMaximal: stockMaximal ? parseFloat(stockMaximal) : null,
      description: description || null,
    },
    include: {
      categorie: { select: { id: true, nom: true, icone: true } },
      fournisseur: { select: { id: true, nom: true } },
    },
  })

  // Log stock initial movement if stock > 0
  if (produit.stockActuel > 0) {
    await prisma.mouvementStock.create({
      data: {
        produitId: produit.id,
        type: 'ENTREE',
        quantite: produit.stockActuel,
        stockAvant: 0,
        stockApres: produit.stockActuel,
        motif: 'Stock initial',
      },
    })
  }

  return NextResponse.json(produit, { status: 201 })
}
