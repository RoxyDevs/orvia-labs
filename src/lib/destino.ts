/**
 * Destino al que volver después de ingresar. Solo se aceptan rutas internas del panel, sin prefijo de idioma,
 * sin parámetros y sin caracteres raros: así nadie puede armar un enlace que lleve a otro sitio (open redirect).
 */
export function destinoSeguro(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 80) return null
  return /^\/panel(\/[a-z0-9-]+){0,2}$/i.test(v) && !v.startsWith('/panel/seguridad') ? v : null
}
