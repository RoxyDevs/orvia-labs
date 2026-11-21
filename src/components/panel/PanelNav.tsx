'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, CheckCheck, CreditCard, History, LayoutDashboard, Megaphone, Share2, Users } from 'lucide-react'
import { locales } from '@/i18n/config'
import { cn } from '@/lib/utils'

export interface NavLabels {
  home: string
  approvals: string
  team: string
  knowledge: string
  networks: string
  ugc: string
  history: string
  plan: string
}

interface Props {
  variant: 'side' | 'bar'
  /** Rutas ya con el prefijo de idioma, en este orden: inicio, aprobaciones, equipo, redes, ugc, conocimiento, historial, plan. */
  hrefs: [string, string, string, string, string, string, string, string]
  /** Solo las cuentas de creadores UGC ven el tablero de marcas. */
  mostrarUgc: boolean
  labels: NavLabels
  pending: number
  ariaLabel: string
}

const SUFIJOS = ['/panel', '/panel/aprobaciones', '/panel/equipo', '/panel/redes', '/panel/ugc', '/panel/conocimiento', '/panel/historial', '/panel/plan']
const ICONOS = [LayoutDashboard, CheckCheck, Users, Share2, Megaphone, BookOpen, History, CreditCard]
const PREFIJO = new RegExp(`^/(${locales.join('|')})(?=/|$)`)

export default function PanelNav({ variant, hrefs, labels, pending, ariaLabel, mostrarUgc }: Props) {
  const visible = usePathname().replace(PREFIJO, '') || '/'
  const textos = [labels.home, labels.approvals, labels.team, labels.networks, labels.ugc, labels.knowledge, labels.history, labels.plan]

  return (
    <nav aria-label={ariaLabel} className={variant === 'side' ? '' : 'w-full'}>
      <ul className={variant === 'side' ? 'flex flex-col gap-1' : 'flex'}>
        {SUFIJOS.map((sufijo, i) => {
          if (sufijo === '/panel/ugc' && !mostrarUgc) return null
          const activo = i === 0 ? visible === sufijo : visible.startsWith(sufijo)
          const Icono = ICONOS[i]
          return (
            <li key={sufijo}>
              <Link
                href={hrefs[i]}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'relative flex items-center transition-colors',
                  variant === 'side'
                    ? 'gap-3 rounded-xl px-3 py-2.5 text-sm'
                    : 'min-w-0 flex-1 flex-col gap-1 px-1 py-2.5 text-[0.65rem]',
                  activo ? 'bg-raised text-ink' : 'text-mute hover:text-ink',
                )}
              >
                <Icono size={variant === 'side' ? 18 : 20} aria-hidden="true" className={activo ? 'text-aurora-teal' : ''} />
                <span>{textos[i]}</span>
                {i === 1 && pending > 0 && (
                  <span
                    className={cn(
                      'rounded-full bg-aurora px-1.5 text-[0.65rem] font-semibold leading-5 text-night',
                      variant === 'side' ? 'ml-auto' : 'absolute right-3 top-1.5',
                    )}
                  >
                    {pending}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
