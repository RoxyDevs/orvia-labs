'use client'

import { useState } from 'react'
import { Check, Clock } from 'lucide-react'
import { annualUsd, custom, modules, plans, trial, type Cycle } from '@/config/services'
import { contactHref } from '@/config/brand'
import { checkoutLinks } from '@/lib/checkout'
import { formatArsApprox, formatUsd } from '@/lib/format'
import { cn } from '@/lib/utils'

const cycles: { id: Cycle; label: string }[] = [
  { id: 'mensual', label: 'Mensual' },
  { id: 'anual', label: 'Anual · 2 meses gratis' },
]

export default function Servicios() {
  const [cycle, setCycle] = useState<Cycle>('mensual')

  return (
    <section id="servicios" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Elegí lo que necesita tu negocio o tu marca.</h2>
        <p className="mt-4 text-lg text-mute">
          Suscripciones simples, sin costo de alta durante el lanzamiento. Los precios son de referencia en
          dólares. Probá cualquier plan {trial.days} días gratis y pagá con el medio disponible en tu país.
        </p>
      </div>

      <div
        role="group"
        aria-label="Ciclo de facturación"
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
          const price = cycle === 'mensual' ? plan.monthlyUsd : annualUsd(plan.monthlyUsd)
          const listPrice =
            plan.listMonthlyUsd === undefined
              ? null
              : cycle === 'mensual'
                ? plan.listMonthlyUsd
                : annualUsd(plan.listMonthlyUsd)
          const ars = formatArsApprox(price)
          const links = checkoutLinks(plan.id, plan.name, cycle)

          return (
            <li
              key={plan.id}
              className={cn(
                'card flex flex-col p-6',
                plan.featured && 'border-aurora-violet/60 shadow-[0_0_0_1px_rgba(139,124,255,0.35)]',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                {plan.badge && (
                  <span className="shrink-0 rounded-full bg-aurora px-2.5 py-1 text-xs font-semibold text-night">
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-mute">{plan.tagline}</p>

              <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-tight">{formatUsd(price)}</span>
                <span className="text-sm text-mute">{cycle === 'mensual' ? 'por mes' : 'por año'}</span>
                {listPrice !== null && (
                  <span className="text-sm text-mute line-through">{formatUsd(listPrice)}</span>
                )}
              </p>
              {ars && <p className="text-xs text-mute">Aprox. {ars} en pesos</p>}

              <ul className="mt-6 space-y-2.5 text-sm">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5">
                    <Check size={16} className="mt-0.5 shrink-0 text-aurora-teal" aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              {plan.note && <p className="mt-4 text-xs text-mute">{plan.note}</p>}

              <div className="mt-auto flex flex-col gap-2 pt-6">
                {links.mercadoPago ? (
                  <a
                    href={links.mercadoPago}
                    className="rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
                  >
                    Probar gratis con Mercado Pago
                  </a>
                ) : (
                  <a
                    href={links.consult}
                    className="rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
                  >
                    Quiero probarlo gratis
                  </a>
                )}
                {links.paypal && (
                  <a
                    href={links.paypal}
                    className="rounded-full border border-line px-5 py-3 text-center text-sm font-semibold transition-colors hover:bg-raised"
                  >
                    Probar gratis con PayPal
                  </a>
                )}
                <p className="text-center text-xs text-mute">
                  {trial.days} días gratis. Si cancelás antes, no pagás.
                </p>
              </div>
            </li>
          )
        })}

        <li className="card flex flex-col border-dashed p-6">
          <h3 className="text-lg font-semibold">{custom.name}</h3>
          <p className="mt-1 text-sm text-mute">{custom.tagline}</p>
          <p className="mt-6 text-3xl font-semibold tracking-tight">Consultar</p>
          <p className="mt-6 text-sm text-mute">{custom.detail}</p>
          <div className="mt-auto pt-6">
            <a
              href={contactHref('Hola, quiero una solución a medida con Orvia.')}
              className="block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold transition-colors hover:bg-raised"
            >
              Contame tu caso
            </a>
          </div>
        </li>
      </ul>

      <div className="card mt-10 p-6 sm:p-8">
        <h3 className="text-lg font-semibold">Sumá módulos al Asistente de WhatsApp</h3>
        <p className="mt-1 text-sm text-mute">
          Si no necesitás todo el Asistente Completo, armalo a tu medida sobre el Asistente base.
        </p>
        <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {modules.map((m) => (
            <li key={m.name} className="flex items-center justify-between gap-4 border-b border-line pb-3 text-sm">
              <span className={cn(!m.available && 'text-mute')}>
                {m.name}
                {!m.available && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-raised px-2 py-0.5 text-xs text-mute">
                    <Clock size={12} aria-hidden="true" /> Próximamente
                  </span>
                )}
              </span>
              <span className="shrink-0 font-medium">+{formatUsd(m.monthlyUsd)} por mes</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
