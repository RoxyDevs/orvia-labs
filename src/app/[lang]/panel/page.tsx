import type { Metadata } from 'next'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { fmt, isLocale, localeInfo, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { crearCuenta, decidir, generarContenido, guardarPerfil, reabrir } from './acciones'

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.title }
}
export const dynamic = 'force-dynamic'
// La generación del agente puede tardar: damos hasta 60 s (el máximo del plan Hobby).
export const maxDuration = 60

const MENSAJES = {
  'perfil-ok': 'profileSaved',
  'contenido-ok': 'contentDone',
  error: 'error',
  off: 'off',
  limite: 'limit',
  perfil: 'needProfile',
} as const

export default async function PanelPage({
  params,
  searchParams,
}: {
  params: { lang: string }
  searchParams: { msg?: string }
}) {
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const t = getDictionary(lang).panel
  const login = localizedPath(lang, '/ingresar')
  if (!authConfigurada) redirect(login)
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(login)

  // RLS devuelve solo lo que pertenece a las cuentas del usuario.
  const { data: miembros } = await supabase.from('miembros').select('rol, cuentas(id, nombre, plan)').limit(1)
  const cuenta = (miembros?.[0]?.cuentas ?? null) as { id: string; nombre: string; plan: string } | null
  const rol = miembros?.[0]?.rol as string | undefined

  const { data: perfil } = cuenta
    ? await supabase.from('perfiles').select('descripcion, publico, tono, evitar').eq('cuenta_id', cuenta.id).maybeSingle()
    : { data: null }
  const { data: decididas } = cuenta
    ? await supabase.from('aprobaciones').select('id, canal, titulo, estado, decidida_en')
        .eq('cuenta_id', cuenta.id).neq('estado', 'pendiente').order('decidida_en', { ascending: false }).limit(20)
    : { data: null }
  const { count: ideasPedidas } = cuenta
    ? await supabase.from('registro').select('id', { count: 'exact', head: true })
        .eq('cuenta_id', cuenta.id).eq('accion', 'agente_contenido_propuso')
    : { count: 0 }
  const pasos = [
    (perfil?.descripcion?.trim().length ?? 0) >= 10,
    (ideasPedidas ?? 0) > 0,
    (decididas?.length ?? 0) > 0,
  ]
  const pasosHechos = pasos.filter(Boolean).length
  const claveMsg = searchParams.msg && searchParams.msg in MENSAJES ? MENSAJES[searchParams.msg as keyof typeof MENSAJES] : null
  const [{ data: pendientes }, { data: actividad }] = cuenta
    ? await Promise.all([
        supabase.from('aprobaciones').select('id, canal, titulo, contenido, creada_en')
          .eq('cuenta_id', cuenta.id).eq('estado', 'pendiente').order('creada_en', { ascending: false }).limit(50),
        supabase.from('registro').select('id, accion, creado_en')
          .eq('cuenta_id', cuenta.id).order('creado_en', { ascending: false }).limit(10),
      ])
    : [{ data: null }, { data: null }]

  const puedeDecidir = rol === 'dueno' || rol === 'editor'
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="flex items-center justify-between">
        <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
        <form action="/auth/salir" method="post">
          <button className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.signOut}</button>
        </form>
      </header>

      {!cuenta ? (
        <section className="card mt-10 p-8">
          <h1 className="text-2xl font-semibold tracking-tight">{t.welcome}</h1>
          <p className="mt-2 text-sm text-mute">{t.welcomeText}</p>
          <form action={crearCuenta} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input name="nombre" required minLength={2} maxLength={120} aria-label={t.businessName}
              placeholder={t.businessPlaceholder}
              className="flex-1 rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal" />
            <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">{t.createSpace}</button>
          </form>
        </section>
      ) : (
        <>
          <section className="mt-10">
            <p className="text-sm text-mute">{t.plan}: {cuenta.plan === 'prueba' ? t.planTrial : cuenta.plan === 'creadora' ? t.planCreator : cuenta.plan}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{cuenta.nombre}</h1>
          </section>

          {claveMsg && (
            <p role="status" className="mt-6 rounded-xl border border-line bg-panel/70 p-4 text-sm">
              {t.msg[claveMsg]}
            </p>
          )}

          {puedeDecidir && pasosHechos < pasos.length && (
            <section className="card mt-8 p-6" aria-labelledby="t-start">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="t-start" className="text-lg font-semibold">{t.start.title}</h2>
                <p className="text-sm text-mute">{fmt(t.start.progress, { done: pasosHechos, total: pasos.length })}</p>
              </div>
              <p className="mt-1 text-sm text-mute">{t.start.intro}</p>
              <ol className="mt-5 space-y-3">
                {t.start.steps.map((paso, i) => (
                  <li key={paso.title}>
                    <a
                      href={['#t-perfil', '#t-agente', '#t-aprob'][i]}
                      className="flex gap-3 rounded-xl border border-line p-4 transition-colors hover:bg-raised"
                    >
                      <span
                        className={
                          'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ' +
                          (pasos[i] ? 'bg-aurora text-night' : 'border border-line text-mute')
                        }
                        aria-hidden="true"
                      >
                        {pasos[i] ? <Check size={14} /> : i + 1}
                      </span>
                      <span>
                        <span className="block text-sm font-medium">{paso.title}</span>
                        <span className="mt-0.5 block text-sm text-mute">{paso.text}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {puedeDecidir && (
            <section id="t-agente" className="card mt-6 p-6 scroll-mt-6" aria-labelledby="t-agente-h">
              <h2 id="t-agente-h" className="text-lg font-semibold">{t.agent.title}</h2>
              <p className="mt-1 text-sm text-mute">{t.agent.text}</p>
              <form action={generarContenido} className="mt-4">
                <input type="hidden" name="lang" value={lang} />
                <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night hover:opacity-90">
                  {t.agent.generate}
                </button>
              </form>
            </section>
          )}

          <section id="t-aprob" className="card mt-6 p-6 scroll-mt-6" aria-labelledby="t-aprob-h">
            <h2 id="t-aprob-h" className="text-lg font-semibold">{t.toApprove}</h2>
            <p className="mt-1 text-sm text-mute">{t.toApproveText}</p>
            {pendientes && pendientes.length > 0 ? (
              <ul className="mt-5 space-y-4">
                {pendientes.map((a) => (
                  <li key={a.id} className="rounded-xl border border-line p-4">
                    <p className="text-xs text-mute">{(t.channels as Record<string, string>)[a.canal] ?? t.channels.otro}</p>
                    <p className="mt-1 font-medium">{a.titulo}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-mute">{a.contenido}</p>
                    {puedeDecidir && (
                      <form action={decidir} className="mt-4 flex flex-wrap gap-2">
                        <input type="hidden" name="id" value={a.id} />
                        <button name="estado" value="aprobada" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-night">{t.approve}</button>
                        <button name="estado" value="cambios" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.changes}</button>
                        <button name="estado" value="rechazada" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.reject}</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-line p-6 text-center text-sm text-mute">
                {t.nothing}
              </p>
            )}
          </section>

          <section className="card mt-6 p-6" aria-labelledby="t-dec">
            <h2 id="t-dec" className="text-lg font-semibold">{t.decided.title}</h2>
            <p className="mt-1 text-sm text-mute">{t.decided.text}</p>
            {decididas && decididas.length > 0 ? (
              <ul className="mt-4 divide-y divide-line text-sm">
                {decididas.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-xs text-mute">
                        {(t.channels as Record<string, string>)[d.canal] ?? t.channels.otro} ·{' '}
                        {(t.decided.states as Record<string, string>)[d.estado] ?? d.estado}
                      </p>
                      <p className="truncate font-medium">{d.titulo}</p>
                    </div>
                    {puedeDecidir && (
                      <form action={reabrir}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.decided.reopen}</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-mute">{t.decided.empty}</p>
            )}
          </section>

          {puedeDecidir && (
            <section id="t-perfil" className="card mt-6 p-6 scroll-mt-6" aria-labelledby="t-perfil-h">
              <h2 id="t-perfil-h" className="text-lg font-semibold">{t.profile.title}</h2>
              <p className="mt-1 text-sm text-mute">{t.profile.intro}</p>
              <form action={guardarPerfil} className="mt-5 space-y-4">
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
                      id={`p-${name}`}
                      name={name}
                      rows={name === 'descripcion' ? 3 : 2}
                      maxLength={max}
                      defaultValue={value ?? ''}
                      className="w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
                    />
                  </div>
                ))}
                <button className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:bg-raised">
                  {t.profile.save}
                </button>
              </form>
            </section>
          )}

          <section className="card mt-6 p-6" aria-labelledby="t-act">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="t-act" className="text-lg font-semibold">{t.activity}</h2>
              <Link href={localizedPath(lang, '/panel/historial')} className="text-sm text-aurora-teal hover:underline">{t.history.viewAll}</Link>
            </div>
            {actividad && actividad.length > 0 ? (
              <ul className="mt-4 divide-y divide-line text-sm">
                {actividad.map((r) => (
                  <li key={r.id} className="flex justify-between py-2">
                    <span>{(t.actions as Record<string, string>)[r.accion] ?? r.accion.replaceAll('_', ' ')}</span>
                    <time className="text-mute" dateTime={r.creado_en}>
                      {new Date(r.creado_en).toLocaleString(localeInfo[lang].intl, { timeZone: 'America/Argentina/Buenos_Aires' })}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-mute">{t.noActivity}</p>
            )}
          </section>
        </>
      )}
    </main>
  )
}
