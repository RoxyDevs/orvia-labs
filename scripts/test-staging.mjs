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
 * Crea dos personas de prueba (correo staging-prueba-*), las verifica con TOTP y al final las borra.
 */
import { createClient } from '@supabase/supabase-js'
import { createHmac, randomBytes } from 'node:crypto'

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
if (URL_.includes(REF_PROD)) abortar('la URL apunta al proyecto de producción')

const admin = createClient(URL_, SERVICIO, { auth: { persistSession: false, autoRefreshToken: false } })
const nuevoCliente = () => createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } })

let fallas = 0
function comprobar(cond, msg) {
  console.log(`${cond ? 'OK   ' : 'FALLA'} ${msg}`)
  if (!cond) fallas++
}

// ---- TOTP (RFC 6238, SHA-1, 6 dígitos, 30 s) ----
function base32(s) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = ''
  for (const c of s.replace(/=+$/, '').toUpperCase()) bits += abc.indexOf(c).toString(2).padStart(5, '0')
  const out = []
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2))
  return Buffer.from(out)
}
function totp(secreto) {
  const contador = Buffer.alloc(8)
  contador.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)))
  const h = createHmac('sha1', base32(secreto)).update(contador).digest()
  const o = h[h.length - 1] & 0xf
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

async function crearPersona(etiqueta, registrarCreada) {
  const email = `staging-prueba-${etiqueta}-${Date.now()}@example.com`
  const password = randomBytes(18).toString('base64url')
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  // Registrar inmediatamente: si MFA falla a mitad del alta, finally igualmente elimina el usuario.
  registrarCreada(data.user.id)
  const aal1 = nuevoCliente()
  const { error: eLogin1 } = await aal1.auth.signInWithPassword({ email, password })
  if (eLogin1) throw eLogin1
  const { data: alta, error: e2 } = await aal1.auth.mfa.enroll({ factorType: 'totp' })
  if (e2) throw e2
  const aal2 = nuevoCliente()
  const { error: eLogin2 } = await aal2.auth.signInWithPassword({ email, password })
  if (eLogin2) throw eLogin2
  const { error: e3 } = await aal2.auth.mfa.challengeAndVerify({ factorId: alta.id, code: totp(alta.totp.secret) })
  if (e3) throw e3
  // Sesión nueva sin verificar el segundo factor: queda en aal1 aunque la persona tenga TOTP.
  const soloClave = nuevoCliente()
  const { error: eLoginSoloClave } = await soloClave.auth.signInWithPassword({ email, password })
  if (eLoginSoloClave) throw eLoginSoloClave
  return { id: data.user.id, aal2, soloClave }
}

const creadas = []
try {
  const A = await crearPersona('a', id => creadas.push(id))
  const B = await crearPersona('b', id => creadas.push(id))

  const { data: nivel } = await A.aal2.auth.mfa.getAuthenticatorAssuranceLevel()
  comprobar(nivel?.currentLevel === 'aal2', 'A llega a aal2 con TOTP real')
  const { data: nivelSoloClave, error: eNivelSoloClave } = await A.soloClave.auth.mfa.getAuthenticatorAssuranceLevel()
  comprobar(!eNivelSoloClave && nivelSoloClave?.currentLevel === 'aal1',
    'A con contraseña sola permanece explícitamente en aal1')
  const { error: eRef } = await A.aal2.auth.refreshSession()
  const { data: nivel2 } = await A.aal2.auth.mfa.getAuthenticatorAssuranceLevel()
  comprobar(!eRef && nivel2?.currentLevel === 'aal2', 'el refresh de sesión conserva aal2')

  const { data: cuentaA, error: eCuenta } = await A.aal2.rpc('crear_cuenta', { p_nombre: 'Staging A' })
  comprobar(!eCuenta && cuentaA, 'A (aal2) crea su cuenta')
  const { error: eCon } = await A.aal2.rpc('agregar_conocimiento', {
    p_cuenta: cuentaA, p_titulo: 'Dato privado', p_contenido: 'Solo la cuenta A puede leer esto.',
  })
  comprobar(!eCon, 'A agrega un dato privado')

  // aal1: con la contraseña sola no se ve ni se hace nada.
  const { data: v1, error: eV1 } = await A.soloClave.from('cuentas').select('id')
  comprobar(!eV1, 'la consulta RLS de A en aal1 se ejecuta sin error')
  comprobar(!eV1 && (v1 ?? []).length === 0, 'A sin segundo factor (aal1) no ve sus cuentas')
  const { error: e1 } = await A.soloClave.rpc('crear_cuenta', { p_nombre: 'Atajo' })
  comprobar(Boolean(e1), 'A sin segundo factor no puede crear cuentas')

  // B: otra organización, no ve ni toca nada de A.
  for (const tabla of ['cuentas', 'miembros', 'conocimiento', 'registro', 'aprobaciones']) {
    const { data, error } = await B.aal2.from(tabla).select('*').eq(tabla === 'cuentas' ? 'id' : 'cuenta_id', cuentaA)
    comprobar(!error, `la consulta de aislamiento B→A en ${tabla} se ejecuta sin error`)
    comprobar(!error && (data ?? []).length === 0, `B no ve filas de A en ${tabla}`)
  }
  const { error: eB } = await B.aal2.rpc('agregar_conocimiento', {
    p_cuenta: cuentaA, p_titulo: 'Intruso', p_contenido: 'B intenta escribir en la cuenta A.',
  })
  comprobar(Boolean(eB), 'B no puede escribir en la cuenta de A')
  const { data: upd, error: eUpd } = await B.aal2.from('aprobaciones').update({ estado: 'aprobada' }).eq('cuenta_id', cuentaA).select()
  comprobar(!eUpd, 'la consulta de actualización cruzada se ejecuta sin error')
  comprobar(!eUpd && (upd ?? []).length === 0, 'B no puede modificar aprobaciones de A')

} catch (e) {
  fallas++
  console.error('ERROR inesperado:', e?.message ?? e)
} finally {
  // Limpieza: borra las cuentas de prueba y las personas creadas.
  for (const id of creadas) {
    const { data: m, error: eMiembros } = await admin.from('miembros').select('cuenta_id').eq('usuario_id', id)
    if (eMiembros) {
      fallas++
      console.error(`No se pudieron localizar las cuentas de prueba de ${id}: ${eMiembros.message}`)
      continue
    }
    for (const { cuenta_id } of m ?? []) {
      const { error: eCuentaDelete } = await admin.from('cuentas').delete().eq('id', cuenta_id)
      if (eCuentaDelete) {
        fallas++
        console.error(`No se pudo borrar la cuenta de prueba ${cuenta_id}: ${eCuentaDelete.message}`)
      }
    }
    const { error } = await admin.auth.admin.deleteUser(id)
    if (error) {
      fallas++
      console.error(`No se pudo borrar la persona de prueba ${id}: ${error.message}`)
    }
  }
}

console.log(fallas ? `\n${fallas} comprobación(es) fallaron` : '\nOK: todas las comprobaciones en staging pasaron')
process.exit(fallas ? 1 : 0)
