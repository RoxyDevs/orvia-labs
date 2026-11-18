'use client'

import { useEffect, useState } from 'react'
import { daysLeft, launch, launchIsActive } from '@/config/launch'

/** Franja superior de la oferta. Se calcula después de montar para evitar diferencias servidor/cliente. */
export default function LaunchBanner() {
  const [days, setDays] = useState<number | null>(null)

  useEffect(() => {
    setDays(launchIsActive() ? daysLeft() : null)
  }, [])

  if (days === null) return null

  const when = days <= 1 ? 'Último día' : `Quedan ${days} días`

  return (
    <div className="bg-aurora px-4 py-2 text-center text-sm font-medium text-night">
      <span className="font-semibold">{launch.label}.</span> {launch.detail}{' '}
      <span className="font-semibold">{when}.</span>
    </div>
  )
}
