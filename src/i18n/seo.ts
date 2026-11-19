import type { Metadata } from 'next'
import { brand } from '@/config/brand'
import { localeInfo, localizedPath, locales, type Locale } from './config'

/** Canonical + hreflang de una página, para que los buscadores muestren cada idioma a quien corresponde. */
export function alternatesFor(lang: Locale, path = '/'): NonNullable<Metadata['alternates']> {
  const languages: Record<string, string> = {}
  for (const l of locales) languages[localeInfo[l].html] = `${brand.siteUrl}${localizedPath(l, path)}`
  languages['x-default'] = `${brand.siteUrl}${localizedPath('es', path)}`
  return { canonical: `${brand.siteUrl}${localizedPath(lang, path)}`, languages }
}
