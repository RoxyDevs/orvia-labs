'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

type Estado = 'cargando' | 'sinSesion' | 'listo'

export default function FormularioRestablecer({ lang, t }: { lang: Locale; t: Dictionary['auth'] }) {
  const router = useRouter()
  const [estado, setEstado] = useState<Estado>('cargando')
  const [pideCodigo, setPideCodigo] = useState(false)
  const [factorId, setFactorId] = useState('')
  const [clave, setClave] = useState('')
  const [repetir, setRepetir] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return setEstado('sinSesion')
      // Con segundo factor activo, el enlace del correo solo no alcanza: también pedimos el código del celular.
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        const { data: factores } = await supabase.auth.mfa.listFactors()
        const f = factores?.totp?.[0]
        if (f) { setFactorId(f.id); setPideCodigo(true) }
      }
      setEstado('listo')
    })()
  }, [])

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (clave.length < 12) return setError(t.passwordShort)
    if (clave !== repetir) return setError(t.passwordMismatch)
    setGuardando(true)
    const supabase = createClient()
    if (pideCodigo) {
      const { data: reto, error: e1 } = await supabase.auth.mfa.challenge({ factorId })
      if (e1 || !reto) { setGuardando(false); return setError(t.mfaChallengeError) }
      const { error: e2 } = await supabase.auth.mfa.verify({ factorId, challengeId: reto.id, code: codigo.trim() })
      if (e2) { setGuardando(false); return setError(t.mfaWrong) }
    }
    const { error: e3 } = await supabase.auth.updateUser({ password: clave })
    setGuardando(false)
    if (e3) return setError(t.resetError)
    router.replace(localizedPath(lang, '/panel'))
    router.refresh()
  }

  const campo = 'w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal'
  if (estado === 'cargando') return <p className="mt-6 text-sm text-mute">{t.wait}</p>
  if (estado === 'sinSesion') {
    return (
      <div className="mt-6 space-y-4">
        <p role="alert" className="text-sm text-red-400">{t.resetInvalid}</p>
        <Link href={localizedPath(lang, '/recuperar')} className="inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">{t.recoverButton}</Link>
      </div>
    )
  }
  return (
    <form onSubmit={guardar} className="mt-8 space-y-4">
      <div>
        <label htmlFor="nueva" className="mb-1.5 block text-sm text-mute">{t.newPassword}</label>
        <input id="nueva" type="password" required minLength={12} autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} className={campo} />
        <p className="mt-1.5 text-xs text-mute">{t.passwordHint}</p>
      </div>
      <div>
        <label htmlFor="repetir" className="mb-1.5 block text-sm text-mute">{t.repeatPassword}</label>
        <input id="repetir" type="password" required minLength={12} autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className={campo} />
      </div>
      {pideCodigo && (
        <div>
          <label htmlFor="codigo-reset" className="mb-1.5 block text-sm text-mute">{t.resetMfa}</label>
          <input id="codigo-reset" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={codigo}
            onChange={(e) => setCodigo(e.target.value)} aria-label={t.mfaCode}
            className="w-40 rounded-xl border border-line bg-night/60 px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:border-aurora-teal" />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button disabled={guardando} className="w-full rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90 disabled:opacity-50">
        {guardando ? t.wait : t.resetButton}
      </button>
    </form>
  )
}
