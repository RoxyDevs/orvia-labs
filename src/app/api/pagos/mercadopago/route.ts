import { NextResponse, type NextRequest } from 'next/server'
import { clienteServicio } from '@/lib/supabase/servicio'
import { consultarSuscripcion, estadoDesdeMP, firmaValida } from '@/lib/pagos/mercadopago'

export const dynamic = 'force-dynamic'

/**
 * Aviso de pago de Mercado Pago (webhook).
 * 1) Se valida la firma. 2) NO se confía en el contenido del aviso: se vuelve a consultar el estado a
 * Mercado Pago con nuestra clave. 3) Se guarda con la clave de servicio, solo si la referencia es nuestra.
 * Responde 200 aunque no sea un aviso que nos interese; 500 solo si falla algo que conviene reintentar.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.MP_WEBHOOK_SECRET
  if (!secret || !process.env.MP_ACCESS_TOKEN) return NextResponse.json({ error: 'no configurado' }, { status: 503 })

  const url = new URL(req.url)
  const dataId = url.searchParams.get('data.id')
  const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic')

  const ok = firmaValida({
    xSignature: req.headers.get('x-signature'),
    xRequestId: req.headers.get('x-request-id'),
    dataId,
    secret,
  })
  if (!ok) return NextResponse.json({ error: 'firma inválida' }, { status: 401 })

  if (tipo !== 'subscription_preapproval' || !dataId) return NextResponse.json({ ok: true, ignorado: true })

  try {
    const { status, proximo } = await consultarSuscripcion(dataId)
    const db = clienteServicio()
    if (!db) return NextResponse.json({ error: 'sin base' }, { status: 503 })
    const { error } = await db.rpc('aplicar_estado_pago', {
      p_ref: dataId,
      p_estado: estadoDesdeMP(status),
      p_proximo: proximo,
    })
    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'reintentar' }, { status: 500 })
  }
}
