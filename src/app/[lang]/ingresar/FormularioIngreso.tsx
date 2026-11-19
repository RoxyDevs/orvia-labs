'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

export default function FormularioIngreso({
  lang,
  t,
  modoInicial = 'ingresar',
}: {
  lang: Locale
  t: Dictionary['auth']
  modoInicial?: 'ingresar' | 'crear'
}) {
  const router = useRouter()
  const [modo, setModo] = useState<'ingresar' | 'crear'>(modoInicial)
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAviso('')
    if (modo === 'crear' && clave.length < 12) {
      setError(t.passwordShort)
      return
    }
    setCargando(true)
    const supabase = createClient()
    if (modo === 'crear') {
      const { error: err } = await supabase.auth.signUp({
        email,
        password: clave,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      setCargando(false)
      if (err) return setError(t.errorSignUp)
      return setAviso(t.confirmEmail)
    }
    const { error: err } = await supabase.auth.signInWithPassword({ email, password: clave })
    setCargando(false)
    // Mensaje único: no revelamos si el correo existe.
    if (err) return setError(t.errorSignIn)
    router.replace(localizedPath(lang, '/panel'))
    router.refresh()
  }

  const campo =
    'w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal'
  return (
    <form onSubmit={enviar} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm text-mute">{t.email}</label>
        <input id="email" type="email" required autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} className={campo} />
      </div>
      <div>
        <label htmlFor="clave" className="mb-1.5 block text-sm text-mute">{t.password}</label>
        <input id="clave" type="password" required minLength={modo === 'crear' ? 12 : 1}
          autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={clave}
          onChange={(e) => setClave(e.target.value)} className={campo} />
        {modo === 'crear' && <p className="mt-1.5 text-xs text-mute">{t.passwordHint}</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {aviso && <p role="status" className="text-sm text-aurora-teal">{aviso}</p>}
      <button disabled={cargando}
        className="w-full rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night transition-opacity hover:opacity-90 disabled:opacity-50">
        {cargando ? t.wait : modo === 'ingresar' ? t.signIn : t.createAccount}
      </button>
      <button type="button" onClick={() => { setModo(modo === 'ingresar' ? 'crear' : 'ingresar'); setError(''); setAviso('') }}
        className="w-full text-center text-sm text-mute hover:text-ink">
        {modo === 'ingresar' ? t.firstTime : t.haveAccount}
      </button>
    </form>
  )
}
