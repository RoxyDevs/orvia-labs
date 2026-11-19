'use client'

import { useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { contactHref } from '@/config/brand'
import { trial } from '@/config/services'
import { fmt } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/es'

/**
 * Asistente de preguntas frecuentes. No usa IA ni servidores: muestra las respuestas ya escritas
 * y, cuando la persona quiere hablar con alguien, la lleva a WhatsApp.
 */
export default function AsistenteFaq({ t, faq }: { t: Dictionary['assistant']; faq: Dictionary['faq'] }) {
  const faqItems = faq.items
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const item = selected === null ? null : faqItems[selected]

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label={t.aria}
          className="card flex max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden shadow-2xl shadow-black/50"
        >
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold">{t.title}</p>
              <p className="text-xs text-mute">{t.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.close}
              className="rounded-full p-1.5 text-mute transition-colors hover:bg-raised hover:text-ink"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="space-y-3 overflow-y-auto px-4 py-4 text-sm">
            {item ? (
              <>
                <p className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">
                  {item.q}
                </p>
                <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">{fmt(item.a, { days: trial.days })}</p>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs font-medium text-aurora-teal hover:underline"
                >
                  {t.seeOthers}
                </button>
              </>
            ) : (
              <>
                <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">
                  {t.hello}
                </p>
                <ul className="flex flex-col gap-2">
                  {faqItems.map((f, i) => (
                    <li key={f.q}>
                      <button
                        type="button"
                        onClick={() => setSelected(i)}
                        className="w-full rounded-xl border border-line px-3 py-2 text-left transition-colors hover:bg-raised"
                      >
                        {f.q}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <footer className="border-t border-line p-3">
            <a
              href={contactHref(t.waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-night transition-opacity hover:opacity-90"
            >
              <MessageCircle size={16} aria-hidden="true" /> {t.whatsapp}
            </a>
          </footer>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? t.close : t.open}
        className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-night shadow-lg shadow-black/40 transition-opacity hover:opacity-90"
      >
        <MessageCircle size={18} aria-hidden="true" />
        {open ? t.closeShort : t.openShort}
      </button>
    </div>
  )
}
