'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type LienNav = {
  href: string
  label: string
  icone: string
  adminSeulement?: boolean
}

const liens: LienNav[] = [
  { href: '/', label: 'Tableau de bord', icone: '📊' },
  { href: '/ventes/nouvelle', label: 'Nouvelle vente', icone: '🛒' },
  { href: '/ventes', label: 'Historique ventes', icone: '📋' },
  { href: '/produits', label: 'Produits', icone: '📦' },
  { href: '/approvisionnements', label: 'Approvisionnements', icone: '🚚' },
  { href: '/depenses', label: 'Dépenses', icone: '💸' },
  { href: '/inventaire', label: 'Inventaire', icone: '🔍' },
  { href: '/fournisseurs', label: 'Fournisseurs', icone: '🏭' },
  { href: '/rapports', label: 'Rapports', icone: '📈' },
  { href: '/parametres', label: 'Paramètres', icone: '⚙️', adminSeulement: true },
]

interface SidebarProps {
  role?: string
  nomUtilisateur?: string
}

export default function Sidebar({ role, nomUtilisateur }: SidebarProps) {
  const chemin = usePathname()

  const liensVisibles = liens.filter(
    (l) => !l.adminSeulement || role === 'ADMIN'
  )

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 min-h-screen fixed left-0 top-0 z-20">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white text-xl font-bold">
            B
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm leading-tight">Boutique Abatta</p>
            <p className="text-xs text-gray-400">Gestion boutique</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {liensVisibles.map((lien) => {
          const actif = chemin === lien.href || (lien.href !== '/' && chemin.startsWith(lien.href))
          return (
            <Link
              key={lien.href}
              href={lien.href}
              className={[
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150',
                actif
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              ].join(' ')}
            >
              <span className="text-lg leading-none">{lien.icone}</span>
              {lien.label}
            </Link>
          )
        })}
      </nav>

      {/* Utilisateur */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-bold text-sm">
            {nomUtilisateur?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">{nomUtilisateur}</p>
            <p className="text-xs text-gray-400">{role === 'ADMIN' ? 'Administrateur' : 'Vendeur'}</p>
          </div>
        </div>
        <form action="/api/auth/logout" method="POST" className="mt-3">
          <button
            type="submit"
            className="w-full text-left text-xs text-gray-400 hover:text-red-500 transition-colors py-1"
          >
            🚪 Se déconnecter
          </button>
        </form>
      </div>
    </aside>
  )
}
