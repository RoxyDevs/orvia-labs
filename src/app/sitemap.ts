import type { MetadataRoute } from 'next'
import { brand } from '@/config/brand'
import { localeInfo, localizedPath, locales } from '@/i18n/config'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return ['/', '/terminos', '/privacidad'].flatMap((path) =>
    locales.map((lang) => ({
      url: `${brand.siteUrl}${localizedPath(lang, path)}`,
      lastModified: now,
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [localeInfo[l].html, `${brand.siteUrl}${localizedPath(l, path)}`]),
        ),
      },
    })),
  )
}
