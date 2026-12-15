import Link from 'next/link'
import { LogOut } from 'lucide-react'
import Logo from '@/components/Logo'
import PanelNav from '@/components/panel/PanelNav'
import Atras from '@/components/Atras'
import { cargarContexto } from '@/lib/panel/contexto'
import { localizedPath } from '@/i18n/config'
import { crearCuenta } from '../acciones'

/** Marco del panel: menú lateral en pantallas grandes, barra inferior en el celular. */
export default async function PanelShell(
  props: {
    children: React.ReactNode
    params: Promise<{ lang: string }>
  }
) {
  const params = await props.params;

  const {
    children
  } = props;

  const { lang, t, supabase, cuenta } = await cargarContexto(params.lang)

  const salir = (
    <form action="/auth/salir" method="post">
      <button className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-mute transition-colors hover:bg-raised hover:text-ink">
        <LogOut size={15} aria-hidden="true" /> {t.signOut}
      </button>
    </form>
  )

  // Persona recién registrada: primero el nombre de su negocio, sin menú.
  if (!cuenta) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Atras label={t.shell.back} fallback={localizedPath(lang, '/')} className="-ml-2" />
            <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
          </div>
          {salir}
        </header>
        <section className="card mt-10 p-8">
          <h1 className="text-2xl font-semibold tracking-tight">{t.welcome}</h1>
          <p className="mt-2 text-sm text-mute">{t.welcomeText}</p>
          <form action={crearCuenta} className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                name="nombre" required minLength={2} maxLength={120}
                aria-label={t.businessName} placeholder={t.businessPlaceholder}
                className="flex-1 rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal"
              />
              <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">{t.createSpace}</button>
            </div>
            <label className="flex items-start gap-3 text-sm text-mute">
              <input type="checkbox" name="novedades" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--aurora-teal)]" />
              <span>{t.news.consent}</span>
            </label>
          </form>
        </section>
      </main>
    )
  }

  const { count: pendientes } = await supabase
    .from('aprobaciones')
    .select('id', { count: 'exact', head: true })
    .eq('cuenta_id', cuenta.id)
    .eq('estado', 'pendiente')

  const { data: perfilTipo } = await supabase.from('perfiles').select('tipo').eq('cuenta_id', cuenta.id).maybeSingle()
  const mostrarUgc = perfilTipo?.tipo === 'ugc'

  const hrefs: [string, string, string, string, string, string, string, string] = [
    localizedPath(lang, '/panel'),
    localizedPath(lang, '/panel/aprobaciones'),
    localizedPath(lang, '/panel/equipo'),
    localizedPath(lang, '/panel/redes'),
    localizedPath(lang, '/panel/ugc'),
    localizedPath(lang, '/panel/conocimiento'),
    localizedPath(lang, '/panel/historial'),
    localizedPath(lang, '/panel/plan'),
  ]
  const labels = { home: t.shell.home, approvals: t.shell.approvals, team: t.shell.team, networks: t.shell.networks, ugc: t.shell.ugc, knowledge: t.shell.knowledge, history: t.shell.history, plan: t.shell.plan }

  return (
    <div className="mx-auto flex max-w-6xl gap-10 px-4 pb-28 pt-6 sm:px-6 lg:pb-10">
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-6 flex h-[calc(100vh-3rem)] flex-col">
          <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
          <p className="mt-8 truncate px-3 text-xs text-mute" title={cuenta.nombre}>{cuenta.nombre}</p>
          <div className="mt-2">
            <PanelNav variant="side" hrefs={hrefs} labels={labels} pending={pendientes ?? 0} ariaLabel={t.shell.menu} mostrarUgc={mostrarUgc} />
          </div>
          <div className="mt-auto">{salir}</div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="mb-6 flex items-center justify-between lg:hidden">
          <Link href={localizedPath(lang, '/')} aria-label="Orvia"><Logo /></Link>
          {salir}
        </header>
        <Atras label={t.shell.back} fallback={localizedPath(lang, '/panel')} raiz={{ ruta: '/panel', destino: localizedPath(lang, '/') }} className="-ml-2 mb-2" />
        {children}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-night/90 backdrop-blur lg:hidden">
        <PanelNav variant="bar" hrefs={hrefs} labels={labels} pending={pendientes ?? 0} ariaLabel={t.shell.menu} mostrarUgc={mostrarUgc} />
      </div>
    </div>
  )
}
