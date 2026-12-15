'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { createClient } from '@/lib/supabase/browser'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'
import type { TextosSeguridad } from '@/i18n/seguridad'
import { recuperarConCodigo } from './acciones'

type Estado = { tipo: 'cargando' } | { tipo: 'alta'; id: string; qr: string; secreto: string } | { tipo: 'verificar'; id: string }

export default function Verificacion({ lang, t, s, volver }: { lang: Locale; t: Dictionary['auth']; s: TextosSeguridad; volver: string | null }) {
  const router = useRouter()
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [recuperando, setRecuperando] = useState(false)
  const [codigoRec, setCodigoRec] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pendienteReintento, setPendienteReintento] = useState(false)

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
    // Recién registrado el factor: proponemos guardar los códigos de recuperación.
    const destino = estado.tipo === 'alta' && !volver ? '/panel/plan#codigos' : volver ?? '/panel'
    router.replace(localizedPath(lang, destino))
    router.refresh()
  }

  // codigoUsado = '' reintenta una recuperación pendiente sin gastar otro código.
  async function intentarRecuperar(codigoUsado: string) {
    setError('')
    setEnviando(true)
    const r = await recuperarConCodigo(codigoUsado)
    setEnviando(false)
    setPendienteReintento(r === 'reintentar')
    if (r === 'ok') return window.location.reload() // sin factores: la pantalla pide registrar uno nuevo
    setError(
      r === 'invalido' ? s.invalid : r === 'bloqueado' ? s.blocked : r === 'no-disponible' ? s.unavailable : r === 'reintentar' ? s.retry : s.error,
    )
  }

  async function recuperar(e: React.FormEvent) {
    e.preventDefault()
    await intentarRecuperar(codigoRec)
  }

  if (estado.tipo === 'verificar' && recuperando) {
    return (
      <form onSubmit={recuperar} className="mt-6 space-y-4">
        <p className="text-sm text-mute">{s.recoveryHelp}</p>
        <label htmlFor="codigo-rec" className="block text-sm text-mute">{s.recoveryLabel}</label>
        <input id="codigo-rec" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={13} required
          value={codigoRec} onChange={(e) => setCodigoRec(e.target.value)}
          className="w-56 rounded-xl border border-line bg-night/60 px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:border-aurora-teal" />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <div className="flex flex-wrap items-center gap-4">
          {pendienteReintento ? (
            <button type="button" disabled={enviando} onClick={() => intentarRecuperar('')} className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90 disabled:opacity-50">{s.retryButton}</button>
          ) : (
            <button disabled={enviando} className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90 disabled:opacity-50">{s.recoveryButton}</button>
          )}
          <button type="button" onClick={() => { setRecuperando(false); setError('') }} className="text-sm text-mute underline hover:text-ink">{t.mfaConfirm}</button>
        </div>
      </form>
    )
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
      {estado.tipo === 'verificar' && (
        <p className="text-xs text-mute">
          {s.lost}{' '}
          <button type="button" onClick={() => { setRecuperando(true); setError('') }} className="underline hover:text-ink">{s.useRecovery}</button>
        </p>
      )}
    </form>
  )
}
