import Image from 'next/image'
import type { Dictionary } from '@/i18n/dictionaries/es'
import { BarChart3, CalendarDays, Headset, MessageSquareText, Settings2 } from 'lucide-react'

const agentes = [
  { id: 'reception', icon: Headset, a: '-90deg', d: '0s' },
  { id: 'content', icon: CalendarDays, a: '-18deg', d: '0.9s' },
  { id: 'ops', icon: Settings2, a: '54deg', d: '1.8s' },
  { id: 'analyst', icon: BarChart3, a: '126deg', d: '2.7s' },
  { id: 'sales', icon: MessageSquareText, a: '198deg', d: '3.6s' },
] as const

/** Núcleo de YGGRA con su equipo de agentes orbitando y conectados por señales. Solo CSS. */
export default function OrbeEquipo({ t }: { t: Dictionary['team'] }) {
  return (
    <div
      className="orbe-escena"
      role="img"
      aria-label={t.orbAria}
    >
      <span className="orbe-guia" style={{ ['--r' as string]: '34cqw' }} />
      <span className="orbe-guia orbe-guia-ext" style={{ ['--r' as string]: '47cqw' }} />

      <div className="orbe-anillo orbe-anillo-ext" aria-hidden="true">
        <span className="orbe-punto" style={{ ['--a' as string]: '20deg', ['--r' as string]: '47cqw' }} />
        <span className="orbe-punto" style={{ ['--a' as string]: '140deg', ['--r' as string]: '47cqw' }} />
        <span className="orbe-punto" style={{ ['--a' as string]: '260deg', ['--r' as string]: '47cqw' }} />
      </div>

      <div className="orbe-anillo" aria-hidden="true">
        {agentes.map(({ id, icon: Icon, a, d }) => {
          const rol = t.roles[id].role
          const vars = { ['--a' as string]: a, ['--r' as string]: '34cqw', ['--d' as string]: d }
          return (
            <div key={rol}>
              <span className="orbe-enlace" style={vars} />
              <div className="orbe-satelite" style={vars}>
                <div className="orbe-satelite-centro">
                  <div className="orbe-satelite-in">
                    <span className="orbe-agente">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="orbe-etiqueta">{rol}</span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="orbe-nucleo" aria-hidden="true">
        <Image src="/brand/yggra-arbol.webp" alt="" width={573} height={640} className="orbe-nucleo-logo" priority />
      </div>
    </div>
  )
}
