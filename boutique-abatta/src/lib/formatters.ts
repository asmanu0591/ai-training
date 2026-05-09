export function formatPrix(montant: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(montant) + ' FCFA'
}

export function generateReference(prefixe: string): string {
  const now = new Date()
  const date = now.toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `${prefixe}-${date}-${rand}`
}

export function debutAujourdhui(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function finAujourdhui(): Date {
  const d = new Date()
  d.setHours(23, 59, 59, 999)
  return d
}

export function formatCFA(montant: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(montant) + ' FCFA'
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export function formatDateHeure(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatHeure(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function debutJour(date?: Date): Date {
  const d = date ? new Date(date) : new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function finJour(date?: Date): Date {
  const d = date ? new Date(date) : new Date()
  d.setHours(23, 59, 59, 999)
  return d
}

export function debutSemaine(): Date {
  const d = new Date()
  const jour = d.getDay()
  const diff = d.getDate() - jour + (jour === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function debutMois(): Date {
  const d = new Date()
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d
}

export function genererReference(prefixe: string): string {
  const now = new Date()
  const date = now.toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `${prefixe}-${date}-${rand}`
}

export const UNITES_LABELS: Record<string, string> = {
  PIECE: 'Pièce',
  CARTON: 'Carton',
  SACHET: 'Sachet',
  BOUTEILLE: 'Bouteille',
  KILOGRAMME: 'Kilogramme',
  LITRE: 'Litre',
  BOITE: 'Boîte',
  PAQUET: 'Paquet',
  PALETTE: 'Palette',
  AUTRE: 'Autre',
}

export const MODE_PAIEMENT_LABELS: Record<string, string> = {
  ESPECES: 'Espèces',
  MOBILE_MONEY: 'Mobile Money',
  CREDIT_CLIENT: 'Crédit client',
}

export const TYPE_DEPENSE_LABELS: Record<string, string> = {
  TRANSPORT: 'Transport',
  ELECTRICITE: 'Électricité',
  LOYER: 'Loyer',
  SALAIRE: 'Salaire',
  MANUTENTION: 'Manutention',
  TELEPHONE: 'Téléphone',
  EAU: 'Eau',
  EMBALLAGE: 'Emballage',
  IMPREVU: 'Imprévu',
  AUTRE: 'Autre',
}
