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

  const [appros, total] = await Promise.all([
    prisma.approvisionnement.findMany({
      include: {
        fournisseur: { select: { id: true, nom: true } },
        gerant: { select: { id: true, nom: true } },
        lignes: {
          include: { produit: { select: { id: true, nom: true, unite: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.approvisionnement.count(),
  ])

  return NextResponse.json({ approvisionnements: appros, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { fournisseurId, lignes, notes, dateAppro } = body

  if (!fournisseurId || !lignes || lignes.length === 0) {
    return NextResponse.json({ error: 'Fournisseur et lignes requis' }, { status: 400 })
  }

  const montantTotal = lignes.reduce((sum: number, l: { quantite: number; prixUnitaire: number }) =>
    sum + l.quantite * l.prixUnitaire, 0)

  const reference = generateReference('APP')

  const appro = await prisma.$transaction(async (tx) => {
    const nouvelAppro = await tx.approvisionnement.create({
      data: {
        reference,
        fournisseurId: parseInt(fournisseurId),
        gerantId: session.userId,
        montantTotal,
        notes: notes || null,
        dateAppro: dateAppro ? new Date(dateAppro) : new Date(),
        lignes: {
          create: lignes.map((l: { produitId: number; quantite: number; prixUnitaire: number }) => ({
            produitId: parseInt(l.produitId as unknown as string),
            quantite: parseFloat(l.quantite as unknown as string),
            prixUnitaire: parseFloat(l.prixUnitaire as unknown as string),
            sousTotal: l.quantite * l.prixUnitaire,
          })),
        },
      },
      include: {
        fournisseur: { select: { id: true, nom: true } },
        gerant: { select: { id: true, nom: true } },
        lignes: {
          include: { produit: { select: { id: true, nom: true, unite: true } } },
        },
      },
    })

    // Update stock for each product
    for (const ligne of lignes) {
      const produit = await tx.produit.findUnique({ where: { id: parseInt(ligne.produitId) } })
      if (!produit) continue

      const qte = parseFloat(ligne.quantite)
      const stockApres = produit.stockActuel + qte

      await tx.produit.update({
        where: { id: produit.id },
        data: {
          stockActuel: stockApres,
          prixAchat: parseFloat(ligne.prixUnitaire),
        },
      })

      await tx.mouvementStock.create({
        data: {
          produitId: produit.id,
          type: 'ENTREE',
          quantite: qte,
          stockAvant: produit.stockActuel,
          stockApres,
          reference: nouvelAppro.reference,
          approId: nouvelAppro.id,
          motif: 'Approvisionnement',
        },
      })
    }

    return nouvelAppro
  })

  return NextResponse.json(appro, { status: 201 })
}
