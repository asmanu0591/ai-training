'use client'

import { InputHTMLAttributes, forwardRef } from 'react'

interface ChampProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  erreur?: string
  aide?: string
  icone?: React.ReactNode
}

const Champ = forwardRef<HTMLInputElement, ChampProps>(({
  label,
  erreur,
  aide,
  icone,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {icone && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icone}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={[
            'w-full rounded-xl border px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400',
            'focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent',
            'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',
            'transition-colors duration-150',
            erreur ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white',
            icone ? 'pl-10' : '',
            className,
          ].join(' ')}
          {...props}
        />
      </div>
      {erreur && <p className="text-xs text-red-500">{erreur}</p>}
      {aide && !erreur && <p className="text-xs text-gray-400">{aide}</p>}
    </div>
  )
})

Champ.displayName = 'Champ'

export default Champ
