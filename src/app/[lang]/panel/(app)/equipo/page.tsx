import type { Metadata } from 'next'
import { ChevronDown } from 'lucide-react'
import { cargarContexto } from '@/lib/panel/contexto'
import { generarContenido, guardarPerfil, probarRecepcion } from '../../acciones'
import { agenteContenidoActivo } from '@/lib/agentes/contenido'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'
// La generación del agente puede tardar: damos hasta 60 s (el máximo del plan Hobby).
export const maxDuration = 60

const MENSAJES = {
  'perfil-ok': 'profileSaved',
  'contenido-ok': 'contentDone',
  error: 'error',
  off: 'off',
  bloqueado: 'locked',
  limite: 'limit',
  perfil: 'needProfile',
  'recepcion-ok': 'receptionDone',
  'recepcion-derivada': 'receptionHandoff',
} as const

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.team }
}

export default async function EquipoPage({
  params,
  searchParams,
}: {
  params: { lang: string }
  searchParams: { msg?: string }
}) {
  const { lang, t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null

  const { data: perfil } = await supabase
    .from('perfiles').select('descripcion, publico, tono, evitar').eq('cuenta_id', cuenta.id).maybeSingle()
  const claveMsg = searchParams.msg && searchParams.msg in MENSAJES ? MENSAJES[searchParams.msg as keyof typeof MENSAJES] : null
  const activo = agenteContenidoActivo()
  const perfilVacio = (perfil?.descripcion?.trim().length ?? 0) < 10

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t.team.title}</h1>
      </header>

      {claveMsg && (
        <p role="status" className="rounded-xl border border-line bg-panel/70 p-4 text-sm">{t.msg[claveMsg]}</p>
      )}

      <section id="t-agente" className="card scroll-mt-6 p-5 sm:p-6" aria-labelledby="t-agente-h">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="t-agente-h" className="text-lg font-semibold">{t.agent.title}</h2>
            <p className="mt-1 text-sm text-mute">{t.agent.text}</p>
          </div>
          <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs ' + (activo ? 'bg-raised text-aurora-teal' : 'bg-raised text-mute')}>
            {activo ? t.team.active : t.team.soon}
          </span>
        </div>
        {puedeDecidir && (
          <form action={generarContenido} className="mt-4">
            <input type="hidden" name="lang" value={lang} />
            <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">{t.agent.generate}</button>
          </form>
        )}
      </section>

      <section id="t-recepcion" className="card scroll-mt-6 p-5 sm:p-6" aria-labelledby="t-recep-h">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="t-recep-h" className="text-lg font-semibold">{t.reception.title}</h2>
            <p className="mt-1 text-sm text-mute">{t.reception.text}</p>
          </div>
          <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs ' + (activo ? 'bg-raised text-aurora-teal' : 'bg-raised text-mute')}>
            {activo ? t.team.active : t.team.soon}
          </span>
        </div>
        {puedeDecidir && (
          <form action={probarRecepcion} className="mt-4 space-y-3">
            <input type="hidden" name="lang" value={lang} />
            <label htmlFor="r-consulta" className="block text-sm text-mute">{t.reception.label}</label>
            <textarea
              id="r-consulta" name="consulta" required minLength={3} maxLength={500} rows={2}
              placeholder={t.reception.placeholder}
              className="w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
            />
            <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">{t.reception.button}</button>
          </form>
        )}
      </section>

      <section className="card p-5 opacity-80 sm:p-6" aria-label="WhatsApp">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">WhatsApp</h2>
            <p className="mt-1 text-sm text-mute">{t.reception.channelSoon}</p>
          </div>
          <span className="shrink-0 rounded-full bg-raised px-2.5 py-1 text-xs text-mute">{t.team.soon}</span>
        </div>
      </section>

      {puedeDecidir && (
        <details id="t-perfil" className="card group scroll-mt-6" open={perfilVacio || searchParams.msg === 'perfil'}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-lg font-semibold">{t.profile.title}</span>
              <span className="mt-1 block text-sm text-mute">{t.profile.intro}</span>
            </span>
            <ChevronDown size={18} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <form action={guardarPerfil} className="space-y-4 border-t border-line p-5 sm:p-6">
            <input type="hidden" name="lang" value={lang} />
            {(
              [
                ['descripcion', t.profile.description, 1000, perfil?.descripcion],
                ['publico', t.profile.audience, 500, perfil?.publico],
                ['tono', t.profile.tone, 300, perfil?.tono],
                ['evitar', t.profile.avoid, 500, perfil?.evitar],
              ] as const
            ).map(([name, label, max, value]) => (
              <div key={name}>
                <label htmlFor={`p-${name}`} className="mb-1.5 block text-sm text-mute">{label}</label>
                <textarea
                  id={`p-${name}`} name={name} rows={name === 'descripcion' ? 3 : 2} maxLength={max} defaultValue={value ?? ''}
                  className="w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
                />
              </div>
            ))}
            <button className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:bg-raised">{t.profile.save}</button>
          </form>
        </details>
      )}
    </div>
  )
}
