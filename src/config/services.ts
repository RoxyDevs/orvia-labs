/**
 * Catálogo de servicios y precios de Orvia.
 * Precios en USD para toda Latinoamérica. El cobro se hace con el medio de pago disponible
 * en cada país y los precios se pueden actualizar con 30 días de aviso.
 * El anual equivale a 10 meses (dos gratis).
 * Fuente de los números: docs/PRECIOS_Y_MERCADO.md
 */

export type Cycle = 'mensual' | 'anual'

export const ANNUAL_MONTHS_CHARGED = 10

/** Prueba gratis de cada plan. Se configura también en el plan de Mercado Pago / PayPal. */
export const trial = { days: 3 }

export interface Plan {
  id: string
  name: string
  tagline: string
  monthlyUsd: number
  /** Precio de lista si el actual es de fundadores. */
  listMonthlyUsd?: number
  badge?: string
  highlights: string[]
  note?: string
  featured?: boolean
}

export const annualUsd = (monthly: number) => monthly * ANNUAL_MONTHS_CHARGED

export const plans: Plan[] = [
  {
    id: 'whatsapp-base',
    name: 'Asistente de WhatsApp',
    tagline: 'Atiende a tus clientes por WhatsApp las 24 horas.',
    monthlyUsd: 29,
    highlights: [
      '200 conversaciones al mes incluidas',
      'Responde preguntas frecuentes con la información de tu negocio',
      'Toma los datos de cada consulta',
      'Te pasa la conversación cuando hace falta una persona',
    ],
    note: 'Conversaciones extra: USD 12 cada 100. La tarifa de WhatsApp (Meta) se paga directo a Meta, sin recargo nuestro.',
  },
  {
    id: 'whatsapp-completo',
    name: 'Asistente Completo',
    tagline: 'El asistente más agenda, seguimiento y catálogo.',
    monthlyUsd: 59,
    badge: 'Mejor valor',
    featured: true,
    highlights: [
      'Todo lo del Asistente de WhatsApp',
      'Agenda de turnos',
      'Seguimiento de consultas',
      'Catálogo y precios con tu información',
    ],
    note: 'Contratado por separado, estos módulos suman USD 66 por mes.',
  },
  {
    id: 'contenido',
    name: 'Contenido con IA',
    tagline: 'Tu planificador y redactor de redes.',
    monthlyUsd: 49,
    highlights: [
      'Calendario mensual de publicaciones',
      'Textos y guiones para tus redes',
      'Ideas de campañas y fechas clave',
      'Vos aprobás todo antes de publicar',
    ],
    note: 'No incluye diseño gráfico ni publicación.',
  },
  {
    id: 'automatizacion',
    name: 'Automatización de procesos',
    tagline: 'Que las tareas repetidas se hagan solas.',
    monthlyUsd: 79,
    highlights: [
      'Hasta 3 flujos automáticos',
      'Hasta 2.500 ejecuciones por mes',
      'Emails, formularios y planillas conectados',
      'Reporte de lo que se automatizó',
    ],
    note: 'Más flujos o integraciones a medida: consultanos.',
  },
  {
    id: 'pack-pyme',
    name: 'Pack Pyme',
    tagline: 'Atención, contenido y automatización en un solo abono.',
    monthlyUsd: 149,
    listMonthlyUsd: 179,
    badge: 'Precio fundadores',
    highlights: [
      'Asistente Completo de WhatsApp',
      'Contenido con IA',
      'Automatización de procesos',
      'Resumen semanal de consultas y resultados',
    ],
    note: 'USD 149 para los 10 primeros clientes, congelado 12 meses en el plan anual. Después, USD 179.',
  },
]

export interface Module {
  name: string
  monthlyUsd: number
  available: boolean
}

/** Módulos que se suman al Asistente de WhatsApp. */
export const modules: Module[] = [
  { name: 'Agenda de turnos', monthlyUsd: 12, available: true },
  { name: 'Seguimiento de consultas', monthlyUsd: 15, available: true },
  { name: 'Catálogo y precios', monthlyUsd: 10, available: true },
  { name: 'Cobros con Mercado Pago en el chat', monthlyUsd: 15, available: false },
  { name: 'Recordatorios de turnos', monthlyUsd: 10, available: false },
  { name: 'Respuestas a reseñas de Google', monthlyUsd: 10, available: false },
]

export const custom = {
  name: 'A medida',
  tagline: 'Agentes e integraciones específicas para tu negocio.',
  diagnosisUsd: 200,
  fromUsd: 1500,
  detail: 'Diagnóstico de USD 200, que se descuenta del proyecto, e implementación desde USD 1.500.',
}
