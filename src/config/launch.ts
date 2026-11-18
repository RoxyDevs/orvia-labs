/** Oferta de lanzamiento (Black Friday). Pasada la fecha, el sitio la oculta solo. */
export const launch = {
  /** Último instante de la oferta, hora de Argentina (UTC-3). */
  endsAt: '2026-11-30T23:59:59-03:00',
  /** Cupos de "fundadores" con implementación sin costo. */
  slots: 10,
  label: 'Oferta de lanzamiento',
  detail: 'Puesta en marcha sin costo para los primeros 10 clientes que contraten hasta el 30 de noviembre.',
} as const

export function launchIsActive(now: Date = new Date()): boolean {
  return now.getTime() <= new Date(launch.endsAt).getTime()
}

export function daysLeft(now: Date = new Date()): number {
  const ms = new Date(launch.endsAt).getTime() - now.getTime()
  return Math.max(0, Math.ceil(ms / 86_400_000))
}
