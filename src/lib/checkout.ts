import { contactHref } from '@/config/brand'
import { showsMercadoPago, type Locale } from '@/i18n/config'
import type { Cycle } from '@/config/services'

/**
 * Enlaces de suscripción por plan y ciclo.
 *
 * Next.js solo reemplaza variables NEXT_PUBLIC_* cuando se escriben completas y literales,
 * por eso cada una está nombrada una por una y no se arma el nombre dinámicamente.
 * Si un plan no tiene enlace cargado, el botón lleva a una consulta por WhatsApp o email,
 * así el sitio funciona antes de crear los planes en Mercado Pago.
 */
const MERCADO_PAGO: Record<string, string | undefined> = {
  'whatsapp-base:mensual': process.env.NEXT_PUBLIC_MP_WHATSAPP_BASE_MENSUAL,
  'whatsapp-base:anual': process.env.NEXT_PUBLIC_MP_WHATSAPP_BASE_ANUAL,
  'whatsapp-completo:mensual': process.env.NEXT_PUBLIC_MP_WHATSAPP_COMPLETO_MENSUAL,
  'whatsapp-completo:anual': process.env.NEXT_PUBLIC_MP_WHATSAPP_COMPLETO_ANUAL,
  'contenido:mensual': process.env.NEXT_PUBLIC_MP_CONTENIDO_MENSUAL,
  'contenido:anual': process.env.NEXT_PUBLIC_MP_CONTENIDO_ANUAL,
  'automatizacion:mensual': process.env.NEXT_PUBLIC_MP_AUTOMATIZACION_MENSUAL,
  'automatizacion:anual': process.env.NEXT_PUBLIC_MP_AUTOMATIZACION_ANUAL,
  'pack-pyme:mensual': process.env.NEXT_PUBLIC_MP_PACK_PYME_MENSUAL,
  'pack-pyme:anual': process.env.NEXT_PUBLIC_MP_PACK_PYME_ANUAL,
}

const PAYPAL: Record<string, string | undefined> = {
  'whatsapp-base:mensual': process.env.NEXT_PUBLIC_PAYPAL_WHATSAPP_BASE_MENSUAL,
  'whatsapp-base:anual': process.env.NEXT_PUBLIC_PAYPAL_WHATSAPP_BASE_ANUAL,
  'whatsapp-completo:mensual': process.env.NEXT_PUBLIC_PAYPAL_WHATSAPP_COMPLETO_MENSUAL,
  'whatsapp-completo:anual': process.env.NEXT_PUBLIC_PAYPAL_WHATSAPP_COMPLETO_ANUAL,
  'contenido:mensual': process.env.NEXT_PUBLIC_PAYPAL_CONTENIDO_MENSUAL,
  'contenido:anual': process.env.NEXT_PUBLIC_PAYPAL_CONTENIDO_ANUAL,
  'automatizacion:mensual': process.env.NEXT_PUBLIC_PAYPAL_AUTOMATIZACION_MENSUAL,
  'automatizacion:anual': process.env.NEXT_PUBLIC_PAYPAL_AUTOMATIZACION_ANUAL,
  'pack-pyme:mensual': process.env.NEXT_PUBLIC_PAYPAL_PACK_PYME_MENSUAL,
  'pack-pyme:anual': process.env.NEXT_PUBLIC_PAYPAL_PACK_PYME_ANUAL,
}

const PAYPAL_ENABLED = process.env.NEXT_PUBLIC_PAYPAL_ENABLED === 'true'

export interface CheckoutLinks {
  mercadoPago: string | null
  paypal: string | null
  /** Consulta directa, siempre disponible. */
  consult: string
}

/** Mercado Pago solo se ofrece en español y portugués (Latinoamérica); PayPal, si está habilitado, en todos. */
export function checkoutLinks(planId: string, cycle: Cycle, lang: Locale, consultMessage: string): CheckoutLinks {
  const key = `${planId}:${cycle}`
  return {
    mercadoPago: showsMercadoPago(lang) ? MERCADO_PAGO[key] || null : null,
    paypal: PAYPAL_ENABLED ? PAYPAL[key] || null : null,
    consult: contactHref(consultMessage),
  }
}
