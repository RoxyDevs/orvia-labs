export const ESTADOS_UGC = ['contactada', 'respondio', 'brief', 'en_curso', 'entregado', 'cobrado', 'descartada'] as const
export type EstadoUgc = (typeof ESTADOS_UGC)[number]
export const MONEDAS_UGC = ['USD', 'ARS', 'EUR', 'BRL'] as const

/** Estados donde todavía hay plata por cobrar o por ganar. */
export const ESTADOS_ABIERTOS: readonly string[] = ['contactada', 'respondio', 'brief', 'en_curso', 'entregado']

/** Suma n días hábiles (lunes a viernes) a una fecha AAAA-MM-DD. No considera feriados. */
export function sumarDiasHabiles(fecha: string, n: number): string {
  const d = new Date(`${fecha}T12:00:00Z`)
  let faltan = n
  while (faltan > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    const dia = d.getUTCDay()
    if (dia !== 0 && dia !== 6) faltan--
  }
  return d.toISOString().slice(0, 10)
}

export interface ProyectoUgc {
  id: string
  marca: string
  estado: EstadoUgc
  contacto_en: string
  seguimiento_hecho: boolean
  monto: number | null
  moneda: string
  nota: string
}

/** Seguimiento único a los 5 días hábiles del contacto, solo mientras la marca no respondió. */
export const fechaDeSeguimiento = (p: Pick<ProyectoUgc, 'estado' | 'contacto_en' | 'seguimiento_hecho'>): string | null =>
  p.estado === 'contactada' && !p.seguimiento_hecho ? sumarDiasHabiles(p.contacto_en, 5) : null

/** Totales por moneda: nunca se mezclan monedas. */
export function totalesPorMoneda(proyectos: ProyectoUgc[]) {
  const abierto = new Map<string, number>()
  const cobrado = new Map<string, number>()
  for (const p of proyectos) {
    if (p.monto == null) continue
    const mapa = p.estado === 'cobrado' ? cobrado : ESTADOS_ABIERTOS.includes(p.estado) ? abierto : null
    if (mapa) mapa.set(p.moneda, (mapa.get(p.moneda) ?? 0) + Number(p.monto))
  }
  return { abierto, cobrado }
}
