'use client'

import { useEffect, useState } from 'react'
import { launch, launchIsActive, msLeft, slotsLeft } from '@/config/launch'
import { fmt } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

const pad = (n: number) => String(n).padStart(2, '0')

function formatLeft(ms: number) {
  const total = Math.floor(ms / 1000)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`
}

/** Franja superior de la oferta con cuenta regresiva. Se calcula después de montar para evitar diferencias servidor/cliente. */
export default function LaunchBanner({ t }: { t: Dictionary['banner'] }) {
  const [left, setLeft] = useState<number | null>(null)

  useEffect(() => {
    const tick = () => setLeft(launchIsActive() ? msLeft() : null)
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  if (left === null) return null

  return (
    <div className="px-4 py-2 text-center text-sm font-medium"
      style={{ background: '#FFD60A', color: '#0A0A0A' }}>
      <span className="font-semibold">{t.label}.</span> {fmt(t.detail, { slots: launch.slots })}{' '}
      {launch.showSlots && (
        <span className="font-semibold">{fmt(t.slotsLeft, { left: slotsLeft(), total: launch.slots })}</span>
      )}{' '}
      <span className="whitespace-nowrap font-semibold tabular-nums">
        {fmt(t.endsIn, { time: formatLeft(left) })}
      </span>
    </div>
  )
}
