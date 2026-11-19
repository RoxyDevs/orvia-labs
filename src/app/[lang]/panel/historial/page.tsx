import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { isLocale, localeInfo, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'
const POR_PAGINA = 25

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.history.title, robots: { index: false, follow: false } }
}

export default async function HistorialPage({
  params,
  searchParams,
}: {
  params: { lang: string }
  searchParams: { p?: string }
}) {
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const t = getDictionary(lang)
  const login = localizedPath(lang, '/ingresar')
  if (!authConfigurada) redirect(login)
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(login)

  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(searchParams.p ?? '1', 10) || 1))
  const desde = (pagina - 1) * POR_PAGINA

  // La RLS devuelve solo el registro de las cuentas de esta persona.
  const { data: miembros } = await supabase.from('miembros').select('cuentas(id)').limit(1)
  const cuentaId = (miembros?.[0]?.cuentas as unknown as { id: string } | null)?.id
  const { data: filas, count } = cuentaId
    ? await supabase
        .from('registro')
        .select('id, accion, creado_en', { count: 'exact' })
        .eq('cuenta_id', cuentaId)
        .order('creado_en', { ascending: false })
        .range(desde, desde + POR_PAGINA - 1)
    : { data: null, count: 0 }
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA))
  const base = localizedPath(lang, '/panel/historial')

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="flex items-center justify-between">
        <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
        <Link href={localizedPath(lang, '/panel')} className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">
          {t.panel.history.back}
        </Link>
      </header>

      <section className="card mt-10 p-6" aria-labelledby="t-hist">
        <h1 id="t-hist" className="text-2xl font-semibold tracking-tight">{t.panel.history.title}</h1>
        {filas && filas.length > 0 ? (
          <ul className="mt-5 divide-y divide-line text-sm">
            {filas.map((r) => (
              <li key={r.id} className="flex justify-between gap-4 py-2.5">
                <span>{(t.panel.actions as Record<string, string>)[r.accion] ?? r.accion.replaceAll('_', ' ')}</span>
                <time className="shrink-0 text-mute" dateTime={r.creado_en}>
                  {new Date(r.creado_en).toLocaleString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-mute">{t.panel.history.empty}</p>
        )}

        {totalPaginas > 1 && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label={t.panel.history.title}>
            {pagina > 1 ? (
              <Link href={`${base}?p=${pagina - 1}`} className="rounded-full border border-line px-4 py-2 hover:bg-raised">{t.panel.history.prev}</Link>
            ) : <span />}
            <span className="text-mute">{pagina} / {totalPaginas}</span>
            {pagina < totalPaginas ? (
              <Link href={`${base}?p=${pagina + 1}`} className="rounded-full border border-line px-4 py-2 hover:bg-raised">{t.panel.history.next}</Link>
            ) : <span />}
          </nav>
        )}
      </section>
    </main>
  )
}
