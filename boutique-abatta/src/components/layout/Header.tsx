'use client'

import { usePathname } from 'next/navigation'

const titresPages: Record<string, string> = {
  '/': 'Tableau de bord',
  '/ventes': 'Historique des ventes',
  '/ventes/nouvelle': 'Nouvelle vente',
  '/produits': 'Gestion des produits',
  '/produits/nouveau': 'Ajouter un produit',
  '/approvisionnements': 'Approvisionnements',
  '/approvisionnements/nouveau': 'Nouvel approvisionnement',
  '/depenses': 'Dépenses',
  '/inventaire': 'Inventaire',
  '/fournisseurs': 'Fournisseurs',
  '/rapports': 'Rapports',
  '/parametres': 'Paramètres',
  '/parametres/utilisateurs': 'Utilisateurs',
  '/parametres/categories': 'Catégories',
}

function getTitre(chemin: string): string {
  if (titresPages[chemin]) return titresPages[chemin]
  for (const [cle, titre] of Object.entries(titresPages)) {
    if (chemin.startsWith(cle) && cle !== '/') return titre
  }
  return 'Boutique Abatta'
}

interface HeaderProps {
  nomUtilisateur?: string
}

export default function Header({ nomUtilisateur }: HeaderProps) {
  const chemin = usePathname()
  const titre = getTitre(chemin)

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 lg:px-6 py-3 flex items-center justify-between">
      <div>
        <h1 className="text-lg font-bold text-gray-900">{titre}</h1>
        <p className="text-xs text-gray-400 hidden sm:block">
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600">
          <div className="w-7 h-7 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-xs">
            {nomUtilisateur?.[0]?.toUpperCase() ?? '?'}
          </div>
          <span className="hidden md:inline">{nomUtilisateur}</span>
        </div>
      </div>
    </header>
  )
}
