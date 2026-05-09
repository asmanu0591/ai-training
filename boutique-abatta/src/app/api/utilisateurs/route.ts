import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const utilisateurs = await prisma.utilisateur.findMany({
    select: {
      id: true, nom: true, email: true, telephone: true,
      role: true, actif: true, createdAt: true,
      _count: { select: { ventes: true } },
    },
    orderBy: { nom: 'asc' },
  })

  return NextResponse.json(utilisateurs)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })

  const body = await request.json()
  const { nom, email, telephone, role, motDePasse } = body

  if (!nom || !email || !motDePasse) {
    return NextResponse.json({ error: 'Nom, email et mot de passe requis' }, { status: 400 })
  }

  const existing = await prisma.utilisateur.findUnique({ where: { email } })
  if (existing) return NextResponse.json({ error: 'Email déjà utilisé' }, { status: 400 })

  const hash = await bcrypt.hash(motDePasse, 10)

  const utilisateur = await prisma.utilisateur.create({
    data: {
      nom,
      email,
      telephone: telephone || null,
      role: role || 'VENDEUR',
      motDePasse: hash,
    },
    select: {
      id: true, nom: true, email: true, telephone: true, role: true, actif: true, createdAt: true,
    },
  })

  return NextResponse.json(utilisateur, { status: 201 })
}
