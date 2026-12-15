import Link from 'next/link'
import { headers } from 'next/headers'
import Logo from '@/components/Logo'
import { defaultLocale, isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export default async function NotFound() {
  const h = (await headers()).get('x-lang')
  const lang = isLocale(h) ? h : defaultLocale
  const t = getDictionary(lang).notFound
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <Logo className="justify-center" />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">{t.title}</h1>
        <p className="mt-3 text-mute">{t.text}</p>
        <Link
          href={localizedPath(lang, '/')}
          className="mt-8 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night"
        >
          {t.back}
        </Link>
      </div>
    </main>
  )
}
