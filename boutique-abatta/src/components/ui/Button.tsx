'use client'

import { ButtonHTMLAttributes, forwardRef } from 'react'

type Variante = 'primaire' | 'secondaire' | 'danger' | 'succes' | 'fantome'
type Taille = 'sm' | 'md' | 'lg' | 'xl'

interface BoutonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  taille?: Taille
  chargement?: boolean
  pleineLargeur?: boolean
  icone?: React.ReactNode
}

const classes: Record<Variante, string> = {
  primaire: 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm',
  secondaire: 'bg-gray-100 hover:bg-gray-200 text-gray-800',
  danger: 'bg-red-500 hover:bg-red-600 text-white shadow-sm',
  succes: 'bg-green-500 hover:bg-green-600 text-white shadow-sm',
  fantome: 'bg-transparent hover:bg-gray-100 text-gray-700 border border-gray-300',
}

const tailles: Record<Taille, string> = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-5 py-3 text-base rounded-xl',
  xl: 'px-6 py-4 text-lg rounded-2xl',
}

const Bouton = forwardRef<HTMLButtonElement, BoutonProps>(({
  variante = 'primaire',
  taille = 'md',
  chargement = false,
  pleineLargeur = false,
  icone,
  children,
  disabled,
  className = '',
  ...props
}, ref) => {
  return (
    <button
      ref={ref}
      disabled={disabled || chargement}
      className={[
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150',
        'disabled:opacity-60 disabled:cursor-not-allowed active:scale-95',
        classes[variante],
        tailles[taille],
        pleineLargeur ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {chargement ? (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : icone}
      {children}
    </button>
  )
})

Bouton.displayName = 'Bouton'

export default Bouton
