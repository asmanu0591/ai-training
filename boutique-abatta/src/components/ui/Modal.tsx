'use client'

import { useEffect, useRef } from 'react'

interface ModalProps {
  ouvert: boolean
  onFermer: () => void
  titre?: string
  children: React.ReactNode
  taille?: 'sm' | 'md' | 'lg' | 'xl'
}

const tailles = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
}

export default function Modal({ ouvert, onFermer, titre, children, taille = 'md' }: ModalProps) {
  const panneauRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ouvert) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [ouvert])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer()
    }
    if (ouvert) window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [ouvert, onFermer])

  if (!ouvert) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onFermer}
      />
      <div
        ref={panneauRef}
        className={[
          'relative bg-white w-full sm:rounded-2xl shadow-xl z-10',
          'max-h-[90vh] overflow-y-auto',
          'rounded-t-2xl sm:rounded-2xl',
          tailles[taille],
        ].join(' ')}
      >
        {titre && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
            <h2 className="text-lg font-semibold text-gray-800">{titre}</h2>
            <button
              onClick={onFermer}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
              aria-label="Fermer"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
