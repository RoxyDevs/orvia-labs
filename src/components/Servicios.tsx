'use client'

import { useState } from 'react'
import { Check, Clock } from 'lucide-react'
import { annualUsd, modules, plans, trial, type Cycle } from '@/config/services'
import { contactHref } from '@/config/brand'
import { checkoutLinks } from '@/lib/checkout'
import { formatArsApprox, formatUsd } from '@/lib/format'
import { fmt, showsArs, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'
import { cn } from '@/lib/utils'

export default function Servicios({ lang, t }: { lang: Locale; t: Dictionary['services'] }) {
  const [cycle, setCycle] = useState<Cycle>('mensual')
  const cycles: { id: Cycle; label: string }[] = [
    { id: 'mensual', label: t.monthly },
    { id: 'anual', label: t.annual },
  ]

  return (
    <section id="servicios" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h2>
        <p className="mt-4 text-lg text-mute">
          {fmt(t.intro, { days: trial.days })}
        </p>
      </div>

      <div
        role="group"
        aria-label={t.cycleLabel}
        className="mt-8 inline-flex rounded-full border border-line bg-panel p-1"
      >
        {cycles.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={cycle === c.id}
            onClick={() => setCycle(c.id)}
            className={cn(
              'rounded-full px-5 py-2 text-sm font-medium transition-colors',
              cycle === c.id ? 'bg-ink text-night' : 'text-mute hover:text-ink',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const text = t.plans[plan.id]
          const price = cycle === 'mensual' ? plan.monthlyUsd : annualUsd(plan.monthlyUsd)
          const listPrice =
            plan.listMonthlyUsd === undefined
              ? null
              : cycle === 'mensual'
                ? plan.listMonthlyUsd
                : annualUsd(plan.listMonthlyUsd)
          const ars = showsArs(lang) ? formatArsApprox(price) : null
          const links = checkoutLinks(
            plan.id,
            cycle,
            lang,
            fmt(t.waPlan, { plan: text.name, cycle: t.cycleWord[cycle] }),
          )

          return (
            <li
              key={plan.id}
              className={cn(
                'card flex flex-col p-6',
                plan.featured && 'border-aurora-violet/60 shadow-[0_0_0_1px_rgba(139,124,255,0.35)]',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold">{text.name}</h3>
                {text.badge && (
                  <span className="shrink-0 rounded-full bg-aurora px-2.5 py-1 text-xs font-semibold text-night">
                    {text.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-mute">{text.tagline}</p>

              <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-tight">{formatUsd(price, lang)}</span>
                <span className="text-sm text-mute">{cycle === 'mensual' ? t.perMonth : t.perYear}</span>
                {listPrice !== null && (
                  <span className="text-sm text-mute line-through">{formatUsd(listPrice, lang)}</span>
                )}
              </p>
              {ars && <p className="text-xs text-mute">{fmt(t.approxArs, { ars })}</p>}

              <ul className="mt-6 space-y-2.5 text-sm">
                {text.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5">
                    <Check size={16} className="mt-0.5 shrink-0 text-aurora-teal" aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              {text.note && <p className="mt-4 text-xs text-mute">{text.note}</p>}

              <div className="mt-auto flex flex-col gap-2 pt-6">
                {links.mercadoPago ? (
                  <a
                    href={links.mercadoPago}
                    className="rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
                  >
                    {t.tryMp}
                  </a>
                ) : (
                  <a
                    href={links.consult}
                    className="rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
                  >
                    {t.tryConsult}
                  </a>
                )}
                {links.paypal && (
                  <a
                    href={links.paypal}
                    className="rounded-full border border-line px-5 py-3 text-center text-sm font-semibold transition-colors hover:bg-raised"
                  >
                    {t.tryPaypal}
                  </a>
                )}
                <p className="text-center text-xs text-mute">
                  {fmt(t.trialNote, { days: trial.days })}
                </p>
              </div>
            </li>
          )
        })}

        <li className="card flex flex-col border-dashed p-6">
          <h3 className="text-lg font-semibold">{t.custom.name}</h3>
          <p className="mt-1 text-sm text-mute">{t.custom.tagline}</p>
          <p className="mt-6 text-3xl font-semibold tracking-tight">{t.custom.price}</p>
          <p className="mt-6 text-sm text-mute">{t.custom.detail}</p>
          <div className="mt-auto pt-6">
            <a
              href={contactHref(t.custom.wa)}
              className="block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold transition-colors hover:bg-raised"
            >
              {t.custom.cta}
            </a>
          </div>
        </li>
      </ul>

      <div className="card mt-10 p-6 sm:p-8">
        <h3 className="text-lg font-semibold">{t.modulesTitle}</h3>
        <p className="mt-1 text-sm text-mute">
          {t.modulesIntro}
        </p>
        <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {modules.map((m, i) => (
            <li key={i} className="flex items-center justify-between gap-4 border-b border-line pb-3 text-sm">
              <span className={cn(!m.available && 'text-mute')}>
                {t.modules[i]}
                {!m.available && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-raised px-2 py-0.5 text-xs text-mute">
                    <Clock size={12} aria-hidden="true" /> {t.comingSoon}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-medium">{fmt(t.modulePrice, { price: formatUsd(m.monthlyUsd, lang) })}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
