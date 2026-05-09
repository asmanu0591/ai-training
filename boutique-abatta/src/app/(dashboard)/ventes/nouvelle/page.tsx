'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { formatPrix } from '@/lib/formatters'

type Produit = {
  id: number; nom: string; unite: string
  prixVente: number; stockActuel: number; seuilAlerte: number
  categorie: { id: number; nom: string; icone: string | null }
}

type LignePanier = {
  produit: Produit
  quantite: number
  prixUnitaire: number
}

type Categorie = { id: number; nom: string; icone: string | null }

const MODES_PAIEMENT = [
  { value: 'ESPECES', label: '💵 Espèces' },
  { value: 'MOBILE_MONEY', label: '📱 Mobile Money' },
  { value: 'CARTE', label: '💳 Carte' },
]

export default function NouvellVentePage() {
  const router = useRouter()
  const [produits, setProduits] = useState<Produit[]>([])
  const [categories, setCategories] = useState<Categorie[]>([])
  const [panier, setPanier] = useState<LignePanier[]>([])
  const [search, setSearch] = useState('')
  const [categorieId, setCategorieId] = useState('')
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')
  const [etape, setEtape] = useState<'panier' | 'paiement'>('panier')

  const [modePaiement, setModePaiement] = useState('ESPECES')
  const [montantRecu, setMontantRecu] = useState('')
  const [nomClient, setNomClient] = useState('')

  const fetchProduits = useCallback(async () => {
    const params = new URLSearchParams({ actif: 'true' })
    if (search) params.set('search', search)
    if (categorieId) params.set('categorieId', categorieId)
    const res = await fetch(`/api/produits?${params}`)
    if (res.ok) setProduits(await res.json())
  }, [search, categorieId])

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories)
  }, [])

  useEffect(() => {
    const t = setTimeout(fetchProduits, 200)
    return () => clearTimeout(t)
  }, [fetchProduits])

  const total = panier.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0)
  const monnaie = montantRecu ? Math.max(0, parseFloat(montantRecu) - total) : 0
  const nbArticles = panier.reduce((s, l) => s + l.quantite, 0)

  const ajouterAuPanier = (produit: Produit) => {
    if (produit.stockActuel <= 0) return
    setPanier(prev => {
      const existing = prev.find(l => l.produit.id === produit.id)
      if (existing) {
        if (existing.quantite >= produit.stockActuel) return prev
        return prev.map(l => l.produit.id === produit.id
          ? { ...l, quantite: l.quantite + 1 }
          : l)
      }
      return [...prev, { produit, quantite: 1, prixUnitaire: produit.prixVente }]
    })
  }

  const changerQuantite = (produitId: number, delta: number) => {
    setPanier(prev => prev
      .map(l => l.produit.id === produitId
        ? { ...l, quantite: Math.max(0, Math.min(l.produit.stockActuel, l.quantite + delta)) }
        : l)
      .filter(l => l.quantite > 0))
  }

  const changerPrix = (produitId: number, prix: string) => {
    setPanier(prev => prev.map(l =>
      l.produit.id === produitId ? { ...l, prixUnitaire: parseFloat(prix) || 0 } : l))
  }

  const retirerDuPanier = (produitId: number) => {
    setPanier(prev => prev.filter(l => l.produit.id !== produitId))
  }

  const validerVente = async () => {
    if (panier.length === 0) return
    if (modePaiement === 'ESPECES' && montantRecu && parseFloat(montantRecu) < total) {
      setErreur('Montant reçu insuffisant')
      return
    }

    setLoading(true)
    setErreur('')

    const res = await fetch('/api/ventes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lignes: panier.map(l => ({
          produitId: l.produit.id,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
        })),
        modePaiement,
        montantRecu: montantRecu ? parseFloat(montantRecu) : total,
        nomClient: nomClient || undefined,
      }),
    })

    setLoading(false)

    if (res.ok) {
      const vente = await res.json()
      router.push(`/ventes?succes=${vente.reference}`)
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur lors de la vente')
      setEtape('panier')
    }
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-64px)] lg:h-[calc(100vh-0px)]">
      {/* Left: Product catalog */}
      <div className={`flex-1 flex flex-col min-h-0 ${etape === 'paiement' ? 'hidden lg:flex' : ''}`}>
        <div className="p-4 border-b border-gray-200 bg-white space-y-3 flex-shrink-0">
          <input
            type="text"
            placeholder="🔍 Rechercher un produit..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <button
              onClick={() => setCategorieId('')}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                !categorieId ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tous
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => setCategorieId(categorieId === String(c.id) ? '' : String(c.id))}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  categorieId === String(c.id) ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {c.icone} {c.nom}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {produits.map(p => {
              const enPanier = panier.find(l => l.produit.id === p.id)
              const rupture = p.stockActuel <= 0
              return (
                <button
                  key={p.id}
                  onClick={() => ajouterAuPanier(p)}
                  disabled={rupture}
                  className={`relative text-left rounded-xl border p-3 transition-all ${
                    rupture
                      ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                      : enPanier
                      ? 'border-orange-400 bg-orange-50 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-orange-300 hover:shadow-sm'
                  }`}
                >
                  {enPanier && (
                    <span className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {enPanier.quantite}
                    </span>
                  )}
                  <p className="text-2xl mb-1">{p.categorie.icone || '📦'}</p>
                  <p className="text-sm font-medium text-gray-900 leading-tight line-clamp-2">{p.nom}</p>
                  <p className="text-orange-600 font-bold text-sm mt-1">{formatPrix(p.prixVente)}</p>
                  <p className={`text-xs mt-0.5 ${p.stockActuel <= p.seuilAlerte ? 'text-red-500' : 'text-gray-400'}`}>
                    Stock: {p.stockActuel}
                  </p>
                  {rupture && <p className="text-xs text-red-500 font-medium">Rupture</p>}
                </button>
              )
            })}
          </div>
          {produits.length === 0 && (
            <div className="text-center py-12 text-gray-400">Aucun produit trouvé</div>
          )}
        </div>
      </div>

      {/* Right: Cart */}
      <div className={`w-full lg:w-96 flex flex-col border-l border-gray-200 bg-white ${etape === 'panier' ? 'hidden lg:flex' : 'flex'} lg:flex`}>
        {/* Cart header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">
            🛒 Panier
            {nbArticles > 0 && <span className="ml-2 text-orange-500">({nbArticles})</span>}
          </h2>
          {panier.length > 0 && (
            <button onClick={() => setPanier([])} className="text-xs text-red-400 hover:text-red-600">
              Vider
            </button>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {panier.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p className="text-4xl mb-2">🛒</p>
              <p className="text-sm">Appuyez sur un produit pour l&apos;ajouter</p>
            </div>
          ) : (
            panier.map(ligne => (
              <div key={ligne.produit.id} className="flex items-center gap-2 bg-gray-50 rounded-xl p-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{ligne.produit.nom}</p>
                  <input
                    type="number"
                    value={ligne.prixUnitaire}
                    onChange={e => changerPrix(ligne.produit.id, e.target.value)}
                    className="text-xs text-orange-600 font-bold bg-transparent border-none focus:outline-none w-24 mt-0.5"
                    min="0"
                  />
                  <span className="text-xs text-gray-400 ml-1">FCFA</span>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => changerQuantite(ligne.produit.id, -1)}
                    className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-sm flex items-center justify-center"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{ligne.quantite}</span>
                  <button
                    onClick={() => changerQuantite(ligne.produit.id, 1)}
                    disabled={ligne.quantite >= ligne.produit.stockActuel}
                    className="w-7 h-7 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm flex items-center justify-center disabled:opacity-40"
                  >
                    +
                  </button>
                  <button
                    onClick={() => retirerDuPanier(ligne.produit.id)}
                    className="ml-1 w-7 h-7 rounded-full hover:bg-red-100 text-red-400 flex items-center justify-center text-sm"
                  >
                    ✕
                  </button>
                </div>
                <div className="text-right w-20 flex-shrink-0">
                  <p className="text-sm font-bold text-gray-900">{formatPrix(ligne.quantite * ligne.prixUnitaire)}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Payment section */}
        {etape === 'paiement' || panier.length > 0 ? (
          <div className="border-t border-gray-200 p-4 space-y-3">
            {erreur && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-red-700 text-xs">{erreur}</div>
            )}

            <div className="flex justify-between text-sm font-medium text-gray-600">
              <span>{nbArticles} article(s)</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-gray-900">
              <span>Total</span>
              <span className="text-orange-600">{formatPrix(total)}</span>
            </div>

            {/* Mode paiement */}
            <div className="grid grid-cols-3 gap-1.5">
              {MODES_PAIEMENT.map(m => (
                <button
                  key={m.value}
                  onClick={() => setModePaiement(m.value)}
                  className={`text-xs font-medium py-2 rounded-lg border transition-colors ${
                    modePaiement === m.value
                      ? 'border-orange-400 bg-orange-50 text-orange-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {modePaiement === 'ESPECES' && (
              <div className="space-y-2">
                <input
                  type="number"
                  placeholder="Montant reçu (FCFA)"
                  value={montantRecu}
                  onChange={e => setMontantRecu(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
                {montantRecu && parseFloat(montantRecu) >= total && (
                  <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex justify-between text-sm">
                    <span className="text-green-700">Monnaie à rendre</span>
                    <span className="font-bold text-green-700">{formatPrix(monnaie)}</span>
                  </div>
                )}
              </div>
            )}

            <input
              type="text"
              placeholder="Nom du client (optionnel)"
              value={nomClient}
              onChange={e => setNomClient(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />

            <button
              onClick={validerVente}
              disabled={loading || panier.length === 0}
              className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold py-4 rounded-xl text-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Traitement...' : `✓ Valider · ${formatPrix(total)}`}
            </button>
          </div>
        ) : null}
      </div>

      {/* Mobile bottom bar for switching panels */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 flex gap-3 z-10">
        <button
          onClick={() => setEtape('panier')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
            etape === 'panier' ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-300 text-gray-700'
          }`}
        >
          🛒 Panier {nbArticles > 0 && `(${nbArticles})`}
        </button>
        <button
          onClick={() => setEtape('paiement')}
          disabled={panier.length === 0}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
            etape === 'paiement' ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-300 text-gray-700'
          } disabled:opacity-40`}
        >
          💳 Paiement · {formatPrix(total)}
        </button>
      </div>
    </div>
  )
}
