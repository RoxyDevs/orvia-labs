import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { crearCuenta, decidir } from './acciones'

export const metadata: Metadata = { title: 'Panel' }
export const dynamic = 'force-dynamic'

const canales: Record<string, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', otro: 'Otro',
}

export default async function PanelPage() {
  if (!authConfigurada) redirect('/ingresar')
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/ingresar')

  // RLS devuelve solo lo que pertenece a las cuentas del usuario.
  const { data: miembros } = await supabase.from('miembros').select('rol, cuentas(id, nombre, plan)').limit(1)
  const cuenta = (miembros?.[0]?.cuentas ?? null) as { id: string; nombre: string; plan: string } | null
  const rol = miembros?.[0]?.rol as string | undefined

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
        <Link href="/" aria-label="Inicio"><Logo /></Link>
        <form action="/auth/salir" method="post">
          <button className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">Cerrar sesión</button>
        </form>
      </header>

      {!cuenta ? (
        <section className="card mt-10 p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Bienvenido a Orvia</h1>
          <p className="mt-2 text-sm text-mute">Empecemos por el nombre de tu negocio o marca. Después conectamos tus canales.</p>
          <form action={crearCuenta} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input name="nombre" required minLength={2} maxLength={120} aria-label="Nombre de tu negocio"
              placeholder="Nombre de tu negocio o marca"
              className="flex-1 rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal" />
            <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night hover:opacity-90">Crear espacio</button>
          </form>
        </section>
      ) : (
        <>
          <section className="mt-10">
            <p className="text-sm text-mute">Plan: {cuenta.plan === 'prueba' ? 'prueba gratis' : cuenta.plan === 'creadora' ? 'Creadora · todos los servicios, sin límites' : cuenta.plan}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{cuenta.nombre}</h1>
          </section>

          <section className="card mt-8 p-6" aria-labelledby="t-aprob">
            <h2 id="t-aprob" className="text-lg font-semibold">Para aprobar</h2>
            <p className="mt-1 text-sm text-mute">Lo sensible espera acá antes de salir. Nada se publica sin tu visto bueno.</p>
            {pendientes && pendientes.length > 0 ? (
              <ul className="mt-5 space-y-4">
                {pendientes.map((a) => (
                  <li key={a.id} className="rounded-xl border border-line p-4">
                    <p className="text-xs text-mute">{canales[a.canal] ?? 'Otro'}</p>
                    <p className="mt-1 font-medium">{a.titulo}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-mute">{a.contenido}</p>
                    {puedeDecidir && (
                      <form action={decidir} className="mt-4 flex flex-wrap gap-2">
                        <input type="hidden" name="id" value={a.id} />
                        <button name="estado" value="aprobada" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-night">Aprobar</button>
                        <button name="estado" value="cambios" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">Pedir cambios</button>
                        <button name="estado" value="rechazada" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">Rechazar</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-line p-6 text-center text-sm text-mute">
                No hay nada esperando. Cuando tu equipo tenga algo para revisar, aparece acá.
              </p>
            )}
          </section>

          <section className="card mt-6 p-6" aria-labelledby="t-act">
            <h2 id="t-act" className="text-lg font-semibold">Actividad reciente</h2>
            {actividad && actividad.length > 0 ? (
              <ul className="mt-4 divide-y divide-line text-sm">
                {actividad.map((r) => (
                  <li key={r.id} className="flex justify-between py-2">
                    <span>{r.accion.replaceAll('_', ' ')}</span>
                    <time className="text-mute" dateTime={r.creado_en}>
                      {new Date(r.creado_en).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-mute">Todavía no hay actividad.</p>
            )}
          </section>
        </>
      )}
    </main>
  )
}
