/** Redes que se pueden cargar. El color distingue cada una en el panel; nunca es lo único que la identifica (siempre va con el nombre). */
export const REDES = [
  { id: 'instagram', nombre: 'Instagram', color: '#E1306C' },
  { id: 'facebook', nombre: 'Facebook', color: '#1877F2' },
  { id: 'whatsapp', nombre: 'WhatsApp', color: '#25D366' },
  { id: 'x', nombre: 'X (Twitter)', color: '#A8B0BD' },
  { id: 'tiktok', nombre: 'TikTok', color: '#22D3EE' },
  { id: 'youtube', nombre: 'YouTube', color: '#FF3B30' },
  { id: 'linkedin', nombre: 'LinkedIn', color: '#8B7CF6' },
  { id: 'threads', nombre: 'Threads', color: '#F5F5F4' },
  { id: 'pinterest', nombre: 'Pinterest', color: '#F59E0B' },
  { id: 'telegram', nombre: 'Telegram', color: '#38A3E8' },
] as const

export type RedId = (typeof REDES)[number]['id']
export const REDES_IDS: readonly string[] = REDES.map((r) => r.id)

export const MAX_CUENTAS_POR_RED = 3

export interface RedCargada {
  red: string
  puesto: number
  usuario: string
  enlace: string
  seguidores: number | null
  alcance: number | null
  interacciones: number | null
  publicaciones: number | null
  actualizado_en: string
}

/** Tasa de interacción declarada: interacciones sobre alcance, en porcentaje con un decimal. */
export const tasaInteraccion = (r: Pick<RedCargada, 'alcance' | 'interacciones'>): number | null =>
  r.alcance && r.interacciones != null ? Math.round((r.interacciones / r.alcance) * 1000) / 10 : null

export interface ResultadoPub {
  id?: string
  red: string
  titulo: string
  fecha: string
  apertura: number | null
  vistas: number | null
  me_gusta: number | null
  comentarios: number | null
  compartidos: number | null
  guardados: number | null
  nota: string
}

/** Interacciones sobre vistas, en porcentaje con un decimal. Solo si hay vistas y al menos una interacción cargada. */
export const interaccionDePub = (r: ResultadoPub): number | null => {
  const partes = [r.me_gusta, r.comentarios, r.compartidos, r.guardados]
  if (!r.vistas || partes.every((v) => v == null)) return null
  const suma = partes.reduce<number>((a, v) => a + (v ?? 0), 0)
  return Math.round((suma / r.vistas) * 1000) / 10
}

export const CAMPOS_PUB = 'red, titulo, fecha, apertura, vistas, me_gusta, comentarios, compartidos, guardados, nota'
