'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

const CLAVE_RECUERDO = 'orvia:ultimo-ingreso'

/** Solo recordamos el correo (nunca la contraseña ni tokens), en este dispositivo. */
const leerRecuerdo = (): string | null => {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_RECUERDO) ?? 'null') as { email?: unknown } | null
    return typeof v?.email === 'string' && v.email.length <= 254 && v.email.includes('@') ? v.email : null
  } catch {
    return null
  }
}
const guardarRecuerdo = (email: string) => {
  try { localStorage.setItem(CLAVE_RECUERDO, JSON.stringify({ email })) } catch { /* sin almacenamiento: no pasa nada */ }
}
const olvidarRecuerdo = () => {
  try { localStorage.removeItem(CLAVE_RECUERDO) } catch { /* idem */ }
}
/** r***@gmail.com: alcanza para reconocerla sin dejar el correo entero a la vista de otras personas. */
const enmascarar = (email: string) => {
  const [local, dominio] = email.split('@')
  return `${local.length > 2 ? local[0] : '*'}***@${dominio}`
}

export default function FormularioIngreso({
  lang,
  t,
  modoInicial = 'ingresar',
  sesionCerrada = false,
  volver = null,
}: {
  lang: Locale
  t: Dictionary['auth']
  modoInicial?: 'ingresar' | 'crear'
  sesionCerrada?: boolean
  volver?: string | null
}) {
  const router = useRouter()
  const [modo, setModo] = useState<'ingresar' | 'crear'>(modoInicial)
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [cargando, setCargando] = useState(false)
  const [recordado, setRecordado] = useState<string | null>(null)
  const claveRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setRecordado(leerRecuerdo()) }, [])

  function continuarComo() {
    if (!recordado) return
    setEmail(recordado)
    setRecordado(null)
    claveRef.current?.focus()
  }
  function usarOtra() {
    olvidarRecuerdo()
    setRecordado(null)
  }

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
    guardarRecuerdo(email.trim())
    router.replace(localizedPath(lang, volver ?? '/panel'))
    router.refresh()
  }

  const campo =
    'w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal'
  return (
    <form onSubmit={enviar} className="mt-8 space-y-4">
      {sesionCerrada && <p role="status" className="rounded-xl border border-line bg-panel/70 p-3 text-sm">{t.sessionEnded}</p>}
      {modo === 'ingresar' && recordado && (
        <div className="rounded-xl border border-line p-3">
          <button type="button" onClick={continuarComo}
            className="w-full rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-night hover:opacity-90">
            {t.continueAs.replace('{email}', enmascarar(recordado))}
          </button>
          <button type="button" onClick={usarOtra} className="mt-2 w-full text-center text-xs text-mute hover:text-ink">
            {t.useOther}
          </button>
          <p className="mt-2 text-center text-xs text-mute">{t.rememberedHint}</p>
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm text-mute">{t.email}</label>
        <input id="email" type="email" required autoComplete={modo === 'crear' ? 'email' : 'username'} value={email}
          onChange={(e) => setEmail(e.target.value)} className={campo} />
      </div>
      <div>
        <label htmlFor="clave" className="mb-1.5 block text-sm text-mute">{t.password}</label>
        <input id="clave" ref={claveRef} type="password" required minLength={modo === 'crear' ? 12 : 1}
          autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={clave}
          onChange={(e) => setClave(e.target.value)} className={campo} />
        {modo === 'crear' && <p className="mt-1.5 text-xs text-mute">{t.passwordHint}</p>}
        {modo === 'ingresar' && (
          <Link href={localizedPath(lang, '/recuperar')} className="mt-2 inline-block text-xs text-mute underline hover:text-ink">
            {t.forgot}
          </Link>
        )}
      </div>
      {error && (
        <div role="alert" className="space-y-1.5 text-sm">
          <p className="text-red-400">{error}</p>
          {modo === 'ingresar' && error === t.errorSignIn && <p className="text-xs text-mute">{t.signInHelp}</p>}
        </div>
      )}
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
