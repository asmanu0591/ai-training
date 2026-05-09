'use client'

import { SelectHTMLAttributes, forwardRef } from 'react'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  erreur?: string
  aide?: string
  options: { valeur: string | number; libelle: string }[]
  placeholder?: string
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  erreur,
  aide,
  options,
  placeholder,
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
      <select
        ref={ref}
        id={inputId}
        className={[
          'w-full rounded-xl border px-4 py-2.5 text-sm text-gray-900 bg-white',
          'focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent',
          'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',
          'transition-colors duration-150',
          erreur ? 'border-red-400 bg-red-50' : 'border-gray-300',
          className,
        ].join(' ')}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.valeur} value={opt.valeur}>
            {opt.libelle}
          </option>
        ))}
      </select>
      {erreur && <p className="text-xs text-red-500">{erreur}</p>}
      {aide && !erreur && <p className="text-xs text-gray-400">{aide}</p>}
    </div>
  )
})

Select.displayName = 'Select'

export default Select
