'use server'

import { createClient } from '@/lib/supabase/server'
import { clienteServicio } from '@/lib/supabase/servicio'
import { headers } from 'next/headers'
import { generarCodigos, hashCodigo, hashIp, ipDeCabeceras, normalizarCodigo, pepper } from '@/lib/seguridad/codigos'
import { ejecutarRecuperacion, type ResultadoRecuperacion } from '@/lib/seguridad/recuperacion'

/**
 * Genera 10 códigos de recuperación nuevos. Exige sesión completa (aal2): con solo la contraseña no se pueden
 * reemplazar. La base guarda los hashes; los códigos en claro se devuelven una sola vez a la persona.
 */
export async function generarCodigosRecuperacion(): Promise<{ codigos: string[] } | { error: true }> {
  const secreto = pepper()
  if (!secreto) return { error: true }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: true }
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (aal?.currentLevel !== 'aal2') return { error: true }
  const codigos = generarCodigos()
  const { error } = await supabase.rpc('guardar_codigos_recuperacion', {
    p_hashes: codigos.map((c) => hashCodigo(secreto, user.id, c.replace('-', ''))),
  })
  return error ? { error: true } : { codigos }
}

export type EstadoRecuperacion = ResultadoRecuperacion | 'no-disponible'

/**
 * Recupera el acceso con un código cuando la persona perdió su app de códigos.
 * Requiere haber ingresado con correo y contraseña (aal1). La recuperación es recuperable e idempotente
 * (ver src/lib/seguridad/recuperacion.ts y la migración 0015): si borrar los factores o cerrar las sesiones falla,
 * devuelve 'reintentar' y la persona vuelve a llamar SIN código mientras la recuperación siga pendiente (30 min).
 * La persona sigue sin acceso a los datos hasta registrar un factor nuevo (la base exige aal2): no es un atajo.
 */
export async function recuperarConCodigo(codigoCrudo: string): Promise<EstadoRecuperacion> {
  const codigo = normalizarCodigo(String(codigoCrudo ?? ''))
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'error'
  const servicio = clienteServicio()
  const secreto = pepper()
  if (!servicio || !secreto) return 'no-disponible'
  const cabeceras = await headers()
  const ip = ipDeCabeceras((n) => cabeceras.get(n))
  const usuario = user.id

  return ejecutarRecuperacion({
    pendiente: async () => {
      const { data, error } = await servicio.rpc('recuperacion_pendiente', { p_usuario: usuario })
      return error ? null : data === true
    },
    tieneSegundoFactor: async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      return aal?.nextLevel === 'aal2'
    },
    // El límite de intentos se aplica en la base, también a los códigos mal escritos.
    canjear: async () => {
      const { data, error } = await servicio.rpc('usar_codigo_recuperacion', {
        p_usuario: usuario,
        p_hash: hashCodigo(secreto, usuario, codigo ?? 'formato-invalido'),
        p_ip: ip ? hashIp(secreto, ip) : null,
      })
      if (error) return null
      return data === 'iniciada' || data === 'pendiente' || data === 'bloqueado' ? data : 'invalido'
    },
    borrarFactores: async () => {
      const { data: lista, error } = await servicio.auth.admin.mfa.listFactors({ userId: usuario })
      if (error) return false
      for (const f of lista?.factors ?? []) {
        const { error: eBorrar } = await servicio.auth.admin.mfa.deleteFactor({ id: f.id, userId: usuario })
        if (eBorrar) return false
      }
      return true
    },
    // Si alguien más tenía una sesión abierta (por ejemplo, con el celular perdido), se cierra.
    cerrarOtrasSesiones: async () => {
      const { error } = await supabase.auth.signOut({ scope: 'others' })
      return !error
    },
    finalizar: async () => {
      const { data, error } = await servicio.rpc('finalizar_recuperacion', { p_usuario: usuario })
      if (error) return null
      return data === 'finalizada' ? 'finalizada' : 'sin_pendiente'
    },
  })
}
