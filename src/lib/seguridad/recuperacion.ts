/**
 * Orquestación de la recuperación del segundo factor, separada de Supabase para poder probar los fallos parciales.
 *
 * Pasos: (1) la base valida y consume el código y abre una recuperación PENDIENTE; (2) se borran los factores TOTP y
 * se cierran las otras sesiones (API de Auth); (3) la base cierra la recuperación, revoca los demás códigos y registra.
 * Si el paso 2 o el 3 fallan, la recuperación sigue pendiente y la persona reintenta SIN escribir otro código.
 * Nada de esto da acceso a los datos: después de recuperar, la sesión sigue en aal1 hasta registrar un factor nuevo.
 */
export type ResultadoRecuperacion = 'ok' | 'invalido' | 'bloqueado' | 'reintentar' | 'error'

export type PasosRecuperacion = {
  /** ¿Hay una recuperación pendiente y vigente? null = no se pudo consultar. */
  pendiente: () => Promise<boolean | null>
  /** ¿Tiene un segundo factor registrado (nextLevel aal2)? Solo se exige para EMPEZAR con un código. */
  tieneSegundoFactor: () => Promise<boolean>
  /** Paso 1 en la base. null = error de la base. */
  canjear: () => Promise<'iniciada' | 'pendiente' | 'invalido' | 'bloqueado' | null>
  /** Paso 2: borra todos los factores. Debe ser idempotente (si ya no hay, devuelve true). */
  borrarFactores: () => Promise<boolean>
  /** Paso 2: cierra las otras sesiones. */
  cerrarOtrasSesiones: () => Promise<boolean>
  /** Paso 3 en la base. null = error de la base. */
  finalizar: () => Promise<'finalizada' | 'sin_pendiente' | null>
}

export async function ejecutarRecuperacion(p: PasosRecuperacion): Promise<ResultadoRecuperacion> {
  const pendiente = await p.pendiente()
  if (pendiente === null) return 'error'
  if (!pendiente) {
    if (!(await p.tieneSegundoFactor())) return 'error'
    const canje = await p.canjear()
    if (canje === null) return 'error'
    if (canje === 'invalido' || canje === 'bloqueado') return canje
    // 'iniciada' o 'pendiente' (otro envío la abrió en paralelo): se sigue sin consumir otro código.
  }
  if (!(await p.borrarFactores())) return 'reintentar'
  if (!(await p.cerrarOtrasSesiones())) return 'reintentar'
  const fin = await p.finalizar()
  if (fin === null) return 'reintentar'
  // 'sin_pendiente': otro envío simultáneo ya la cerró después de borrar los factores. Es el mismo resultado.
  return 'ok'
}
