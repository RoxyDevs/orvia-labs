import type { Metadata } from 'next'
import Verificacion from './Verificacion'

export const metadata: Metadata = { title: 'Verificación en dos pasos', robots: { index: false } }

export default function SeguridadPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Verificación en dos pasos</h1>
        <p className="mt-2 text-sm text-mute">
          Protege tu cuenta aunque alguien conozca tu contraseña. Es obligatoria para entrar al panel.
        </p>
        <Verificacion />
      </div>
    </main>
  )
}
