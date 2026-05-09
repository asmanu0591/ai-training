import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const vente = await prisma.vente.findUnique({
    where: { id: parseInt(id) },
    include: {
      vendeur: { select: { id: true, nom: true } },
      lignes: {
        include: { produit: { select: { id: true, nom: true, unite: true } } },
      },
    },
  })

  if (!vente) return NextResponse.json({ error: 'Vente introuvable' }, { status: 404 })
  return NextResponse.json(vente)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params

  // Annuler la vente: remettre le stock
  const vente = await prisma.vente.findUnique({
    where: { id: parseInt(id) },
    include: { lignes: true },
  })
  if (!vente) return NextResponse.json({ error: 'Vente introuvable' }, { status: 404 })
  if (vente.statut === 'ANNULEE') return NextResponse.json({ error: 'Vente déjà annulée' }, { status: 400 })

  await prisma.$transaction(async (tx) => {
    await tx.vente.update({
      where: { id: parseInt(id) },
      data: { statut: 'ANNULEE' },
    })

    for (const ligne of vente.lignes) {
      const produit = await tx.produit.findUnique({ where: { id: ligne.produitId } })
      if (!produit) continue
      const stockApres = produit.stockActuel + ligne.quantite

      await tx.produit.update({
        where: { id: ligne.produitId },
        data: { stockActuel: stockApres },
      })

      await tx.mouvementStock.create({
        data: {
          produitId: ligne.produitId,
          type: 'ENTREE',
          quantite: ligne.quantite,
          stockAvant: produit.stockActuel,
          stockApres,
          reference: vente.reference,
          venteId: vente.id,
          motif: 'Annulation vente',
        },
      })
    }
  })

  return NextResponse.json({ success: true })
}
