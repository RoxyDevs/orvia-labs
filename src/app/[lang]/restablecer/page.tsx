import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import { authConfigurada } from '@/lib/supabase/config'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import FormularioRestablecer from './FormularioRestablecer'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).auth.resetTitle, robots: { index: false } }
}

export default async function RestablecerPage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const t = getDictionary(lang).auth
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Link href={localizedPath(lang, '/')} aria-label={t.backHome}><Logo /></Link>
      <div className="card mt-8 p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t.resetTitle}</h1>
        <p className="mt-2 text-sm text-mute">{t.resetIntro}</p>
        {authConfigurada ? (
          <FormularioRestablecer lang={lang} t={t} />
        ) : (
          <p className="mt-6 rounded-xl border border-line p-4 text-sm text-mute">{t.notConfigured}</p>
        )}
      </div>
    </main>
  )
}
