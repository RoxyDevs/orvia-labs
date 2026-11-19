'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/** Toda la autorización vive en la base (RLS + funciones): acá solo se valida la forma de los datos. */
export async function crearCuenta(formData: FormData) {
  const nombre = String(formData.get('nombre') ?? '').trim()
  if (nombre.length < 2 || nombre.length > 120) return
  await createClient().rpc('crear_cuenta', { p_nombre: nombre })
  revalidatePath('/[lang]/panel', 'page')
}

const estados = ['aprobada', 'cambios', 'rechazada'] as const

export async function decidir(formData: FormData) {
  const id = String(formData.get('id') ?? '')
  const estado = String(formData.get('estado') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id) || !(estados as readonly string[]).includes(estado)) return
  await createClient().rpc('decidir_aprobacion', { p_id: id, p_estado: estado })
  revalidatePath('/[lang]/panel', 'page')
}
