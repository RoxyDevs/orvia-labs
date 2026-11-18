import { ChevronDown } from 'lucide-react'
import { brand } from '@/config/brand'

const items = [
  {
    q: '¿Quién me atiende, una persona o una IA?',
    a: `Los agentes son de inteligencia artificial y se presentan como tales. Detrás hay una persona, ${brand.founder.name}, que los configura, los supervisa y te atiende directamente cuando el caso lo pide.`,
  },
  {
    q: '¿Cómo se paga?',
    a: 'Con suscripción de Mercado Pago, en pesos. Los precios están expresados en dólares de referencia y se actualizan cada trimestre, con aviso de 30 días. El plan anual congela el valor en pesos durante todo el año.',
  },
  {
    q: '¿Qué son los costos de WhatsApp (Meta)?',
    a: 'WhatsApp cobra una tarifa por mensaje después de un cupo gratuito mensual. Ese costo va por separado, se paga directo a Meta y no le sumamos ningún recargo. Antes de contratar te mostramos una estimación según tu volumen.',
  },
  {
    q: '¿Puedo cancelar cuando quiera?',
    a: 'En el plan mensual, sí: cancelás desde Mercado Pago o escribiéndonos, y no hay permanencia. El plan anual se paga por adelantado y tiene dos meses gratis.',
  },
  {
    q: '¿Qué pasa con los datos de mis clientes?',
    a: 'Usamos la información solo para dar el servicio que contrataste y no la vendemos. Podés pedir acceso, corrección o eliminación cuando quieras. Está explicado en la política de privacidad.',
  },
  {
    q: '¿Y si necesito algo que no está en los planes?',
    a: 'Armamos soluciones a medida. Empezamos con un diagnóstico de USD 200 que se descuenta del proyecto.',
  },
]

export default function Faq() {
  return (
    <section id="faq" className="border-t border-line bg-panel/40">
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-24">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Preguntas frecuentes.</h2>
        <div className="mt-10 divide-y divide-line border-y border-line">
          {items.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-mute transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-sm text-mute">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
