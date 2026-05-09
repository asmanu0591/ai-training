'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { formatPrix } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type Produit = {
  id: number
  nom: string
  reference: string | null
  unite: string
  prixAchat: number
  prixVente: number
  stockActuel: number
  seuilAlerte: number
  actif: boolean
  categorie: { id: number; nom: string; icone: string | null }
  fournisseur: { id: number; nom: string } | null
}

type Categorie = { id: number; nom: string; icone: string | null }

const UNITES: Record<string, string> = {
  PIECE: 'Pièce', CARTON: 'Carton', SACHET: 'Sachet',
  BOUTEILLE: 'Bouteille', KG: 'Kg', LITRE: 'Litre', BOITE: 'Boîte',
}

export default function ProduitsPage() {
  const [produits, setProduits] = useState<Produit[]>([])
  const [categories, setCategories] = useState<Categorie[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categorieId, setCategorieId] = useState('')
  const [alertesOnly, setAlertesOnly] = useState(false)

  const fetchProduits = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (categorieId) params.set('categorieId', categorieId)
    if (alertesOnly) params.set('alertes', '1')

    const res = await fetch(`/api/produits?${params}`)
    if (res.ok) setProduits(await res.json())
    setLoading(false)
  }, [search, categorieId, alertesOnly])

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories)
  }, [])

  useEffect(() => {
    const t = setTimeout(fetchProduits, 300)
    return () => clearTimeout(t)
  }, [fetchProduits])

  const marge = (p: Produit) =>
    p.prixAchat > 0 ? Math.round(((p.prixVente - p.prixAchat) / p.prixAchat) * 100) : 0

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Produits</h1>
          <p className="text-sm text-gray-500 mt-0.5">{produits.length} produit(s)</p>
        </div>
        <Link
          href="/produits/nouveau"
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouveau produit
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="Rechercher un produit..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <select
            value={categorieId}
            onChange={e => setCategorieId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <option value="">Toutes catégories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={alertesOnly}
              onChange={e => setAlertesOnly(e.target.checked)}
              className="rounded"
            />
            <span className="text-red-600 font-medium">⚠️ Alertes stock</span>
          </label>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : produits.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📦</p>
          <p>Aucun produit trouvé</p>
          <Link href="/produits/nouveau" className="text-orange-500 text-sm mt-2 inline-block">
            Ajouter un produit →
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {produits.map(p => (
              <Link key={p.id} href={`/produits/${p.id}`} className="block bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{p.nom}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {p.categorie.icone} {p.categorie.nom} · {UNITES[p.unite] || p.unite}
                    </p>
                  </div>
                  <div className="text-right ml-4 flex-shrink-0">
                    <p className="font-bold text-gray-900">{formatPrix(p.prixVente)}</p>
                    <p className="text-xs text-gray-400">{formatPrix(p.prixAchat)} achat</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-sm font-semibold ${p.stockActuel <= p.seuilAlerte ? 'text-red-600' : 'text-gray-700'}`}>
                      {p.stockActuel <= p.seuilAlerte && '⚠️ '}Stock: {p.stockActuel}
                    </span>
                  </div>
                  <Badge variante={marge(p) >= 20 ? 'succes' : marge(p) >= 10 ? 'avertissement' : 'erreur'}>
                    Marge {marge(p)}%
                  </Badge>
                </div>
              </Link>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Produit</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Catégorie</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Prix achat</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Prix vente</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Marge</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Stock</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {produits.map(p => (
                  <tr key={p.id} className="hover:bg-orange-50 cursor-pointer transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/produits/${p.id}`} className="block">
                        <span className="font-medium text-gray-900">{p.nom}</span>
                        {p.reference && <span className="text-xs text-gray-400 ml-2">{p.reference}</span>}
                        <span className="text-xs text-gray-400 block">{UNITES[p.unite] || p.unite}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <Link href={`/produits/${p.id}`} className="block">
                        {p.categorie.icone} {p.categorie.nom}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      <Link href={`/produits/${p.id}`} className="block">{formatPrix(p.prixAchat)}</Link>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      <Link href={`/produits/${p.id}`} className="block">{formatPrix(p.prixVente)}</Link>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/produits/${p.id}`} className="block">
                        <Badge variante={marge(p) >= 20 ? 'succes' : marge(p) >= 10 ? 'avertissement' : 'erreur'}>
                          {marge(p)}%
                        </Badge>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/produits/${p.id}`} className="block">
                        <span className={`font-semibold ${p.stockActuel <= p.seuilAlerte ? 'text-red-600' : 'text-gray-700'}`}>
                          {p.stockActuel <= p.seuilAlerte && '⚠️ '}{p.stockActuel}
                        </span>
                        <span className="text-xs text-gray-400 block">seuil: {p.seuilAlerte}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Link href={`/produits/${p.id}`} className="block">
                        <Badge variante={p.actif ? 'succes' : 'neutre'}>
                          {p.actif ? 'Actif' : 'Inactif'}
                        </Badge>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
