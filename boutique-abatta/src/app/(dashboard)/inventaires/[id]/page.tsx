'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { formatDateHeure } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type LigneInventaire = {
  id: number; stockTheorique: number; stockReel: number; ecart: number; motifEcart: string | null
  produit: { id: number; nom: string; unite: string; categorie: { nom: string; icone: string | null } }
}

type Inventaire = {
  id: number; reference: string; statut: string; notes: string | null
  dateDebut: string; dateFin: string | null
  gerant: { id: number; nom: string }
  lignes: LigneInventaire[]
}

const UNITES_COURT: Record<string, string> = {
  PIECE: 'pcs', CARTON: 'crt', SACHET: 'sac', BOUTEILLE: 'btl', KG: 'kg', LITRE: 'L', BOITE: 'bte',
}

export default function InventaireDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [inventaire, setInventaire] = useState<Inventaire | null>(null)
  const [lignes, setLignes] = useState<(LigneInventaire & { stockReelSaisie: string })[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [validating, setValidating] = useState(false)
  const [searchCat, setSearchCat] = useState('')

  useEffect(() => {
    fetch(`/api/inventaires/${id}`).then(r => r.json()).then((inv: Inventaire) => {
      setInventaire(inv)
      setLignes(inv.lignes.map(l => ({ ...l, stockReelSaisie: '' })))
      setLoading(false)
    })
  }, [id])

  // Actually fix the mapping after we know the shape
  useEffect(() => {
    if (inventaire) {
      setLignes(inventaire.lignes.map(l => ({
        ...l,
        stockReelSaisie: inventaire.statut === 'VALIDE' ? String(l.stockReel) : (l.stockReel !== 0 ? String(l.stockReel) : ''),
      })))
    }
  }, [inventaire])

  const updateLigne = (ligneId: number, val: string) => {
    setLignes(prev => prev.map(l => l.id === ligneId ? { ...l, stockReelSaisie: val } : l))
  }

  const sauvegarder = async () => {
    setSaving(true)
    const payload = lignes.map(l => ({
      id: l.id,
      stockReel: parseFloat(l.stockReelSaisie) || 0,
    }))

    await fetch(`/api/inventaires/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lignes: payload }),
    })
    setSaving(false)
  }

  const valider = async () => {
    if (!confirm('Valider cet inventaire ? Les stocks seront mis à jour définitivement.')) return
    setValidating(true)

    const payload = lignes.map(l => ({
      id: l.id,
      stockReel: parseFloat(l.stockReelSaisie) || 0,
    }))

    const res = await fetch(`/api/inventaires/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lignes: payload, statut: 'VALIDE' }),
    })

    setValidating(false)

    if (res.ok) {
      const updated = await res.json()
      setInventaire(updated)
    }
  }

  const categories = inventaire
    ? [...new Set(inventaire.lignes.map(l => l.produit.categorie.nom))].sort()
    : []

  const lignesFiltrees = lignes.filter(l =>
    !searchCat || l.produit.categorie.nom === searchCat
  )

  const nbSaisis = lignes.filter(l => l.stockReelSaisie !== '').length
  const pctProgression = lignes.length > 0 ? Math.round((nbSaisis / lignes.length) * 100) : 0

  const ecartTotal = lignes.reduce((s, l) => {
    const reel = parseFloat(l.stockReelSaisie) || 0
    return s + (reel - l.stockTheorique)
  }, 0)

  if (loading) return <div className="p-4 text-center py-12 text-gray-400">Chargement...</div>
  if (!inventaire) return <div className="p-4 text-center py-12 text-red-600">Inventaire introuvable</div>

  const estValide = inventaire.statut === 'VALIDE'

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Link href="/inventaires" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-xl font-bold text-gray-900">{inventaire.reference}</h1>
        <Badge variante={estValide ? 'succes' : 'avertissement'}>
          {estValide ? 'Validé' : 'En cours'}
        </Badge>
      </div>
      <p className="text-xs text-gray-400 ml-9 mb-6">
        {inventaire.gerant.nom} · {formatDateHeure(new Date(inventaire.dateDebut))}
      </p>

      {!estValide && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Progression</span>
            <span className="text-sm font-bold text-orange-600">{nbSaisis}/{lignes.length} ({pctProgression}%)</span>
          </div>
          <div className="bg-gray-100 rounded-full h-2">
            <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: `${pctProgression}%` }} />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span>Écart total: {ecartTotal >= 0 ? '+' : ''}{ecartTotal.toFixed(0)}</span>
            <span>Produits: {lignes.length}</span>
          </div>
        </div>
      )}

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        <button onClick={() => setSearchCat('')}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ${!searchCat ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
          Tous
        </button>
        {categories.map(cat => (
          <button key={cat} onClick={() => setSearchCat(searchCat === cat ? '' : cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ${searchCat === cat ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
            {cat}
          </button>
        ))}
      </div>

      {/* Lines */}
      <div className="space-y-2 mb-6">
        {lignesFiltrees.map(l => {
          const reel = parseFloat(l.stockReelSaisie) || 0
          const ecart = l.stockReelSaisie !== '' ? reel - l.stockTheorique : null
          const saisi = l.stockReelSaisie !== ''

          return (
            <div key={l.id} className={`bg-white rounded-xl border p-3 flex items-center gap-3 ${saisi ? 'border-gray-200' : 'border-orange-200 bg-orange-50/30'}`}>
              <div className="text-lg flex-shrink-0">{l.produit.categorie.icone || '📦'}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{l.produit.nom}</p>
                <p className="text-xs text-gray-400">
                  Théorique: {l.stockTheorique} {UNITES_COURT[l.produit.unite] || ''}
                  {ecart !== null && (
                    <span className={`ml-2 font-medium ${ecart < 0 ? 'text-red-600' : ecart > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                      ({ecart >= 0 ? '+' : ''}{ecart})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex-shrink-0">
                {estValide ? (
                  <span className={`text-sm font-bold ${l.ecart < 0 ? 'text-red-600' : l.ecart > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                    {l.stockReel} {UNITES_COURT[l.produit.unite] || ''}
                  </span>
                ) : (
                  <input
                    type="number"
                    value={l.stockReelSaisie}
                    onChange={e => updateLigne(l.id, e.target.value)}
                    placeholder={`ex: ${l.stockTheorique}`}
                    min="0"
                    step="0.01"
                    className="w-24 border border-gray-300 rounded-lg px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>

      {!estValide && (
        <div className="flex gap-3 sticky bottom-4">
          <button onClick={sauvegarder} disabled={saving}
            className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 shadow-sm">
            {saving ? 'Sauvegarde...' : '💾 Sauvegarder'}
          </button>
          <button onClick={valider} disabled={validating || nbSaisis === 0}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 shadow-sm">
            {validating ? 'Validation...' : '✓ Valider l\'inventaire'}
          </button>
        </div>
      )}
    </div>
  )
}
