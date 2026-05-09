'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatPrix } from '@/lib/formatters'

type Appro = { id: number; reference: string; montantTotal: number; dateAppro: string }

type Fournisseur = {
  id: number; nom: string; telephone: string | null; email: string | null
  adresse: string | null; contact: string | null; actif: boolean
  produits: { id: number; nom: string; stockActuel: number }[]
  approvisionnements: Appro[]
}

export default function EditFournisseurPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [fournisseur, setFournisseur] = useState<Fournisseur | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [erreur, setErreur] = useState('')
  const [onglet, setOnglet] = useState<'infos' | 'produits'>('infos')

  const [form, setForm] = useState({
    nom: '', telephone: '', email: '', adresse: '', contact: '', actif: true,
  })

  useEffect(() => {
    fetch(`/api/fournisseurs/${id}`).then(r => r.json()).then(f => {
      setFournisseur(f)
      setForm({
        nom: f.nom, telephone: f.telephone || '', email: f.email || '',
        adresse: f.adresse || '', contact: f.contact || '', actif: f.actif,
      })
      setLoading(false)
    })
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErreur('')

    const res = await fetch(`/api/fournisseurs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    setSaving(false)

    if (res.ok) {
      router.push('/fournisseurs')
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur')
    }
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  if (loading) return <div className="p-4 text-center py-12 text-gray-400">Chargement...</div>
  if (!fournisseur) return <div className="p-4 text-center py-12 text-red-600">Fournisseur introuvable</div>

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/fournisseurs" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-2xl font-bold text-gray-900 truncate">{fournisseur.nom}</h1>
      </div>

      <div className="flex border-b border-gray-200 mb-6">
        {(['infos', 'produits'] as const).map(o => (
          <button key={o} onClick={() => setOnglet(o)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              onglet === o ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {o === 'infos' ? '📝 Informations' : `📦 Produits (${fournisseur.produits.length})`}
          </button>
        ))}
      </div>

      {onglet === 'infos' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {erreur && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
              <input type="text" required value={form.nom} onChange={set('nom')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Personne de contact</label>
              <input type="text" value={form.contact} onChange={set('contact')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <input type="tel" value={form.telephone} onChange={set('telephone')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={form.email} onChange={set('email')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
              <textarea value={form.adresse} onChange={set('adresse')} rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.actif}
                onChange={e => setForm(prev => ({ ...prev, actif: e.target.checked }))}
                className="rounded" />
              <span>Fournisseur actif</span>
            </label>
          </div>

          <button type="submit" disabled={saving}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
            {saving ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
        </form>
      )}

      {onglet === 'produits' && (
        <div className="space-y-3">
          {fournisseur.produits.length === 0 ? (
            <div className="text-center py-8 text-gray-400">Aucun produit associé</div>
          ) : (
            fournisseur.produits.map(p => (
              <Link key={p.id} href={`/produits/${p.id}`}
                className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors">
                <span className="font-medium text-gray-900">{p.nom}</span>
                <span className="text-sm text-gray-500">Stock: {p.stockActuel}</span>
              </Link>
            ))
          )}

          {fournisseur.approvisionnements.length > 0 && (
            <div className="mt-6">
              <h3 className="font-medium text-gray-700 mb-3">Derniers approvisionnements</h3>
              {fournisseur.approvisionnements.map(a => (
                <div key={a.id} className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-3 mb-2">
                  <span className="font-mono text-sm text-gray-700">{a.reference}</span>
                  <span className="font-bold text-blue-600">{formatPrix(a.montantTotal)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
