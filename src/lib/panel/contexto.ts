import 'server-only'
import { cache } from 'react'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { isLocale, localizedPath } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export interface Cuenta {
  id: string
  nombre: string
  plan: string
}

/**
 * Datos comunes de todas las pantallas del panel. `cache` evita repetir las consultas
 * cuando el layout y la página las piden en el mismo pedido.
 * La RLS de la base devuelve solo lo que pertenece a la persona.
 */
export const cargarContexto = cache(async (langParam: string) => {
  if (!isLocale(langParam)) notFound()
  const lang = langParam
  const dict = getDictionary(lang)
  const login = localizedPath(lang, '/ingresar')
  if (!authConfigurada) redirect(login)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(login)
  // Defensa en profundidad: además del middleware y de la base, el servidor del panel exige el segundo factor.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (aal?.currentLevel !== 'aal2') redirect(localizedPath(lang, '/panel/seguridad'))

  const { data: miembros } = await supabase.from('miembros').select('rol, cuentas(id, nombre, plan)').order('creado_en', { ascending: true }).limit(1)
  const cuenta = (miembros?.[0]?.cuentas ?? null) as Cuenta | null
  const rol = miembros?.[0]?.rol as string | undefined

  return { lang, dict, t: dict.panel, supabase, cuenta, rol, puedeDecidir: rol === 'dueno' || rol === 'editor' }
})
