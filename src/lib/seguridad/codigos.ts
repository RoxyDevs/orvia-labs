// Solo servidor: usa node:crypto y el secreto SEGUNDO_FACTOR_PEPPER (lo importan solo acciones 'use server').
import { createHmac, randomInt } from 'node:crypto'

/** Sin 0/O, 1/I/L ni U: se leen y se dictan sin confusiones. 30 símbolos ^ 10 = ~49 bits por código. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'

/** 10 códigos de un solo uso con formato XXXXX-XXXXX, generados con el generador criptográfico del servidor. */
export function generarCodigos(): string[] {
  const codigos = new Set<string>()
  while (codigos.size < 10) {
    let c = ''
    for (let i = 0; i < 10; i++) c += ALFABETO[randomInt(ALFABETO.length)]
    codigos.add(`${c.slice(0, 5)}-${c.slice(5)}`)
  }
  return [...codigos]
}

/** Mayúsculas, sin guiones ni espacios. Devuelve null si no puede ser un código. */
export function normalizarCodigo(v: string): string | null {
  const t = v.toUpperCase().replace(/[\s-]/g, '')
  return /^[A-Z0-9]{10}$/.test(t) ? t : null
}

/**
 * Secreto del servidor (variable SEGUNDO_FACTOR_PEPPER, 32+ caracteres, nunca en la base ni con NEXT_PUBLIC_).
 * Sin él no se generan ni se canjean códigos: la recuperación queda "no disponible".
 */
export function pepper(): string | null {
  const p = process.env.SEGUNDO_FACTOR_PEPPER
  return p && p.length >= 32 ? p : null
}

/**
 * Lo único que guarda la base: HMAC-SHA256(secreto del servidor, persona + código).
 * - Una copia filtrada de la base no alcanza para probar códigos por fuerza bruta: falta el secreto.
 * - El hash está atado a la persona: el mismo código no sirve para otra cuenta.
 */
export function hashCodigo(secreto: string, usuarioId: string, codigoNormalizado: string): string {
  return createHmac('sha256', secreto).update(`${usuarioId}:${codigoNormalizado}`, 'utf8').digest('hex')
}

/**
 * IP de quien intenta recuperar, para el límite por IP. Se usa la que pone la plataforma (en Vercel, x-real-ip y el
 * primer valor de x-forwarded-for los fija el borde, no el navegador). Si no hay, devuelve null y rige solo el
 * límite por persona. Detrás de otro proxy que no reescriba estas cabeceras, se podrían falsificar: revisar al migrar.
 */
export function ipDeCabeceras(leer: (nombre: string) => string | null): string | null {
  const ip = (leer('x-real-ip') ?? leer('x-forwarded-for')?.split(',')[0] ?? '').trim()
  return ip && ip.length <= 64 && /^[0-9a-fA-F:.]+$/.test(ip) ? ip : null
}

/** La base guarda la IP solo como HMAC con el secreto del servidor: nunca en claro. */
export function hashIp(secreto: string, ip: string): string {
  return createHmac('sha256', secreto).update(`ip:${ip.toLowerCase()}`, 'utf8').digest('hex')
}
