import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, ChevronDown } from 'lucide-react'
import { accesoDe } from '@/lib/acceso'
import { cargarContexto } from '@/lib/panel/contexto'
import { FilaPendiente } from '@/components/panel/FilaAprobacion'
import { BarraEstados, GraficoActividad, textoTotal, type Dia } from '@/components/panel/Graficos'
import { fmt, isLocale, localeInfo, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { agenteContenidoActivo } from '@/lib/agentes/contenido'

export const dynamic = 'force-dynamic'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.title }
}

const TZ = 'America/Argentina/Buenos_Aires'
const DIA_MS = 86_400_000
const CUPO_DIARIO = 5

export default async function InicioPage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  const { lang, dict, t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null // el marco ya muestra la bienvenida

  const ahora = Date.now()
  const hace7 = new Date(ahora - 7 * DIA_MS).toISOString()
  const hace24h = new Date(ahora - DIA_MS).toISOString()

  const [{ data: estados }, { data: abiertas }, { data: movimientos }, { data: perfil }, { count: ideas }, { count: usadas }] =
    await Promise.all([
      supabase.from('aprobaciones').select('estado, decidida_en').eq('cuenta_id', cuenta.id).limit(1000),
      supabase.from('aprobaciones').select('id, canal, titulo, contenido').eq('cuenta_id', cuenta.id)
        .eq('estado', 'pendiente').order('creada_en', { ascending: false }).limit(4),
      supabase.from('registro').select('creado_en').eq('cuenta_id', cuenta.id).gte('creado_en', hace7).limit(1000),
      supabase.from('perfiles').select('descripcion').eq('cuenta_id', cuenta.id).maybeSingle(),
      supabase.from('registro').select('id', { count: 'exact', head: true }).eq('cuenta_id', cuenta.id).eq('accion', 'agente_contenido_propuso'),
      supabase.from('uso_agentes').select('id', { count: 'exact', head: true }).eq('cuenta_id', cuenta.id).eq('agente', 'contenido').gte('creado_en', hace24h),
    ])

  // Conteos por estado y decisiones de la semana.
  const por = { pendiente: 0, aprobada: 0, cambios: 0, rechazada: 0 } as Record<string, number>
  let decididasSemana = 0
  for (const e of estados ?? []) {
    por[e.estado] = (por[e.estado] ?? 0) + 1
    if (e.decidida_en && e.decidida_en >= hace7) decididasSemana++
  }

  // Movimientos por día (últimos 7, en hora de Argentina).
  const clave = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })
  const conteo = new Map<string, number>()
  for (const m of movimientos ?? []) conteo.set(clave(new Date(m.creado_en)), (conteo.get(clave(new Date(m.creado_en))) ?? 0) + 1)
  const dias: Dia[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ahora - (6 - i) * DIA_MS)
    return {
      etiqueta: d.toLocaleDateString(localeInfo[lang].intl, { weekday: 'short', timeZone: TZ }),
      total: conteo.get(clave(d)) ?? 0,
    }
  })
  const totalMov = dias.reduce((s, d) => s + d.total, 0)

  // Primeros pasos.
  const pasos = [(perfil?.descripcion?.trim().length ?? 0) >= 10, (ideas ?? 0) > 0, por.aprobada + por.cambios + por.rechazada > 0]
  const hechos = pasos.filter(Boolean).length
  const enlaces = [localizedPath(lang, '/panel/equipo#t-perfil'), localizedPath(lang, '/panel/equipo#t-agente'), localizedPath(lang, '/panel/aprobaciones')]

  const acceso = await accesoDe(supabase, cuenta)
  const diasPrueba = acceso.hasta ? Math.max(1, Math.ceil((new Date(acceso.hasta).getTime() - Date.now()) / 86_400_000)) : 0
  const pp = t.planPage
  const planTexto =
    acceso.tipo === 'cortesia' ? t.planCreator
    : acceso.tipo === 'suscripcion' ? pp.active
    : acceso.tipo === 'prueba' ? (diasPrueba <= 1 ? pp.trialLast : fmt(pp.trial, { n: diasPrueba }))
    : pp.expired

  const kpis = [
    { etiqueta: t.kpi.pending, valor: por.pendiente },
    { etiqueta: t.kpi.decidedWeek, valor: decididasSemana },
    { etiqueta: t.kpi.ideas, valor: ideas ?? 0 },
  ]

  return (
    <div className="space-y-6">
      <header>
        <Link href={localizedPath(lang, '/panel/plan')} className={acceso.ok ? 'text-sm text-mute underline-offset-4 hover:text-ink hover:underline' : 'text-sm font-medium text-ink underline underline-offset-4'}>
          {t.plan}: {planTexto}
        </Link>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{cuenta.nombre}</h1>
      </header>

      {puedeDecidir && hechos < pasos.length && (
        <details className="card group" open={hechos === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t.start.title}</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                  <span className="block h-full rounded-full bg-aurora" style={{ width: `${(hechos / pasos.length) * 100}%` }} />
                </span>
                <span className="text-xs text-mute">{fmt(t.start.progress, { done: hechos, total: pasos.length })}</span>
              </div>
            </div>
            <ChevronDown size={18} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="border-t border-line px-5 pb-5 pt-4">
            <p className="text-sm text-mute">{t.start.intro}</p>
            <ol className="mt-4 space-y-2">
              {t.start.steps.map((paso, i) => (
                <li key={paso.title}>
                  <Link href={enlaces[i]} className="flex gap-3 rounded-xl border border-line p-3.5 transition-colors hover:bg-raised">
                    <span
                      className={'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ' + (pasos[i] ? 'bg-aurora text-night' : 'border border-line text-mute')}
                      aria-hidden="true"
                    >
                      {pasos[i] ? <Check size={14} /> : i + 1}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{paso.title}</span>
                      <span className="mt-0.5 block text-sm text-mute">{paso.text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </details>
      )}

      <section className="card p-5 sm:p-6" aria-label={t.kpi.pending}>
        <dl className="grid grid-cols-3 divide-x divide-line">
          {kpis.map((k) => (
            <div key={k.etiqueta} className="px-3 first:pl-0 last:pr-0 sm:px-5">
              <dd className="order-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">{k.valor}</dd>
              <dt className="mt-1 text-xs text-mute sm:text-sm">{k.etiqueta}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid gap-8 border-t border-line pt-6 md:grid-cols-2">
          <GraficoActividad dias={dias} titulo={t.chart.title} resumen={totalMov === 0 ? t.history.empty : textoTotal(t.chart.total, totalMov)} />
          <BarraEstados
            titulo={t.chart.statesTitle}
            vacio={t.chart.none}
            segmentos={[
              { clave: 'pendiente', etiqueta: t.toApprove, valor: por.pendiente, color: '#8b7cff' },
              { clave: 'aprobada', etiqueta: t.decided.states.aprobada, valor: por.aprobada, color: '#34e0c0' },
              { clave: 'cambios', etiqueta: t.decided.states.cambios, valor: por.cambios, color: '#f5b84a' },
              { clave: 'rechazada', etiqueta: t.decided.states.rechazada, valor: por.rechazada, color: '#ff6b81' },
            ]}
          />
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="t-aprob-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="t-aprob-h" className="text-lg font-semibold">{t.toApprove}</h2>
          {por.pendiente > 4 && (
            <Link href={localizedPath(lang, '/panel/aprobaciones')} className="text-sm text-aurora-teal hover:underline">
              {fmt(t.seeAll, { n: por.pendiente })}
            </Link>
          )}
        </div>
        {abiertas && abiertas.length > 0 ? (
          <div className="mt-4 space-y-2">
            {abiertas.map((a) => (
              <FilaPendiente key={a.id} id={a.id} canal={a.canal} titulo={a.titulo} contenido={a.contenido} t={t} puedeDecidir={puedeDecidir} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-center text-sm text-mute">{t.nothing}</p>
        )}
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="t-team-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="t-team-h" className="text-lg font-semibold">{t.team.title}</h2>
          <Link href={localizedPath(lang, '/panel/equipo')} className="text-sm text-aurora-teal hover:underline">{t.shell.team}</Link>
        </div>
        <ul className="mt-4 divide-y divide-line text-sm">
          <li className="flex items-center gap-3 py-3">
            <span className={'h-2.5 w-2.5 rounded-full ' + (agenteContenidoActivo() ? 'bg-aurora-teal' : 'bg-mute')} aria-hidden="true" />
            <span className="flex-1 font-medium">{t.agent.title}</span>
            <span className="text-xs text-mute">
              {agenteContenidoActivo() ? `${t.team.active} · ${t.kpi.quota}: ${usadas ?? 0}/${CUPO_DIARIO}` : t.team.soon}
            </span>
          </li>
          <li className="flex items-center gap-3 py-3 text-mute">
            <span className="h-2.5 w-2.5 rounded-full bg-mute" aria-hidden="true" />
            <span className="flex-1">{dict.services.plans['whatsapp-base'].name}</span>
            <span className="text-xs">{t.team.soon}</span>
          </li>
        </ul>
      </section>
    </div>
  )
}
