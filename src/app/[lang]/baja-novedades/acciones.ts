'use server'

import { redirect } from 'next/navigation'
import { clienteServicio } from '@/lib/supabase/servicio'
import { usuarioDeToken } from '@/lib/email/baja'
import { defaultLocale, isLocale, localizedPath } from '@/i18n/config'

/** Baja desde el enlace del correo: no pide sesión, pero sí una firma válida. */
export async function confirmarBaja(formData: FormData) {
  const l = String(formData.get('lang') ?? '')
  const lang = isLocale(l) ? l : defaultLocale
  const destino = localizedPath(lang, '/baja-novedades')
  const usuario = usuarioDeToken(String(formData.get('t') ?? ''))
  const db = clienteServicio()
  if (!usuario || !db) return redirect(`${destino}?estado=invalido`)
  const { error } = await db.rpc('baja_novedades', { p_usuario: usuario })
  return redirect(`${destino}?estado=${error ? 'invalido' : 'listo'}`)
}
