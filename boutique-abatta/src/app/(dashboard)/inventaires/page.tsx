'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { formatDateHeure } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'

type Inventaire = {
  id: number; reference: string; statut: string; notes: string | null
  dateDebut: string; dateFin: string | null
  gerant: { id: number; nom: string }
  _count: { lignes: number }
}

const STATUT_VARIANTE: Record<string, 'avertissement' | 'succes' | 'neutre'> = {
  EN_COURS: 'avertissement', VALIDE: 'succes',
}

export default function InventairesPage() {
  const [inventaires, setInventaires] = useState<Inventaire[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const fetchInventaires = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/inventaires')
    if (res.ok) setInventaires(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchInventaires() }, [fetchInventaires])

  const creerInventaire = async () => {
    setCreating(true)
    const res = await fetch('/api/inventaires', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    setCreating(false)
    if (res.ok) {
      const inv = await res.json()
      window.location.href = `/inventaires/${inv.id}`
    }
  }

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventaires</h1>
          <p className="text-sm text-gray-500 mt-0.5">{inventaires.length} inventaire(s)</p>
        </div>
        <button
          onClick={creerInventaire}
          disabled={creating}
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
        >
          {creating ? 'Création...' : '+ Nouvel inventaire'}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm text-blue-700">
        <p className="font-medium mb-1">📋 Comment faire un inventaire</p>
        <p>Créez un nouvel inventaire, saisissez les stocks réels de chaque produit, puis validez pour ajuster automatiquement les stocks.</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : inventaires.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p>Aucun inventaire réalisé</p>
          <button onClick={creerInventaire} className="text-orange-500 text-sm mt-2 block mx-auto">
            Commencer un inventaire →
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {inventaires.map(inv => (
            <Link
              key={inv.id}
              href={`/inventaires/${inv.id}`}
              className="block bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium text-gray-700">{inv.reference}</span>
                    <Badge variante={STATUT_VARIANTE[inv.statut] || 'neutre'}>
                      {inv.statut === 'EN_COURS' ? 'En cours' : 'Validé'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {inv.gerant.nom} · {formatDateHeure(new Date(inv.dateDebut))}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">{inv._count.lignes} produit(s)</p>
                  {inv.notes && <p className="text-xs text-gray-400 mt-0.5">{inv.notes}</p>}
                </div>
                {inv.statut === 'EN_COURS' && (
                  <span className="text-orange-500 text-sm font-medium">Continuer →</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
