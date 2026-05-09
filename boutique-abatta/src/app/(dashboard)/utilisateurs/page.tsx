'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatDate } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type Utilisateur = {
  id: number; nom: string; email: string; telephone: string | null
  role: string; actif: boolean; createdAt: string
  _count: { ventes: number }
}

export default function UtilisateursPage() {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState<Utilisateur | null>(null)
  const [saving, setSaving] = useState(false)
  const [erreur, setErreur] = useState('')

  const [form, setForm] = useState({
    nom: '', email: '', telephone: '', role: 'VENDEUR', motDePasse: '',
  })

  const fetchUtilisateurs = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/utilisateurs')
    if (res.ok) setUtilisateurs(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchUtilisateurs() }, [fetchUtilisateurs])

  const openCreate = () => {
    setEditUser(null)
    setForm({ nom: '', email: '', telephone: '', role: 'VENDEUR', motDePasse: '' })
    setErreur('')
    setShowForm(true)
  }

  const openEdit = (u: Utilisateur) => {
    setEditUser(u)
    setForm({ nom: u.nom, email: u.email, telephone: u.telephone || '', role: u.role, motDePasse: '' })
    setErreur('')
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErreur('')

    const method = editUser ? 'PUT' : 'POST'
    const url = editUser ? `/api/utilisateurs/${editUser.id}` : '/api/utilisateurs'

    const body = editUser
      ? { nom: form.nom, telephone: form.telephone, role: form.role, ...(form.motDePasse ? { motDePasse: form.motDePasse } : {}) }
      : form

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    setSaving(false)

    if (res.ok) {
      setShowForm(false)
      fetchUtilisateurs()
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur')
    }
  }

  const toggleActif = async (u: Utilisateur) => {
    await fetch(`/api/utilisateurs/${u.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actif: !u.actif }),
    })
    fetchUtilisateurs()
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
          <p className="text-sm text-gray-500 mt-0.5">{utilisateurs.length} utilisateur(s)</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouvel utilisateur
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : (
        <div className="space-y-3">
          {utilisateurs.map(u => (
            <div key={u.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${u.role === 'ADMIN' ? 'bg-orange-500' : 'bg-blue-500'}`}>
                  {u.nom.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-900">{u.nom}</p>
                    <Badge variante={u.role === 'ADMIN' ? 'avertissement' : 'info'}>
                      {u.role}
                    </Badge>
                    {!u.actif && <Badge variante="erreur">Inactif</Badge>}
                  </div>
                  <p className="text-sm text-gray-500">{u.email}</p>
                  {u.telephone && <p className="text-xs text-gray-400">{u.telephone}</p>}
                  <p className="text-xs text-gray-400 mt-0.5">
                    {u._count.ventes} vente(s) · Depuis {formatDate(new Date(u.createdAt))}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => openEdit(u)}
                  className="text-xs text-blue-500 hover:text-blue-700 px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
                  Modifier
                </button>
                <button onClick={() => toggleActif(u)}
                  className={`text-xs px-3 py-1.5 border rounded-lg transition-colors ${
                    u.actif
                      ? 'text-red-400 border-red-200 hover:bg-red-50'
                      : 'text-green-500 border-green-200 hover:bg-green-50'
                  }`}>
                  {u.actif ? 'Désactiver' : 'Activer'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-5 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">
                  {editUser ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}
                </h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {erreur && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet *</label>
                <input type="text" required value={form.nom} onChange={set('nom')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>

              {!editUser && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input type="email" required value={form.email} onChange={set('email')}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                  <input type="tel" value={form.telephone} onChange={set('telephone')}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
                  <select value={form.role} onChange={set('role')}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                    <option value="VENDEUR">Vendeur</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {editUser ? 'Nouveau mot de passe (laisser vide pour ne pas changer)' : 'Mot de passe *'}
                </label>
                <input type="password" required={!editUser} value={form.motDePasse} onChange={set('motDePasse')}
                  placeholder={editUser ? 'Laisser vide pour ne pas modifier' : ''}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
                  {saving ? 'Enregistrement...' : (editUser ? 'Sauvegarder' : 'Créer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
