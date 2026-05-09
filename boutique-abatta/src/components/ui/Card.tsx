interface CarteProps {
  children: React.ReactNode
  className?: string
  titre?: string
  action?: React.ReactNode
  padding?: boolean
}

export default function Carte({ children, className = '', titre, action, padding = true }: CarteProps) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${className}`}>
      {(titre || action) && (
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          {titre && <h3 className="font-semibold text-gray-800">{titre}</h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className={padding ? 'p-5' : ''}>{children}</div>
    </div>
  )
}
