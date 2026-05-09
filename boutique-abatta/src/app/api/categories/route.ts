import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const categories = await prisma.categorie.findMany({
    where: { actif: true },
    orderBy: { nom: 'asc' },
    include: { _count: { select: { produits: true } } },
  })

  return NextResponse.json(categories)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const body = await request.json()
  const { nom, icone } = body

  if (!nom) return NextResponse.json({ error: 'Nom requis' }, { status: 400 })

  const categorie = await prisma.categorie.create({
    data: { nom, icone: icone || null },
  })

  return NextResponse.json(categorie, { status: 201 })
}
