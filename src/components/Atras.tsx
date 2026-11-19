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
  /** Pantalla "raíz" (sin idioma) que siempre lleva a un destino fijo, sin usar el historial. Ej.: inicio del panel -> web. */
  raiz?: { ruta: string; destino: string }
  className?: string
}

/** Flecha discreta para volver a la pantalla anterior. */
export default function Atras({ label, fallback, raiz, className }: Props) {
  const router = useRouter()
  const visible = usePathname().replace(PREFIJO, '') || '/'
  function volver() {
    if (raiz && visible === raiz.ruta) return router.push(raiz.destino)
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
