type TypeAlerte = 'info' | 'succes' | 'avertissement' | 'erreur'

interface AlerteProps {
  type?: TypeAlerte
  titre?: string
  children: React.ReactNode
  className?: string
}

const styles: Record<TypeAlerte, { conteneur: string; icone: string }> = {
  info: { conteneur: 'bg-blue-50 border-blue-200 text-blue-800', icone: 'ℹ️' },
  succes: { conteneur: 'bg-green-50 border-green-200 text-green-800', icone: '✅' },
  avertissement: { conteneur: 'bg-yellow-50 border-yellow-200 text-yellow-800', icone: '⚠️' },
  erreur: { conteneur: 'bg-red-50 border-red-200 text-red-800', icone: '❌' },
}

export default function Alerte({ type = 'info', titre, children, className = '' }: AlerteProps) {
  const s = styles[type]
  return (
    <div className={`flex gap-3 p-4 rounded-xl border ${s.conteneur} ${className}`} role="alert">
      <span className="text-lg flex-shrink-0">{s.icone}</span>
      <div>
        {titre && <p className="font-semibold mb-0.5">{titre}</p>}
        <div className="text-sm">{children}</div>
      </div>
    </div>
  )
}
