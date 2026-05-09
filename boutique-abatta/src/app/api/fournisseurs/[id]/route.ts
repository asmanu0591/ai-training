import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id: parseInt(id) },
    include: {
      produits: { where: { actif: true }, select: { id: true, nom: true, stockActuel: true } },
      approvisionnements: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  })

  if (!fournisseur) return NextResponse.json({ error: 'Fournisseur introuvable' }, { status: 404 })
  return NextResponse.json(fournisseur)
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params
  const body = await request.json()

  const fournisseur = await prisma.fournisseur.update({
    where: { id: parseInt(id) },
    data: {
      nom: body.nom,
      telephone: body.telephone || null,
      email: body.email || null,
      adresse: body.adresse || null,
      contact: body.contact || null,
      actif: body.actif !== undefined ? body.actif : undefined,
    },
  })

  return NextResponse.json(fournisseur)
}
