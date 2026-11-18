import { Bot } from 'lucide-react'

/** Ejemplo ilustrativo de una conversación con el agente de Recepción. */
export default function ChatEjemplo() {
  return (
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
          ¡Hola! El jueves tenemos 16:00 y 17:30. ¿Cuál te queda mejor? Te pido nombre y teléfono para
          reservarlo.
        </p>
        <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-raised px-4 py-2.5">17:30. Soy Marcela, 555 0123.</p>
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-aurora px-4 py-2.5 font-medium text-night">
          Listo, Marcela. Quedó anotado y le avisé al equipo. ¡Te esperamos!
        </p>
      </div>
      <figcaption className="mt-5 text-xs text-mute">
        Ejemplo ilustrativo. Cada asistente se configura con la información de tu negocio o tu marca.
      </figcaption>
    </figure>
  )
}
