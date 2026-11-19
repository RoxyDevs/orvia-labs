import { localeInfo, type Locale } from '@/i18n/config'

const ars = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

export const formatNumber = (value: number, lang: Locale, maxFractionDigits = 0) =>
  new Intl.NumberFormat(localeInfo[lang].intl, { maximumFractionDigits: maxFractionDigits }).format(value)

export const formatUsd = (value: number, lang: Locale) => `USD ${formatNumber(value, lang)}`

/** Valor de referencia del dólar en pesos. Si no está configurado, no se muestran pesos. */
const USD_ARS = Number(process.env.NEXT_PUBLIC_USD_ARS ?? '')

export function formatArsApprox(valueUsd: number): string | null {
  if (!Number.isFinite(USD_ARS) || USD_ARS <= 0) return null
  const rounded = Math.round((valueUsd * USD_ARS) / 1000) * 1000
  return ars.format(rounded)
}
