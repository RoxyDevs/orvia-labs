import Link from 'next/link'
import Logo from '@/components/Logo'
import { brand } from '@/config/brand'

const socials = [
  { label: 'TikTok', href: brand.social.tiktok },
  { label: 'Instagram', href: brand.social.instagram },
  { label: 'LinkedIn', href: brand.social.linkedin },
].filter((s) => s.href)

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm text-mute">{brand.tagline}</p>
          <p className="mt-3 text-sm text-mute">
            {brand.founder.fullName} · {brand.founder.role}
            <br />
            {brand.location}
          </p>
        </div>

        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-mute">
          <Link href="/terminos" className="hover:text-ink">
            Términos del servicio
          </Link>
          <Link href="/privacidad" className="hover:text-ink">
            Política de privacidad
          </Link>
          {socials.map((s) => (
            <a key={s.label} href={s.href} rel="noopener noreferrer" target="_blank" className="hover:text-ink">
              {s.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="border-t border-line px-4 py-5 text-center text-xs text-mute">
        © {year} {brand.descriptor}
        {brand.legalName ? ` · ${brand.legalName}` : ''}
        {brand.cuit ? ` · CUIT ${brand.cuit}` : ''}
      </div>
    </footer>
  )
}
