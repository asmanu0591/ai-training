import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const fournisseurs = await prisma.fournisseur.findMany({
    where: { actif: true },
    orderBy: { nom: 'asc' },
    include: { _count: { select: { produits: true, approvisionnements: true } } },
  })

  return NextResponse.json(fournisseurs)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const body = await request.json()
  const { nom, telephone, email, adresse, contact } = body

  if (!nom) return NextResponse.json({ error: 'Nom requis' }, { status: 400 })

  const fournisseur = await prisma.fournisseur.create({
    data: { nom, telephone: telephone || null, email: email || null, adresse: adresse || null, contact: contact || null },
  })

  return NextResponse.json(fournisseur, { status: 201 })
}
