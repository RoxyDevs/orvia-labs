import type { Metadata } from 'next'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { cargarContexto } from '@/lib/panel/contexto'
import { borrarProyectoUgc, guardarProyectoUgc, marcarSeguimientoUgc, prepararMensajeMarca } from '../../acciones'
import { ESTADOS_UGC, MONEDAS_UGC, fechaDeSeguimiento, totalesPorMoneda, type ProyectoUgc } from '@/lib/ugc'
import { fmt, isLocale, localeInfo } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'

const MENSAJES = { guardado: 'saved', borrado: 'deleted', seguimiento: 'followMarked', limite: 'limit', mensajeListo: 'pitchDone' } as const
const campo = 'w-full rounded-xl border border-line bg-night/60 px-4 py-2.5 text-sm outline-none focus:border-aurora-teal'
// Un color por estado: siempre acompañado del nombre del estado.
const COLOR: Record<string, string> = {
  contactada: '#8B7CF6', respondio: '#22D3EE', brief: '#38A3E8', en_curso: '#F59E0B',
  entregado: '#E1306C', cobrado: '#25D366', descartada: '#6B7280',
}

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.ugc }
}

export default async function UgcPage(
  props: { params: Promise<{ lang: string }>; searchParams: Promise<{ msg?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang, t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null
  const u = t.ugc
  const intl = localeInfo[lang].intl
  const fecha = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(intl)
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
  const plata = (n: number, moneda: string) => new Intl.NumberFormat(intl, { style: 'currency', currency: moneda, maximumFractionDigits: 0 }).format(n)

  const { data } = await supabase
    .from('proyectos_ugc')
    .select('id, marca, estado, contacto_en, seguimiento_hecho, monto, moneda, nota')
    .eq('cuenta_id', cuenta.id)
    .order('actualizado_en', { ascending: false })
    .limit(200)
  const proyectos = (data ?? []) as ProyectoUgc[]
  const { abierto, cobrado } = totalesPorMoneda(proyectos)

  const msg = searchParams.msg
  const GENERALES: Record<string, string> = { error: t.msg.error, off: t.msg.off, perfil: t.msg.needProfile, bloqueado: t.msg.locked, faltan: u.pitchMissing }
  const textoMsg = msg && msg in GENERALES ? GENERALES[msg] : msg && msg in MENSAJES ? u[MENSAJES[msg as keyof typeof MENSAJES]] : null
  const resumenMonedas = (m: Map<string, number>) => Array.from(m).map(([mon, n]) => plata(n, mon)).join(' · ') || '—'

  const formulario = (p?: ProyectoUgc) => (
    <form action={guardarProyectoUgc} className="space-y-3">
      <input type="hidden" name="lang" value={lang} />
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`m-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.brand}</label>
          <input id={`m-${p?.id ?? 'nuevo'}`} name="marca" required maxLength={100} defaultValue={p?.marca ?? ''} className={campo} />
        </div>
        <div>
          <label htmlFor={`s-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.status}</label>
          <select id={`s-${p?.id ?? 'nuevo'}`} name="estado" defaultValue={p?.estado ?? 'contactada'} className={campo}>
            {ESTADOS_UGC.map((e) => <option key={e} value={e}>{u.states[e]}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`c-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.contacted}</label>
          <input id={`c-${p?.id ?? 'nuevo'}`} name="contacto" type="date" required max={hoy} defaultValue={p?.contacto_en ?? hoy} className={campo} />
        </div>
        <div>
          <label htmlFor={`a-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.amount}</label>
          <input id={`a-${p?.id ?? 'nuevo'}`} name="monto" inputMode="decimal" maxLength={14} defaultValue={p?.monto ?? ''} className={campo} />
        </div>
        <div>
          <label htmlFor={`mo-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.currency}</label>
          <select id={`mo-${p?.id ?? 'nuevo'}`} name="moneda" defaultValue={p?.moneda ?? 'USD'} className={campo}>
            {MONEDAS_UGC.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`n-${p?.id ?? 'nuevo'}`} className="mb-1 block text-xs text-mute">{u.note}</label>
        <input id={`n-${p?.id ?? 'nuevo'}`} name="nota" maxLength={500} defaultValue={p?.nota ?? ''} className={campo} />
      </div>
      <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night hover:opacity-90">{u.save}</button>
    </form>
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{u.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-mute">{u.intro}</p>
      </header>

      {textoMsg && <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{textoMsg}</p>}

      <section className="grid gap-3 sm:grid-cols-2" aria-label={u.summary}>
        <div className="card p-5">
          <p className="text-xs text-mute">{u.open}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{resumenMonedas(abierto)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-mute">{u.collected}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{resumenMonedas(cobrado)}</p>
        </div>
        <p className="text-xs text-mute sm:col-span-2">{u.noConversion}</p>
      </section>

      {puedeDecidir && (
        <details className="card" open={proyectos.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 p-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <Plus size={16} aria-hidden="true" /> {u.add}
          </summary>
          <div className="border-t border-line p-5">{formulario()}</div>
        </details>
      )}


      {puedeDecidir && (
        <details className="card">
          <summary className="flex cursor-pointer list-none items-center gap-2 p-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <Sparkles size={16} aria-hidden="true" /> {u.pitchTitle}
          </summary>
          <form action={prepararMensajeMarca} className="space-y-3 border-t border-line p-5">
            <p className="text-sm text-mute">{u.pitchIntro}</p>
            <input type="hidden" name="lang" value={lang} />
            <div>
              <label htmlFor="pm-marca" className="mb-1 block text-xs text-mute">{u.brand}</label>
              <input id="pm-marca" name="marca" required maxLength={100} className={campo} />
            </div>
            <div>
              <label htmlFor="pm-necesidad" className="mb-1 block text-xs text-mute">{u.pitchNeed}</label>
              <textarea id="pm-necesidad" name="necesidad" required minLength={10} maxLength={400} rows={2} placeholder={u.pitchNeedPh} className={campo} />
            </div>
            <div>
              <label htmlFor="pm-entregable" className="mb-1 block text-xs text-mute">{u.pitchDeliverable}</label>
              <input id="pm-entregable" name="entregable" required minLength={5} maxLength={300} placeholder={u.pitchDeliverablePh} className={campo} />
            </div>
            <div>
              <label htmlFor="pm-muestra" className="mb-1 block text-xs text-mute">{u.pitchSample}</label>
              <input id="pm-muestra" name="muestra" maxLength={300} className={campo} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pm-canal" className="mb-1 block text-xs text-mute">{u.pitchChannel}</label>
                <select id="pm-canal" name="canal" className={campo}>
                  <option value="email">Email</option>
                  <option value="instagram">Instagram</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
              <div>
                <label htmlFor="pm-idioma" className="mb-1 block text-xs text-mute">{u.pitchLang}</label>
                <select id="pm-idioma" name="idioma_mensaje" defaultValue={lang === 'pt' ? 'pt' : lang === 'es' ? 'es' : 'en'} className={campo}>
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="pt">Português</option>
                </select>
              </div>
            </div>
            <p className="text-xs text-mute">{u.pitchNote}</p>
            <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night hover:opacity-90">{u.pitchButton}</button>
          </form>
        </details>
      )}

      {proyectos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-mute">{u.empty}</p>
      ) : (
        <ul className="space-y-3">
          {proyectos.map((p) => {
            const seg = fechaDeSeguimiento(p)
            const vencido = seg != null && seg <= hoy
            return (
              <li key={p.id} className="card overflow-hidden" style={{ borderLeft: `4px solid ${COLOR[p.estado]}` }}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:px-5">
                  <span className="font-medium">{p.marca}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-mute">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: COLOR[p.estado] }} />
                    {u.states[p.estado]}
                  </span>
                  {p.monto != null && <span className="ml-auto text-sm tabular-nums">{plata(Number(p.monto), p.moneda)}</span>}
                </div>
                <p className="px-4 pb-3 text-xs text-mute sm:px-5">
                  {fmt(u.contactedOn, { fecha: fecha(p.contacto_en) })}
                  {seg && <> · {vencido ? fmt(u.followDue, { fecha: fecha(seg) }) : fmt(u.followOn, { fecha: fecha(seg) })}</>}
                  {p.nota && <> · {p.nota}</>}
                </p>
                {vencido && puedeDecidir && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-xs sm:px-5">
                    <span className="text-mute">{u.followHint}</span>
                    <form action={marcarSeguimientoUgc}>
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="id" value={p.id} />
                      <button className="rounded-full border border-line px-3.5 py-1.5 hover:bg-raised">{u.markFollow}</button>
                    </form>
                  </div>
                )}
                {puedeDecidir && (
                  <details className="border-t border-line">
                    <summary className="cursor-pointer list-none px-4 py-2.5 text-xs text-mute hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden">{u.edit}</summary>
                    <div className="space-y-4 px-4 pb-4 sm:px-5">
                      {formulario(p)}
                      <form action={borrarProyectoUgc}>
                        <input type="hidden" name="lang" value={lang} />
                        <input type="hidden" name="id" value={p.id} />
                        <button className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs text-mute hover:bg-raised hover:text-ink">
                          <Trash2 size={13} aria-hidden="true" /> {u.delete}
                        </button>
                      </form>
                    </div>
                  </details>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
