import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import bcrypt from 'bcryptjs'

type Params = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const { id } = await params
  const body = await request.json()
  const { nom, telephone, role, actif, motDePasse } = body

  const data: Record<string, unknown> = {}
  if (nom !== undefined) data.nom = nom
  if (telephone !== undefined) data.telephone = telephone || null
  if (role !== undefined) data.role = role
  if (actif !== undefined) data.actif = actif
  if (motDePasse) data.motDePasse = await bcrypt.hash(motDePasse, 10)

  const utilisateur = await prisma.utilisateur.update({
    where: { id: parseInt(id) },
    data,
    select: {
      id: true, nom: true, email: true, telephone: true, role: true, actif: true,
    },
  })

  return NextResponse.json(utilisateur)
}
