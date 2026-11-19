/**
 * Idiomas del sitio. El español es el idioma base y vive en la raíz ("/"); el resto, con prefijo ("/en").
 * Para sumar un idioma: agregar el código acá y crear su archivo en dictionaries/.
 */
export const locales = ['es', 'en', 'pt', 'de', 'sv', 'no', 'is', 'fr', 'it', 'nl', 'da'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'es'

export const localeInfo: Record<Locale, { name: string; html: string; og: string; intl: string }> = {
  es: { name: 'Español', html: 'es-419', og: 'es_LA', intl: 'es-AR' },
  en: { name: 'English', html: 'en', og: 'en_US', intl: 'en-US' },
  pt: { name: 'Português', html: 'pt-BR', og: 'pt_BR', intl: 'pt-BR' },
  de: { name: 'Deutsch', html: 'de', og: 'de_DE', intl: 'de-DE' },
  sv: { name: 'Svenska', html: 'sv', og: 'sv_SE', intl: 'sv-SE' },
  no: { name: 'Norsk', html: 'nb', og: 'nb_NO', intl: 'nb-NO' },
  is: { name: 'Íslenska', html: 'is', og: 'is_IS', intl: 'is-IS' },
  fr: { name: 'Français', html: 'fr', og: 'fr_FR', intl: 'fr-FR' },
  it: { name: 'Italiano', html: 'it', og: 'it_IT', intl: 'it-IT' },
  nl: { name: 'Nederlands', html: 'nl', og: 'nl_NL', intl: 'nl-NL' },
  da: { name: 'Dansk', html: 'da', og: 'da_DK', intl: 'da-DK' },
}

export const isLocale = (v: string | undefined | null): v is Locale => !!v && (locales as readonly string[]).includes(v)

/** Ruta con prefijo de idioma. El español no lleva prefijo. */
export function localizedPath(lang: Locale, path = '/'): string {
  if (lang === defaultLocale) return path
  return path === '/' ? `/${lang}` : `/${lang}${path}`
}

/** Mercado Pago solo opera en Latinoamérica: fuera de es/pt se ofrece PayPal o una consulta. */
export const showsMercadoPago = (lang: Locale) => lang === 'es' || lang === 'pt'
/** El valor aproximado en pesos argentinos solo tiene sentido en español. */
export const showsArs = (lang: Locale) => lang === 'es'

/** Reemplaza {nombre} por su valor. */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
}
