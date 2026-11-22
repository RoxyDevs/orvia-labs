'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

type Estado = { tipo: 'cargando' } | { tipo: 'alta'; id: string; qr: string; secreto: string } | { tipo: 'verificar'; id: string }

export default function Verificacion({ lang, t, volver }: { lang: Locale; t: Dictionary['auth']; volver: string | null }) {
  const router = useRouter()
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    ;(async () => {
      const { data } = await supabase.auth.mfa.listFactors()
      const verificado = data?.totp?.[0]
      if (verificado) return setEstado({ tipo: 'verificar', id: verificado.id })
      // Limpia intentos de alta sin terminar antes de crear uno nuevo.
      for (const f of data?.all ?? []) if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id })
      const { data: alta, error: err } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Celular' })
      if (err || !alta) return setError(t.mfaStartError)
      setEstado({ tipo: 'alta', id: alta.id, qr: alta.totp.uri, secreto: alta.totp.secret })
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- se ejecuta una sola vez al montar
  }, [])

  async function confirmar(e: React.FormEvent) {
    e.preventDefault()
    if (estado.tipo === 'cargando') return
    setError('')
    const supabase = createClient()
    const { data: reto, error: e1 } = await supabase.auth.mfa.challenge({ factorId: estado.id })
    if (e1 || !reto) return setError(t.mfaChallengeError)
    const { error: e2 } = await supabase.auth.mfa.verify({ factorId: estado.id, challengeId: reto.id, code: codigo.trim() })
    if (e2) return setError(t.mfaWrong)
    router.replace(localizedPath(lang, volver ?? '/panel'))
    router.refresh()
  }

  if (estado.tipo === 'cargando') return <p className="mt-6 text-sm text-mute">{error || t.mfaPreparing}</p>
  return (
    <form onSubmit={confirmar} className="mt-6 space-y-4">
      {estado.tipo === 'alta' && (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-mute">
            <li>{t.mfaStep1}</li>
            <li>{t.mfaStep2}</li>
            <li>{t.mfaStep3}</li>
          </ol>
          <div className="inline-block rounded-xl bg-white p-3"><QRCodeSVG value={estado.qr} size={168} /></div>
          <p className="text-xs text-mute">{t.mfaManual} <span className="font-mono text-ink">{estado.secreto}</span></p>
        </>
      )}
      {estado.tipo === 'verificar' && <p className="text-sm text-mute">{t.mfaEnter}</p>}
      <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
        value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-label={t.mfaCode}
        className="w-40 rounded-xl border border-line bg-night/60 px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:border-aurora-teal" />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <div>
        <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">{t.mfaConfirm}</button>
      </div>
    </form>
  )
}
