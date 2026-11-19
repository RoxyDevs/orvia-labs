import { Check } from 'lucide-react'
import { contactHref } from '@/config/brand'
import { trial } from '@/config/services'
import { fmt } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'
import OrbeEquipo from '@/components/OrbeEquipo'

export default function Hero({ t, assistant, team }: { t: Dictionary['hero']; assistant: Dictionary['assistant']; team: Dictionary['team'] }) {
  const chips = [fmt(t.chipTrial, { days: trial.days }), t.chipHuman, t.chipNoLock]
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="aurora-glow" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:pb-28 md:pt-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1 text-xs font-medium text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-aurora-teal" aria-hidden="true" />
            {t.pill}
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {t.titleA}
            <span className="text-aurora">{t.titleB}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-mute">{t.body}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#servicios"
              className="rounded-full bg-ink px-7 py-3.5 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
            >
              {t.ctaPlans}
            </a>
            <a
              href={contactHref(assistant.waMessage)}
              className="rounded-full border border-line px-7 py-3.5 text-center text-sm font-semibold text-ink transition-colors hover:bg-raised"
            >
              {t.ctaSupport}
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
            {chips.map((c) => (
              <li key={c} className="inline-flex items-center gap-2">
                <Check size={16} className="text-aurora-teal" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        </div>

        <OrbeEquipo t={team} />
      </div>
    </section>
  )
}
