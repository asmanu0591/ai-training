'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatPrix } from '@/lib/formatters'

type Produit = { id: number; nom: string; unite: string; prixAchat: number; stockActuel: number }
type Fournisseur = { id: number; nom: string }

type LigneForm = {
  produitId: number; produit: Produit; quantite: number; prixUnitaire: number
}

const UNITES_LABELS: Record<string, string> = {
  PIECE: 'pcs', CARTON: 'cartons', SACHET: 'sachets',
  BOUTEILLE: 'btl', KG: 'kg', LITRE: 'L', BOITE: 'boîtes',
}

export default function NouvelApproPage() {
  const router = useRouter()
  const [produits, setProduits] = useState<Produit[]>([])
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [lignes, setLignes] = useState<LigneForm[]>([])
  const [fournisseurId, setFournisseurId] = useState('')
  const [notes, setNotes] = useState('')
  const [dateAppro, setDateAppro] = useState(new Date().toISOString().slice(0, 10))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/produits?actif=true').then(r => r.json()),
      fetch('/api/fournisseurs').then(r => r.json()),
    ]).then(([prods, fours]) => {
      setProduits(prods)
      setFournisseurs(fours)
      if (fours.length > 0) setFournisseurId(String(fours[0].id))
    })
  }, [])

  const produitsFiltres = produits.filter(p =>
    p.nom.toLowerCase().includes(search.toLowerCase())
  )

  const ajouterLigne = (produit: Produit) => {
    if (lignes.find(l => l.produitId === produit.id)) return
    setLignes(prev => [...prev, {
      produitId: produit.id,
      produit,
      quantite: 1,
      prixUnitaire: produit.prixAchat,
    }])
    setSearch('')
  }

  const changerQte = (produitId: number, val: string) =>
    setLignes(prev => prev.map(l => l.produitId === produitId ? { ...l, quantite: parseFloat(val) || 0 } : l))

  const changerPrix = (produitId: number, val: string) =>
    setLignes(prev => prev.map(l => l.produitId === produitId ? { ...l, prixUnitaire: parseFloat(val) || 0 } : l))

  const supprimerLigne = (produitId: number) =>
    setLignes(prev => prev.filter(l => l.produitId !== produitId))

  const total = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fournisseurId) { setErreur('Choisir un fournisseur'); return }
    if (lignes.length === 0) { setErreur('Ajouter au moins un produit'); return }

    setLoading(true)
    setErreur('')

    const res = await fetch('/api/approvisionnements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fournisseurId,
        notes,
        dateAppro,
        lignes: lignes.map(l => ({
          produitId: l.produitId,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
        })),
      }),
    })

    setLoading(false)

    if (res.ok) {
      router.push('/approvisionnements')
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur lors de la création')
    }
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/approvisionnements" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-2xl font-bold text-gray-900">Nouvel approvisionnement</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {erreur && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
        )}

        {/* Fournisseur */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Informations</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur *</label>
              <select value={fournisseurId} onChange={e => setFournisseurId(e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                <option value="">Choisir...</option>
                {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date de réception</label>
              <input type="date" value={dateAppro} onChange={e => setDateAppro(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="Notes optionnelles..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
          </div>
        </div>

        {/* Product search */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Produits reçus</h2>

          <div className="relative">
            <input
              type="text"
              placeholder="🔍 Rechercher un produit à ajouter..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            {search && (
              <div className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {produitsFiltres.slice(0, 10).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => ajouterLigne(p)}
                    disabled={!!lignes.find(l => l.produitId === p.id)}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 flex justify-between items-center disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>{p.nom}</span>
                    <span className="text-xs text-gray-400">Stock: {p.stockActuel}</span>
                  </button>
                ))}
                {produitsFiltres.length === 0 && (
                  <p className="px-4 py-3 text-sm text-gray-400">Aucun produit trouvé</p>
                )}
              </div>
            )}
          </div>

          {/* Lines */}
          {lignes.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              Recherchez et sélectionnez les produits reçus
            </div>
          ) : (
            <div className="space-y-2">
              {lignes.map(l => (
                <div key={l.produitId} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{l.produit.nom}</p>
                    <p className="text-xs text-gray-400">Stock actuel: {l.produit.stockActuel}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div>
                      <label className="text-xs text-gray-400 block">Qté ({UNITES_LABELS[l.produit.unite] || l.produit.unite})</label>
                      <input
                        type="number"
                        value={l.quantite}
                        onChange={e => changerQte(l.produitId, e.target.value)}
                        min="0.01"
                        step="0.01"
                        className="w-20 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block">Prix unit. (FCFA)</label>
                      <input
                        type="number"
                        value={l.prixUnitaire}
                        onChange={e => changerPrix(l.produitId, e.target.value)}
                        min="0"
                        className="w-24 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                    <div className="text-right min-w-16">
                      <label className="text-xs text-gray-400 block">Total</label>
                      <p className="text-sm font-bold text-blue-600">{formatPrix(l.quantite * l.prixUnitaire)}</p>
                    </div>
                    <button type="button" onClick={() => supprimerLigne(l.produitId)}
                      className="text-red-400 hover:text-red-600 text-lg leading-none mt-4">✕</button>
                  </div>
                </div>
              ))}

              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                <span className="text-sm font-medium text-gray-700">{lignes.length} produit(s)</span>
                <span className="text-xl font-bold text-blue-600">{formatPrix(total)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <Link href="/approvisionnements"
            className="flex-1 text-center border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors">
            Annuler
          </Link>
          <button type="submit" disabled={loading || lignes.length === 0}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
            {loading ? 'Enregistrement...' : `Enregistrer · ${formatPrix(total)}`}
          </button>
        </div>
      </form>
    </div>
  )
}
