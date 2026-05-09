interface StatCardProps {
  titre: string
  valeur: string
  icone: string
  couleur?: 'orange' | 'vert' | 'rouge' | 'bleu' | 'violet'
  tendance?: string
  description?: string
}

const couleurs = {
  orange: 'bg-orange-50 text-orange-600',
  vert: 'bg-green-50 text-green-600',
  rouge: 'bg-red-50 text-red-600',
  bleu: 'bg-blue-50 text-blue-600',
  violet: 'bg-purple-50 text-purple-600',
}

export default function StatCard({ titre, valeur, icone, couleur = 'orange', tendance, description }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${couleurs[couleur]}`}>
          {icone}
        </div>
        {tendance && (
          <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
            {tendance}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900 mb-0.5">{valeur}</p>
      <p className="text-sm text-gray-500">{titre}</p>
      {description && <p className="text-xs text-gray-400 mt-1">{description}</p>}
    </div>
  )
}
