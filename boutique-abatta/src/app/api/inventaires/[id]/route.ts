import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const inventaire = await prisma.inventaire.findUnique({
    where: { id: parseInt(id) },
    include: {
      gerant: { select: { id: true, nom: true } },
      lignes: {
        include: {
          produit: {
            select: { id: true, nom: true, unite: true, categorie: { select: { nom: true, icone: true } } },
          },
        },
        orderBy: { produit: { nom: 'asc' } },
      },
    },
  })

  if (!inventaire) return NextResponse.json({ error: 'Inventaire introuvable' }, { status: 404 })
  return NextResponse.json(inventaire)
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const body = await request.json()
  const { lignes, statut } = body

  const inventaire = await prisma.inventaire.findUnique({
    where: { id: parseInt(id) },
    include: { lignes: true },
  })

  if (!inventaire) return NextResponse.json({ error: 'Inventaire introuvable' }, { status: 404 })
  if (inventaire.statut === 'VALIDE') return NextResponse.json({ error: 'Inventaire déjà validé' }, { status: 400 })

  // Update individual lines (stock réel)
  if (lignes) {
    await Promise.all(
      lignes.map((l: { id: number; stockReel: number; motifEcart?: string }) =>
        prisma.ligneInventaire.update({
          where: { id: l.id },
          data: {
            stockReel: l.stockReel,
            ecart: l.stockReel - (inventaire.lignes.find(il => il.id === l.id)?.stockTheorique ?? 0),
            motifEcart: l.motifEcart || null,
          },
        })
      )
    )
  }

  // Validate: update stock and create movements
  if (statut === 'VALIDE') {
    const lignesInventaire = await prisma.ligneInventaire.findMany({
      where: { inventaireId: parseInt(id) },
      include: { produit: true },
    })

    await prisma.$transaction(async (tx) => {
      for (const ligne of lignesInventaire) {
        if (ligne.ecart !== 0) {
          await tx.produit.update({
            where: { id: ligne.produitId },
            data: { stockActuel: ligne.stockReel },
          })

          await tx.mouvementStock.create({
            data: {
              produitId: ligne.produitId,
              type: 'AJUSTEMENT',
              quantite: Math.abs(ligne.ecart),
              stockAvant: ligne.stockTheorique,
              stockApres: ligne.stockReel,
              inventaireId: parseInt(id),
              motif: ligne.motifEcart || `Inventaire ${inventaire.reference}`,
            },
          })
        }
      }

      await tx.inventaire.update({
        where: { id: parseInt(id) },
        data: { statut: 'VALIDE', dateFin: new Date() },
      })
    })
  }

  const updated = await prisma.inventaire.findUnique({
    where: { id: parseInt(id) },
    include: {
      gerant: { select: { id: true, nom: true } },
      lignes: {
        include: {
          produit: { select: { id: true, nom: true, unite: true, categorie: { select: { nom: true } } } },
        },
      },
    },
  })

  return NextResponse.json(updated)
}
