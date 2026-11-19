import { Check, ShieldCheck, UserCheck, Lock, BadgeDollarSign } from 'lucide-react'
import { contactHref } from '@/config/brand'
import { trial } from '@/config/services'
import { fmt, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

/** Textos nuevos de la vista previa. Si se aprueba el diseño, pasan a los 11 diccionarios. */
const TEXTO = {
  es: {
    example: 'Ejemplo de tu panel',
    pending: 'Para aprobar',
    c1: { tag: 'Instagram', title: 'Idea de publicación', body: 'Tres errores al fijar precios en dólares, y cómo evitarlos.' },
    c2: { tag: 'WhatsApp', title: 'Respuesta propuesta', body: 'Atendemos de lunes a sábado de 9 a 19. ¿Querés que te reserve un turno?' },
    approve: 'Aprobar',
    edit: 'Pedir cambios',
    trust: [
      'Nada se publica ni se envía sin tu aprobación',
      'Precios en dólares y sin costo de alta',
      'Acceso con verificación en dos pasos',
      'Los datos de cada cuenta están separados',
    ],
  },
  en: {
    example: 'Example of your dashboard',
    pending: 'To approve',
    c1: { tag: 'Instagram', title: 'Post idea', body: 'Three mistakes when pricing in dollars, and how to avoid them.' },
    c2: { tag: 'WhatsApp', title: 'Suggested reply', body: 'We are open Monday to Saturday, 9 to 7. Want me to book you a slot?' },
    approve: 'Approve',
    edit: 'Request changes',
    trust: [
      'Nothing is published or sent without your approval',
      'Prices in dollars, no setup fee',
      'Two-step verification to sign in',
      'Each account’s data is kept separate',
    ],
  },
}

export default function HeroSobrio({
  lang, t, assistant,
}: { lang: Locale; t: Dictionary['hero']; assistant: Dictionary['assistant'] }) {
  const x = lang === 'es' ? TEXTO.es : TEXTO.en
  const chips = [fmt(t.chipTrial, { days: trial.days }), t.chipHuman, t.chipNoLock]
  const iconos = [UserCheck, BadgeDollarSign, Lock, ShieldCheck]
  return (
    <section id="top" className="border-b border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:pb-20 md:pt-20">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            {t.titleA}
            <span className="text-aurora">{t.titleB}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-mute">{t.body}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#servicios" className="rounded-full bg-ink px-7 py-3.5 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90">{t.ctaPlans}</a>
            <a href={contactHref(assistant.waMessage)} className="rounded-full border border-line bg-panel px-7 py-3.5 text-center text-sm font-semibold transition-colors hover:bg-raised">{t.ctaSupport}</a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
            {chips.map((c) => (
              <li key={c} className="inline-flex items-center gap-2">
                <Check size={16} className="text-aurora-teal" aria-hidden="true" />{c}
              </li>
            ))}
          </ul>
        </div>

        <figure aria-label={x.example}>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-raised/60 px-5 py-3">
              <span className="text-sm font-semibold">{x.pending}</span>
              <span className="text-xs text-mute">{x.example}</span>
            </div>
            <div className="space-y-3 p-4">
              {[x.c1, x.c2].map((c) => (
                <div key={c.tag} className="rounded-xl border border-line bg-night p-4">
                  <div className="flex items-center justify-between text-xs text-mute">
                    <span className="font-medium text-aurora-teal">{c.tag}</span>
                    <span>{c.title}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{c.body}</p>
                  <div className="mt-3 flex gap-2">
                    <span className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-night">{x.approve}</span>
                    <span className="rounded-full border border-line px-4 py-1.5 text-xs font-medium text-mute">{x.edit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </figure>
      </div>

      <ul className="mx-auto grid max-w-6xl gap-x-8 gap-y-4 border-t border-line px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {x.trust.map((txt, i) => {
          const Icono = iconos[i]
          return (
            <li key={txt} className="flex items-start gap-3 text-sm text-mute">
              <Icono size={18} className="mt-0.5 shrink-0 text-aurora-teal" aria-hidden="true" />
              <span>{txt}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
