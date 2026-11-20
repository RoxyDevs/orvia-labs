import { NextResponse, type NextRequest } from 'next/server'
import { clienteServicio } from '@/lib/supabase/servicio'
import { usuarioDeToken } from '@/lib/email/baja'

export const dynamic = 'force-dynamic'

/**
 * Baja de un clic (RFC 8058): Gmail, Yahoo y otros programas hacen un POST a la dirección de la cabecera
 * List-Unsubscribe cuando la persona toca "Cancelar suscripción". Se valida la firma del enlace.
 */
export async function POST(req: NextRequest) {
  const usuario = usuarioDeToken(new URL(req.url).searchParams.get('t'))
  const db = clienteServicio()
  if (!usuario || !db) return NextResponse.json({ error: 'enlace inválido' }, { status: 400 })
  const { error } = await db.rpc('baja_novedades', { p_usuario: usuario })
  if (error) return NextResponse.json({ error: 'reintentar' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
