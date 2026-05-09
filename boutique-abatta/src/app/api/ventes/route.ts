import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { generateReference } from '@/lib/formatters'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const dateDebut = searchParams.get('dateDebut')
  const dateFin = searchParams.get('dateFin')

  const where: Record<string, unknown> = {}

  if (dateDebut || dateFin) {
    where.createdAt = {}
    if (dateDebut) (where.createdAt as Record<string, unknown>).gte = new Date(dateDebut)
    if (dateFin) {
      const fin = new Date(dateFin)
      fin.setHours(23, 59, 59, 999)
      ;(where.createdAt as Record<string, unknown>).lte = fin
    }
  }

  const [ventes, total] = await Promise.all([
    prisma.vente.findMany({
      where,
      include: {
        vendeur: { select: { id: true, nom: true } },
        lignes: {
          include: { produit: { select: { id: true, nom: true, unite: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.vente.count({ where }),
  ])

  return NextResponse.json({ ventes, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { lignes, modePaiement, montantRecu, nomClient, telephoneClient, notes } = body

  if (!lignes || lignes.length === 0) {
    return NextResponse.json({ error: 'Panier vide' }, { status: 400 })
  }

  // Fetch all products to verify stock and prices
  const produitIds = lignes.map((l: { produitId: number }) => l.produitId)
  const produits = await prisma.produit.findMany({
    where: { id: { in: produitIds }, actif: true },
  })

  const produitMap = new Map(produits.map(p => [p.id, p]))

  // Validate each line
  for (const ligne of lignes) {
    const produit = produitMap.get(ligne.produitId)
    if (!produit) {
      return NextResponse.json({ error: `Produit #${ligne.produitId} introuvable` }, { status: 400 })
    }
    if (produit.stockActuel < ligne.quantite) {
      return NextResponse.json(
        { error: `Stock insuffisant pour ${produit.nom} (disponible: ${produit.stockActuel})` },
        { status: 400 }
      )
    }
  }

  const montantTotal = lignes.reduce((sum: number, l: { quantite: number; prixUnitaire: number }) =>
    sum + l.quantite * l.prixUnitaire, 0)

  const monnaie = montantRecu ? Math.max(0, parseFloat(montantRecu) - montantTotal) : 0
  const reference = generateReference('VNT')

  // Create vente with all lines in a transaction
  const vente = await prisma.$transaction(async (tx) => {
    const nouvelleVente = await tx.vente.create({
      data: {
        reference,
        vendeurId: session.userId,
        modePaiement: modePaiement || 'ESPECES',
        montantTotal,
        montantRecu: montantRecu ? parseFloat(montantRecu) : montantTotal,
        monnaie,
        nomClient: nomClient || null,
        telephoneClient: telephoneClient || null,
        notes: notes || null,
        lignes: {
          create: lignes.map((l: { produitId: number; quantite: number; prixUnitaire: number }) => {
            const produit = produitMap.get(l.produitId)!
            return {
              produitId: l.produitId,
              quantite: l.quantite,
              prixUnitaire: l.prixUnitaire,
              prixAchat: produit.prixAchat,
              sousTotal: l.quantite * l.prixUnitaire,
            }
          }),
        },
      },
      include: {
        lignes: {
          include: { produit: { select: { id: true, nom: true, unite: true } } },
        },
        vendeur: { select: { id: true, nom: true } },
      },
    })

    // Update stock and create movement for each product
    for (const ligne of lignes) {
      const produit = produitMap.get(ligne.produitId)!
      const stockApres = produit.stockActuel - ligne.quantite

      await tx.produit.update({
        where: { id: ligne.produitId },
        data: { stockActuel: stockApres },
      })

      await tx.mouvementStock.create({
        data: {
          produitId: ligne.produitId,
          type: 'SORTIE',
          quantite: ligne.quantite,
          stockAvant: produit.stockActuel,
          stockApres,
          reference: nouvelleVente.reference,
          venteId: nouvelleVente.id,
          motif: 'Vente',
        },
      })
    }

    return nouvelleVente
  })

  return NextResponse.json(vente, { status: 201 })
}
