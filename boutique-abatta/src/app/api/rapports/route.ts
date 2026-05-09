import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const periode = searchParams.get('periode') || 'jour' // jour | semaine | mois | custom
  const dateDebut = searchParams.get('dateDebut')
  const dateFin = searchParams.get('dateFin')

  let debut: Date
  let fin: Date

  const maintenant = new Date()

  if (periode === 'custom' && dateDebut && dateFin) {
    debut = new Date(dateDebut)
    debut.setHours(0, 0, 0, 0)
    fin = new Date(dateFin)
    fin.setHours(23, 59, 59, 999)
  } else if (periode === 'semaine') {
    debut = new Date(maintenant)
    const jour = debut.getDay()
    const diff = debut.getDate() - jour + (jour === 0 ? -6 : 1)
    debut.setDate(diff)
    debut.setHours(0, 0, 0, 0)
    fin = new Date()
    fin.setHours(23, 59, 59, 999)
  } else if (periode === 'mois') {
    debut = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1)
    fin = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0, 23, 59, 59, 999)
  } else {
    // jour (default)
    debut = new Date(maintenant)
    debut.setHours(0, 0, 0, 0)
    fin = new Date(maintenant)
    fin.setHours(23, 59, 59, 999)
  }

  const whereVentes = { createdAt: { gte: debut, lte: fin } }
  const whereDepenses = { dateDepense: { gte: debut, lte: fin } }

  const [ventes, depenses, produits, approvisionnements] = await Promise.all([
    prisma.vente.findMany({
      where: whereVentes,
      include: {
        lignes: { include: { produit: { select: { id: true, nom: true } } } },
      },
    }),
    prisma.depense.findMany({ where: whereDepenses }),
    prisma.produit.findMany({
      where: { actif: true },
      include: { categorie: { select: { id: true, nom: true } } },
      orderBy: { stockActuel: 'asc' },
    }),
    prisma.approvisionnement.findMany({
      where: { createdAt: { gte: debut, lte: fin } },
    }),
  ])

  // CA et bénéfice
  const ventesValidees = ventes.filter(v => v.statut === 'VALIDEE')
  const chiffreAffaires = ventesValidees.reduce((s, v) => s + v.montantTotal, 0)
  const coutAchats = ventesValidees.reduce((s, v) =>
    s + v.lignes.reduce((sl, l) => sl + l.prixAchat * l.quantite, 0), 0)
  const beneficeBrut = chiffreAffaires - coutAchats

  const totalDepenses = depenses.reduce((s, d) => s + d.montant, 0)
  const beneficeNet = beneficeBrut - totalDepenses

  const totalAchats = approvisionnements.reduce((s, a) => s + a.montantTotal, 0)

  // Top produits vendus
  const venteParProduit: Record<number, { nom: string; quantite: number; ca: number }> = {}
  for (const vente of ventesValidees) {
    for (const ligne of vente.lignes) {
      if (!venteParProduit[ligne.produitId]) {
        venteParProduit[ligne.produitId] = { nom: ligne.produit.nom, quantite: 0, ca: 0 }
      }
      venteParProduit[ligne.produitId].quantite += ligne.quantite
      venteParProduit[ligne.produitId].ca += ligne.sousTotal
    }
  }

  const topProduits = Object.values(venteParProduit)
    .sort((a, b) => b.ca - a.ca)
    .slice(0, 10)

  // Dépenses par type
  const depensesParType: Record<string, number> = {}
  for (const d of depenses) {
    depensesParType[d.type] = (depensesParType[d.type] || 0) + d.montant
  }

  // Alertes stock
  const alertesStock = produits.filter(p => p.stockActuel <= p.seuilAlerte)

  // CA par mode de paiement
  const caParMode: Record<string, number> = {}
  for (const v of ventesValidees) {
    caParMode[v.modePaiement] = (caParMode[v.modePaiement] || 0) + v.montantTotal
  }

  // Evolution CA (par jour pour semaine/mois)
  const evolutionCA: { date: string; ca: number; nbVentes: number }[] = []
  if (periode !== 'jour') {
    const venteParJour: Record<string, { ca: number; nbVentes: number }> = {}
    for (const v of ventesValidees) {
      const jour = v.createdAt.toISOString().slice(0, 10)
      if (!venteParJour[jour]) venteParJour[jour] = { ca: 0, nbVentes: 0 }
      venteParJour[jour].ca += v.montantTotal
      venteParJour[jour].nbVentes += 1
    }
    for (const [date, data] of Object.entries(venteParJour).sort()) {
      evolutionCA.push({ date, ...data })
    }
  }

  return NextResponse.json({
    periode,
    debut: debut.toISOString(),
    fin: fin.toISOString(),
    resume: {
      chiffreAffaires,
      coutAchats,
      beneficeBrut,
      totalDepenses,
      beneficeNet,
      totalAchats,
      nbVentes: ventesValidees.length,
      nbVentesAnnulees: ventes.filter(v => v.statut === 'ANNULEE').length,
      panierMoyen: ventesValidees.length > 0 ? chiffreAffaires / ventesValidees.length : 0,
    },
    topProduits,
    depensesParType,
    alertesStock: alertesStock.map(p => ({
      id: p.id,
      nom: p.nom,
      stockActuel: p.stockActuel,
      seuilAlerte: p.seuilAlerte,
      categorie: p.categorie.nom,
    })),
    caParMode,
    evolutionCA,
  })
}
