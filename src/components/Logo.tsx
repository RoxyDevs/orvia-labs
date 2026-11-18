import Image from 'next/image'
import { cn } from '@/lib/utils'
import { brand } from '@/config/brand'

interface LogoProps {
  className?: string
  /** Si es false, muestra solo el símbolo (el arco). */
  withWord?: boolean
}

/** Logo oficial de Orvia: archivos en public/brand (con fondo transparente). */
export default function Logo({ className, withWord = true }: LogoProps) {
  return withWord ? (
    <Image
      src="/brand/orvia-logo.png"
      alt={brand.name}
      width={508}
      height={192}
      priority
      className={cn('h-9 w-auto', className)}
    />
  ) : (
    <Image
      src="/brand/orvia-mark.png"
      alt={brand.name}
      width={243}
      height={256}
      className={cn('h-9 w-auto', className)}
    />
  )
}
