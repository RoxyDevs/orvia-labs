import Link from 'next/link'
import Logo from '@/components/Logo'

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <Logo className="justify-center" />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">No encontramos esa página.</h1>
        <p className="mt-3 text-mute">Puede que el enlace haya cambiado.</p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night"
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  )
}
