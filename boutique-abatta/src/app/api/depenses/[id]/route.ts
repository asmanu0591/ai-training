import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params

  await prisma.depense.delete({ where: { id: parseInt(id) } })
  return NextResponse.json({ success: true })
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params
  const body = await request.json()

  const depense = await prisma.depense.update({
    where: { id: parseInt(id) },
    data: {
      type: body.type,
      montant: body.montant != null ? parseFloat(body.montant) : undefined,
      description: body.description !== undefined ? body.description : undefined,
      dateDepense: body.dateDepense ? new Date(body.dateDepense) : undefined,
    },
    include: { gerant: { select: { id: true, nom: true } } },
  })

  return NextResponse.json(depense)
}
