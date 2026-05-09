'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { formatPrix, formatDateHeure } from '@/lib/formatters'

type LigneAppro = {
  id: number; quantite: number; prixUnitaire: number; sousTotal: number
  produit: { id: number; nom: string; unite: string }
}

type Approvisionnement = {
  id: number; reference: string; montantTotal: number; notes: string | null
  dateAppro: string; createdAt: string
  fournisseur: { id: number; nom: string }
  gerant: { id: number; nom: string }
  lignes: LigneAppro[]
}

export default function ApprovisionnementsPage() {
  const [appros, setAppros] = useState<Approvisionnement[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Approvisionnement | null>(null)

  const fetchAppros = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/approvisionnements?page=${page}`)
    if (res.ok) {
      const data = await res.json()
      setAppros(data.approvisionnements)
      setTotal(data.total)
      setPages(data.pages)
    }
    setLoading(false)
  }, [page])

  useEffect(() => { fetchAppros() }, [fetchAppros])

  const totalDepense = appros.reduce((s, a) => s + a.montantTotal, 0)

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Approvisionnements</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total} entrée(s) · Total: {formatPrix(totalDepense)}
          </p>
        </div>
        <Link
          href="/approvisionnements/nouveau"
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouvel appro
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : appros.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🚚</p>
          <p>Aucun approvisionnement enregistré</p>
          <Link href="/approvisionnements/nouveau" className="text-orange-500 text-sm mt-2 inline-block">
            Enregistrer un approvisionnement →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {appros.map(a => (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className="w-full text-left bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium text-gray-700">{a.reference}</span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                      🚚 {a.fournisseur.nom}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {a.gerant.nom} · {formatDateHeure(new Date(a.createdAt))}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {a.lignes.length} article(s): {a.lignes.map(l => l.produit.nom).slice(0, 3).join(', ')}
                    {a.lignes.length > 3 && ` +${a.lignes.length - 3}`}
                  </p>
                </div>
                <span className="text-lg font-bold text-blue-600 ml-4 flex-shrink-0">
                  {formatPrix(a.montantTotal)}
                </span>
              </div>
            </button>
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

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Approvisionnement</h3>
                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
              <p className="font-mono text-sm text-gray-500 mt-1">{selected.reference}</p>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Fournisseur</span>
                  <span className="font-medium">{selected.fournisseur.nom}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Gérant</span>
                  <span>{selected.gerant.nom}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Date</span>
                  <span>{formatDateHeure(new Date(selected.dateAppro))}</span>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-3 space-y-2">
                <p className="text-sm font-medium text-gray-700">Produits reçus</p>
                {selected.lignes.map(l => (
                  <div key={l.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{l.quantite} {l.produit.unite.toLowerCase()}(s) × {l.produit.nom}</span>
                    <span className="font-medium">{formatPrix(l.sousTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-bold">
                <span>Total payé</span>
                <span className="text-blue-600">{formatPrix(selected.montantTotal)}</span>
              </div>

              {selected.notes && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
                  <p className="font-medium text-gray-700 mb-1">Notes</p>
                  {selected.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
