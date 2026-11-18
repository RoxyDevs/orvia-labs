import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { brand } from '@/config/brand'
import FondoAnimado from '@/components/FondoAnimado'
import './globals.css'

const sans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-sans',
  display: 'swap',
})

const title = `${brand.name} · ${brand.tagline}`

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: { default: title, template: `%s · ${brand.name}` },
  description: brand.description,
  applicationName: brand.descriptor,
  openGraph: {
    type: 'website',
    locale: 'es_LA',
    siteName: brand.descriptor,
    title,
    description: brand.description,
  },
  twitter: { card: 'summary_large_image', title, description: brand.description },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#070a12',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-419" className={sans.variable}>
      <body>
        <FondoAnimado />
        {children}
      </body>
    </html>
  )
}
