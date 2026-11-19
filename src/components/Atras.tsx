'use client'

import { usePathname, useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { locales } from '@/i18n/config'
import { cn } from '@/lib/utils'

const PREFIJO = new RegExp(`^/(${locales.join('|')})(?=/|$)`)

interface Props {
  /** Texto para lectores de pantalla y para el título al pasar el mouse. */
  label: string
  /** A dónde ir si no hay página anterior dentro del sitio (por ejemplo, si abrió el enlace directo). */
  fallback: string
  /** Rutas (sin idioma) donde la flecha no se muestra, como la pantalla de inicio del panel. */
  ocultarEn?: string[]
  className?: string
}

/** Flecha discreta para volver a la pantalla anterior. */
export default function Atras({ label, fallback, ocultarEn = [], className }: Props) {
  const router = useRouter()
  const visible = usePathname().replace(PREFIJO, '') || '/'
  if (ocultarEn.includes(visible)) return null

  function volver() {
    const vieneDelSitio = document.referrer && new URL(document.referrer).origin === window.location.origin
    if (vieneDelSitio && window.history.length > 1) router.back()
    else router.push(fallback)
  }

  return (
    <button
      type="button"
      onClick={volver}
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid h-9 w-9 place-items-center rounded-full text-mute transition-colors hover:bg-raised hover:text-ink',
        className,
      )}
    >
      <ChevronLeft size={20} aria-hidden="true" />
    </button>
  )
}
