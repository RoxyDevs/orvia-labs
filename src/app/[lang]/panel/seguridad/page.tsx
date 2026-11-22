import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Atras from '@/components/Atras'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { destinoSeguro } from '@/lib/destino'
import Verificacion from './Verificacion'

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).auth.mfaTitle, robots: { index: false } }
}

export default function SeguridadPage({ params, searchParams }: { params: { lang: string }; searchParams: { volver?: string } }) {
  if (!isLocale(params.lang)) notFound()
  const t = getDictionary(params.lang).auth
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Atras label={t.backHome} fallback={localizedPath(params.lang, '/')} className="-ml-2 mb-4" />
      <div className="card p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t.mfaTitle}</h1>
        <p className="mt-2 text-sm text-mute">{t.mfaIntro}</p>
        <Verificacion lang={params.lang} t={t} volver={destinoSeguro(searchParams.volver)} />
      </div>
    </main>
  )
}
