/**
 * Oferta "Black November". Pasada la fecha, o agotados los cupos, el sitio la oculta solo.
 *
 * IMPORTANTE: `slotsTaken` se actualiza a mano cada vez que alguien contrata dentro de la oferta.
 * Mostrar cupos que no son reales rompe la confianza, así que si no lo vas a mantener al día,
 * poné `showSlots` en false y el sitio deja de mostrarlos.
 */
export const launch = {
  /** Último instante de la oferta, hora de Argentina (UTC-3). */
  endsAt: '2026-11-30T23:59:59-03:00',
  label: 'Black November',
  /** Cupos totales de la oferta. */
  slots: 10,
  /** Cupos ya asignados. Actualizar a mano. */
  slotsTaken: 0,
  showSlots: true,
  detail: 'Puesta en marcha sin costo y precio congelado por 12 meses para los primeros 10 clientes.',
} as const

export function slotsLeft(): number {
  return Math.max(0, launch.slots - launch.slotsTaken)
}

export function launchIsActive(now: Date = new Date()): boolean {
  return now.getTime() <= new Date(launch.endsAt).getTime() && slotsLeft() > 0
}

/** Milisegundos que faltan para que termine la oferta. */
export function msLeft(now: Date = new Date()): number {
  return Math.max(0, new Date(launch.endsAt).getTime() - now.getTime())
}
