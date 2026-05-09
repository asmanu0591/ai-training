import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { formatCFA, formatDateHeure, debutJour, finJour } from '@/lib/formatters'
import StatCard from '@/components/dashboard/StatCard'
import Carte from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Link from 'next/link'

async function getDashboardData() {
  const debut = debutJour()
  const fin = finJour()

  const [ventesJour, depensesJour, produitsRupture, produitsFaibleStock, dernieresVentes] = await Promise.all([
    prisma.vente.findMany({
      where: { createdAt: { gte: debut, lte: fin }, statut: 'VALIDEE' },
      include: { lignes: true },
    }),
    prisma.depense.findMany({
      where: { dateDepense: { gte: debut, lte: fin } },
    }),
    prisma.produit.findMany({
      where: { actif: true, stockActuel: { lte: 0 } },
      select: { id: true, nom: true, stockActuel: true, seuilAlerte: true, unite: true },
      take: 8,
      orderBy: { nom: 'asc' },
    }),
    prisma.produit.findMany({
      where: { actif: true, stockActuel: { gt: 0 } },
      select: { id: true, nom: true, stockActuel: true, seuilAlerte: true, unite: true },
      orderBy: { stockActuel: 'asc' },
      take: 8,
    }).then(p => p.filter(x => x.stockActuel <= x.seuilAlerte)),
    prisma.vente.findMany({
      where: { createdAt: { gte: debut, lte: fin }, statut: 'VALIDEE' },
      include: { vendeur: { select: { nom: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  const caJour = ventesJour.reduce((s, v) => s + v.montantTotal, 0)
  const beneficeJour = ventesJour.reduce((s, v) =>
    s + v.lignes.reduce((ls, l) => ls + (l.prixUnitaire - l.prixAchat) * l.quantite, 0), 0
  )
  const depensesTotalJour = depensesJour.reduce((s, d) => s + d.montant, 0)
  const caEspeces = ventesJour.filter(v => v.modePaiement === 'ESPECES').reduce((s, v) => s + v.montantTotal, 0)
  const soldeEstime = caEspeces - depensesTotalJour

  return {
    caJour,
    beneficeJour,
    nbVentes: ventesJour.length,
    depensesJour: depensesTotalJour,
    soldeEstime,
    produitsRupture,
    produitsFaibleStock,
    dernieresVentes,
  }
}

export default async function PageDashboard() {
  const session = await getSession()
  const data = await getDashboardData()

  const heure = new Date().getHours()
  const salutation = heure < 12 ? 'Bonjour' : heure < 18 ? 'Bon après-midi' : 'Bonsoir'

  return (
    <div className="space-y-6">
      {/* Salutation */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          {salutation}, {session?.nom?.split(' ')[0]} 👋
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Voici le résumé de votre journée</p>
      </div>

      {/* Stats principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          titre="CA du jour"
          valeur={formatCFA(data.caJour)}
          icone="💰"
          couleur="orange"
        />
        <StatCard
          titre="Bénéfice estimé"
          valeur={formatCFA(data.beneficeJour)}
          icone="📈"
          couleur="vert"
        />
        <StatCard
          titre="Ventes"
          valeur={String(data.nbVentes)}
          icone="🛒"
          couleur="bleu"
          description="transactions validées"
        />
        <StatCard
          titre="Dépenses"
          valeur={formatCFA(data.depensesJour)}
          icone="💸"
          couleur="rouge"
        />
      </div>

      {/* Solde caisse */}
      <div className={`rounded-2xl p-5 border ${data.soldeEstime >= 0 ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Solde caisse estimé (espèces)</p>
            <p className={`text-3xl font-bold mt-1 ${data.soldeEstime >= 0 ? 'text-green-700' : 'text-red-700'}`}>
              {formatCFA(data.soldeEstime)}
            </p>
            <p className="text-xs text-gray-400 mt-1">CA espèces − dépenses du jour</p>
          </div>
          <div className="text-4xl">{data.soldeEstime >= 0 ? '✅' : '⚠️'}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Alertes stock */}
        {(data.produitsRupture.length > 0 || data.produitsFaibleStock.length > 0) && (
          <Carte titre="⚠️ Alertes stock" action={
            <Link href="/produits" className="text-xs text-orange-500 hover:underline">Voir tout</Link>
          }>
            <div className="space-y-3">
              {data.produitsRupture.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 truncate flex-1">{p.nom}</span>
                  <Badge couleur="rouge">Rupture</Badge>
                </div>
              ))}
              {data.produitsFaibleStock.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 truncate flex-1">{p.nom}</span>
                  <Badge couleur="orange">{p.stockActuel} {p.unite}</Badge>
                </div>
              ))}
              {data.produitsRupture.length === 0 && data.produitsFaibleStock.length === 0 && (
                <p className="text-sm text-gray-400">✅ Tous les stocks sont OK</p>
              )}
            </div>
          </Carte>
        )}

        {/* Dernières ventes */}
        <Carte titre="🛒 Dernières ventes" action={
          <Link href="/ventes" className="text-xs text-orange-500 hover:underline">Voir tout</Link>
        }>
          {data.dernieresVentes.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">🛒</p>
              <p className="text-sm text-gray-500">Aucune vente aujourd&apos;hui</p>
              <Link
                href="/ventes/nouvelle"
                className="inline-block mt-3 text-sm text-orange-500 font-medium hover:underline"
              >
                Enregistrer une vente →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.dernieresVentes.map((v) => (
                <div key={v.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{v.reference}</p>
                    <p className="text-xs text-gray-400">{formatDateHeure(v.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{formatCFA(v.montantTotal)}</p>
                    <Badge couleur={v.modePaiement === 'ESPECES' ? 'vert' : v.modePaiement === 'MOBILE_MONEY' ? 'bleu' : 'orange'}>
                      {v.modePaiement === 'ESPECES' ? 'Espèces' : v.modePaiement === 'MOBILE_MONEY' ? 'Mobile' : 'Crédit'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Carte>
      </div>

      {/* Actions rapides */}
      <Carte titre="Actions rapides">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: '/ventes/nouvelle', icone: '🛒', label: 'Nouvelle vente' },
            { href: '/approvisionnements/nouveau', icone: '🚚', label: 'Approvisionner' },
            { href: '/depenses', icone: '💸', label: 'Ajouter dépense' },
            { href: '/inventaire/nouveau', icone: '🔍', label: 'Inventaire' },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-50 rounded-xl hover:bg-orange-50 hover:text-orange-600 transition-colors text-center"
            >
              <span className="text-2xl">{action.icone}</span>
              <span className="text-xs font-medium text-gray-700">{action.label}</span>
            </Link>
          ))}
        </div>
      </Carte>
    </div>
  )
}
