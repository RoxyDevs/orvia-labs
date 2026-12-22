import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

interface LogoProps {
  className?: string
  /** Si es false, muestra solo el isotipo (el nodo eje). */
  withWord?: boolean
}

/**
 * Isotipo de YGGRA, el "nodo eje": un eje vertical con tres ramas arriba y tres raíces abajo,
 * en espejo, unidas por un nodo central bioluminiscente. Vectorial, sin archivos externos.
 */
export function Isotipo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 34" aria-hidden="true" focusable="false" className={className}>
      <g fill="none" stroke="var(--oro)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M15 2v30" />
        <path d="M15 17c0-6-4-9-10-11M15 17c0-6 4-9 10-11" />
        <path d="M15 17c0 6-4 9-10 11M15 17c0 6 4 9 10 11" opacity=".55" />
      </g>
      <circle cx="15" cy="17" r="2.8" fill="var(--bio)" />
    </svg>
  )
}

/** Logo de YGGRA: isotipo + logotipo en Fraunces, con la doble G unida por una línea de oro. */
export default function Logo({ className, withWord = true }: LogoProps) {
  return (
    <span className={cn('inline-flex h-9 items-center gap-2.5 text-ink', className)}>
      <Isotipo className="h-full w-auto py-0.5" />
      {withWord ? (
        <span className="font-display text-[1.45rem] leading-none tracking-[0.06em]">
          <span className="sr-only">{brand.name}</span>
          <span aria-hidden="true">
            Y<span className="relative">GG<span className="absolute inset-x-[8%] bottom-[0.1em] h-px bg-oro" /></span>RA
          </span>
        </span>
      ) : (
        <span className="sr-only">{brand.name}</span>
      )}
    </span>
  )
}
