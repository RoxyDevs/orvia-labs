import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Atras from '@/components/Atras'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { destinoSeguro } from '@/lib/destino'
import { textosSeguridad } from '@/i18n/seguridad'
import Verificacion from './Verificacion'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).auth.mfaTitle, robots: { index: false } }
}

export default async function SeguridadPage(
  props: { params: Promise<{ lang: string }>; searchParams: Promise<{ volver?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const t = getDictionary(params.lang).auth
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Atras label={t.backHome} fallback={localizedPath(params.lang, '/')} className="-ml-2 mb-4" />
      <div className="card p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t.mfaTitle}</h1>
        <p className="mt-2 text-sm text-mute">{t.mfaIntro}</p>
        <Verificacion lang={params.lang} t={t} s={textosSeguridad(params.lang)} volver={destinoSeguro(searchParams.volver)} />
      </div>
    </main>
  )
}
