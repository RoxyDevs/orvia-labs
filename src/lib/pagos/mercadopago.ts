import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

const API = 'https://api.mercadopago.com'

export type EstadoSuscripcion = 'pendiente' | 'activa' | 'pausada' | 'cancelada'

export const cobroActivo = () => Boolean(process.env.MP_ACCESS_TOKEN)

/** Estado de Mercado Pago -> estado de Orvia. Todo lo desconocido queda "pendiente" (no da acceso). */
export function estadoDesdeMP(status: string | undefined): EstadoSuscripcion {
  switch (status) {
    case 'authorized': return 'activa'
    case 'paused': return 'pausada'
    case 'cancelled': return 'cancelada'
    default: return 'pendiente'
  }
}

/** Dólares -> pesos, redondeado a 100. Devuelve null si no hay cotización cargada. */
export function pesosDesdeUsd(usd: number): number | null {
  const rate = Number(process.env.USD_ARS || process.env.NEXT_PUBLIC_USD_ARS)
  if (!Number.isFinite(rate) || rate <= 0) return null
  return Math.max(100, Math.round((usd * rate) / 100) * 100)
}

/**
 * Valida la firma que Mercado Pago agrega a cada aviso (cabecera x-signature).
 * Texto firmado: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" con HMAC-SHA256 y la clave secreta del webhook.
 */
export function firmaValida(opts: { xSignature: string | null; xRequestId: string | null; dataId: string | null; secret: string }): boolean {
  const { xSignature, xRequestId, dataId, secret } = opts
  if (!xSignature || !dataId) return false
  const partes = Object.fromEntries(
    xSignature.split(',').map((p) => {
      const i = p.indexOf('=')
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()]
    }),
  )
  const ts = partes.ts
  const v1 = partes.v1
  if (!ts || !v1) return false
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId
  const manifest = `id:${id};${xRequestId ? `request-id:${xRequestId};` : ''}ts:${ts};`
  const esperado = createHmac('sha256', secret).update(manifest).digest('hex')
  const a = Buffer.from(esperado)
  const b = Buffer.from(v1)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function mp(path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`)
  return res.json() as Promise<Record<string, unknown>>
}

/** Crea la suscripción mensual y devuelve el enlace donde la persona carga su tarjeta. */
export async function crearSuscripcion(o: { cuentaId: string; planId: string; titulo: string; montoPesos: number; email: string; backUrl: string }) {
  const r = await mp('/preapproval', {
    method: 'POST',
    body: JSON.stringify({
      reason: o.titulo,
      external_reference: `${o.cuentaId}|${o.planId}`,
      payer_email: o.email,
      back_url: o.backUrl,
      status: 'pending',
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: o.montoPesos,
        currency_id: process.env.MP_CURRENCY || 'ARS',
      },
    }),
  })
  const id = String(r.id ?? '')
  const url = String(r.init_point ?? '')
  if (!id || !url.startsWith('https://')) throw new Error('Respuesta inesperada de Mercado Pago')
  return { id, url }
}

export async function consultarSuscripcion(id: string) {
  const r = await mp(`/preapproval/${encodeURIComponent(id)}`)
  return {
    status: String(r.status ?? ''),
    proximo: typeof r.next_payment_date === 'string' ? r.next_payment_date : null,
  }
}

export async function cancelarEnMP(id: string) {
  await mp(`/preapproval/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) })
}
