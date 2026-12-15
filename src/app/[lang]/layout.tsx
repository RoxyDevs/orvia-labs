import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { notFound } from 'next/navigation'
import { brand } from '@/config/brand'
import { isLocale, localeInfo, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import FondoAnimado from '@/components/FondoAnimado'
import '../globals.css'

const sans = localFont({
  src: '../fonts/GeistVF.woff',
  variable: '--font-sans',
  display: 'swap',
})

export const viewport: Viewport = {
  themeColor: '#070a12',
  width: 'device-width',
  initialScale: 1,
}

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  const t = getDictionary(params.lang)
  const title = `${brand.name} · ${t.meta.tagline}`
  return {
    metadataBase: new URL(brand.siteUrl),
    title: { default: title, template: `%s · ${brand.name}` },
    description: t.meta.description,
    applicationName: brand.descriptor,
    openGraph: {
      type: 'website',
      locale: localeInfo[params.lang].og,
      siteName: brand.descriptor,
      title,
      description: t.meta.description,
    },
    twitter: { card: 'summary_large_image', title, description: t.meta.description },
    robots: { index: true, follow: true },
  }
}

export default async function RootLayout(
  props: {
    children: React.ReactNode
    params: Promise<{ lang: string }>
  }
) {
  const params = await props.params;

  const {
    children
  } = props;

  if (!isLocale(params.lang)) notFound()
  return (
    <html lang={localeInfo[params.lang].html} className={sans.variable}>
      <body>
        <FondoAnimado />
        {children}
      </body>
    </html>
  )
}
