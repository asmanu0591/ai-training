import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params
  const appro = await prisma.approvisionnement.findUnique({
    where: { id: parseInt(id) },
    include: {
      fournisseur: true,
      gerant: { select: { id: true, nom: true } },
      lignes: {
        include: { produit: { select: { id: true, nom: true, unite: true } } },
      },
    },
  })

  if (!appro) return NextResponse.json({ error: 'Approvisionnement introuvable' }, { status: 404 })
  return NextResponse.json(appro)
}
