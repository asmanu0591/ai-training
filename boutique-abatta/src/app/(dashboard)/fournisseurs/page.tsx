'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

type Fournisseur = {
  id: number; nom: string; telephone: string | null; email: string | null
  adresse: string | null; contact: string | null; actif: boolean
  _count: { produits: number; approvisionnements: number }
}

export default function FournisseursPage() {
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [loading, setLoading] = useState(true)

  const fetchFournisseurs = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/fournisseurs')
    if (res.ok) setFournisseurs(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchFournisseurs() }, [fetchFournisseurs])

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fournisseurs</h1>
          <p className="text-sm text-gray-500 mt-0.5">{fournisseurs.length} fournisseur(s)</p>
        </div>
        <Link
          href="/fournisseurs/nouveau"
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouveau fournisseur
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : fournisseurs.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🏭</p>
          <p>Aucun fournisseur enregistré</p>
          <Link href="/fournisseurs/nouveau" className="text-orange-500 text-sm mt-2 inline-block">
            Ajouter un fournisseur →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {fournisseurs.map(f => (
            <Link
              key={f.id}
              href={`/fournisseurs/${f.id}`}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:border-orange-300 transition-colors block"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{f.nom}</h3>
                  {f.contact && <p className="text-sm text-gray-500 mt-0.5">Contact: {f.contact}</p>}
                  {f.telephone && (
                    <a href={`tel:${f.telephone}`} onClick={e => e.stopPropagation()}
                      className="text-sm text-orange-500 hover:text-orange-700 mt-1 block">
                      📞 {f.telephone}
                    </a>
                  )}
                  {f.adresse && <p className="text-xs text-gray-400 mt-1">📍 {f.adresse}</p>}
                </div>
                <span className="text-2xl ml-3 flex-shrink-0">🏭</span>
              </div>
              <div className="flex gap-4 mt-4 pt-3 border-t border-gray-100">
                <div className="text-center">
                  <p className="text-lg font-bold text-gray-900">{f._count.produits}</p>
                  <p className="text-xs text-gray-400">Produits</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-gray-900">{f._count.approvisionnements}</p>
                  <p className="text-xs text-gray-400">Appros</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
