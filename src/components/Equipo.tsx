import ChatEjemplo from '@/components/ChatEjemplo'
import { BarChart3, CalendarDays, Headset, MessageSquareText, Settings2, UserRound } from 'lucide-react'

const agents = [
  {
    icon: Headset,
    role: 'Recepción',
    text: 'Atiende consultas por WhatsApp, toma los datos y agenda.',
  },
  {
    icon: CalendarDays,
    role: 'Contenido',
    text: 'Arma el calendario de publicaciones y escribe textos y guiones.',
  },
  {
    icon: Settings2,
    role: 'Operaciones',
    text: 'Conecta emails, formularios y planillas para que las tareas se hagan solas.',
  },
  {
    icon: BarChart3,
    role: 'Analista',
    text: 'Resume cada semana qué consultas entraron y cómo viene el negocio.',
  },
  {
    icon: MessageSquareText,
    role: 'Comercial',
    text: 'Hace seguimiento de cada consulta para que ninguna se pierda.',
  },
]

export default function Equipo() {
  return (
    <section id="equipo" className="border-t border-line bg-panel/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
        <div className="grid items-center gap-10 md:grid-cols-2">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Un equipo que no duerme, con supervisión humana.
          </h2>
          <p className="mt-4 text-lg text-mute">
            Cada rol lo cumple un agente de IA, y siempre lo decimos. Todos trabajan bajo la supervisión
            de la dirección de Orvia, que revisa y decide lo importante.
          </p>
        </div>
        <ChatEjemplo />
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map(({ icon: Icon, role, text }) => (
            <li key={role} className="card p-6">
              <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-raised text-aurora-teal">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold">
                {role} <span className="ml-1 text-xs font-normal text-mute">agente de IA</span>
              </h3>
              <p className="mt-2 text-sm text-mute">{text}</p>
            </li>
          ))}
          <li className="card border-aurora-violet/40 p-6">
            <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-aurora text-night">
              <UserRound size={20} aria-hidden="true" />
            </span>
            <h3 className="text-base font-semibold">
              Dirección <span className="ml-1 text-xs font-normal text-mute">persona</span>
            </h3>
            <p className="mt-2 text-sm text-mute">
              Configura a los agentes, aprueba lo importante y atiende personalmente los casos que lo
              necesitan.
            </p>
          </li>
        </ul>
      </div>
    </section>
  )
}
