'use client'

import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import Logo from '@/components/Logo'

const links = [
  { href: '#servicios', label: 'Servicios' },
  { href: '#equipo', label: 'El equipo' },
  { href: '#simulador', label: 'Simulador' },
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#faq', label: 'Preguntas' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-night/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Principal">
        <a href="#top" aria-label="Orvia, inicio">
          <Logo />
        </a>

        <ul className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-sm text-mute transition-colors hover:text-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <a href="/ingresar" className="text-sm text-mute transition-colors hover:text-ink">
            Iniciar sesión
          </a>
          <a
            href="/ingresar?modo=crear"
            className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night transition-opacity hover:opacity-90"
          >
            Crear cuenta
          </a>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-ink md:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div id="menu-movil" className="border-t border-line bg-night px-4 pb-4 md:hidden">
          <ul className="flex flex-col py-2">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="block py-3 text-base text-ink"
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <a
              href="/ingresar?modo=crear"
              className="block rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night"
            >
              Crear cuenta
            </a>
            <a
              href="/ingresar"
              className="block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold"
            >
              Iniciar sesión
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
