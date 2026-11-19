import { ChevronDown } from 'lucide-react'
import { trial } from '@/config/services'
import { fmt } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

export default function Faq({ t }: { t: Dictionary['faq'] }) {
  return (
    <section id="faq" className="border-t border-line bg-panel/40">
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-24">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h2>
        <div className="mt-10 divide-y divide-line border-y border-line">
          {t.items.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-mute transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-sm text-mute">{fmt(item.a, { days: trial.days })}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
