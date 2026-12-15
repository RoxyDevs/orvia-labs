import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import Atras from '@/components/Atras'
import { authConfigurada } from '@/lib/supabase/config'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { destinoSeguro } from '@/lib/destino'
import FormularioIngreso from './FormularioIngreso'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).auth.signIn, robots: { index: false } }
}

export default async function IngresarPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ modo?: string; motivo?: string; volver?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const t = getDictionary(lang)
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="flex items-center gap-2">
        <Atras label={t.auth.backHome} fallback={localizedPath(lang, '/')} className="-ml-2" />
        <Link href={localizedPath(lang, '/')} aria-label={t.auth.backHome}>
          <Logo />
        </Link>
      </div>
      <div className="card mt-8 p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t.auth.title}</h1>
        <p className="mt-2 text-sm text-mute">{t.auth.intro}</p>
        {authConfigurada ? (
          <FormularioIngreso
            lang={lang}
            t={t.auth}
            modoInicial={searchParams.modo === 'crear' ? 'crear' : 'ingresar'}
            sesionCerrada={searchParams.motivo === 'sesion'}
            volver={destinoSeguro(searchParams.volver)}
          />
        ) : (
          <p className="mt-6 rounded-xl border border-line p-4 text-sm text-mute">{t.auth.notConfigured}</p>
        )}
      </div>
    </main>
  )
}
