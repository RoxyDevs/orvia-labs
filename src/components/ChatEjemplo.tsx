import { Bot } from 'lucide-react'
import type { Dictionary } from '@/i18n/dictionaries/es'

/** Ejemplo ilustrativo de una conversación con el agente de Recepción. */
export default function ChatEjemplo({ t }: { t: Dictionary['team']['chat'] }) {
  return (
    <figure className="card relative p-5 shadow-2xl shadow-black/40" aria-label={t.aria}>
      <div className="mb-4 flex items-center gap-3 border-b border-line pb-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-aurora text-night">
          <Bot size={18} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold">{t.title}</p>
          <p className="text-xs text-mute">{t.sub}</p>
        </div>
      </div>
      <div className="space-y-3 text-sm">
        <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">{t.m1}</p>
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">{t.m2}</p>
        <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">{t.m3}</p>
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">{t.m4}</p>
      </div>
      <figcaption className="mt-5 text-xs text-mute">{t.caption}</figcaption>
    </figure>
  )
}
