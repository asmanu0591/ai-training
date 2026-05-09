'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Categorie = { id: number; nom: string; icone: string | null }
type Fournisseur = { id: number; nom: string }

const UNITES = ['PIECE', 'CARTON', 'SACHET', 'BOUTEILLE', 'KG', 'LITRE', 'BOITE']
const UNITES_LABELS: Record<string, string> = {
  PIECE: 'Pièce', CARTON: 'Carton', SACHET: 'Sachet',
  BOUTEILLE: 'Bouteille', KG: 'Kilogramme', LITRE: 'Litre', BOITE: 'Boîte',
}

export default function NouveauProduitPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Categorie[]>([])
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')

  const [form, setForm] = useState({
    nom: '', categorieId: '', fournisseurId: '', unite: 'PIECE',
    prixAchat: '', prixVente: '', stockActuel: '0', seuilAlerte: '5',
    stockMaximal: '', description: '',
  })

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then(r => r.json()),
      fetch('/api/fournisseurs').then(r => r.json()),
    ]).then(([cats, fours]) => {
      setCategories(cats)
      setFournisseurs(fours)
    })
  }, [])

  const marge = form.prixAchat && form.prixVente
    ? Math.round(((parseFloat(form.prixVente) - parseFloat(form.prixAchat)) / parseFloat(form.prixAchat)) * 100)
    : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setLoading(true)

    const res = await fetch('/api/produits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    setLoading(false)

    if (res.ok) {
      router.push('/produits')
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur lors de la création')
    }
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/produits" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-2xl font-bold text-gray-900">Nouveau produit</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {erreur && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
        )}

        {/* Infos de base */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Informations de base</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du produit *</label>
            <input
              type="text"
              required
              value={form.nom}
              onChange={set('nom')}
              placeholder="Ex: Riz parfumé 25kg"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
              <select
                required
                value={form.categorieId}
                onChange={set('categorieId')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                <option value="">Choisir...</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unité *</label>
              <select
                value={form.unite}
                onChange={set('unite')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                {UNITES.map(u => (
                  <option key={u} value={u}>{UNITES_LABELS[u]}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur</label>
            <select
              value={form.fournisseurId}
              onChange={set('fournisseurId')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="">Aucun fournisseur</option>
              {fournisseurs.map(f => (
                <option key={f.id} value={f.id}>{f.nom}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={set('description')}
              rows={2}
              placeholder="Description optionnelle..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
            />
          </div>
        </div>

        {/* Prix */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Prix</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix d&apos;achat (FCFA) *</label>
              <input
                type="number"
                required
                min="0"
                value={form.prixAchat}
                onChange={set('prixAchat')}
                placeholder="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix de vente (FCFA) *</label>
              <input
                type="number"
                required
                min="0"
                value={form.prixVente}
                onChange={set('prixVente')}
                placeholder="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
          </div>

          {marge !== null && (
            <div className={`text-sm px-3 py-2 rounded-lg ${marge >= 20 ? 'bg-green-50 text-green-700' : marge >= 10 ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'}`}>
              Marge bénéficiaire : <strong>{marge}%</strong>
              {marge < 10 && ' — Marge faible, vérifiez vos prix'}
            </div>
          )}
        </div>

        {/* Stock */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Gestion du stock</h2>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock initial</label>
              <input
                type="number"
                min="0"
                value={form.stockActuel}
                onChange={set('stockActuel')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Seuil d&apos;alerte</label>
              <input
                type="number"
                min="0"
                value={form.seuilAlerte}
                onChange={set('seuilAlerte')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock max</label>
              <input
                type="number"
                min="0"
                value={form.stockMaximal}
                onChange={set('stockMaximal')}
                placeholder="Illimité"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href="/produits"
            className="flex-1 text-center border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? 'Création...' : 'Créer le produit'}
          </button>
        </div>
      </form>
    </div>
  )
}
