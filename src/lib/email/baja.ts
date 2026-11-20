import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const bajaActiva = () => Boolean(process.env.NEWSLETTER_SECRET)

const firma = (id: string) => createHmac('sha256', process.env.NEWSLETTER_SECRET as string).update(`baja:${id}`).digest('base64url')

/** Enlace firmado de baja: no se puede armar ni adivinar sin la clave del servidor, y no vence (las bajas siempre deben funcionar). */
export function tokenDeBaja(usuarioId: string): string | null {
  if (!bajaActiva() || !UUID.test(usuarioId)) return null
  return `${usuarioId}.${firma(usuarioId)}`
}

/** Devuelve el id de la persona si la firma es válida; si no, null. */
export function usuarioDeToken(token: string | null | undefined): string | null {
  if (!bajaActiva() || !token) return null
  const i = token.indexOf('.')
  if (i < 1) return null
  const id = token.slice(0, i)
  const f = token.slice(i + 1)
  if (!UUID.test(id)) return null
  const esperado = Buffer.from(firma(id))
  const recibido = Buffer.from(f)
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido) ? id : null
}
