/**
 * Único lugar donde vive la identidad de Orvia.
 * Para cambiar nombre, contacto o redes, se edita acá (o en las variables de entorno).
 */
export const brand = {
  name: 'Orvia',
  descriptor: 'Orvia Labs',
  product: 'Equipo Orvia',
  tagline: 'Tu equipo de IA para atender, publicar y automatizar.',
  description:
    'Orvia pone agentes de IA a trabajar en tu WhatsApp, tus redes y tus procesos. Sin contratar a nadie, con precio en dólares y supervisión humana.',
  founder: {
    name: 'Roxana Rolón',
    fullName: 'Roxana Alejandra Rolón',
    role: 'Fundadora y CEO',
  },
  location: 'Rosario, Santa Fe, Argentina',
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000'),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  /** Número de WhatsApp con código de país y sin símbolos. Ej: 5493415551234 */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '5491162412116',
  social: {
    tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL ?? '',
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '',
    linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL ?? '',
  },
  /**
   * Razón social y CUIT. Quedan en null hasta que exista una inscripción real:
   * mientras sean null, no se muestran ni se usan "S.R.L.", "S.A." ni similares.
   */
  legalName: null as string | null,
  cuit: null as string | null,
} as const

/** Enlace de contacto: WhatsApp si está configurado, si no email, si no el formulario de la página. */
export function contactHref(message?: string): string {
  const text = encodeURIComponent(message ?? 'Hola, quiero saber más sobre Orvia.')
  if (brand.whatsapp) return `https://wa.me/${brand.whatsapp}?text=${text}`
  if (brand.contactEmail) {
    return `mailto:${brand.contactEmail}?subject=${encodeURIComponent('Consulta sobre Orvia')}&body=${text}`
  }
  return '#contacto'
}
