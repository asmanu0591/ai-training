'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatPrix } from '@/lib/formatters'

type Resume = {
  chiffreAffaires: number; coutAchats: number; beneficeBrut: number
  totalDepenses: number; beneficeNet: number; totalAchats: number
  nbVentes: number; nbVentesAnnulees: number; panierMoyen: number
}

type TopProduit = { nom: string; quantite: number; ca: number }
type AlerteStock = { id: number; nom: string; stockActuel: number; seuilAlerte: number; categorie: string }
type EvolutionCA = { date: string; ca: number; nbVentes: number }

type Rapport = {
  periode: string; debut: string; fin: string
  resume: Resume
  topProduits: TopProduit[]
  depensesParType: Record<string, number>
  alertesStock: AlerteStock[]
  caParMode: Record<string, number>
  evolutionCA: EvolutionCA[]
}

const PERIODES = [
  { value: 'jour', label: "Aujourd'hui" },
  { value: 'semaine', label: 'Cette semaine' },
  { value: 'mois', label: 'Ce mois' },
  { value: 'custom', label: 'Personnalisé' },
]

const TYPE_DEPENSE_LABELS: Record<string, string> = {
  LOYER: '🏠 Loyer', ELECTRICITE: '💡 Électricité', EAU: '💧 Eau',
  SALAIRE: '👤 Salaire', TRANSPORT: '🚗 Transport', REPARATION: '🔧 Réparation',
  EMBALLAGE: '📦 Emballage', PUBLICITE: '📢 Publicité', IMPOT: '🏛️ Impôt',
  AUTRE: '💸 Autre',
}

const MODE_LABELS: Record<string, string> = {
  ESPECES: '💵 Espèces', MOBILE_MONEY: '📱 Mobile Money', CARTE: '💳 Carte',
}

function StatBox({ label, value, sous, couleur = 'gray' }: {
  label: string; value: string; sous?: string; couleur?: 'gray' | 'green' | 'red' | 'blue' | 'orange'
}) {
  const colors = {
    gray: 'bg-gray-50 text-gray-900',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    blue: 'bg-blue-50 text-blue-700',
    orange: 'bg-orange-50 text-orange-700',
  }
  return (
    <div className={`rounded-xl p-4 ${colors[couleur]}`}>
      <p className="text-xs font-medium opacity-70 mb-1">{label}</p>
      <p className="text-xl font-bold">{value}</p>
      {sous && <p className="text-xs opacity-60 mt-0.5">{sous}</p>}
    </div>
  )
}

export default function RapportsPage() {
  const [rapport, setRapport] = useState<Rapport | null>(null)
  const [loading, setLoading] = useState(true)
  const [periode, setPeriode] = useState('jour')
  const [dateDebut, setDateDebut] = useState(new Date().toISOString().slice(0, 10))
  const [dateFin, setDateFin] = useState(new Date().toISOString().slice(0, 10))

  const fetchRapport = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ periode })
    if (periode === 'custom') {
      params.set('dateDebut', dateDebut)
      params.set('dateFin', dateFin)
    }
    const res = await fetch(`/api/rapports?${params}`)
    if (res.ok) setRapport(await res.json())
    setLoading(false)
  }, [periode, dateDebut, dateFin])

  useEffect(() => { fetchRapport() }, [fetchRapport])

  const tauxBenefice = rapport && rapport.resume.chiffreAffaires > 0
    ? Math.round((rapport.resume.beneficeNet / rapport.resume.chiffreAffaires) * 100)
    : 0

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rapports</h1>
        <button onClick={fetchRapport}
          className="text-orange-500 hover:text-orange-700 text-sm font-medium">
          ↺ Actualiser
        </button>
      </div>

      {/* Period selector */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 space-y-3">
        <div className="flex gap-2 flex-wrap">
          {PERIODES.map(p => (
            <button key={p.value} onClick={() => setPeriode(p.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                periode === p.value ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}>
              {p.label}
            </button>
          ))}
        </div>
        {periode === 'custom' && (
          <div className="flex gap-3 items-end flex-wrap">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Du</label>
              <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Au</label>
              <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement du rapport...</div>
      ) : !rapport ? (
        <div className="text-center py-12 text-red-400">Erreur de chargement</div>
      ) : (
        <div className="space-y-6">
          {/* KPIs principaux */}
          <div>
            <h2 className="font-semibold text-gray-700 mb-3">Résumé financier</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              <StatBox label="Chiffre d'affaires" value={formatPrix(rapport.resume.chiffreAffaires)}
                sous={`${rapport.resume.nbVentes} vente(s)`} couleur="orange" />
              <StatBox label="Coût des achats" value={formatPrix(rapport.resume.coutAchats)} couleur="blue" />
              <StatBox label="Bénéfice brut" value={formatPrix(rapport.resume.beneficeBrut)}
                couleur={rapport.resume.beneficeBrut >= 0 ? 'green' : 'red'} />
              <StatBox label="Dépenses" value={formatPrix(rapport.resume.totalDepenses)} couleur="red" />
              <StatBox label="Bénéfice net" value={formatPrix(rapport.resume.beneficeNet)}
                sous={`Taux: ${tauxBenefice}%`}
                couleur={rapport.resume.beneficeNet >= 0 ? 'green' : 'red'} />
              <StatBox label="Achats fournisseurs" value={formatPrix(rapport.resume.totalAchats)} couleur="blue" />
              <StatBox label="Panier moyen" value={formatPrix(rapport.resume.panierMoyen)} />
              <StatBox label="Ventes annulées" value={String(rapport.resume.nbVentesAnnulees)} couleur="red" />
            </div>
          </div>

          {/* Evolution CA (semaine/mois/custom) */}
          {rapport.evolutionCA.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Évolution du CA</h2>
              <div className="space-y-2">
                {rapport.evolutionCA.map(e => {
                  const maxCA = Math.max(...rapport.evolutionCA.map(x => x.ca), 1)
                  const pct = Math.round((e.ca / maxCA) * 100)
                  return (
                    <div key={e.date} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-20 flex-shrink-0">
                        {new Date(e.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                      </span>
                      <div className="flex-1 bg-gray-100 rounded-full h-5 relative overflow-hidden">
                        <div className="h-full bg-orange-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-medium text-gray-700 w-28 text-right flex-shrink-0">
                        {formatPrix(e.ca)}
                      </span>
                      <span className="text-xs text-gray-400 w-16 text-right flex-shrink-0">
                        {e.nbVentes} vte(s)
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Top produits */}
            {rapport.topProduits.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="font-semibold text-gray-700 mb-4">Top produits vendus</h2>
                <div className="space-y-2">
                  {rapport.topProduits.map((p, i) => (
                    <div key={p.nom} className="flex items-center gap-3">
                      <span className="w-5 text-center text-xs font-bold text-gray-400">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{p.nom}</p>
                        <p className="text-xs text-gray-400">Qté: {p.quantite}</p>
                      </div>
                      <span className="text-sm font-bold text-orange-600 flex-shrink-0">{formatPrix(p.ca)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mode de paiement */}
            {Object.keys(rapport.caParMode).length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="font-semibold text-gray-700 mb-4">CA par mode de paiement</h2>
                <div className="space-y-3">
                  {Object.entries(rapport.caParMode).sort((a, b) => b[1] - a[1]).map(([mode, ca]) => {
                    const total = Object.values(rapport.caParMode).reduce((s, v) => s + v, 0)
                    const pct = total > 0 ? Math.round((ca / total) * 100) : 0
                    return (
                      <div key={mode}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-700">{MODE_LABELS[mode] || mode}</span>
                          <span className="font-medium">{formatPrix(ca)} ({pct}%)</span>
                        </div>
                        <div className="bg-gray-100 rounded-full h-2">
                          <div className="h-full bg-orange-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Dépenses par type */}
            {Object.keys(rapport.depensesParType).length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="font-semibold text-gray-700 mb-4">Dépenses par type</h2>
                <div className="space-y-2">
                  {Object.entries(rapport.depensesParType).sort((a, b) => b[1] - a[1]).map(([type, montant]) => (
                    <div key={type} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">{TYPE_DEPENSE_LABELS[type] || type}</span>
                      <span className="text-sm font-bold text-red-600">{formatPrix(montant)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Alertes stock */}
            {rapport.alertesStock.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="font-semibold text-gray-700 mb-4">
                  ⚠️ Alertes stock ({rapport.alertesStock.length})
                </h2>
                <div className="space-y-2">
                  {rapport.alertesStock.slice(0, 8).map(p => (
                    <div key={p.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{p.nom}</p>
                        <p className="text-xs text-gray-400">{p.categorie}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-red-600">{p.stockActuel}</p>
                        <p className="text-xs text-gray-400">seuil: {p.seuilAlerte}</p>
                      </div>
                    </div>
                  ))}
                  {rapport.alertesStock.length > 8 && (
                    <p className="text-xs text-gray-400 text-center">
                      +{rapport.alertesStock.length - 8} autres produits en alerte
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
