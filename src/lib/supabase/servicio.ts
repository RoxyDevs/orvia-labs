import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { supabaseUrl } from './config'

/**
 * Cliente con la clave de servicio. SOLO para rutas de servidor que reciben avisos de terceros
 * (por ejemplo el aviso de pago), la baja de novedades firmada y el canje de códigos de recuperación
 * del segundo factor (que solo llama a `usar_codigo_recuperacion`, `recuperacion_pendiente`, `finalizar_recuperacion`
 * y a la API de factores del propio usuario). Nunca se usa para responder
 * pedidos de personas, y la clave nunca lleva el prefijo NEXT_PUBLIC_.
 */
export function clienteServicio() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key || !supabaseUrl) return null
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
