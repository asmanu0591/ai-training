'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function NouveauFournisseurPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')

  const [form, setForm] = useState({
    nom: '', telephone: '', email: '', adresse: '', contact: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setLoading(true)

    const res = await fetch('/api/fournisseurs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    setLoading(false)

    if (res.ok) {
      router.push('/fournisseurs')
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur lors de la création')
    }
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="p-4 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/fournisseurs" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">←</Link>
        <h1 className="text-2xl font-bold text-gray-900">Nouveau fournisseur</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {erreur && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du fournisseur *</label>
            <input type="text" required value={form.nom} onChange={set('nom')}
              placeholder="Ex: CDCI Côte d'Ivoire"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Personne de contact</label>
            <input type="text" value={form.contact} onChange={set('contact')}
              placeholder="Ex: Konan Brou"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
              <input type="tel" value={form.telephone} onChange={set('telephone')}
                placeholder="+225 07 00 00 00 00"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={set('email')}
                placeholder="contact@fournisseur.ci"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
            <textarea value={form.adresse} onChange={set('adresse')} rows={2}
              placeholder="Adresse du fournisseur..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
          </div>
        </div>

        <div className="flex gap-3">
          <Link href="/fournisseurs"
            className="flex-1 text-center border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors">
            Annuler
          </Link>
          <button type="submit" disabled={loading}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
            {loading ? 'Création...' : 'Créer le fournisseur'}
          </button>
        </div>
      </form>
    </div>
  )
}
