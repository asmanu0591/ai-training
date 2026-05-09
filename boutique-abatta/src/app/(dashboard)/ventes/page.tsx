'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { formatPrix, formatDateHeure, debutAujourdhui, finAujourdhui } from '@/lib/formatters'
import Badge from '@/components/ui/Badge'
import { Suspense } from 'react'

type LigneVente = {
  id: number; quantite: number; prixUnitaire: number; sousTotal: number
  produit: { id: number; nom: string; unite: string }
}

type Vente = {
  id: number; reference: string; modePaiement: string
  montantTotal: number; montantRecu: number | null; monnaie: number | null
  statut: string; nomClient: string | null; createdAt: string
  vendeur: { id: number; nom: string }
  lignes: LigneVente[]
}

const MODES_LABELS: Record<string, string> = {
  ESPECES: '💵 Espèces', MOBILE_MONEY: '📱 Mobile Money', CARTE: '💳 Carte',
}

const STATUT_VARIANTE: Record<string, 'succes' | 'erreur' | 'neutre'> = {
  VALIDEE: 'succes', ANNULEE: 'erreur',
}

function VentesContent() {
  const searchParams = useSearchParams()
  const succes = searchParams.get('succes')

  const [ventes, setVentes] = useState<Vente[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [venteSelectee, setVenteSelectee] = useState<Vente | null>(null)

  const aujourd = new Date()
  const [dateDebut, setDateDebut] = useState(debutAujourdhui().toISOString().slice(0, 10))
  const [dateFin, setDateFin] = useState(finAujourdhui().toISOString().slice(0, 10))

  const fetchVentes = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), dateDebut, dateFin })
    const res = await fetch(`/api/ventes?${params}`)
    if (res.ok) {
      const data = await res.json()
      setVentes(data.ventes)
      setTotal(data.total)
      setPages(data.pages)
    }
    setLoading(false)
  }, [page, dateDebut, dateFin])

  useEffect(() => { fetchVentes() }, [fetchVentes])

  const totalCA = ventes.filter(v => v.statut === 'VALIDEE').reduce((s, v) => s + v.montantTotal, 0)

  const annulerVente = async (id: number) => {
    if (!confirm('Annuler cette vente et remettre le stock ?')) return
    await fetch(`/api/ventes/${id}`, { method: 'DELETE' })
    fetchVentes()
    setVenteSelectee(null)
  }

  return (
    <div className="p-4 max-w-5xl mx-auto">
      {succes && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div>
            <p className="font-semibold text-green-800">Vente enregistrée avec succès</p>
            <p className="text-sm text-green-600">Référence : {succes}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ventes</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total} vente(s) · CA: {formatPrix(totalCA)}
          </p>
        </div>
        <Link
          href="/ventes/nouvelle"
          className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Nouvelle vente
        </Link>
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
        <button
          onClick={() => { setDateDebut(debutAujourdhui().toISOString().slice(0, 10)); setDateFin(finAujourdhui().toISOString().slice(0, 10)); setPage(1) }}
          className="text-sm text-orange-500 hover:text-orange-700 font-medium"
        >
          Aujourd&apos;hui
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : ventes.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🧾</p>
          <p>Aucune vente pour cette période</p>
          <Link href="/ventes/nouvelle" className="text-orange-500 text-sm mt-2 inline-block">
            Enregistrer une vente →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {ventes.map(v => (
            <button
              key={v.id}
              onClick={() => setVenteSelectee(v)}
              className="w-full text-left bg-white rounded-xl border border-gray-200 p-4 hover:border-orange-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-medium text-gray-700">{v.reference}</span>
                    <Badge variante={STATUT_VARIANTE[v.statut] || 'neutre'}>
                      {v.statut}
                    </Badge>
                    <span className="text-xs text-gray-400">{MODES_LABELS[v.modePaiement]}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {v.vendeur.nom} · {formatDateHeure(new Date(v.createdAt))}
                    {v.nomClient && ` · ${v.nomClient}`}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {v.lignes.map(l => `${l.quantite}× ${l.produit.nom}`).join(', ')}
                  </p>
                </div>
                <span className={`text-lg font-bold ml-4 flex-shrink-0 ${v.statut === 'ANNULEE' ? 'text-gray-400 line-through' : 'text-orange-600'}`}>
                  {formatPrix(v.montantTotal)}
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

      {/* Vente detail modal */}
      {venteSelectee && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Détail vente</h3>
                <button onClick={() => setVenteSelectee(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
              <p className="font-mono text-sm text-gray-500 mt-1">{venteSelectee.reference}</p>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2">
                {venteSelectee.lignes.map(l => (
                  <div key={l.id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{l.quantite}× {l.produit.nom}</span>
                    <span className="font-medium">{formatPrix(l.sousTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-3 space-y-1.5">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Mode de paiement</span>
                  <span>{MODES_LABELS[venteSelectee.modePaiement]}</span>
                </div>
                {venteSelectee.montantRecu && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Montant reçu</span>
                    <span>{formatPrix(venteSelectee.montantRecu)}</span>
                  </div>
                )}
                {venteSelectee.monnaie != null && venteSelectee.monnaie > 0 && (
                  <div className="flex justify-between text-sm text-green-600 font-medium">
                    <span>Monnaie rendue</span>
                    <span>{formatPrix(venteSelectee.monnaie)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-1">
                  <span>Total</span>
                  <span className="text-orange-600">{formatPrix(venteSelectee.montantTotal)}</span>
                </div>
              </div>

              <div className="text-xs text-gray-400 space-y-1">
                <p>Vendeur : {venteSelectee.vendeur.nom}</p>
                <p>Date : {formatDateHeure(new Date(venteSelectee.createdAt))}</p>
                {venteSelectee.nomClient && <p>Client : {venteSelectee.nomClient}</p>}
              </div>

              {venteSelectee.statut === 'VALIDEE' && (
                <button
                  onClick={() => annulerVente(venteSelectee.id)}
                  className="w-full border border-red-300 text-red-600 font-medium py-2.5 rounded-xl hover:bg-red-50 transition-colors text-sm"
                >
                  Annuler cette vente
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function VentesPage() {
  return (
    <Suspense fallback={<div className="p-4 text-center text-gray-400 py-12">Chargement...</div>}>
      <VentesContent />
    </Suspense>
  )
}
