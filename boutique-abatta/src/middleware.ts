import { NextRequest, NextResponse } from 'next/server'
import { verifierToken } from '@/lib/auth'

const ROUTES_PUBLIQUES = ['/login']
const PREFIXES_API_PUBLICS = ['/api/auth/login']

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Routes publiques : laisser passer
  if (ROUTES_PUBLIQUES.includes(pathname)) {
    return NextResponse.next()
  }

  // API auth publiques : laisser passer
  if (PREFIXES_API_PUBLICS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Vérifier le token JWT
  const token = req.cookies.get('boutique_token')?.value

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return Response.json({ erreur: 'Non authentifié' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const session = await verifierToken(token)

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return Response.json({ erreur: 'Session expirée' }, { status: 401 })
    }
    const reponse = NextResponse.redirect(new URL('/login', req.url))
    reponse.cookies.delete('boutique_token')
    return reponse
  }

  // Routes admin uniquement
  const ROUTES_ADMIN = ['/parametres/utilisateurs', '/parametres/categories']
  if (ROUTES_ADMIN.some((r) => pathname.startsWith(r)) && session.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/', req.url))
  }

  // Injecter les infos utilisateur dans les headers pour les Route Handlers
  const headers = new Headers(req.headers)
  headers.set('x-user-id', String(session.userId))
  headers.set('x-user-role', session.role)
  headers.set('x-user-nom', session.nom)

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/).*)'],
}
