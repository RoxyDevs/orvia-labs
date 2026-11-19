import type { Metadata } from 'next'
import Link from 'next/link'
import Logo from '@/components/Logo'
import { authConfigurada } from '@/lib/supabase/config'
import FormularioIngreso from './FormularioIngreso'

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false } }

export default function IngresarPage({ searchParams }: { searchParams: { modo?: string } }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" aria-label="Volver al inicio"><Logo /></Link>
      <div className="card mt-8 p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Tu panel de Orvia</h1>
        <p className="mt-2 text-sm text-mute">
          Todo tu equipo de agentes en un solo lugar. Por seguridad, después de ingresar te pedimos un segundo paso con tu celular.
        </p>
        {authConfigurada ? (
          <FormularioIngreso modoInicial={searchParams.modo === 'crear' ? 'crear' : 'ingresar'} />
        ) : (
          <p className="mt-6 rounded-xl border border-line p-4 text-sm text-mute">
            El panel todavía no está activado en este entorno. Falta configurar la conexión de acceso (ver docs/PANEL.md).
          </p>
        )}
      </div>
    </main>
  )
}
