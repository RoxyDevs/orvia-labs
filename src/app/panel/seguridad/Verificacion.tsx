'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { createClient } from '@/lib/supabase/browser'

type Estado = { tipo: 'cargando' } | { tipo: 'alta'; id: string; qr: string; secreto: string } | { tipo: 'verificar'; id: string }

export default function Verificacion() {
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
      if (err || !alta) return setError('No pudimos iniciar la verificación. Recargá la página.')
      setEstado({ tipo: 'alta', id: alta.id, qr: alta.totp.uri, secreto: alta.totp.secret })
    })()
  }, [])

  async function confirmar(e: React.FormEvent) {
    e.preventDefault()
    if (estado.tipo === 'cargando') return
    setError('')
    const supabase = createClient()
    const { data: reto, error: e1 } = await supabase.auth.mfa.challenge({ factorId: estado.id })
    if (e1 || !reto) return setError('No pudimos validar el código. Probá de nuevo.')
    const { error: e2 } = await supabase.auth.mfa.verify({ factorId: estado.id, challengeId: reto.id, code: codigo.trim() })
    if (e2) return setError('Código incorrecto o vencido.')
    router.replace('/panel')
    router.refresh()
  }

  if (estado.tipo === 'cargando') return <p className="mt-6 text-sm text-mute">{error || 'Preparando…'}</p>
  return (
    <form onSubmit={confirmar} className="mt-6 space-y-4">
      {estado.tipo === 'alta' && (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-mute">
            <li>Instalá una app de códigos (Google Authenticator, Microsoft Authenticator o similar).</li>
            <li>Escaneá este código QR.</li>
            <li>Escribí abajo el número de 6 dígitos que te muestra.</li>
          </ol>
          <div className="inline-block rounded-xl bg-white p-3"><QRCodeSVG value={estado.qr} size={168} /></div>
          <p className="text-xs text-mute">¿No podés escanear? Ingresá esta clave a mano: <span className="font-mono text-ink">{estado.secreto}</span></p>
        </>
      )}
      {estado.tipo === 'verificar' && <p className="text-sm text-mute">Escribí el código de 6 dígitos de tu app.</p>}
      <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
        value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-label="Código de 6 dígitos"
        className="w-40 rounded-xl border border-line bg-night/60 px-4 py-3 text-center font-mono text-lg tracking-widest outline-none focus:border-aurora-teal" />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <div>
        <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">Confirmar</button>
      </div>
    </form>
  )
}
