import type { Metadata } from 'next'
import { ChevronDown, Trash2 } from 'lucide-react'
import { cargarContexto } from '@/lib/panel/contexto'
import { agregarConocimiento, borrarConocimiento } from '../../acciones'
import { fmt, isLocale, localeInfo } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'
const MAX_DOCS = 50

const MENSAJES = { guardado: 'saved', borrado: 'deleted', limite: 'limit' } as const

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.knowledge }
}

export default async function ConocimientoPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ msg?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang, t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null

  const { data: docs } = await supabase
    .from('conocimiento')
    .select('id, titulo, contenido, creado_en')
    .eq('cuenta_id', cuenta.id)
    .order('creado_en', { ascending: false })
    .limit(MAX_DOCS)

  const k = t.kb
  const msg = searchParams.msg
  const textoMsg = msg === 'error' ? t.msg.error : msg && msg in MENSAJES ? k[MENSAJES[msg as keyof typeof MENSAJES]] : null
  const total = docs?.length ?? 0

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{k.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-mute">{k.intro}</p>
      </header>

      {textoMsg && <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{textoMsg}</p>}

      {puedeDecidir && (
        <details className="card group" open={total === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
            <span className="text-lg font-semibold">{k.addTitle}</span>
            <ChevronDown size={18} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <form action={agregarConocimiento} className="space-y-4 border-t border-line p-5 sm:p-6">
            <input type="hidden" name="lang" value={lang} />
            <div>
              <label htmlFor="k-titulo" className="mb-1.5 block text-sm text-mute">{k.titleLabel}</label>
              <input
                id="k-titulo" name="titulo" required minLength={2} maxLength={150}
                className="w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
              />
            </div>
            <div>
              <label htmlFor="k-contenido" className="mb-1.5 block text-sm text-mute">{k.contentLabel}</label>
              <textarea
                id="k-contenido" name="contenido" required minLength={10} maxLength={20000} rows={8}
                className="w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
              />
            </div>
            <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">{k.save}</button>
          </form>
        </details>
      )}

      <section className="card p-5 sm:p-6" aria-label={k.title}>
        <p className="text-xs text-mute">{fmt(k.count, { n: total })}</p>
        {total > 0 ? (
          <div className="mt-3 space-y-2">
            {docs!.map((d) => (
              <details key={d.id} className="group rounded-xl border border-line">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{d.titulo}</span>
                  <time className="hidden shrink-0 text-xs text-mute sm:block" dateTime={d.creado_en}>
                    {new Date(d.creado_en).toLocaleDateString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' })}
                  </time>
                  <ChevronDown size={16} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="border-t border-line px-4 py-3">
                  <p className="whitespace-pre-wrap text-sm text-mute">{d.contenido}</p>
                  {puedeDecidir && (
                    <form action={borrarConocimiento} className="mt-3">
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="id" value={d.id} />
                      <button className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs text-mute hover:bg-raised hover:text-ink">
                        <Trash2 size={13} aria-hidden="true" /> {k.delete}
                      </button>
                    </form>
                  )}
                </div>
              </details>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-line p-5 text-center text-sm text-mute">{k.empty}</p>
        )}
      </section>
    </div>
  )
}
