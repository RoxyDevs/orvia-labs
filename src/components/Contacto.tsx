import { Mail, MessageCircle } from 'lucide-react'
import { brand, contactHref } from '@/config/brand'

export default function Contacto() {
  const hasChannel = Boolean(brand.whatsapp || brand.contactEmail)

  return (
    <section id="contacto" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <div className="card relative overflow-hidden p-8 text-center sm:p-14">
        <div className="aurora-glow opacity-60" aria-hidden="true" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Contanos qué te quita tiempo y armamos tu equipo.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-mute">
            Escribile a nuestro equipo de soporte y te respondemos a la brevedad. Sin compromiso y sin letra chica.
          </p>

          {hasChannel ? (
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {brand.whatsapp && (
                <a
                  href={contactHref()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-night transition-opacity hover:opacity-90"
                >
                  <MessageCircle size={18} aria-hidden="true" /> Escribir por WhatsApp
                </a>
              )}
              {brand.contactEmail && (
                <a
                  href={`mailto:${brand.contactEmail}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-7 py-3.5 text-sm font-semibold transition-colors hover:bg-raised"
                >
                  <Mail size={18} aria-hidden="true" /> {brand.contactEmail}
                </a>
              )}
            </div>
          ) : (
            <p className="mt-8 text-sm text-mute">Estamos activando nuestros canales de soporte. Volvé en unas horas.</p>
          )}
        </div>
      </div>
    </section>
  )
}
