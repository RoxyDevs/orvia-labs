'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import { launch, launchIsActive, msLeft, slotsLeft } from '@/config/launch'
import { fmt } from '@/i18n/config'
import { playPop } from '@/lib/pop'
import type { Dictionary } from '@/i18n/dictionaries/es'

// Colores propios del evento: a propósito fuera de la paleta de la marca para que se note.
const NEGRO = '#0A0A0A'
const AMARILLO = '#FF2D3A' // rojo del evento (el nombre de la constante es histórico)
const BOTON = '#E11D2A'

const OCULTO_MS = 3 * 24 * 3600 * 1000 // si la cierran, no vuelve a aparecer por 3 días
const KEY_OCULTO = 'orvia-bn-oculto'
const KEY_VISTO = 'orvia-bn-visto'
const KEY_SONIDO = 'orvia-bn-sonido'

const leer = (s: Storage | undefined, k: string) => {
  try { return s?.getItem(k) ?? null } catch { return null }
}
const escribir = (s: Storage | undefined, k: string, v: string) => {
  try { s?.setItem(k, v) } catch { /* modo privado o bloqueado */ }
}

function partes(ms: number) {
  const total = Math.floor(ms / 1000)
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
  }
}

/**
 * Popup de la oferta. Aparece una sola vez por visita, nunca apenas carga la página:
 * después de 15 s, al bajar un 40 % o (en escritorio) al ir a salir de la página.
 */
export default function BlackNovemberPopup({ t, intl, ctaHref }: { t: Dictionary['popup']; intl: string; ctaHref: string }) {
  const [abierto, setAbierto] = useState(false)
  const [left, setLeft] = useState(0)
  const [sonido, setSonido] = useState(true)
  const dialogo = useRef<HTMLDivElement>(null)
  const previo = useRef<HTMLElement | null>(null)

  const cerrar = useCallback((recordar: boolean) => {
    setAbierto(false)
    if (recordar) escribir(window.localStorage, KEY_OCULTO, String(Date.now()))
    previo.current?.focus?.()
  }, [])

  // Cuándo mostrarlo.
  useEffect(() => {
    if (!launchIsActive()) return
    const oculto = Number(leer(window.localStorage, KEY_OCULTO) ?? 0)
    if (oculto && Date.now() - oculto < OCULTO_MS) return
    if (leer(window.sessionStorage, KEY_VISTO)) return
    setSonido(leer(window.localStorage, KEY_SONIDO) !== 'off')

    const inicio = Date.now()
    let mostrado = false
    const mostrar = () => {
      if (mostrado) return
      mostrado = true
      previo.current = document.activeElement as HTMLElement | null
      escribir(window.sessionStorage, KEY_VISTO, '1')
      setLeft(msLeft())
      setAbierto(true)
    }
    const porTiempo = window.setTimeout(mostrar, 15_000)
    const alBajar = () => {
      const alto = document.documentElement.scrollHeight - window.innerHeight
      if (alto > 0 && window.scrollY / alto >= 0.4) mostrar()
    }
    const alSalir = (e: MouseEvent) => {
      if (e.clientY <= 0 && Date.now() - inicio > 5_000) mostrar()
    }
    window.addEventListener('scroll', alBajar, { passive: true })
    document.addEventListener('mouseout', alSalir)
    return () => {
      window.clearTimeout(porTiempo)
      window.removeEventListener('scroll', alBajar)
      document.removeEventListener('mouseout', alSalir)
    }
  }, [])

  // Al abrir: sonido, foco, cuenta regresiva, Esc y foco atrapado dentro del cuadro.
  useEffect(() => {
    if (!abierto) return
    if (leer(window.localStorage, KEY_SONIDO) !== 'off') playPop()
    const el = dialogo.current
    el?.querySelector<HTMLElement>('[data-foco]')?.focus()
    const id = window.setInterval(() => setLeft(launchIsActive() ? msLeft() : 0), 1000)
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return cerrar(true)
      if (e.key !== 'Tab' || !el) return
      const items = Array.from(el.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
      if (items.length === 0) return
      const primero = items[0]
      const ultimo = items[items.length - 1]
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
    }
    document.addEventListener('keydown', tecla)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearInterval(id)
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = overflow
    }
  }, [abierto, cerrar])

  if (!abierto) return null

  const { d, h, m } = partes(left)
  const fecha = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(launch.endsAt))
  const libres = slotsLeft()

  return (
    <div
      className="bn-overlay fixed inset-0 z-[100] grid place-items-center p-4"
      style={{ background: 'rgba(0,0,0,.72)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar(true) }}
    >
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bn-titulo"
        className="bn-card relative w-full max-w-[460px] overflow-hidden rounded-3xl"
        style={{ background: NEGRO, color: '#fff', boxShadow: '0 0 0 2px rgba(225,29,42,.7), 0 40px 90px -20px rgba(0,0,0,.8)' }}
      >
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="rounded-full px-3.5 py-1.5 text-sm font-semibold" style={{ border: `2px solid ${AMARILLO}`, color: "#fff", background: BOTON }}>
            {fmt(t.until, { date: fecha })}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={sonido ? t.mute : t.unmute}
              onClick={() => {
                const nuevo = !sonido
                setSonido(nuevo)
                escribir(window.localStorage, KEY_SONIDO, nuevo ? 'on' : 'off')
                if (nuevo) playPop()
              }}
              className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              {sonido ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              aria-label={t.close}
              onClick={() => cerrar(true)}
              className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6 pt-4">
          <p className="text-[56px] font-black leading-[0.95] tracking-[-0.03em]" aria-hidden="true">
            <span style={{ color: '#fff', textShadow: '1px 1px 0 #8b919a, 2px 2px 0 #8b919a, 3px 3px 0 #8b919a, 4px 4px 0 #8b919a' }}>Black</span>
            <br />
            <span style={{ color: AMARILLO, textShadow: '1px 1px 0 #7a0710, 2px 2px 0 #7a0710, 3px 3px 0 #7a0710, 4px 4px 0 #7a0710' }}>November</span>
          </p>
          <h2 id="bn-titulo" className="mt-4 text-xl font-semibold leading-snug tracking-tight">{t.title}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-white/75">{fmt(t.body, { slots: launch.slots })}</p>

          <ul className="mt-4 space-y-2 text-[15px]">
            {t.bullets.map((b) => (
              <li key={b} className="flex items-center gap-2.5">
                <span aria-hidden="true" className="font-bold" style={{ color: AMARILLO }}>✓</span>
                {b}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center gap-3">
            {[{ v: d, l: t.d }, { v: h, l: t.h }, { v: m, l: t.m }].map((u) => (
              <div key={u.l} className="w-[72px] rounded-xl bg-white/[0.07] py-2 text-center">
                <div className="text-2xl font-bold tabular-nums">{String(u.v).padStart(2, '0')}</div>
                <div className="text-[11px] text-white/60">{u.l}</div>
              </div>
            ))}
          </div>

          {launch.showSlots && (
            <div className="mt-4">
              <div className="flex gap-1.5" aria-hidden="true">
                {Array.from({ length: launch.slots }, (_, i) => (
                  <i key={i} className="block h-2.5 flex-1 rounded-full" style={{ background: i < libres ? AMARILLO : 'rgba(255,255,255,.18)' }} />
                ))}
              </div>
              <p className="mt-2 text-sm font-semibold">{fmt(t.slots, { left: libres, total: launch.slots })}</p>
            </div>
          )}

          <a
            href={ctaHref}
            data-foco
            onClick={() => cerrar(true)}
            className="mt-5 block rounded-xl py-3.5 text-center text-base font-bold"
            style={{ background: BOTON, color: '#fff' }}
          >
            {t.cta}
          </a>
          <button type="button" onClick={() => cerrar(true)} className="mt-3 block w-full text-center text-sm text-white/60 hover:text-white">
            {t.dismiss}
          </button>
        </div>
      </div>
    </div>
  )
}
