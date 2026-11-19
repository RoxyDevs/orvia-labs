import { trial } from '@/config/services'
import { fmt } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

export default function ComoFunciona({ t }: { t: Dictionary['how'] }) {
  return (
    <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h2>
      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {t.steps.map((s, i) => (
          <li key={s.title} className="relative">
            <span className="text-aurora text-4xl font-semibold tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-mute">{fmt(s.text, { days: trial.days })}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
