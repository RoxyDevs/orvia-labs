import ChatEjemplo from '@/components/ChatEjemplo'
import type { Dictionary } from '@/i18n/dictionaries/es'
import { BarChart3, CalendarDays, Headset, MessageSquareText, Settings2, UserRound } from 'lucide-react'

const agents = [
  { id: 'reception', icon: Headset },
  { id: 'content', icon: CalendarDays },
  { id: 'ops', icon: Settings2 },
  { id: 'analyst', icon: BarChart3 },
  { id: 'sales', icon: MessageSquareText },
] as const

export default function Equipo({ t }: { t: Dictionary['team'] }) {
  return (
    <section id="equipo" className="border-t border-line bg-panel/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
        <div className="grid items-center gap-10 md:grid-cols-2">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-4 text-lg text-mute">
            {t.intro}
          </p>
        </div>
        <ChatEjemplo t={t.chat} />
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map(({ id, icon: Icon }) => (
            <li key={id} className="card p-6">
              <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-raised text-aurora-teal">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold">
                {t.roles[id].role} <span className="ml-1 text-xs font-normal text-mute">{t.aiAgent}</span>
              </h3>
              <p className="mt-2 text-sm text-mute">{t.roles[id].text}</p>
            </li>
          ))}
          <li className="card border-aurora-violet/40 p-6">
            <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-aurora text-night">
              <UserRound size={20} aria-hidden="true" />
            </span>
            <h3 className="text-base font-semibold">
              {t.direction.role} <span className="ml-1 text-xs font-normal text-mute">{t.person}</span>
            </h3>
            <p className="mt-2 text-sm text-mute">{t.direction.text}</p>
          </li>
        </ul>
      </div>
    </section>
  )
}
