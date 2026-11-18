import type { MetadataRoute } from 'next'
import { brand } from '@/config/brand'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return ['', '/terminos', '/privacidad'].map((path) => ({
    url: `${brand.siteUrl}${path}`,
    lastModified: now,
  }))
}
