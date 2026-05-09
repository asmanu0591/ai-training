'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Bouton from '@/components/ui/Button'
import Champ from '@/components/ui/Input'
import Alerte from '@/components/ui/Alert'

export default function PageConnexion() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  async function handleSoumission(e: React.FormEvent) {
    e.preventDefault()
    setErreur('')
    setChargement(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, motDePasse }),
      })

      const data = await res.json()

      if (!res.ok) {
        setErreur(data.erreur || 'Identifiants incorrects')
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setErreur('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-500 rounded-2xl text-white text-3xl font-bold shadow-lg mb-4">
            B
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Boutique Abatta</h1>
          <p className="text-gray-500 text-sm mt-1">Connectez-vous pour accéder à la gestion</p>
        </div>

        {/* Formulaire */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {erreur && (
            <Alerte type="erreur" className="mb-4">
              {erreur}
            </Alerte>
          )}

          <form onSubmit={handleSoumission} className="space-y-4">
            <Champ
              label="Adresse email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@boutique.ci"
              required
              autoComplete="email"
              autoFocus
            />
            <Champ
              label="Mot de passe"
              type="password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
            <Bouton
              type="submit"
              pleineLargeur
              taille="lg"
              chargement={chargement}
            >
              Se connecter
            </Bouton>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Abatta, Cocody — Abidjan, Côte d&apos;Ivoire 🇨🇮
        </p>
      </div>
    </div>
  )
}
