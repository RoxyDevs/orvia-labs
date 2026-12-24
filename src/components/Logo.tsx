import Image from 'next/image'
import { useId } from 'react'
import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

interface LogoProps {
  className?: string
  /** Si es false, muestra solo el isotipo simplificado. */
  withWord?: boolean
}

/**
 * Isotipo simplificado de YGGRA para tamaños chicos (menú, favicon, celular): el árbol del logo
 * reducido a tronco, ramas con nodos y raíces de circuito, de plata a azul eléctrico.
 * El árbol detallado (public/brand/yggra-arbol.webp) se usa solo donde hay espacio.
 */
export function Isotipo({ className }: { className?: string }) {
  const grad = `yggra-g${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e3e9ef" />
          <stop offset="0.55" stopColor="#8fb2ff" />
          <stop offset="1" stopColor="#3b74ff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${grad})`} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 26V5" />
        <path d="M20 21c0-5-5-8-11-10M20 21c0-5 5-8 11-10" />
        <path d="M20 16c-2-3-5-4-8-4.5M20 16c2-3 5-4 8-4.5" opacity=".8" />
        <path d="M20 25c0 3-3 5-7 5H6M20 25c0 3 3 5 7 5h7M20 25v10" />
      </g>
      <g fill="#5cd6ff">
        <circle cx="20" cy="4.5" r="2" />
        <circle cx="9" cy="11" r="1.7" />
        <circle cx="31" cy="11" r="1.7" />
      </g>
      <g fill="none" stroke="#5cd6ff" strokeWidth="1.4">
        <circle cx="5" cy="30" r="1.6" />
        <circle cx="35" cy="30" r="1.6" />
        <circle cx="20" cy="36.5" r="1.6" />
      </g>
    </svg>
  )
}

/** Logo de YGGRA: isotipo simplificado + logotipo del logo oficial (plata, geométrico). */
export default function Logo({ className, withWord = true }: LogoProps) {
  return (
    <span className={cn('inline-flex h-9 items-center gap-2.5', className)}>
      <Isotipo className="h-full w-auto" />
      {withWord ? (
        <Image
          src="/brand/yggra-logotipo.png"
          alt={brand.name}
          width={902}
          height={127}
          priority
          className="h-[1.05rem] w-auto"
        />
      ) : (
        <span className="sr-only">{brand.name}</span>
      )}
    </span>
  )
}
