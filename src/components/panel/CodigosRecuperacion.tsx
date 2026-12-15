'use client'

import { useState } from 'react'
import { fmt } from '@/i18n/config'
import type { TextosSeguridad } from '@/i18n/seguridad'
import { generarCodigosRecuperacion } from '@/app/[lang]/panel/seguridad/acciones'

/** Tarjeta de códigos de recuperación: muestra cuántos quedan y genera nuevos (se ven una sola vez). */
export default function CodigosRecuperacion({
  s,
  lang,
  restantes,
  ultimaRecuperacion,
  intentosFallidos,
}: {
  s: TextosSeguridad
  lang: string
  restantes: number | null
  ultimaRecuperacion: string | null
  intentosFallidos: number
}) {
  const [codigos, setCodigos] = useState<string[] | null>(null)
  const [error, setError] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [cargando, setCargando] = useState(false)

  async function generar() {
    setError(false)
    setCargando(true)
    const r = await generarCodigosRecuperacion()
    setCargando(false)
    if ('codigos' in r) setCodigos(r.codigos)
    else setError(true)
  }

  async function copiar() {
    if (!codigos) return
    try {
      await navigator.clipboard.writeText(codigos.join('\n'))
      setCopiado(true)
    } catch { /* sin portapapeles: la persona los copia a mano */ }
  }

  return (
    <section id="codigos" className="card scroll-mt-6 p-6" aria-labelledby="codigos-h">
      <h2 id="codigos-h" className="text-lg font-semibold">{s.title}</h2>
      <p className="mt-1 text-sm text-mute">{s.intro}</p>
      {(ultimaRecuperacion || intentosFallidos > 0) && (
        <div role="alert" className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm">
          {ultimaRecuperacion && (
            <p>{fmt(s.usedOn, { fecha: new Date(ultimaRecuperacion).toLocaleString(lang) })}</p>
          )}
          {intentosFallidos > 0 && <p>{fmt(s.failedAttempts, { n: intentosFallidos })}</p>}
          <p className="mt-1 text-mute">{s.notYou}</p>
        </div>
      )}
      {codigos ? (
        <div className="mt-4 space-y-3">
          <p role="status" className="text-sm font-medium">{s.showOnce}</p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
            {codigos.map((c) => <li key={c} className="rounded-lg border border-line px-3 py-2 text-center">{c}</li>)}
          </ul>
          <button type="button" onClick={copiar} className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">
            {copiado ? s.copied : s.copy}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm font-medium">{restantes ? fmt(s.left, { n: restantes }) : s.none}</p>
          <button type="button" onClick={generar} disabled={cargando}
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90 disabled:opacity-50">
            {s.generate}
          </button>
          {restantes ? <p className="text-xs text-mute">{s.regenerateNote}</p> : null}
          {error && <p role="alert" className="text-sm text-red-400">{s.error}</p>}
        </div>
      )}
    </section>
  )
}
