import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { debutJour, finJour } from '@/lib/formatters'

export async function GET(req: NextRequest) {
  const debut = debutJour()
  const fin = finJour()

  const [ventesJour, depensesJour, produitsRupture, produitsFaibleStock] = await Promise.all([
    prisma.vente.findMany({
      where: {
        createdAt: { gte: debut, lte: fin },
        statut: 'VALIDEE',
      },
      include: { lignes: true },
    }),
    prisma.depense.findMany({
      where: { dateDepense: { gte: debut, lte: fin } },
    }),
    prisma.produit.findMany({
      where: { actif: true, stockActuel: { lte: 0 } },
      select: { id: true, nom: true, stockActuel: true, seuilAlerte: true, unite: true },
      orderBy: { nom: 'asc' },
    }),
    prisma.produit.findMany({
      where: {
        actif: true,
        stockActuel: { gt: 0 },
      },
      select: { id: true, nom: true, stockActuel: true, seuilAlerte: true, unite: true },
      orderBy: { nom: 'asc' },
    }),
  ])

  const caJour = ventesJour.reduce((s, v) => s + v.montantTotal, 0)
  const nbVentesJour = ventesJour.length

  const beneficeJour = ventesJour.reduce((s, v) =>
    s + v.lignes.reduce((ls, l) => ls + (l.prixUnitaire - l.prixAchat) * l.quantite, 0), 0
  )

  const depensesTotalJour = depensesJour.reduce((s, d) => s + d.montant, 0)

  const caEspecesJour = ventesJour
    .filter((v) => v.modePaiement === 'ESPECES')
    .reduce((s, v) => s + v.montantTotal, 0)

  const soldeEstime = caEspecesJour - depensesTotalJour

  const faibleStock = produitsFaibleStock.filter(
    (p) => p.stockActuel <= p.seuilAlerte
  )

  return Response.json({
    caJour,
    beneficeJour,
    nbVentesJour,
    depensesJour: depensesTotalJour,
    soldeEstime,
    produitsRupture: produitsRupture.slice(0, 10),
    produitsFaibleStock: faibleStock.slice(0, 10),
  })
}
