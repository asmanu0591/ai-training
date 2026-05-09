type Couleur = 'gris' | 'vert' | 'rouge' | 'orange' | 'bleu' | 'jaune'

interface BadgeProps {
  children: React.ReactNode
  couleur?: Couleur
  className?: string
}

const couleurs: Record<Couleur, string> = {
  gris: 'bg-gray-100 text-gray-700',
  vert: 'bg-green-100 text-green-700',
  rouge: 'bg-red-100 text-red-700',
  orange: 'bg-orange-100 text-orange-700',
  bleu: 'bg-blue-100 text-blue-700',
  jaune: 'bg-yellow-100 text-yellow-700',
}

export default function Badge({ children, couleur = 'gris', className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${couleurs[couleur]} ${className}`}>
      {children}
    </span>
  )
}
