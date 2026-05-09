import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const dateDebut = searchParams.get('dateDebut')
  const dateFin = searchParams.get('dateFin')
  const type = searchParams.get('type')

  const where: Record<string, unknown> = {}
  if (type) where.type = type
  if (dateDebut || dateFin) {
    where.dateDepense = {}
    if (dateDebut) (where.dateDepense as Record<string, unknown>).gte = new Date(dateDebut)
    if (dateFin) {
      const fin = new Date(dateFin)
      fin.setHours(23, 59, 59, 999)
      ;(where.dateDepense as Record<string, unknown>).lte = fin
    }
  }

  const [depenses, total] = await Promise.all([
    prisma.depense.findMany({
      where,
      include: { gerant: { select: { id: true, nom: true } } },
      orderBy: { dateDepense: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.depense.count({ where }),
  ])

  return NextResponse.json({ depenses, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { type, montant, description, dateDepense } = body

  if (!type || montant == null) {
    return NextResponse.json({ error: 'Type et montant requis' }, { status: 400 })
  }

  const depense = await prisma.depense.create({
    data: {
      type,
      montant: parseFloat(montant),
      description: description || null,
      gerantId: session.userId,
      dateDepense: dateDepense ? new Date(dateDepense) : new Date(),
    },
    include: { gerant: { select: { id: true, nom: true } } },
  })

  return NextResponse.json(depense, { status: 201 })
}
