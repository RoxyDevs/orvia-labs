#!/usr/bin/env node
/**
 * Pruebas contra un proyecto Supabase REAL de staging (nunca producción).
 *
 * Complementa `npm run test:db` (Postgres con auth simulado): acá el login, el segundo factor TOTP,
 * el nivel aal2, PostgREST y las funciones RPC son los de Supabase de verdad.
 *
 * Requisitos (variables de entorno, nunca en el repo):
 *   STAGING_SUPABASE_URL          https://<ref-staging>.supabase.co
 *   STAGING_SUPABASE_ANON_KEY
 *   STAGING_SUPABASE_SERVICE_ROLE_KEY
 *   PRODUCCION_SUPABASE_REF       ref del proyecto de producción (para negarse a correr contra él)
 *   CONFIRMO_STAGING=si
 *
 * Uso: node scripts/test-staging.mjs
 *      node scripts/test-staging.mjs --autoprueba   (sin red: verifica el TOTP y los criterios de las comprobaciones)
 *      node scripts/test-staging.mjs --con-recuperacion   (además prueba la recuperación del segundo factor; requiere 0015)
 *
 * Reglas para no dar falsos positivos:
 *  - Una lectura "vacía" solo cuenta si la consulta terminó SIN error y la misma consulta, hecha por quien sí
 *    tiene permiso, devuelve filas (control positivo).
 *  - Un rechazo solo cuenta si el error es de autorización ("Sin permiso", permiso denegado o RLS), no un error
 *    de configuración (función o tabla inexistente, red, etc.).
 *  - Los niveles aal1/aal2 se verifican explícitamente.
 * Crea personas con correo staging-prueba-<ejecución>-*, las registra para limpieza apenas existen,
 * y al final borra solo lo creado en esta ejecución, verificando que no quede nada.
 */
import { createClient } from '@supabase/supabase-js'
import { createHmac, randomBytes } from 'node:crypto'

const CON_RECUPERACION = process.argv.includes('--con-recuperacion')

let fallas = 0
function comprobar(cond, msg, detalle) {
  console.log(`${cond ? 'OK   ' : 'FALLA'} ${msg}${!cond && detalle ? ` — ${detalle}` : ''}`)
  if (!cond) fallas++
}

// ---- TOTP (RFC 6238, SHA-1, 6 dígitos, 30 s) ----
function base32(s) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = ''
  for (const c of s.replace(/=+$/, '').toUpperCase()) {
    const v = abc.indexOf(c)
    if (v < 0) throw new Error('secreto TOTP inválido')
    bits += v.toString(2).padStart(5, '0')
  }
  const out = []
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2))
  return Buffer.from(out)
}
function totp(secreto, ahoraMs = Date.now()) {
  const contador = Buffer.alloc(8)
  contador.writeBigUInt64BE(BigInt(Math.floor(ahoraMs / 30000)))
  const h = createHmac('sha1', base32(secreto)).update(contador).digest()
  const o = h[h.length - 1] & 0xf
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

// ---- Criterios de las comprobaciones ----
const ERROR_DE_AUTORIZACION = /sin permiso|permission denied|row-level security|not authorized/i
const ERROR_DE_CONFIGURACION = /could not find|does not exist|schema cache|PGRST20[0-9]|fetch failed|ECONN/i
const esRechazoDeAutorizacion = (error) =>
  Boolean(error) &&
  !ERROR_DE_CONFIGURACION.test(`${error.code ?? ''} ${error.message ?? ''}`) &&
  (ERROR_DE_AUTORIZACION.test(error.message ?? '') || error.code === '42501')
const lecturaOk = (r) => !r.error && Array.isArray(r.data)

/** Quien no debe ver: sin error y 0 filas. Quien sí debe ver: sin error y al menos 1 fila. */
function comprobarLecturaAislada(rNegada, rControl, msg) {
  comprobar(lecturaOk(rControl) && rControl.data.length > 0, `${msg} (control: quien tiene permiso ve filas)`,
    rControl.error?.message ?? `filas: ${rControl.data?.length}`)
  comprobar(lecturaOk(rNegada) && rNegada.data.length === 0, msg,
    rNegada.error ? `la consulta falló: ${rNegada.error.message}` : `filas visibles: ${rNegada.data?.length}`)
}
function comprobarRechazo(r, msg) {
  comprobar(esRechazoDeAutorizacion(r.error), msg,
    r.error ? `error que no es de autorización: ${r.error.code ?? ''} ${r.error.message}` : 'no hubo error: la operación se permitió')
}

// ---- Autoprueba sin red ----
if (process.argv.includes('--autoprueba')) {
  // RFC 6238, apéndice B (SHA-1): los 6 últimos dígitos de los valores de 8 dígitos publicados.
  comprobar(totp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59_000) === '287082', 'TOTP coincide con el vector de la RFC 6238 (T=59)')
  comprobar(totp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1_111_111_109_000) === '081804', 'TOTP coincide con el vector de la RFC 6238 (T=1111111109)')
  const antes = fallas
  comprobarLecturaAislada({ data: null, error: { message: 'relation "x" does not exist' } }, { data: [{}], error: null }, '(caso trampa) consulta con error')
  comprobarLecturaAislada({ data: [], error: null }, { data: [], error: null }, '(caso trampa) control sin filas')
  comprobarRechazo({ error: { code: 'PGRST202', message: 'Could not find the function public.x' } }, '(caso trampa) función inexistente')
  comprobarRechazo({ error: null }, '(caso trampa) operación permitida')
  const detectadas = fallas - antes
  fallas = antes
  comprobar(detectadas === 4, 'los 4 casos trampa NO cuentan como aprobados', `detectados: ${detectadas} de 4`)
  const antes2 = fallas
  comprobarLecturaAislada({ data: [], error: null }, { data: [{}], error: null }, '(caso válido) aislamiento real')
  comprobarRechazo({ error: { code: 'P0001', message: 'Sin permiso' } }, '(caso válido) rechazo de una función')
  comprobarRechazo({ error: { code: '42501', message: 'permission denied for table aprobaciones' } }, '(caso válido) permiso denegado')
  comprobar(fallas === antes2, 'aislamiento real y rechazos de autorización sí cuentan como aprobados')
  console.log(fallas ? `\n${fallas} comprobación(es) fallaron` : '\nOK: autoprueba sin red')
  process.exit(fallas ? 1 : 0)
}

// ---- Protección contra producción ----
const URL_ = process.env.STAGING_SUPABASE_URL
const ANON = process.env.STAGING_SUPABASE_ANON_KEY
const SERVICIO = process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY
const REF_PROD = process.env.PRODUCCION_SUPABASE_REF
function abortar(msg) {
  console.error(`ABORTADO: ${msg}`)
  process.exit(2)
}
if (process.env.CONFIRMO_STAGING !== 'si') abortar('falta CONFIRMO_STAGING=si')
if (!URL_ || !ANON || !SERVICIO) abortar('faltan STAGING_SUPABASE_URL / _ANON_KEY / _SERVICE_ROLE_KEY')
if (!REF_PROD) abortar('falta PRODUCCION_SUPABASE_REF (se usa para no correr nunca contra producción)')
const ref = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(URL_)?.[1]
if (!ref) abortar('STAGING_SUPABASE_URL debe ser https://<ref>.supabase.co')
if (ref === REF_PROD || URL_.includes(REF_PROD)) abortar('la URL apunta al proyecto de producción')

const admin = createClient(URL_, SERVICIO, { auth: { persistSession: false, autoRefreshToken: false } })
const nuevoCliente = () => createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } })
const EJECUCION = `${Date.now()}-${randomBytes(3).toString('hex')}`
const creadas = [] // ids de Auth creados en ESTA ejecución: lo único que se borra

async function iniciarSesion(email, password) {
  const c = nuevoCliente()
  const { error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`inicio de sesión: ${error.message}`)
  return c
}
async function nivel(c) {
  const { data, error } = await c.auth.mfa.getAuthenticatorAssuranceLevel()
  if (error) throw new Error(`nivel de sesión: ${error.message}`)
  return data
}

async function crearPersona(etiqueta) {
  const email = `staging-prueba-${EJECUCION}-${etiqueta}@example.com`
  const password = randomBytes(18).toString('base64url')
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw new Error(`alta de ${etiqueta}: ${error.message}`)
  creadas.push(data.user.id) // registrada para limpieza antes de cualquier paso que pueda fallar
  const enrolando = await iniciarSesion(email, password)
  const { data: alta, error: e2 } = await enrolando.auth.mfa.enroll({ factorType: 'totp' })
  if (e2) throw new Error(`alta de TOTP de ${etiqueta}: ${e2.message}`)
  const aal2 = await iniciarSesion(email, password)
  const { error: e3 } = await aal2.auth.mfa.challengeAndVerify({ factorId: alta.id, code: totp(alta.totp.secret) })
  if (e3) throw new Error(`verificación TOTP de ${etiqueta}: ${e3.message}`)
  // Sesión nueva sin verificar el segundo factor: queda en aal1 aunque la persona tenga TOTP.
  const soloClave = await iniciarSesion(email, password)
  return { id: data.user.id, aal2, soloClave }
}

async function limpiar() {
  for (const id of creadas) {
    const m = await admin.from('miembros').select('cuenta_id').eq('usuario_id', id)
    if (m.error) {
      fallas++
      console.error(`Limpieza: no se pudieron leer las organizaciones de ${id}: ${m.error.message}`)
    }
    for (const { cuenta_id } of m.data ?? []) {
      const d = await admin.from('cuentas').delete().eq('id', cuenta_id).eq('creada_por', id)
      if (d.error) {
        fallas++
        console.error(`Limpieza: no se pudo borrar la organización ${cuenta_id}: ${d.error.message}`)
      }
    }
    const { error } = await admin.auth.admin.deleteUser(id)
    if (error) {
      fallas++
      console.error(`Limpieza: no se pudo borrar la persona ${id}: ${error.message}`)
    }
  }
  // Verificación: no queda nada de esta ejecución.
  let quedan = 0
  for (const id of creadas) {
    const u = await admin.auth.admin.getUserById(id)
    if (u.data?.user) quedan++
    const c = await admin.from('cuentas').select('id').eq('creada_por', id)
    if (c.error) quedan++ // si no se puede verificar, no se da por limpio
    quedan += c.data?.length ?? 0
  }
  comprobar(quedan === 0, `limpieza: no quedan personas ni organizaciones de la ejecución ${EJECUCION}`,
    `quedan ${quedan}: buscar en Authentication → Users "staging-prueba-${EJECUCION}"`)
}

let limpiando = false
process.on('SIGINT', async () => {
  if (limpiando) return
  limpiando = true
  console.error('\nInterrumpido: limpiando lo creado en esta ejecución…')
  await limpiar()
  process.exit(1)
})

try {
  const A = await crearPersona('a')
  const B = await crearPersona('b')

  // Niveles de sesión explícitos.
  const nA2 = await nivel(A.aal2)
  comprobar(nA2.currentLevel === 'aal2', 'A con TOTP verificado está en aal2', JSON.stringify(nA2))
  const nA1 = await nivel(A.soloClave)
  comprobar(nA1.currentLevel === 'aal1' && nA1.nextLevel === 'aal2', 'A solo con contraseña está en aal1 (y le falta aal2)', JSON.stringify(nA1))
  const nB2 = await nivel(B.aal2)
  comprobar(nB2.currentLevel === 'aal2', 'B con TOTP verificado está en aal2', JSON.stringify(nB2))
  const { error: eRef } = await A.aal2.auth.refreshSession()
  const nRef = await nivel(A.aal2)
  comprobar(!eRef && nRef.currentLevel === 'aal2', 'el refresh de sesión conserva aal2', eRef?.message ?? JSON.stringify(nRef))

  // Datos de A (si algo de esto falla, lo que sigue no tendría sentido: se corta y no cuenta como aprobado).
  const rCuenta = await A.aal2.rpc('crear_cuenta', { p_nombre: 'Staging A' })
  if (rCuenta.error || !rCuenta.data) throw new Error(`A no pudo crear su organización: ${rCuenta.error?.message}`)
  const cuentaA = rCuenta.data
  const rDoc = await A.aal2.rpc('agregar_conocimiento', {
    p_cuenta: cuentaA, p_titulo: 'Dato privado', p_contenido: 'Solo la organización A puede leer esto.',
  })
  if (rDoc.error) throw new Error(`A no pudo cargar conocimiento: ${rDoc.error.message}`)
  const rApr = await A.aal2.rpc('proponer_aprobacion', { p_cuenta: cuentaA, p_canal: 'instagram', p_titulo: 'Post A', p_contenido: 'Borrador privado' })
  if (rApr.error) throw new Error(`A no pudo crear una aprobación: ${rApr.error.message}`)
  const rCuentaB = await B.aal2.rpc('crear_cuenta', { p_nombre: 'Staging B' })
  if (rCuentaB.error) throw new Error(`B no pudo crear su organización: ${rCuentaB.error.message}`)

  const tablas = ['cuentas', 'miembros', 'conocimiento', 'registro', 'aprobaciones']
  const consulta = (c, tabla) => c.from(tabla).select('*').eq(tabla === 'cuentas' ? 'id' : 'cuenta_id', cuentaA)

  // aal1: con la contraseña sola no se ve nada, ni siquiera lo propio.
  for (const tabla of tablas) {
    comprobarLecturaAislada(await consulta(A.soloClave, tabla), await consulta(A.aal2, tabla), `A en aal1 no ve ${tabla} de su organización`)
  }
  comprobarRechazo(await A.soloClave.rpc('crear_cuenta', { p_nombre: 'Atajo aal1' }), 'A en aal1 no puede crear organizaciones')
  comprobarRechazo(await A.soloClave.rpc('agregar_conocimiento', { p_cuenta: cuentaA, p_titulo: 'aal1', p_contenido: 'Intento sin segundo factor' }), 'A en aal1 no puede escribir en su organización')

  // B (aal2): otra organización, no ve ni toca nada de A.
  for (const tabla of tablas) {
    comprobarLecturaAislada(await consulta(B.aal2, tabla), await consulta(A.aal2, tabla), `B no ve ${tabla} de A`)
  }
  comprobarRechazo(await B.aal2.rpc('agregar_conocimiento', { p_cuenta: cuentaA, p_titulo: 'Intruso', p_contenido: 'B intenta escribir en la organización A.' }), 'B no puede escribir en la organización de A')
  comprobarRechazo(await B.aal2.rpc('decidir_aprobacion', { p_id: rApr.data, p_estado: 'aprobada' }), 'B no puede decidir aprobaciones de A')
  comprobarRechazo(await B.aal2.from('aprobaciones').update({ estado: 'aprobada' }).eq('cuenta_id', cuentaA).select(), 'B no puede hacer UPDATE directo en aprobaciones de A')
  comprobarRechazo(await A.aal2.from('aprobaciones').update({ estado: 'aprobada' }).eq('cuenta_id', cuentaA).select(), 'ni la propia A puede hacer UPDATE directo (solo por la función con registro)')
  comprobarRechazo(await B.aal2.rpc('aplicar_estado_pago', { p_ref: 'x', p_estado: 'activa', p_proximo: null }), 'una persona no puede llamar al aviso de pago')

  // Nada cambió en A (leído con la clave de servicio, fuera de RLS).
  const apr = await admin.from('aprobaciones').select('estado').eq('id', rApr.data).single()
  comprobar(!apr.error && apr.data?.estado === 'pendiente', 'la aprobación de A sigue pendiente', apr.error?.message ?? apr.data?.estado)
  const docs = await admin.from('conocimiento').select('id').eq('cuenta_id', cuentaA)
  comprobar(!docs.error && docs.data.length === 1, 'el conocimiento de A no recibió escrituras ajenas', docs.error?.message ?? `filas: ${docs.data?.length}`)

  if (CON_RECUPERACION) {
    // Mismo cálculo que src/lib/seguridad/codigos.ts, con un secreto de un solo uso para esta ejecución.
    const secreto = randomBytes(32).toString('hex')
    const h = (uid, c) => createHmac('sha256', secreto).update(`${uid}:${c}`, 'utf8').digest('hex')
    const codigos = Array.from({ length: 10 }, (_, i) => `PRUEBA${String(i).padStart(4, '0')}`)
    const rGen = await A.aal2.rpc('guardar_codigos_recuperacion', { p_hashes: codigos.map((c) => h(A.id, c)) })
    comprobar(!rGen.error, 'A (aal2) guarda 10 códigos de recuperación', rGen.error?.message)
    comprobarRechazo(await A.soloClave.rpc('guardar_codigos_recuperacion', { p_hashes: codigos.map((c) => h(A.id, `X${c}`)) }), 'A en aal1 no puede reemplazar sus códigos')
    comprobarRechazo(await A.aal2.rpc('usar_codigo_recuperacion', { p_usuario: A.id, p_hash: h(A.id, codigos[0]) }), 'una sesión de persona no puede canjear códigos')
    const rLeer = await A.aal2.from('seguridad_codigos').select('*')
    comprobar(Boolean(rLeer.error) || (Array.isArray(rLeer.data) && rLeer.data.length === 0), 'los hashes no se pueden leer desde la app', rLeer.error?.message)
    const canje = async (uid, c, ip = null) => {
      const r = await admin.rpc('usar_codigo_recuperacion', { p_usuario: uid, p_hash: h(uid, c), p_ip: ip })
      if (r.error) throw new Error(`canje: ${r.error.message}`)
      return r.data
    }
    const rpcServicio = async (fn, uid) => {
      const r = await admin.rpc(fn, { p_usuario: uid })
      if (r.error) throw new Error(`${fn}: ${r.error.message}`)
      return r.data
    }
    const sinUsar = async (uid) => {
      const r = await admin.from('seguridad_codigos').select('id').eq('usuario_id', uid).is('usado_en', null)
      if (r.error) throw new Error(`seguridad_codigos: ${r.error.message}`)
      return r.data.length
    }
    comprobarRechazo(await A.soloClave.rpc('finalizar_recuperacion', { p_usuario: A.id }), 'una sesión de persona no puede finalizar recuperaciones')
    comprobar((await canje(B.id, codigos[0])) === 'invalido', 'un código de A no sirve para B')

    // Paso 1: el código se consume y queda una recuperación pendiente, sin revocar ni registrar todavía.
    comprobar((await canje(A.id, codigos[0])) === 'iniciada', 'el servidor inicia la recuperación con un código válido de A')
    comprobar((await rpcServicio('recuperacion_pendiente', A.id)) === true, 'la recuperación de A queda pendiente')
    comprobar((await canje(A.id, codigos[1])) === 'pendiente', 'un reintento durante la pendiente no consume otro código')
    comprobar((await sinUsar(A.id)) === 9, 'durante la pendiente solo se consumió el código usado')

    // Paso 2 (lo que hace el servidor): borrar los factores de A y cerrar sus otras sesiones.
    const lf = await admin.auth.admin.mfa.listFactors({ userId: A.id })
    comprobar(!lf.error && (lf.data?.factors ?? []).length === 1, 'A tiene su factor TOTP antes de la recuperación', lf.error?.message)
    for (const f of lf.data?.factors ?? []) {
      const { error } = await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: A.id })
      comprobar(!error, 'se borra el factor TOTP de A', error?.message)
    }
    const { error: eOtras } = await A.soloClave.auth.signOut({ scope: 'others' })
    comprobar(!eOtras, 'la sesión con contraseña cierra las otras sesiones de A', eOtras?.message)
    // Cierre efectivo: la otra sesión (la que tenía aal2, como un celular perdido) ya no puede renovarse.
    const { error: eRefOtra } = await A.aal2.auth.refreshSession()
    comprobar(Boolean(eRefOtra), 'la otra sesión de A ya no se puede renovar (refresh token revocado)', eRefOtra ? undefined : 'el refresh funcionó')
    const uOtra = await A.aal2.auth.getUser()
    comprobar(Boolean(uOtra.error), 'Auth ya no reconoce la otra sesión de A (getUser falla)', uOtra.error ? undefined : 'getUser funcionó')
    // Medición, no aprobación: PostgREST valida solo la firma del access token, que vive hasta que vence.
    const rViejo = await consulta(A.aal2, 'cuentas')
    console.log(`MEDIDO: con el access token ya emitido, la otra sesión ${lecturaOk(rViejo) && rViejo.data.length > 0 ? 'TODAVÍA lee datos hasta que vence (ver docs/RECUPERACION_MFA.md: bajar la duración del JWT)' : 'ya no lee datos'}`)

    // Paso 3: finalizar una sola vez, revocar los demás y registrar.
    comprobar((await rpcServicio('finalizar_recuperacion', A.id)) === 'finalizada', 'el servidor finaliza la recuperación de A')
    comprobar((await rpcServicio('finalizar_recuperacion', A.id)) === 'sin_pendiente', 'finalizar es idempotente')
    comprobar((await canje(A.id, codigos[0])) === 'invalido', 'el mismo código no sirve dos veces')
    comprobar((await canje(A.id, codigos[1])) === 'invalido', 'después de finalizar, los demás códigos quedan revocados')
    const reg = await admin.from('registro').select('id').eq('cuenta_id', cuentaA).eq('accion', 'segundo_factor_recuperado')
    comprobar(!reg.error && reg.data.length === 1, 'la recuperación queda una vez en el registro de la organización de A', reg.error?.message ?? `filas: ${reg.data?.length}`)
    const despues = await nivel(A.soloClave)
    comprobar(despues.currentLevel === 'aal1', 'tras la recuperación, la sesión con contraseña sigue en aal1', JSON.stringify(despues))
    for (const tabla of ['cuentas', 'conocimiento']) {
      const r = await consulta(A.soloClave, tabla)
      comprobar(lecturaOk(r) && r.data.length === 0, `tras la recuperación y sin factor nuevo, A no ve ${tabla}`, r.error?.message ?? `filas: ${r.data?.length}`)
    }

    // Bloqueo por persona (con B, que todavía tiene factor y puede generar códigos): solo cuentan los fallos reales.
    const codigosB = Array.from({ length: 10 }, (_, i) => `PRUEBB${String(i).padStart(4, '0')}`)
    const rGenB = await B.aal2.rpc('guardar_codigos_recuperacion', { p_hashes: codigosB.map((c) => h(B.id, c)) })
    comprobar(!rGenB.error, 'B (aal2) guarda 10 códigos de recuperación', rGenB.error?.message)
    for (let i = 0; i < 5; i++) await canje(B.id, `MAL${i}`)
    comprobar((await canje(B.id, codigosB[0])) === 'bloqueado', 'después de 5 fallos en 15 minutos el canje queda bloqueado (aun con un código válido)')
    for (let i = 0; i < 5; i++) await canje(B.id, `INSISTE${i}`)
    const ev = await admin.from('seguridad_eventos').select('evento').eq('usuario_id', B.id)
    const cuenta = (e) => (ev.data ?? []).filter((x) => x.evento === e).length
    comprobar(!ev.error && cuenta('recuperacion_fallida') === 5 && cuenta('recuperacion_bloqueada') === 6,
      'los intentos durante el bloqueo se registran aparte y no lo prolongan', ev.error?.message ?? `fallidas ${cuenta('recuperacion_fallida')}, bloqueadas ${cuenta('recuperacion_bloqueada')}`)
    comprobar((await sinUsar(B.id)) === 10, 'el bloqueo no consumió códigos de B')
    const rIp = await B.aal2.from('seguridad_eventos').select('ip_hash')
    comprobar(Boolean(rIp.error), 'la app no puede leer los hashes de IP', rIp.error ? undefined : 'se pudo leer ip_hash')
  }
} catch (e) {
  fallas++
  console.error('ERROR (la prueba no pudo completarse, no cuenta como aprobada):', e?.message ?? e)
} finally {
  limpiando = true
  await limpiar()
}

console.log(fallas ? `\n${fallas} comprobación(es) fallaron` : '\nOK: todas las comprobaciones en staging pasaron')
process.exit(fallas ? 1 : 0)
