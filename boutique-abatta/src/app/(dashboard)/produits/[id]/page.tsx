'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatPrix, formatDateHeure } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type Categorie = { id: number; nom: string; icone: string | null }
type Fournisseur = { id: number; nom: string }

type MouvementStock = {
  id: number; type: string; quantite: number
  stockAvant: number; stockApres: number; motif: string | null; createdAt: string
}

type Produit = {
  id: number; nom: string; reference: string | null; unite: string
  prixAchat: number; prixVente: number; stockActuel: number; seuilAlerte: number
  stockMaximal: number | null; description: string | null; actif: boolean
  categorie: Categorie; fournisseur: Fournisseur | null
  mouvementsStock: MouvementStock[]
}

const UNITES = ['PIECE', 'CARTON', 'SACHET', 'BOUTEILLE', 'KG', 'LITRE', 'BOITE']
const UNITES_LABELS: Record<string, string> = {
  PIECE: 'Pièce', CARTON: 'Carton', SACHET: 'Sachet',
  BOUTEILLE: 'Bouteille', KG: 'Kilogramme', LITRE: 'Litre', BOITE: 'Boîte',
}
const MOUVEMENT_LABELS: Record<string, string> = {
  ENTREE: '↑ Entrée', SORTIE: '↓ Sortie', AJUSTEMENT: '~ Ajustement',
}

export default function EditProduitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [produit, setProduit] = useState<Produit | null>(null)
  const [categories, setCategories] = useState<Categorie[]>([])
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [erreur, setErreur] = useState('')
  const [onglet, setOnglet] = useState<'infos' | 'stock'>('infos')

  const [form, setForm] = useState({
    nom: '', categorieId: '', fournisseurId: '', unite: 'PIECE',
    prixAchat: '', prixVente: '', stockActuel: '', seuilAlerte: '',
    stockMaximal: '', description: '', actif: true,
  })

  useEffect(() => {
    setLoading(true)
    Promise.all([
      fetch(`/api/produits/${id}`).then(r => r.json()),
      fetch('/api/categories').then(r => r.json()),
      fetch('/api/fournisseurs').then(r => r.json()),
    ]).then(([p, cats, fours]) => {
      setProduit(p)
      setCategories(cats)
      setFournisseurs(fours)
      setForm({
        nom: p.nom,
        categorieId: String(p.categorieId),
        fournisseurId: p.fournisseurId ? String(p.fournisseurId) : '',
        unite: p.unite,
        prixAchat: String(p.prixAchat),
        prixVente: String(p.prixVente),
        stockActuel: String(p.stockActuel),
        seuilAlerte: String(p.seuilAlerte),
        stockMaximal: p.stockMaximal ? String(p.stockMaximal) : '',
        description: p.description || '',
        actif: p.actif,
      })
      setLoading(false)
    })
  }, [id])

  const marge = form.prixAchat && form.prixVente
    ? Math.round(((parseFloat(form.prixVente) - parseFloat(form.prixAchat)) / parseFloat(form.prixAchat)) * 100)
    : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSaving(true)

    const res = await fetch(`/api/produits/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    setSaving(false)

    if (res.ok) {
      router.push('/produits')
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur lors de la sauvegarde')
    }
  }

  const handleDelete = async () => {
    if (!confirm('Désactiver ce produit ?')) return
    await fetch(`/api/produits/${id}`, { method: 'DELETE' })
    router.push('/produits')
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  if (loading) {
    return <div className="p-4 text-center text-gray-400 py-12">Chargement...</div>
  }

  if (!produit) {
    return <div className="p-4 text-center py-12 text-red-600">Produit introuvable</div>
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Link href="/produits" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-2xl font-bold text-gray-900 truncate">{produit.nom}</h1>
      </div>
      {produit.reference && <p className="text-xs text-gray-400 ml-10 mb-4">{produit.reference}</p>}

      {/* Onglets */}
      <div className="flex border-b border-gray-200 mb-6">
        {(['infos', 'stock'] as const).map(o => (
          <button
            key={o}
            onClick={() => setOnglet(o)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              onglet === o ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {o === 'infos' ? '📝 Informations' : '📦 Mouvements de stock'}
          </button>
        ))}
      </div>

      {onglet === 'infos' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {erreur && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">Informations de base</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
              <input type="text" required value={form.nom} onChange={set('nom')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                <select value={form.categorieId} onChange={set('categorieId')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unité</label>
                <select value={form.unite} onChange={set('unite')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                  {UNITES.map(u => <option key={u} value={u}>{UNITES_LABELS[u]}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur</label>
              <select value={form.fournisseurId} onChange={set('fournisseurId')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                <option value="">Aucun</option>
                {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={form.description} onChange={set('description')} rows={2} resize-none
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">Prix</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix achat (FCFA)</label>
                <input type="number" min="0" value={form.prixAchat} onChange={set('prixAchat')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix vente (FCFA)</label>
                <input type="number" min="0" value={form.prixVente} onChange={set('prixVente')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            </div>
            {marge !== null && (
              <div className={`text-sm px-3 py-2 rounded-lg ${marge >= 20 ? 'bg-green-50 text-green-700' : marge >= 10 ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'}`}>
                Marge : <strong>{marge}%</strong>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">Stock</h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock actuel</label>
                <input type="number" min="0" value={form.stockActuel} onChange={set('stockActuel')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seuil alerte</label>
                <input type="number" min="0" value={form.seuilAlerte} onChange={set('seuilAlerte')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock max</label>
                <input type="number" min="0" value={form.stockMaximal} onChange={set('stockMaximal')}
                  placeholder="∞" className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.actif}
                onChange={e => setForm(prev => ({ ...prev, actif: e.target.checked }))}
                className="rounded" />
              <span>Produit actif (visible en caisse)</span>
            </label>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={handleDelete}
              className="border border-red-300 text-red-600 font-medium px-4 py-3 rounded-xl hover:bg-red-50 transition-colors">
              Désactiver
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
              {saving ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </form>
      )}

      {onglet === 'stock' && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
            <span className="text-sm text-gray-600">Stock actuel</span>
            <span className={`text-2xl font-bold ${produit.stockActuel <= produit.seuilAlerte ? 'text-red-600' : 'text-gray-900'}`}>
              {produit.stockActuel} {UNITES_LABELS[produit.unite] || produit.unite}(s)
            </span>
          </div>

          {produit.mouvementsStock.length === 0 ? (
            <div className="text-center py-8 text-gray-400">Aucun mouvement enregistré</div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Qté</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600 hidden sm:table-cell">Avant → Après</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 hidden sm:table-cell">Motif</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {produit.mouvementsStock.map(m => (
                    <tr key={m.id}>
                      <td className="px-4 py-3">
                        <Badge variante={m.type === 'ENTREE' ? 'succes' : m.type === 'SORTIE' ? 'erreur' : 'avertissement'}>
                          {MOUVEMENT_LABELS[m.type] || m.type}
                        </Badge>
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${m.type === 'ENTREE' ? 'text-green-600' : 'text-red-600'}`}>
                        {m.type === 'ENTREE' ? '+' : '-'}{m.quantite}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 hidden sm:table-cell">
                        {m.stockAvant} → {m.stockApres}
                      </td>
                      <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{m.motif || '—'}</td>
                      <td className="px-4 py-3 text-right text-gray-400 text-xs">
                        {formatDateHeure(new Date(m.createdAt))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-gray-400 text-center">20 derniers mouvements</p>
        </div>
      )}
    </div>
  )
}
