import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import { usuarioDeToken } from '@/lib/email/baja'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { confirmarBaja } from './acciones'

export const dynamic = 'force-dynamic'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.news.unsubTitle, robots: { index: false, follow: false } }
}

/**
 * Se abre desde el enlace del correo. Entrar acá NO da de baja (algunos programas de correo abren los enlaces solos):
 * hace falta apretar el botón. Las bajas de un clic que mandan los propios programas de correo van por /api/novedades/baja.
 */
export default async function BajaNovedadesPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ t?: string; estado?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const n = getDictionary(lang).panel.news
  const valido = Boolean(usuarioDeToken(searchParams.t))
  const listo = searchParams.estado === 'listo'
  const invalido = searchParams.estado === 'invalido' || (!listo && !valido)

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
      <div className="card mt-8 p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{n.unsubTitle}</h1>
        {listo ? (
          <p role="status" className="mt-4 text-sm">{n.unsubDone}</p>
        ) : invalido ? (
          <p role="alert" className="mt-4 text-sm text-mute">{n.unsubInvalid}</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-mute">{n.unsubText}</p>
            <form action={confirmarBaja} className="mt-6">
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="t" value={searchParams.t} />
              <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">{n.unsubButton}</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
