import type { Metadata } from 'next'
import Link from 'next/link'
import { cargarContexto } from '@/lib/panel/contexto'
import { isLocale, localeInfo, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'
const POR_PAGINA = 25

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.history.title, robots: { index: false, follow: false } }
}

export default async function HistorialPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ p?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang, t, supabase, cuenta } = await cargarContexto(params.lang)
  if (!cuenta) return null

  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(searchParams.p ?? '1', 10) || 1))
  const desde = (pagina - 1) * POR_PAGINA

  const { data: filas, count } = await supabase
    .from('registro')
    .select('id, accion, creado_en', { count: 'exact' })
    .eq('cuenta_id', cuenta.id)
    .order('creado_en', { ascending: false })
    .range(desde, desde + POR_PAGINA - 1)
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA))
  const base = localizedPath(lang, '/panel/historial')

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t.history.title}</h1>
      </header>
      <section className="card p-5 sm:p-6" aria-label={t.history.title}>
        {filas && filas.length > 0 ? (
          <ul className="divide-y divide-line text-sm">
            {filas.map((r) => (
              <li key={r.id} className="flex justify-between gap-4 py-2.5">
                <span>{(t.actions as Record<string, string>)[r.accion] ?? r.accion.replaceAll('_', ' ')}</span>
                <time className="shrink-0 text-mute" dateTime={r.creado_en}>
                  {new Date(r.creado_en).toLocaleString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">{t.history.empty}</p>
        )}

        {totalPaginas > 1 && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label={t.history.title}>
            {pagina > 1 ? (
              <Link href={`${base}?p=${pagina - 1}`} className="rounded-full border border-line px-4 py-2 hover:bg-raised">{t.history.prev}</Link>
            ) : <span />}
            <span className="text-mute">{pagina} / {totalPaginas}</span>
            {pagina < totalPaginas ? (
              <Link href={`${base}?p=${pagina + 1}`} className="rounded-full border border-line px-4 py-2 hover:bg-raised">{t.history.next}</Link>
            ) : <span />}
          </nav>
        )}
      </section>
    </div>
  )
}
