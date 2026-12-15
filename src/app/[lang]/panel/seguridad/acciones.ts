'use server'

import { createClient } from '@/lib/supabase/server'
import { clienteServicio } from '@/lib/supabase/servicio'
import { generarCodigos, hashCodigo, normalizarCodigo, pepper } from '@/lib/seguridad/codigos'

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

export type EstadoRecuperacion = 'ok' | 'invalido' | 'bloqueado' | 'no-disponible' | 'error'

/**
 * Recupera el acceso con un código cuando la persona perdió su app de códigos.
 * Requiere haber ingresado con correo y contraseña (aal1) y tener un segundo factor registrado.
 * Si el código es válido: borra sus factores TOTP y cierra sus otras sesiones. La persona sigue sin acceso a los datos
 * hasta registrar un factor nuevo (la base exige aal2), así que esto nunca es un atajo alrededor del segundo factor.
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
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (aal?.nextLevel !== 'aal2') return 'error'

  // El límite de intentos se aplica en la base, también a los códigos mal escritos.
  const { data: estado, error } = await servicio.rpc('usar_codigo_recuperacion', {
    p_usuario: user.id,
    p_hash: hashCodigo(secreto, user.id, codigo ?? 'formato-invalido'),
  })
  if (error) return 'error'
  if (estado !== 'ok') return estado === 'bloqueado' ? 'bloqueado' : 'invalido'

  const { data: lista, error: eLista } = await servicio.auth.admin.mfa.listFactors({ userId: user.id })
  if (eLista) return 'error'
  for (const f of lista?.factors ?? []) {
    const { error: eBorrar } = await servicio.auth.admin.mfa.deleteFactor({ id: f.id, userId: user.id })
    if (eBorrar) return 'error'
  }
  // Si alguien más tenía una sesión abierta (por ejemplo, con el celular perdido), se cierra.
  const { error: eSesiones } = await supabase.auth.signOut({ scope: 'others' })
  if (eSesiones) return 'error'
  return 'ok'
}
