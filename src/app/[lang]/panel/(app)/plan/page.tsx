import type { Metadata } from 'next'
import { cargarContexto } from '@/lib/panel/contexto'
import CodigosRecuperacion from '@/components/panel/CodigosRecuperacion'
import { textosSeguridad } from '@/i18n/seguridad'
import { accesoDe } from '@/lib/acceso'
import { cobroActivo, pesosDesdeUsd } from '@/lib/pagos/mercadopago'
import { iniciarSuscripcion, cancelarSuscripcion, guardarNovedades } from '../../acciones'
import { plans, type PlanId } from '@/config/services'
import { brand } from '@/config/brand'
import { fmt, isLocale, localeInfo, showsMercadoPago } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'

const MENSAJES = { error: 'planError', cancelada: 'planCancelled', vuelta: 'planBack', novedades: 'newsSaved' } as const

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.plan }
}

export default async function PlanPage(
  props: {
    params: Promise<{ lang: string }>
    searchParams: Promise<{ msg?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang, t, dict, supabase, cuenta, rol } = await cargarContexto(params.lang)
  if (!cuenta) return null
  const p = t.planPage
  const acceso = await accesoDe(supabase, cuenta)
  const esDueno = rol === 'dueno'
  const intl = localeInfo[lang].intl
  const usd = new Intl.NumberFormat(intl, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  const ars = new Intl.NumberFormat(intl, { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

  const { data: sus } = await supabase
    .from('suscripciones').select('estado, plan_id, proximo_cobro').eq('cuenta_id', cuenta.id).maybeSingle()

  const { data: pref } = await supabase.from('novedades_preferencias').select('acepta').maybeSingle()
  const recibeNovedades = Boolean(pref?.acepta)
  const { data: restantes } = await supabase.rpc('codigos_recuperacion_restantes')
  // Aviso al titular: recuperaciones e intentos fallidos de los últimos 30 días (solo sus propios eventos, por RLS).
  const { data: eventos } = await supabase
    .from('seguridad_eventos')
    .select('evento, creado_en')
    .in('evento', ['recuperacion_ok', 'recuperacion_fallida', 'recuperacion_bloqueada', 'recuperacion_bloqueada_ip'])
    .gte('creado_en', new Date(Date.now() - 30 * 86400000).toISOString())
    .order('creado_en', { ascending: false })
    .limit(50)
  const ultimaRecuperacion = eventos?.find((e) => e.evento === 'recuperacion_ok')?.creado_en ?? null
  const intentosFallidos = eventos?.filter((e) => e.evento !== 'recuperacion_ok').length ?? 0

  const diasRestantes = acceso.hasta ? Math.max(1, Math.ceil((new Date(acceso.hasta).getTime() - Date.now()) / 86_400_000)) : 0
  const estado =
    acceso.tipo === 'cortesia' ? p.gift
    : acceso.tipo === 'suscripcion' ? p.active
    : acceso.tipo === 'prueba' ? (diasRestantes <= 1 ? p.trialLast : fmt(p.trial, { n: diasRestantes }))
    : sus?.estado === 'pendiente' ? p.pending
    : sus?.estado === 'pausada' ? p.paused
    : sus?.estado === 'cancelada' ? p.cancelled
    : p.expired

  const claveMsg = searchParams.msg && searchParams.msg in MENSAJES ? MENSAJES[searchParams.msg as keyof typeof MENSAJES] : null
  const puedeCobrar = cobroActivo() && showsMercadoPago(lang)
  const wa = `https://wa.me/${brand.whatsapp}`
  const planActual = sus?.plan_id ? dict.services.plans[sus.plan_id as PlanId]?.name : null

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{p.title}</h1>
        <p className="mt-1 text-sm text-mute">{p.intro}</p>
      </header>

      {claveMsg && <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{t.msg[claveMsg]}</p>}

      <section className="card p-6" aria-labelledby="estado-plan">
        <h2 id="estado-plan" className="text-sm text-mute">{p.current}</h2>
        <p className="mt-1 text-lg font-semibold">{estado}</p>
        {planActual && acceso.tipo === 'suscripcion' && <p className="mt-1 text-sm text-mute">{planActual}</p>}
        {sus?.proximo_cobro && acceso.tipo === 'suscripcion' && (
          <p className="mt-1 text-sm text-mute">
            {fmt(p.next, { date: new Intl.DateTimeFormat(intl, { dateStyle: 'long' }).format(new Date(sus.proximo_cobro)) })}
          </p>
        )}
        {esDueno && (acceso.tipo === 'suscripcion' || sus?.estado === 'pausada') && (
          <form action={cancelarSuscripcion} className="mt-4">
            <input type="hidden" name="lang" value={lang} />
            <button className="rounded-full border border-line px-4 py-2 text-sm text-mute transition-colors hover:bg-raised hover:text-ink">{p.cancel}</button>
          </form>
        )}
      </section>

      {acceso.tipo !== 'cortesia' && acceso.tipo !== 'suscripcion' && (
        <section aria-labelledby="elegir-plan" className="flex flex-col gap-3">
          <h2 id="elegir-plan" className="text-lg font-semibold">{p.choose}</h2>
          {!esDueno && <p className="text-sm text-mute">{p.owner}</p>}
          <ul className="grid gap-3 md:grid-cols-2">
            {plans.map((plan) => {
              const info = dict.services.plans[plan.id as PlanId]
              const pesos = pesosDesdeUsd(plan.monthlyUsd)
              return (
                <li key={plan.id} className="card flex flex-col gap-3 p-5">
                  <div>
                    <h3 className="font-semibold">{info.name}</h3>
                    <p className="mt-1 text-sm text-mute">{info.tagline}</p>
                  </div>
                  <p className="text-2xl font-semibold">
                    {usd.format(plan.monthlyUsd)}<span className="text-sm font-normal text-mute"> {p.perMonth}</span>
                  </p>
                  {puedeCobrar && pesos && <p className="text-xs text-mute">{fmt(p.ars, { ars: ars.format(pesos) })}</p>}
                  {esDueno && puedeCobrar && pesos ? (
                    <form action={iniciarSuscripcion} className="mt-auto">
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="plan" value={plan.id} />
                      <button className="w-full rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">{p.subscribe}</button>
                    </form>
                  ) : null}
                </li>
              )
            })}
          </ul>
          {esDueno && !(puedeCobrar) && (
            <div className="card flex flex-col items-start gap-3 p-5">
              <p className="text-sm">{showsMercadoPago(lang) ? p.setup : p.other}</p>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">{p.contact}</a>
            </div>
          )}
        </section>
      )}

      <CodigosRecuperacion s={textosSeguridad(lang)} lang={lang} restantes={typeof restantes === 'number' ? restantes : null} ultimaRecuperacion={ultimaRecuperacion} intentosFallidos={intentosFallidos} />

      <section className="card p-6" aria-labelledby="novedades">
        <h2 id="novedades" className="text-lg font-semibold">{t.news.title}</h2>
        <p className="mt-1 text-sm text-mute">{t.news.desc}</p>
        <p className="mt-3 text-sm font-medium">{recibeNovedades ? t.news.on : t.news.off}</p>
        <form action={guardarNovedades} className="mt-4">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="acepta" value={recibeNovedades ? 'no' : 'si'} />
          <button className="rounded-full border border-line px-4 py-2 text-sm text-mute transition-colors hover:bg-raised hover:text-ink">
            {recibeNovedades ? t.news.disable : t.news.enable}
          </button>
        </form>
      </section>
    </div>
  )
}
