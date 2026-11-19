import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface Acceso {
  ok: boolean
  /** cortesia: plan sin costo · suscripcion: paga · prueba: dentro de los 3 días · vencido: necesita plan */
  tipo: 'cortesia' | 'suscripcion' | 'prueba' | 'vencido'
  /** Fin de la prueba (ISO), si aplica. */
  hasta: string | null
  /** Estado de la suscripción, si existe. */
  suscripcion: string | null
  planId: string | null
}

/** Decide si una cuenta puede usar a los agentes. La RLS limita las lecturas a la propia cuenta. */
export async function accesoDe(supabase: SupabaseClient, cuenta: { id: string; plan: string }): Promise<Acceso> {
  const [{ data: c }, { data: s }] = await Promise.all([
    supabase.from('cuentas').select('prueba_hasta').eq('id', cuenta.id).maybeSingle(),
    supabase.from('suscripciones').select('estado, plan_id').eq('cuenta_id', cuenta.id).maybeSingle(),
  ])
  const suscripcion = (s?.estado as string | undefined) ?? null
  const planId = (s?.plan_id as string | undefined) ?? null
  const hasta = (c?.prueba_hasta as string | undefined) ?? null
  if (cuenta.plan === 'creadora') return { ok: true, tipo: 'cortesia', hasta, suscripcion, planId }
  if (suscripcion === 'activa') return { ok: true, tipo: 'suscripcion', hasta, suscripcion, planId }
  if (hasta && new Date(hasta).getTime() > Date.now()) return { ok: true, tipo: 'prueba', hasta, suscripcion, planId }
  return { ok: false, tipo: 'vencido', hasta, suscripcion, planId }
}
