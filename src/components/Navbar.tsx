'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Globe, Menu, X } from 'lucide-react'
import Logo from '@/components/Logo'
import { createClient } from '@/lib/supabase/browser'
import { authConfigurada } from '@/lib/supabase/config'
import { defaultLocale, isLocale, localeInfo, localizedPath, locales, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

interface NavbarProps {
  lang: Locale
  t: Dictionary['nav']
}

/** Quita el prefijo de idioma de la ruta visible para poder cambiar de idioma en la misma página. */
function basePath(pathname: string, lang: Locale): string {
  const first = pathname.split('/')[1]
  if (lang !== defaultLocale && isLocale(first) && first === lang) {
    return pathname.slice(lang.length + 1) || '/'
  }
  return pathname || '/'
}

function LanguageSwitcher({ lang, label, className }: { lang: Locale; label: string; className?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  return (
    <label className={className}>
      <span className="sr-only">{label}</span>
      <span className="relative inline-flex items-center">
        <Globe size={15} className="pointer-events-none absolute left-2.5 text-mute" aria-hidden="true" />
        <select
          value={lang}
          onChange={(e) => {
            const next = e.target.value as Locale
            document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`
            router.push(localizedPath(next, basePath(pathname, lang)))
          }}
          className="appearance-none rounded-full border border-line bg-panel py-1.5 pl-8 pr-3 text-sm text-ink outline-none focus:border-aurora-teal"
        >
          {locales.map((l) => (
            <option key={l} value={l}>
              {localeInfo[l].name}
            </option>
          ))}
        </select>
      </span>
    </label>
  )
}

export default function Navbar({ lang, t }: NavbarProps) {
  const [open, setOpen] = useState(false)
  const [signedIn, setSignedIn] = useState(false)

  // Solo cambia lo que se muestra: el acceso real al panel lo protege el servidor.
  useEffect(() => {
    if (!authConfigurada) return
    const supabase = createClient()
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)))
    return () => sub.subscription.unsubscribe()
  }, [])

  const links = [
    { href: '#servicios', label: t.services },
    { href: '#equipo', label: t.team },
    { href: '#simulador', label: t.simulator },
    { href: '#como-funciona', label: t.how },
    { href: '#faq', label: t.faq },
  ]
  const login = localizedPath(lang, '/ingresar')
  const signup = `${login}?modo=crear`
  const panel = localizedPath(lang, '/panel')

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-night/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6" aria-label={t.main}>
        <a href="#top" aria-label={t.home}>
          <Logo />
        </a>

        <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-sm text-mute transition-colors hover:text-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher lang={lang} label={t.language} />
          {signedIn ? (
            <a
              href={panel}
              className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night transition-opacity hover:opacity-90"
            >
              {t.myPanel}
            </a>
          ) : (
            <>
              <a href={login} className="text-sm text-mute transition-colors hover:text-ink">
                {t.login}
              </a>
              <a
                href={signup}
                className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-night transition-opacity hover:opacity-90"
              >
                {t.signup}
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-ink lg:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          aria-label={open ? t.closeMenu : t.openMenu}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div id="menu-movil" className="border-t border-line bg-night px-4 pb-4 lg:hidden">
          <ul className="flex flex-col py-2">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block py-3 text-base text-ink" onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            {signedIn ? (
              <a href={panel} className="block rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night">
                {t.myPanel}
              </a>
            ) : (
              <>
                <a
                  href={signup}
                  className="block rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night"
                >
                  {t.signup}
                </a>
                <a href={login} className="block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold">
                  {t.login}
                </a>
              </>
            )}
            <LanguageSwitcher lang={lang} label={t.language} className="mt-2 self-start" />
          </div>
        </div>
      )}
    </header>
  )
}
