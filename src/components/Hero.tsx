import { Bot, Check } from 'lucide-react'
import { brand, contactHref } from '@/config/brand'
import { trial } from '@/config/services'

const chips = [
  `${trial.days} días de prueba gratis`,
  'Agentes de IA, con supervisión humana',
  'Sin permanencia en el plan mensual',
]

export default function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="aurora-glow" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:pb-28 md:pt-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1 text-xs font-medium text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-aurora-teal" aria-hidden="true" />
            Para pymes, creadores y figuras públicas de toda Latinoamérica
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Tu equipo de IA para <span className="text-aurora">atender, publicar y automatizar.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-mute">
            {brand.name} pone agentes de IA a trabajar en tu WhatsApp, tus redes y tus procesos, para que
            vos te ocupes de tu negocio o tu marca. Sin contratar a nadie, con abono mensual en dólares y prueba gratis.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#servicios"
              className="rounded-full bg-ink px-7 py-3.5 text-center text-sm font-semibold text-night transition-opacity hover:opacity-90"
            >
              Ver planes y precios
            </a>
            <a
              href={contactHref()}
              className="rounded-full border border-line px-7 py-3.5 text-center text-sm font-semibold text-ink transition-colors hover:bg-raised"
            >
              Hablar con soporte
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

        <figure className="card relative p-5 shadow-2xl shadow-black/40" aria-label="Ejemplo ilustrativo de conversación">
          <div className="mb-4 flex items-center gap-3 border-b border-line pb-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-aurora text-night">
              <Bot size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">Recepción · agente de IA</p>
              <p className="text-xs text-mute">Responde al instante</p>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">
              Hola, ¿tienen turno para el jueves por la tarde?
            </p>
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">
              ¡Hola! El jueves tenemos 16:00 y 17:30. ¿Cuál te queda mejor? Te pido nombre y teléfono
              para reservarlo.
            </p>
            <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">
              17:30. Soy Marcela, 555 0123.
            </p>
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">
              Listo, Marcela. Quedó anotado y le avisé al equipo. ¡Te esperamos!
            </p>
          </div>
          <figcaption className="mt-5 text-xs text-mute">Ejemplo ilustrativo. Cada asistente se configura con la información de tu negocio o tu marca.</figcaption>
        </figure>
      </div>
    </section>
  )
}
