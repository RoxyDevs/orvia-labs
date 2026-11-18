import Link from 'next/link'
import Logo from '@/components/Logo'
import Footer from '@/components/Footer'

interface LegalPageProps {
  title: string
  updated: string
  children: React.ReactNode
}

export default function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Orvia, inicio">
            <Logo />
          </Link>
          <Link href="/" className="text-sm text-mute hover:text-ink">
            Volver al inicio
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-mute">Última actualización: {updated}</p>
        <div className="mt-10 space-y-8 text-[0.95rem] leading-7 text-mute [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
          {children}
        </div>
      </main>
      <Footer />
    </>
  )
}
