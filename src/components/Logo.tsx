import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

interface LogoProps {
  className?: string
  withWord?: boolean
}

/** Marca propia de Orvia: un arco de aurora que cierra en un punto. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="orvia-mark" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34E0C0" />
          <stop offset="1" stopColor="#8B7CFF" />
        </linearGradient>
      </defs>
      <path
        d="M6.5 20.5A10.5 10.5 0 1 1 25 21"
        stroke="url(#orvia-mark)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="25.5" cy="22.5" r="2.6" fill="url(#orvia-mark)" />
    </svg>
  )
}

export default function Logo({ className, withWord = true }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {withWord && (
        <span className="text-lg font-semibold tracking-tight text-ink">{brand.name}</span>
      )}
    </span>
  )
}
