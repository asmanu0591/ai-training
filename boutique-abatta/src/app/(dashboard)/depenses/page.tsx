'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatPrix, formatDate, debutAujourdhui, finAujourdhui } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type Depense = {
  id: number; type: string; montant: number; description: string | null
  dateDepense: string; createdAt: string
  gerant: { id: number; nom: string }
}

const TYPES_DEPENSE = [
  { value: 'LOYER', label: '🏠 Loyer' },
  { value: 'ELECTRICITE', label: '💡 Électricité' },
  { value: 'EAU', label: '💧 Eau' },
  { value: 'SALAIRE', label: '👤 Salaire' },
  { value: 'TRANSPORT', label: '🚗 Transport' },
  { value: 'REPARATION', label: '🔧 Réparation' },
  { value: 'EMBALLAGE', label: '📦 Emballage' },
  { value: 'PUBLICITE', label: '📢 Publicité' },
  { value: 'IMPOT', label: '🏛️ Impôt/Taxe' },
  { value: 'AUTRE', label: '💸 Autre' },
]

const TYPE_LABELS: Record<string, string> = Object.fromEntries(TYPES_DEPENSE.map(t => [t.value, t.label]))

export default function DepensesPage() {
  const [depenses, setDepenses] = useState<Depense[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [erreur, setErreur] = useState('')
  const [saving, setSaving] = useState(false)

  const [dateDebut, setDateDebut] = useState(debutAujourdhui().toISOString().slice(0, 10))
  const [dateFin, setDateFin] = useState(finAujourdhui().toISOString().slice(0, 10))
  const [typeFiltre, setTypeFiltre] = useState('')

  const [form, setForm] = useState({
    type: 'AUTRE', montant: '', description: '',
    dateDepense: new Date().toISOString().slice(0, 10),
  })

  const fetchDepenses = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), dateDebut, dateFin })
    if (typeFiltre) params.set('type', typeFiltre)
    const res = await fetch(`/api/depenses?${params}`)
    if (res.ok) {
      const data = await res.json()
      setDepenses(data.depenses)
      setTotal(data.total)
      setPages(data.pages)
    }
    setLoading(false)
  }, [page, dateDebut, dateFin, typeFiltre])

  useEffect(() => { fetchDepenses() }, [fetchDepenses])

  const totalMontant = depenses.reduce((s, d) => s + d.montant, 0)

  const parType = depenses.reduce<Record<string, number>>((acc, d) => {
    acc[d.type] = (acc[d.type] || 0) + d.montant
    return acc
  }, {})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErreur('')

    const res = await fetch('/api/depenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    setSaving(false)

    if (res.ok) {
      setShowForm(false)
      setForm({ type: 'AUTRE', montant: '', description: '', dateDepense: new Date().toISOString().slice(0, 10) })
      fetchDepenses()
    } else {
      const data = await res.json()
      setErreur(data.error || 'Erreur')
    }
  }

  const supprimerDepense = async (id: number) => {
    if (!confirm('Supprimer cette dépense ?')) return
    await fetch(`/api/depenses/${id}`, { method: 'DELETE' })
    fetchDepenses()
  }

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dépenses</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total} dépense(s) · Total: {formatPrix(totalMontant)}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouvelle dépense
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex gap-3 flex-wrap items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Du</label>
          <input type="date" value={dateDebut} onChange={e => { setDateDebut(e.target.value); setPage(1) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Au</label>
          <input type="date" value={dateFin} onChange={e => { setDateFin(e.target.value); setPage(1) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
          <select value={typeFiltre} onChange={e => { setTypeFiltre(e.target.value); setPage(1) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
            <option value="">Tous les types</option>
            {TYPES_DEPENSE.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <button
          onClick={() => { setDateDebut(debutAujourdhui().toISOString().slice(0, 10)); setDateFin(finAujourdhui().toISOString().slice(0, 10)); setPage(1) }}
          className="text-sm text-orange-500 hover:text-orange-700 font-medium"
        >
          Aujourd&apos;hui
        </button>
      </div>

      {/* Summary by type */}
      {Object.keys(parType).length > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Répartition par type</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(parType).sort((a, b) => b[1] - a[1]).map(([type, montant]) => (
              <div key={type} className="bg-gray-50 rounded-lg p-2.5">
                <p className="text-xs text-gray-500">{TYPE_LABELS[type] || type}</p>
                <p className="font-bold text-gray-900 text-sm">{formatPrix(montant)}</p>
                <p className="text-xs text-gray-400">{Math.round((montant / totalMontant) * 100)}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : depenses.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">💸</p>
          <p>Aucune dépense pour cette période</p>
        </div>
      ) : (
        <div className="space-y-2">
          {depenses.map(d => (
            <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{TYPE_LABELS[d.type]?.split(' ')[0] || '💸'}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variante="neutre">{TYPE_LABELS[d.type]?.replace(/^[^ ]+ /, '') || d.type}</Badge>
                    <span className="text-xs text-gray-400">{formatDate(new Date(d.dateDepense))}</span>
                  </div>
                  {d.description && (
                    <p className="text-sm text-gray-600 mt-0.5">{d.description}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">Par {d.gerant.nom}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="text-lg font-bold text-red-600">{formatPrix(d.montant)}</span>
                <button onClick={() => supprimerDepense(d.id)}
                  className="text-gray-300 hover:text-red-400 transition-colors text-lg">✕</button>
              </div>
            </div>
          ))}

          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">
                ← Précédent
              </button>
              <span className="px-4 py-2 text-sm text-gray-600">{page} / {pages}</span>
              <button disabled={page === pages} onClick={() => setPage(p => p + 1)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">
                Suivant →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-5 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Nouvelle dépense</h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {erreur && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{erreur}</div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                <select value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value }))} required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                  {TYPES_DEPENSE.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant (FCFA) *</label>
                <input type="number" required min="1" value={form.montant}
                  onChange={e => setForm(prev => ({ ...prev, montant: e.target.value }))}
                  placeholder="0"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={2} placeholder="Description optionnelle..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" value={form.dateDepense}
                  onChange={e => setForm(prev => ({ ...prev, dateDepense: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-50">
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
