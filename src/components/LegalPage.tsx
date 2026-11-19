import Link from 'next/link'
import Logo from '@/components/Logo'
import Atras from '@/components/Atras'
import Footer from '@/components/Footer'
import { localizedPath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

interface LegalPageProps {
  lang: Locale
  t: Dictionary
  title: string
  updated: string
  children: React.ReactNode
}

export default function LegalPage({ lang, t, title, updated, children }: LegalPageProps) {
  const home = localizedPath(lang, '/')
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Atras label={t.legal.back} fallback={home} className="-ml-2" />
            <Link href={home} aria-label={t.nav.home}>
              <Logo />
            </Link>
          </div>
          <Link href={home} className="text-sm text-mute hover:text-ink">
            {t.legal.back}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        {t.legal.notice && (
          <p role="note" className="mb-8 rounded-xl border border-line bg-panel/70 p-4 text-sm text-mute">
            {t.legal.notice}
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-mute">
          {t.legal.updated}: {updated}
        </p>
        <div lang="es" className="mt-10 space-y-8 text-[0.95rem] leading-7 text-mute [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
          {children}
        </div>
      </main>
      <Footer lang={lang} t={t.footer} tagline={t.meta.tagline} />
    </>
  )
}
