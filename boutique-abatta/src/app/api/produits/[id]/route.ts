import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const produit = await prisma.produit.findUnique({
    where: { id: parseInt(id) },
    include: {
      categorie: true,
      fournisseur: { select: { id: true, nom: true } },
      mouvementsStock: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  })

  if (!produit) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
  return NextResponse.json(produit)
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params
  const body = await request.json()
  const { nom, categorieId, fournisseurId, unite, prixAchat, prixVente, stockActuel, seuilAlerte, stockMaximal, description, actif } = body

  const existing = await prisma.produit.findUnique({ where: { id: parseInt(id) } })
  if (!existing) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })

  const produit = await prisma.produit.update({
    where: { id: parseInt(id) },
    data: {
      nom: nom ?? existing.nom,
      categorieId: categorieId ? parseInt(categorieId) : existing.categorieId,
      fournisseurId: fournisseurId !== undefined ? (fournisseurId ? parseInt(fournisseurId) : null) : existing.fournisseurId,
      unite: unite ?? existing.unite,
      prixAchat: prixAchat != null ? parseFloat(prixAchat) : existing.prixAchat,
      prixVente: prixVente != null ? parseFloat(prixVente) : existing.prixVente,
      stockActuel: stockActuel != null ? parseFloat(stockActuel) : existing.stockActuel,
      seuilAlerte: seuilAlerte != null ? parseFloat(seuilAlerte) : existing.seuilAlerte,
      stockMaximal: stockMaximal !== undefined ? (stockMaximal ? parseFloat(stockMaximal) : null) : existing.stockMaximal,
      description: description !== undefined ? description : existing.description,
      actif: actif !== undefined ? actif : existing.actif,
    },
    include: {
      categorie: { select: { id: true, nom: true, icone: true } },
      fournisseur: { select: { id: true, nom: true } },
    },
  })

  return NextResponse.json(produit)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params

  // Soft delete
  await prisma.produit.update({
    where: { id: parseInt(id) },
    data: { actif: false },
  })

  return NextResponse.json({ success: true })
}
