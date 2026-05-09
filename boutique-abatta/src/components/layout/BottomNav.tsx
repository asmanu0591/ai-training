'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const liens = [
  { href: '/', label: 'Accueil', icone: '🏠' },
  { href: '/ventes/nouvelle', label: 'Vendre', icone: '🛒' },
  { href: '/produits', label: 'Produits', icone: '📦' },
  { href: '/rapports', label: 'Rapports', icone: '📈' },
  { href: '/parametres', label: 'Plus', icone: '☰' },
]

export default function BottomNav() {
  const chemin = usePathname()

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-20 safe-area-bottom">
      <div className="flex">
        {liens.map((lien) => {
          const actif = chemin === lien.href || (lien.href !== '/' && chemin.startsWith(lien.href))
          return (
            <Link
              key={lien.href}
              href={lien.href}
              className={[
                'flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-colors',
                actif ? 'text-orange-500' : 'text-gray-500',
              ].join(' ')}
            >
              <span className="text-xl leading-none">{lien.icone}</span>
              <span className="text-[10px] font-medium">{lien.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
