import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { creerToken, setSessionCookie, type SessionPayload } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { email, motDePasse } = await req.json()

    if (!email || !motDePasse) {
      return Response.json({ erreur: 'Email et mot de passe requis' }, { status: 400 })
    }

    const utilisateur = await prisma.utilisateur.findUnique({
      where: { email: email.toLowerCase().trim() },
    })

    if (!utilisateur || !utilisateur.actif) {
      return Response.json({ erreur: 'Identifiants incorrects' }, { status: 401 })
    }

    const mdpValide = await bcrypt.compare(motDePasse, utilisateur.motDePasse)
    if (!mdpValide) {
      return Response.json({ erreur: 'Identifiants incorrects' }, { status: 401 })
    }

    const payload: SessionPayload = {
      userId: utilisateur.id,
      email: utilisateur.email,
      nom: utilisateur.nom,
      role: utilisateur.role,
    }

    const token = await creerToken(payload)
    await setSessionCookie(token)

    await prisma.journalAction.create({
      data: {
        utilisateurId: utilisateur.id,
        action: 'CONNEXION',
        description: `Connexion depuis ${req.headers.get('user-agent')?.slice(0, 100)}`,
      },
    })

    return Response.json({ ok: true, nom: utilisateur.nom, role: utilisateur.role })
  } catch (e) {
    console.error('Erreur login:', e)
    return Response.json({ erreur: 'Erreur serveur' }, { status: 500 })
  }
}
