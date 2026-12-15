import type { Metadata } from 'next'
import { ChevronDown, Plus, Sparkles, Trash2 } from 'lucide-react'
import { cargarContexto } from '@/lib/panel/contexto'
import { analizarRedes, borrarResultado, guardarRed, guardarResultado, quitarRed } from '../../acciones'
import { CAMPOS_PUB, interaccionDePub, MAX_CUENTAS_POR_RED, REDES, tasaInteraccion, type RedCargada, type ResultadoPub } from '@/lib/redes'
import type { Analisis } from '@/lib/agentes/analisis'
import { fmt, isLocale, localeInfo } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'

const MENSAJES = { guardada: 'saved', quitada: 'removed', analizado: 'analyzed', sindatos: 'noData' } as const
const MENSAJES_PUB = { resultadoGuardado: 'saved', resultadoBorrado: 'deleted', resultadosLimite: 'limit' } as const
const campo = 'w-full rounded-xl border border-line bg-night/60 px-4 py-2.5 text-sm outline-none focus:border-aurora-teal'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.networks }
}

export default async function RedesPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ msg?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang, t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null
  const n = t.networks
  const num = new Intl.NumberFormat(localeInfo[lang].intl)

  const [{ data: filas }, { data: historial }, { data: informes }, { data: pubs }] = await Promise.all([
    supabase.from('redes_sociales')
      .select('red, puesto, usuario, enlace, seguidores, alcance, interacciones, publicaciones, actualizado_en')
      .eq('cuenta_id', cuenta.id),
    supabase.from('redes_historial')
      .select('red, puesto, dia, seguidores')
      .eq('cuenta_id', cuenta.id)
      .order('dia', { ascending: false })
      .limit(200),
    supabase.from('analisis_redes').select('resultado, creado_en').eq('cuenta_id', cuenta.id).order('creado_en', { ascending: false }).limit(1),
    supabase.from('resultados_publicaciones').select(`id, ${CAMPOS_PUB}`).eq('cuenta_id', cuenta.id).order('fecha', { ascending: false }).order('creado_en', { ascending: false }).limit(15),
  ])
  const porRed = new Map<string, RedCargada[]>()
  for (const f of (filas ?? []) as RedCargada[]) porRed.set(f.red, [...(porRed.get(f.red) ?? []), f].sort((x, y) => x.puesto - y.puesto))
  const totalDe = (red: string, campo: 'seguidores' | 'alcance' | 'interacciones') =>
    (porRed.get(red) ?? []).reduce((acc, c) => acc + (c[campo] ?? 0), 0)

  // Cambio de seguidores entre las dos últimas cargas de cada cuenta, sumado por red.
  const cambio = new Map<string, number>()
  const vistos = new Map<string, number | null>()
  const yaCalculado = new Set<string>()
  for (const h of historial ?? []) {
    const clave = `${h.red}:${h.puesto}`
    if (!vistos.has(clave)) vistos.set(clave, h.seguidores)
    else if (!yaCalculado.has(clave) && h.seguidores != null && vistos.get(clave) != null) {
      yaCalculado.add(clave)
      cambio.set(h.red, (cambio.get(h.red) ?? 0) + ((vistos.get(clave) as number) - h.seguidores))
    }
  }

  const conSeguidores = REDES.filter((r) => totalDe(r.id, 'seguidores') > 0)
  const total = conSeguidores.reduce((acc, r) => acc + totalDe(r.id, 'seguidores'), 0)

  const msg = searchParams.msg
  const GENERALES: Record<string, string> = { error: t.msg.error, off: t.msg.off, limite: t.msg.limit, perfil: t.msg.needProfile, bloqueado: t.msg.locked }
  const textoMsg = msg && msg in GENERALES ? GENERALES[msg] : msg && msg in MENSAJES ? n[MENSAJES[msg as keyof typeof MENSAJES]] : msg && msg in MENSAJES_PUB ? t.results[MENSAJES_PUB[msg as keyof typeof MENSAJES_PUB]] : null
  const informe = informes?.[0] as { resultado: Analisis; creado_en: string } | undefined
  const rt = t.results
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
  const colorDe = (id: string) => REDES.find((x) => x.id === id)?.color
  const nombreDe = (id: string) => REDES.find((x) => x.id === id)?.nombre ?? n.general

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{n.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-mute">{n.intro}</p>
        <p className="mt-2 max-w-2xl text-xs text-mute">{n.manual}</p>
      </header>

      {textoMsg && <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{textoMsg}</p>}

      {puedeDecidir && (
        <section className="card p-5 sm:p-6" aria-label={n.analysisTitle}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 max-w-xl">
              <h2 className="text-lg font-semibold">{n.analysisTitle}</h2>
              <p className="mt-1 text-sm text-mute">{n.analysisIntro}</p>
            </div>
            <form action={analizarRedes}>
              <input type="hidden" name="lang" value={lang} />
              <button className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">
                <Sparkles size={15} aria-hidden="true" /> {informe ? n.analyzeAgain : n.analyze}
              </button>
            </form>
          </div>
          {informe && (
            <div className="mt-5 space-y-5 border-t border-line pt-5">
              <p className="text-xs text-mute">{fmt(n.generatedOn, { fecha: new Date(informe.creado_en).toLocaleDateString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' }) })} · {n.caveat}</p>
              <p className="max-w-2xl text-sm leading-relaxed">{informe.resultado.resumen}</p>
              <div>
                <h3 className="text-sm font-semibold">{n.findings}</h3>
                <ul className="mt-2 space-y-2.5">
                  {informe.resultado.hallazgos.map((h, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorDe(h.red) ?? 'var(--mute, #8a94a6)' }} />
                      <span className="text-mute"><strong className="font-medium text-ink">{nombreDe(h.red)}.</strong> {h.texto}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold">{n.nextSteps}</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-mute">
                  {informe.resultado.acciones.map((a, i) => <li key={i}>{a}</li>)}
                </ol>
              </div>
              {informe.resultado.faltan.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold">{n.missing}</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-mute">
                    {informe.resultado.faltan.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {total > 0 && (
        <section className="card p-5 sm:p-6" aria-label={n.summary}>
          <h2 className="text-lg font-semibold">{n.summary}</h2>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-raised" role="img"
            aria-label={conSeguidores.map((r) => `${r.nombre}: ${num.format(totalDe(r.id, 'seguidores'))}`).join(', ')}>
            {conSeguidores.map((r) => (
              <span key={r.id} style={{ width: `${(totalDe(r.id, 'seguidores') / total) * 100}%`, background: r.color }} />
            ))}
          </div>
          <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {conSeguidores.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                <span className="min-w-0 flex-1 truncate">{r.nombre}</span>
                <span className="tabular-nums text-mute">{num.format(totalDe(r.id, 'seguidores'))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-3">
        {REDES.map((r) => {
          const cuentas = porRed.get(r.id) ?? []
          const delta = cambio.get(r.id)
          const seg = totalDe(r.id, 'seguidores')
          const libre = [1, 2, 3].find((p) => !cuentas.some((c) => c.puesto === p))
          const formulario = (c: RedCargada | undefined, puesto: number) => (
            <div key={puesto} className="space-y-4 rounded-xl border border-line p-4">
              {c && (
                <p className="text-xs text-mute">
                  {fmt(n.updated, { fecha: new Date(c.actualizado_en).toLocaleDateString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' }) })}
                  {tasaInteraccion(c) != null && <> · {fmt(n.rate, { pct: tasaInteraccion(c) as number })}</>}
                  {c.enlace && <> · <a href={c.enlace} target="_blank" rel="noopener noreferrer nofollow" className="underline">{c.enlace.replace(/^https:\/\//, '')}</a></>}
                </p>
              )}
              {puedeDecidir ? (
                <form action={guardarRed} className="space-y-3">
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="red" value={r.id} />
                  <input type="hidden" name="puesto" value={puesto} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${r.id}-${puesto}-u`} className="mb-1 block text-xs text-mute">{n.handle}</label>
                      <input id={`${r.id}-${puesto}-u`} name="usuario" required maxLength={100} defaultValue={c?.usuario ?? ''} className={campo} />
                    </div>
                    <div>
                      <label htmlFor={`${r.id}-${puesto}-e`} className="mb-1 block text-xs text-mute">{n.link}</label>
                      <input id={`${r.id}-${puesto}-e`} name="enlace" type="url" maxLength={300} defaultValue={c?.enlace ?? ''} placeholder="https://" className={campo} />
                    </div>
                  </div>
                  <p className="text-xs text-mute">{n.metricsHint}</p>
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {([
                      ['seguidores', n.followers, c?.seguidores],
                      ['alcance', n.reach, c?.alcance],
                      ['interacciones', n.interactions, c?.interacciones],
                      ['publicaciones', n.posts, c?.publicaciones],
                    ] as const).map(([name, label, valor]) => (
                      <div key={name}>
                        <label htmlFor={`${r.id}-${puesto}-${name}`} className="mb-1 block text-xs text-mute">{label}</label>
                        <input id={`${r.id}-${puesto}-${name}`} name={name} inputMode="numeric" pattern="[0-9.\s]*" maxLength={13} defaultValue={valor ?? ''} className={campo} />
                      </div>
                    ))}
                  </div>
                  <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night hover:opacity-90">{n.save}</button>
                </form>
              ) : null}
              {puedeDecidir && c && (
                <form action={quitarRed}>
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="red" value={r.id} />
                  <input type="hidden" name="puesto" value={puesto} />
                  <button className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs text-mute hover:bg-raised hover:text-ink">
                    <Trash2 size={13} aria-hidden="true" /> {n.remove}
                  </button>
                </form>
              )}
            </div>
          )
          return (
            <details key={r.id} className="card group overflow-hidden" style={{ borderLeft: `4px solid ${r.color}` }}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: r.color }} />
                <span className="font-medium">{r.nombre}</span>
                {cuentas.length > 0 ? (
                  <>
                    <span className="min-w-0 truncate text-sm text-mute">
                      {cuentas.length === 1 ? cuentas[0].usuario : fmt(n.accountsCount, { n: cuentas.length })}
                    </span>
                    {seg > 0 && (
                      <span className="ml-auto text-sm tabular-nums">
                        {num.format(seg)}
                        {delta != null && delta !== 0 && (
                          <span className="ml-2 text-xs text-mute">{fmt(n.sinceLast, { n: `${delta > 0 ? '+' : ''}${num.format(delta)}` })}</span>
                        )}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="ml-auto text-xs text-mute">{n.notLoaded}</span>
                )}
                <ChevronDown size={16} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>

              <div className="space-y-3 border-t border-line px-4 py-4 sm:px-5">
                {cuentas.map((c) => formulario(c, c.puesto))}
                {cuentas.length === 0 && puedeDecidir && formulario(undefined, 1)}
                {cuentas.length > 0 && libre && puedeDecidir && (
                  <details className="group/mas">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-line px-4 py-2 text-sm hover:bg-raised [&::-webkit-details-marker]:hidden">
                      <Plus size={15} aria-hidden="true" /> {n.addAccount}
                      <span className="text-xs text-mute">({cuentas.length}/{MAX_CUENTAS_POR_RED})</span>
                    </summary>
                    <div className="mt-3">{formulario(undefined, libre)}</div>
                  </details>
                )}
              </div>
            </details>
          )
        })}
      </div>

      <section className="card p-5 sm:p-6" aria-label={rt.title}>
        <h2 className="text-lg font-semibold">{rt.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-mute">{rt.intro}</p>

        {puedeDecidir && (
          <details className="group/pub mt-4">
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-line px-4 py-2 text-sm hover:bg-raised [&::-webkit-details-marker]:hidden">
              <Plus size={15} aria-hidden="true" /> {rt.add}
            </summary>
            <form action={guardarResultado} className="mt-4 space-y-3 rounded-xl border border-line p-4">
              <input type="hidden" name="lang" value={lang} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pub-red" className="mb-1 block text-xs text-mute">{rt.network}</label>
                  <select id="pub-red" name="red" required className={campo}>
                    {REDES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="pub-fecha" className="mb-1 block text-xs text-mute">{rt.date}</label>
                  <input id="pub-fecha" name="fecha" type="date" required defaultValue={hoy} max={hoy} className={campo} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <div>
                  <label htmlFor="pub-titulo" className="mb-1 block text-xs text-mute">{rt.postTitle}</label>
                  <input id="pub-titulo" name="titulo" required maxLength={150} className={campo} />
                </div>
                <div>
                  <label htmlFor="pub-apertura" className="mb-1 block text-xs text-mute">{rt.opening}</label>
                  <select id="pub-apertura" name="apertura" className={campo}>
                    <option value="">{rt.openingNone}</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {([
                  ['vistas', rt.views], ['me_gusta', rt.likes], ['comentarios', rt.comments],
                  ['compartidos', rt.shares], ['guardados', rt.saves],
                ] as const).map(([name, label]) => (
                  <div key={name}>
                    <label htmlFor={`pub-${name}`} className="mb-1 block text-xs text-mute">{label}</label>
                    <input id={`pub-${name}`} name={name} inputMode="numeric" pattern="[0-9.\s]*" maxLength={13} className={campo} />
                  </div>
                ))}
              </div>
              <div>
                <label htmlFor="pub-nota" className="mb-1 block text-xs text-mute">{rt.note}</label>
                <input id="pub-nota" name="nota" maxLength={300} className={campo} />
              </div>
              <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night hover:opacity-90">{rt.save}</button>
            </form>
          </details>
        )}

        {pubs && pubs.length > 0 ? (
          <ul className="mt-5 space-y-2">
            {(pubs as (ResultadoPub & { id: string })[]).map((p) => {
              const tasa = interaccionDePub(p)
              return (
                <li key={p.id} className="flex items-start gap-3 rounded-xl border border-line px-4 py-3 text-sm" style={{ borderLeft: `4px solid ${colorDe(p.red) ?? 'transparent'}` }}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.titulo}</p>
                    <p className="mt-0.5 text-xs text-mute">
                      {nombreDe(p.red)} · {new Date(`${p.fecha}T12:00:00`).toLocaleDateString(localeInfo[lang].intl)}
                      {p.apertura ? <> · {fmt(rt.openingN, { n: p.apertura })}</> : null}
                      {p.vistas != null && <> · {num.format(p.vistas)} {rt.views.toLowerCase()}</>}
                      {tasa != null && <> · {fmt(rt.engagement, { pct: tasa })}</>}
                    </p>
                    {p.nota && <p className="mt-1 text-xs text-mute">{p.nota}</p>}
                  </div>
                  {puedeDecidir && (
                    <form action={borrarResultado}>
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="id" value={p.id} />
                      <button aria-label={rt.delete} className="rounded-full p-2 text-mute hover:bg-raised hover:text-ink"><Trash2 size={14} aria-hidden="true" /></button>
                    </form>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-5 rounded-xl border border-dashed border-line p-5 text-center text-sm text-mute">{rt.empty}</p>
        )}
      </section>
    </div>
  );
}
