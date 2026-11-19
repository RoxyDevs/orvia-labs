/**
 * Catálogo numérico de Orvia: precios, ciclos y disponibilidad.
 * Los textos (nombres, descripciones, beneficios) viven en src/i18n/dictionaries y se unen por `id`.
 * Precios en USD para todos los países. El cobro se hace con el medio de pago disponible
 * en cada uno y los precios se pueden actualizar con 30 días de aviso.
 * El anual equivale a 10 meses (dos gratis).
 * Fuente de los números: docs/PRECIOS_Y_MERCADO.md
 */
import type { Dictionary } from '@/i18n/dictionaries/es'

export type Cycle = 'mensual' | 'anual'

export const ANNUAL_MONTHS_CHARGED = 10

/** Prueba gratis de cada plan. Se configura también en el plan de Mercado Pago / PayPal. */
export const trial = { days: 3 }

export type PlanId = keyof Dictionary['services']['plans']

export interface Plan {
  id: PlanId
  monthlyUsd: number
  /** Precio de lista si el actual es de fundadores. */
  listMonthlyUsd?: number
  featured?: boolean
}

export const annualUsd = (monthly: number) => monthly * ANNUAL_MONTHS_CHARGED

export const plans: Plan[] = [
  { id: 'whatsapp-base', monthlyUsd: 29 },
  { id: 'whatsapp-completo', monthlyUsd: 59, featured: true },
  { id: 'contenido', monthlyUsd: 49 },
  { id: 'automatizacion', monthlyUsd: 79 },
  { id: 'pack-pyme', monthlyUsd: 149, listMonthlyUsd: 179 },
]

export interface Module {
  monthlyUsd: number
  available: boolean
}

/** Módulos que se suman al Asistente de WhatsApp. El orden coincide con `services.modules` de cada idioma. */
export const modules: Module[] = [
  { monthlyUsd: 12, available: true },
  { monthlyUsd: 15, available: true },
  { monthlyUsd: 10, available: true },
  { monthlyUsd: 15, available: false },
  { monthlyUsd: 10, available: false },
  { monthlyUsd: 10, available: false },
]

export const custom = {
  diagnosisUsd: 200,
  fromUsd: 1500,
}
