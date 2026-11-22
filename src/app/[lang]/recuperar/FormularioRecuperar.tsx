'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

export default function FormularioRecuperar({ lang, t }: { lang: Locale; t: Dictionary['auth'] }) {
  const [email, setEmail] = useState('')
  const [estado, setEstado] = useState<'libre' | 'enviando' | 'enviado' | 'error'>('libre')

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setEstado('enviando')
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=restablecer`,
    })
    // El servicio responde igual exista o no el correo: no revelamos qué correos tienen cuenta.
    setEstado(error ? 'error' : 'enviado')
  }

  const campo = 'w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal'
  if (estado === 'enviado') {
    return (
      <div className="mt-6 space-y-4">
        <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{t.recoverSent}</p>
        <Link href={localizedPath(lang, '/ingresar')} className="inline-block text-sm text-mute underline hover:text-ink">{t.backToSignIn}</Link>
      </div>
    )
  }
  return (
    <form onSubmit={enviar} className="mt-8 space-y-4">
      <div>
        <label htmlFor="rec-email" className="mb-1.5 block text-sm text-mute">{t.email}</label>
        <input id="rec-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
      </div>
      {estado === 'error' && <p role="alert" className="text-sm text-red-400">{t.recoverError}</p>}
      <button disabled={estado === 'enviando'}
        className="w-full rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90 disabled:opacity-50">
        {estado === 'enviando' ? t.wait : t.recoverButton}
      </button>
      <Link href={localizedPath(lang, '/ingresar')} className="block text-center text-sm text-mute hover:text-ink">{t.backToSignIn}</Link>
    </form>
  )
}
