export type Role = 'ADMIN' | 'VENDEUR'
export type ModePaiement = 'ESPECES' | 'MOBILE_MONEY' | 'CREDIT_CLIENT'
export type StatutVente = 'VALIDEE' | 'ANNULEE'
export type TypeMouvement = 'ENTREE_APPRO' | 'SORTIE_VENTE' | 'AJUSTEMENT_INV' | 'PERTE' | 'CORRECTION'
export type TypeDepense = 'TRANSPORT' | 'ELECTRICITE' | 'LOYER' | 'SALAIRE' | 'MANUTENTION' | 'TELEPHONE' | 'EAU' | 'EMBALLAGE' | 'IMPREVU' | 'AUTRE'
export type Unite = 'PIECE' | 'CARTON' | 'SACHET' | 'BOUTEILLE' | 'KILOGRAMME' | 'LITRE' | 'BOITE' | 'PAQUET' | 'PALETTE' | 'AUTRE'
export type StatutInventaire = 'EN_COURS' | 'TERMINE' | 'ANNULE'

export type ArticlePanier = {
  produitId: number
  nom: string
  prixUnitaire: number
  prixAchat: number
  quantite: number
  stockActuel: number
  unite: string
}

export type DashboardData = {
  caJour: number
  beneficeJour: number
  nbVentesJour: number
  depensesJour: number
  soldeEstime: number
  produitsRupture: ProduitAlerte[]
  produitsFaibleStock: ProduitAlerte[]
}

export type ProduitAlerte = {
  id: number
  nom: string
  stockActuel: number
  seuilAlerte: number
  unite: string
}

export type RapportPeriode = {
  caTotal: number
  beneficeTotal: number
  nbVentes: number
  depensesTotal: number
  topProduits: { nom: string; quantite: number; ca: number }[]
  ventesParJour: { date: string; ca: number; nb: number }[]
}
