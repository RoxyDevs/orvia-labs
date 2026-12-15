'use server'

import { generarMensajeParaMarca } from '@/lib/agentes/pitch'
import { ESTADOS_UGC, MONEDAS_UGC } from '@/lib/ugc'
import { CAMPOS_PUB, REDES_IDS, type ResultadoPub } from '@/lib/redes'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { defaultLocale, fmt, isLocale, localizedPath } from '@/i18n/config'
import { agenteContenidoActivo, generarIdeasDeContenido } from '@/lib/agentes/contenido'
import { generarAnalisisDeRedes, hayDatos, type CuentaRed } from '@/lib/agentes/analisis'
import { agenteRecepcionActivo, responderConsulta } from '@/lib/agentes/recepcion'
import { getDictionary } from '@/i18n'
import { accesoDe } from '@/lib/acceso'
import { cancelarEnMP, cobroActivo, crearSuscripcion, pesosDesdeUsd } from '@/lib/pagos/mercadopago'
import { plans, type PlanId } from '@/config/services'
import { brand } from '@/config/brand'
import { showsMercadoPago } from '@/i18n/config'

/** Toda la autorización vive en la base (RLS + funciones): acá solo se valida la forma de los datos. */
export async function crearCuenta(formData: FormData) {
  const nombre = String(formData.get('nombre') ?? '').trim()
  if (nombre.length < 2 || nombre.length > 120) return
  const supabase = await createClient()
  await supabase.rpc('crear_cuenta', { p_nombre: nombre })
  // El consentimiento es solo si tildó la casilla (viene sin tildar). Si falla, la cuenta igual se crea.
  if (formData.get('novedades') === 'on') await supabase.rpc('guardar_novedades', { p_acepta: true, p_origen: 'registro' })
  revalidatePath('/[lang]/panel', 'layout')
}

export async function guardarNovedades(formData: FormData) {
  const lang = idioma(formData)
  const acepta = formData.get('acepta') === 'si'
  const { error } = await (await createClient()).rpc('guardar_novedades', { p_acepta: acepta, p_origen: 'panel' })
  revalidatePath('/[lang]/panel', 'layout')
  return redirect(`${localizedPath(lang, '/panel/plan')}?msg=${error ? 'error' : 'novedades'}`)
}

const estados = ['aprobada', 'cambios', 'rechazada'] as const

export async function decidir(formData: FormData) {
  const id = String(formData.get('id') ?? '')
  const estado = String(formData.get('estado') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id) || !(estados as readonly string[]).includes(estado)) return
  await (await createClient()).rpc('decidir_aprobacion', { p_id: id, p_estado: estado })
  revalidatePath('/[lang]/panel', 'layout')
}

// ---------- Perfil del negocio y agente de Contenido ----------


function idioma(formData: FormData) {
  const l = String(formData.get('lang') ?? '')
  return isLocale(l) ? l : defaultLocale
}

const volver = (lang: ReturnType<typeof idioma>, msg: string) =>
  redirect(`${localizedPath(lang, '/panel/equipo')}?msg=${msg}`)

/** Cuenta y rol de la persona, siempre desde la base (nunca desde el formulario). */
async function miCuenta() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  if (!(await sesionCompleta(supabase))) return null
  const { data } = await supabase.from('miembros').select('rol, cuentas(id, nombre, plan)').order('creado_en', { ascending: true }).limit(1)
  const cuenta = (data?.[0]?.cuentas ?? null) as { id: string; nombre: string; plan: string } | null
  const rol = data?.[0]?.rol as string | undefined
  if (!cuenta || (rol !== 'dueno' && rol !== 'editor')) return null
  return { supabase, cuenta }
}

/** Segundo factor verificado en esta sesión (la base lo vuelve a exigir en cada consulta). */
async function sesionCompleta(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  return data?.currentLevel === 'aal2'
}

const recortar = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max)

const TIPOS = ['negocio', 'influencer', 'ugc'] as const
const PLATAFORMAS = ['instagram', 'tiktok', 'youtube', 'linkedin', 'facebook', 'x', 'otra'] as const
const OBJETIVOS = ['', 'crecer', 'vender', 'marcas', 'comunidad'] as const
const CARAS = ['', 'si', 'no', 'a_veces'] as const
const unoDe = <T extends string>(valor: FormDataEntryValue | null, lista: readonly T[], porDefecto: T): T =>
  (lista as readonly string[]).includes(String(valor)) ? (String(valor) as T) : porDefecto

export async function guardarPerfil(formData: FormData) {
  const lang = idioma(formData)
  const mia = await miCuenta()
  if (!mia) return volver(lang, 'error')
  const { error } = await mia.supabase.rpc('guardar_perfil', {
    p_cuenta: mia.cuenta.id,
    p_descripcion: recortar(formData.get('descripcion'), 1000),
    p_publico: recortar(formData.get('publico'), 500),
    p_tono: recortar(formData.get('tono'), 300),
    p_evitar: recortar(formData.get('evitar'), 500),
    p_tipo: unoDe(formData.get('tipo'), TIPOS, 'negocio'),
    p_nicho: recortar(formData.get('nicho'), 120),
    p_plataformas: PLATAFORMAS.filter((x) => formData.getAll('plataformas').includes(x)),
    p_objetivo: unoDe(formData.get('objetivo'), OBJETIVOS, ''),
    p_cara: unoDe(formData.get('cara'), CARAS, ''),
  })
  revalidatePath('/[lang]/panel', 'layout')
  return volver(lang, error ? 'error' : 'perfil-ok')
}

export async function generarContenido(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteContenidoActivo()) return volver(lang, 'off')
  const mia = await miCuenta()
  if (!mia) return volver(lang, 'error')
  if (!(await accesoDe(mia.supabase, mia.cuenta)).ok) return volver(lang, 'bloqueado')

  const { data: perfil } = await mia.supabase
    .from('perfiles')
    .select('descripcion, publico, tono, evitar, tipo, nicho, plataformas, objetivo, cara')
    .eq('cuenta_id', mia.cuenta.id)
    .maybeSingle()
  if (!perfil || perfil.descripcion.trim().length < 10) return volver(lang, 'perfil')
  const { data: redes } = await mia.supabase
    .from('redes_sociales')
    .select('red, usuario, seguidores, alcance, interacciones, publicaciones, actualizado_en')
    .eq('cuenta_id', mia.cuenta.id)
  const { data: pubs } = await mia.supabase
    .from('resultados_publicaciones')
    .select(CAMPOS_PUB)
    .eq('cuenta_id', mia.cuenta.id)
    .order('fecha', { ascending: false })
    .limit(8)

  // El cupo se reserva antes de gastar en el modelo.
  const { data: hayCupo, error: eCupo } = await mia.supabase.rpc('reservar_generacion', {
    p_cuenta: mia.cuenta.id,
    p_agente: 'contenido',
  })
  if (eCupo) return volver(lang, 'error')
  if (!hayCupo) return volver(lang, 'limite')

  let resultado = 'ok'
  try {
    const ideas = await generarIdeasDeContenido({ ...perfil, redes: redes ?? [], resultados: (pubs ?? []) as ResultadoPub[] }, mia.cuenta.nombre, lang)
    for (const i of ideas) {
      const { error } = await mia.supabase.rpc('proponer_aprobacion', {
        p_cuenta: mia.cuenta.id,
        p_canal: i.canal,
        p_titulo: i.titulo,
        p_contenido: i.contenido,
      })
      if (error) throw error
    }
  } catch {
    resultado = 'error'
  }
  revalidatePath('/[lang]/panel', 'layout')
  return volver(lang, resultado === 'ok' ? 'contenido-ok' : 'error')
}

/** Reabrir una decisión: la tarjeta vuelve a "Para aprobar" y queda anotado. La autorización la valida la base. */
export async function reabrir(formData: FormData) {
  const id = String(formData.get('id') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id)) return
  await (await createClient()).rpc('reabrir_aprobacion', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
}

// ---------- Base de conocimiento ----------

const volverConocimiento = (lang: ReturnType<typeof idioma>, msg: string) =>
  redirect(`${localizedPath(lang, '/panel/conocimiento')}?msg=${msg}`)

export async function agregarConocimiento(formData: FormData) {
  const lang = idioma(formData)
  const mia = await miCuenta()
  if (!mia) return volverConocimiento(lang, 'error')
  const titulo = recortar(formData.get('titulo'), 150)
  const contenido = recortar(formData.get('contenido'), 20000)
  if (titulo.length < 2 || contenido.length < 10) return volverConocimiento(lang, 'error')
  const { error } = await mia.supabase.rpc('agregar_conocimiento', {
    p_cuenta: mia.cuenta.id,
    p_titulo: titulo,
    p_contenido: contenido,
  })
  revalidatePath('/[lang]/panel', 'layout')
  if (error) return volverConocimiento(lang, error.message.includes('Límite') ? 'limite' : 'error')
  return volverConocimiento(lang, 'guardado')
}

export async function borrarConocimiento(formData: FormData) {
  const lang = idioma(formData)
  const id = String(formData.get('id') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id)) return volverConocimiento(lang, 'error')
  const { error } = await (await createClient()).rpc('borrar_conocimiento', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
  return volverConocimiento(lang, error ? 'error' : 'borrado')
}

// ---------- Redes sociales ----------

const volverRedes = (lang: ReturnType<typeof idioma>, msg: string) =>
  redirect(`${localizedPath(lang, '/panel/redes')}?msg=${msg}`)

/** Número entero no negativo, o null si el campo viene vacío o inválido. */
const entero = (v: FormDataEntryValue | null, max: number): number | null => {
  const t = String(v ?? '').replace(/[.\s]/g, '').trim()
  if (!/^\d{1,10}$/.test(t)) return null
  const n = Number(t)
  return n <= max ? n : null
}

export async function guardarRed(formData: FormData) {
  const lang = idioma(formData)
  const red = String(formData.get('red') ?? '')
  const usuario = recortar(formData.get('usuario'), 100)
  const puesto = Number(formData.get('puesto'))
  if (!REDES_IDS.includes(red) || !usuario || ![1, 2, 3].includes(puesto)) return volverRedes(lang, 'error')
  const mia = await miCuenta()
  if (!mia) return volverRedes(lang, 'error')
  // El enlace solo se guarda como texto (nunca se visita desde el servidor) y debe ser https.
  const enlaceCrudo = recortar(formData.get('enlace'), 300)
  const enlace = /^https:\/\/[^\s]+$/i.test(enlaceCrudo) ? enlaceCrudo : ''
  const { error } = await mia.supabase.rpc('guardar_red', {
    p_cuenta: mia.cuenta.id,
    p_red: red,
    p_puesto: puesto,
    p_usuario: usuario,
    p_enlace: enlace,
    p_seguidores: entero(formData.get('seguidores'), 2_000_000_000),
    p_alcance: entero(formData.get('alcance'), 2_000_000_000),
    p_interacciones: entero(formData.get('interacciones'), 2_000_000_000),
    p_publicaciones: entero(formData.get('publicaciones'), 100_000),
  })
  revalidatePath('/[lang]/panel', 'layout')
  return volverRedes(lang, error ? 'error' : 'guardada')
}

export async function quitarRed(formData: FormData) {
  const lang = idioma(formData)
  const red = String(formData.get('red') ?? '')
  const puesto = Number(formData.get('puesto'))
  if (!REDES_IDS.includes(red) || ![1, 2, 3].includes(puesto)) return volverRedes(lang, 'error')
  const mia = await miCuenta()
  if (!mia) return volverRedes(lang, 'error')
  const { error } = await mia.supabase.rpc('quitar_red', { p_cuenta: mia.cuenta.id, p_red: red, p_puesto: puesto })
  revalidatePath('/[lang]/panel', 'layout')
  return volverRedes(lang, error ? 'error' : 'quitada')
}

export async function guardarResultado(formData: FormData) {
  const lang = idioma(formData)
  const red = String(formData.get('red') ?? '')
  const titulo = recortar(formData.get('titulo'), 150)
  const fecha = String(formData.get('fecha') ?? '')
  if (!REDES_IDS.includes(red) || !titulo || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) {
    return volverRedes(lang, 'error')
  }
  const mia = await miCuenta()
  if (!mia) return volverRedes(lang, 'error')
  const apertura = Number(formData.get('apertura'))
  const { error } = await mia.supabase.rpc('registrar_resultado', {
    p_cuenta: mia.cuenta.id,
    p_red: red,
    p_titulo: titulo,
    p_fecha: fecha,
    p_apertura: [1, 2, 3].includes(apertura) ? apertura : null,
    p_vistas: entero(formData.get('vistas'), 2_000_000_000),
    p_me_gusta: entero(formData.get('me_gusta'), 2_000_000_000),
    p_comentarios: entero(formData.get('comentarios'), 2_000_000_000),
    p_compartidos: entero(formData.get('compartidos'), 2_000_000_000),
    p_guardados: entero(formData.get('guardados'), 2_000_000_000),
    p_nota: recortar(formData.get('nota'), 300),
  })
  revalidatePath('/[lang]/panel', 'layout')
  if (error) return volverRedes(lang, error.message.includes('Límite') ? 'resultadosLimite' : 'error')
  return volverRedes(lang, 'resultadoGuardado')
}

export async function borrarResultado(formData: FormData) {
  const lang = idioma(formData)
  const id = String(formData.get('id') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id)) return volverRedes(lang, 'error')
  const { error } = await (await createClient()).rpc('borrar_resultado', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
  return volverRedes(lang, error ? 'error' : 'resultadoBorrado')
}

// ---------- Tablero UGC ----------

const volverUgc = (lang: ReturnType<typeof idioma>, msg: string) =>
  redirect(`${localizedPath(lang, '/panel/ugc')}?msg=${msg}`)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Acepta "1500", "1.500", "1.500,50" y "1500.50". Devuelve null si está vacío o no es un monto razonable. */
function monto(v: FormDataEntryValue | null): number | null {
  let t = String(v ?? '').replace(/[^\d.,]/g, '')
  if (!t) return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/\.\d{3}$/.test(t) || (t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 && n <= 999_999_999 ? Math.round(n * 100) / 100 : null
}

export async function guardarProyectoUgc(formData: FormData) {
  const lang = idioma(formData)
  const marca = recortar(formData.get('marca'), 100)
  const estado = String(formData.get('estado') ?? '')
  const contacto = String(formData.get('contacto') ?? '')
  const moneda = String(formData.get('moneda') ?? '')
  const id = String(formData.get('id') ?? '')
  if (
    !marca || !(ESTADOS_UGC as readonly string[]).includes(estado) || !(MONEDAS_UGC as readonly string[]).includes(moneda) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(contacto) || Number.isNaN(Date.parse(contacto)) || (id && !UUID.test(id))
  ) return volverUgc(lang, 'error')
  const mia = await miCuenta()
  if (!mia) return volverUgc(lang, 'error')
  const { error } = await mia.supabase.rpc('guardar_proyecto_ugc', {
    p_cuenta: mia.cuenta.id,
    p_id: id || null,
    p_marca: marca,
    p_estado: estado,
    p_contacto: contacto,
    p_monto: monto(formData.get('monto')),
    p_moneda: moneda,
    p_nota: recortar(formData.get('nota'), 500),
  })
  revalidatePath('/[lang]/panel', 'layout')
  if (error) return volverUgc(lang, error.message.includes('Límite') ? 'limite' : 'error')
  return volverUgc(lang, 'guardado')
}

const CANALES_PITCH = ['email', 'instagram', 'linkedin', 'whatsapp'] as const
const IDIOMAS_PITCH = ['es', 'en', 'pt'] as const

/** Prepara un borrador de mensaje a una marca y lo deja en Aprobaciones. Nada se envía solo. */
export async function prepararMensajeMarca(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteContenidoActivo()) return volverUgc(lang, 'off')
  const canal = unoDe(formData.get('canal'), CANALES_PITCH, 'email')
  const idiomaMensaje = unoDe(formData.get('idioma_mensaje'), IDIOMAS_PITCH, 'es')
  const marca = recortar(formData.get('marca'), 100)
  const necesidad = recortar(formData.get('necesidad'), 400)
  const entregable = recortar(formData.get('entregable'), 300)
  if (!marca || necesidad.length < 10 || entregable.length < 5) return volverUgc(lang, 'faltan')
  const mia = await miCuenta()
  if (!mia) return volverUgc(lang, 'error')
  if (!(await accesoDe(mia.supabase, mia.cuenta)).ok) return volverUgc(lang, 'bloqueado')

  const { data: perfil } = await mia.supabase
    .from('perfiles').select('descripcion, tono, evitar, nicho, cara').eq('cuenta_id', mia.cuenta.id).maybeSingle()
  if (!perfil || perfil.descripcion.trim().length < 10) return volverUgc(lang, 'perfil')

  const { data: hayCupo, error: eCupo } = await mia.supabase.rpc('reservar_generacion', {
    p_cuenta: mia.cuenta.id, p_agente: 'mensajes', p_limite: 10,
  })
  if (eCupo) return volverUgc(lang, 'error')
  if (!hayCupo) return volverUgc(lang, 'limite')

  let resultado = 'mensajeListo'
  try {
    const m = await generarMensajeParaMarca(
      { marca, necesidad, entregable, muestra: recortar(formData.get('muestra'), 300), canal, idiomaMensaje },
      perfil,
    )
    const u = getDictionary(lang).panel.ugc
    const contenido = [
      ...(m.asunto ? [`${u.pitchSubject}: ${m.asunto}`, ''] : []),
      `${u.pitchFirst}:`,
      m.mensaje,
      '',
      `${u.pitchFollow}:`,
      m.seguimiento,
    ].join('\n')
    const { error } = await mia.supabase.rpc('proponer_aprobacion', {
      p_cuenta: mia.cuenta.id,
      p_canal: canal === 'email' ? 'otro' : canal,
      p_titulo: fmt(u.pitchPrefix, { marca }).slice(0, 200),
      p_contenido: contenido,
    })
    if (error) throw error
  } catch {
    resultado = 'error'
  }
  revalidatePath('/[lang]/panel', 'layout')
  return volverUgc(lang, resultado)
}

export async function marcarSeguimientoUgc(formData: FormData) {
  const lang = idioma(formData)
  const id = String(formData.get('id') ?? '')
  if (!UUID.test(id)) return volverUgc(lang, 'error')
  const { error } = await (await createClient()).rpc('marcar_seguimiento_ugc', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
  return volverUgc(lang, error ? 'error' : 'seguimiento')
}

export async function borrarProyectoUgc(formData: FormData) {
  const lang = idioma(formData)
  const id = String(formData.get('id') ?? '')
  if (!UUID.test(id)) return volverUgc(lang, 'error')
  const { error } = await (await createClient()).rpc('borrar_proyecto_ugc', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
  return volverUgc(lang, error ? 'error' : 'borrado')
}

export async function analizarRedes(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteContenidoActivo()) return volverRedes(lang, 'off')
  const mia = await miCuenta()
  if (!mia) return volverRedes(lang, 'error')
  if (!(await accesoDe(mia.supabase, mia.cuenta)).ok) return volverRedes(lang, 'bloqueado')

  const [{ data: perfil }, { data: filas }, { data: historial }, { data: pubs }] = await Promise.all([
    mia.supabase.from('perfiles').select('descripcion, publico, tipo, nicho, objetivo, cara').eq('cuenta_id', mia.cuenta.id).maybeSingle(),
    mia.supabase.from('redes_sociales')
      .select('red, puesto, usuario, seguidores, alcance, interacciones, publicaciones, actualizado_en')
      .eq('cuenta_id', mia.cuenta.id),
    mia.supabase.from('redes_historial').select('red, puesto, dia, seguidores')
      .eq('cuenta_id', mia.cuenta.id).order('dia', { ascending: false }).limit(200),
    mia.supabase.from('resultados_publicaciones').select(CAMPOS_PUB)
      .eq('cuenta_id', mia.cuenta.id).order('fecha', { ascending: false }).limit(20),
  ])
  if (!perfil || perfil.descripcion.trim().length < 10) return volverRedes(lang, 'perfil')

  // Cambio de seguidores entre las dos últimas cargas de cada cuenta.
  const ultimo = new Map<string, number | null>()
  const cambios = new Map<string, { delta: number; desde: string }>()
  for (const h of historial ?? []) {
    const k = `${h.red}:${h.puesto}`
    if (!ultimo.has(k)) ultimo.set(k, h.seguidores)
    else if (!cambios.has(k) && h.seguidores != null && ultimo.get(k) != null) {
      cambios.set(k, { delta: (ultimo.get(k) as number) - h.seguidores, desde: h.dia })
    }
  }
  const cuentas: CuentaRed[] = (filas ?? []).map((f) => ({ ...f, cambio: cambios.get(`${f.red}:${f.puesto}`) ?? null }))
  if (!hayDatos(cuentas)) return volverRedes(lang, 'sindatos')

  const { data: hayCupo, error: eCupo } = await mia.supabase.rpc('reservar_generacion', {
    p_cuenta: mia.cuenta.id, p_agente: 'analisis', p_limite: 3,
  })
  if (eCupo) return volverRedes(lang, 'error')
  if (!hayCupo) return volverRedes(lang, 'limite')

  let resultado = 'analizado'
  try {
    const analisis = await generarAnalisisDeRedes(perfil, cuentas, (pubs ?? []) as ResultadoPub[], lang)
    const { error } = await mia.supabase.rpc('guardar_analisis', { p_cuenta: mia.cuenta.id, p_resultado: analisis })
    if (error) throw error
  } catch {
    resultado = 'error'
  }
  revalidatePath('/[lang]/panel', 'layout')
  return volverRedes(lang, resultado)
}

// ---------- Agente de Recepción (probador) ----------

export async function probarRecepcion(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteRecepcionActivo()) return volver(lang, 'off')
  const mia = await miCuenta()
  if (!mia) return volver(lang, 'error')
  if (!(await accesoDe(mia.supabase, mia.cuenta)).ok) return volver(lang, 'bloqueado')
  const consulta = recortar(formData.get('consulta'), 500)
  if (consulta.length < 3) return volver(lang, 'error')
  const r = getDictionary(lang).panel.reception

  // 1) Buscar en la base de conocimiento de esta cuenta (la RLS limita a los documentos propios).
  const { data: encontrados, error: eBusca } = await mia.supabase.rpc('buscar_conocimiento', {
    p_cuenta: mia.cuenta.id,
    p_consulta: consulta,
    p_limite: 4,
  })
  if (eBusca) return volver(lang, 'error')
  const docs = (encontrados ?? []) as { titulo: string; contenido: string }[]

  const titulo = `${r.titlePrefix}: ${consulta.slice(0, 70)}`
  let resultado = 'recepcion-ok'
  try {
    if (docs.length === 0) {
      // Sin documentos relacionados no se llama al modelo (no se gasta): se deriva a una persona.
      const { error } = await mia.supabase.rpc('proponer_respuesta', {
        p_cuenta: mia.cuenta.id, p_titulo: titulo, p_derivar: true,
        p_contenido: `${r.client}: ${consulta}\n\n${r.noInfo}`,
      })
      if (error) throw error
      resultado = 'recepcion-derivada'
    } else {
      // 2) El cupo se reserva antes de gastar en el modelo.
      const { data: hayCupo, error: eCupo } = await mia.supabase.rpc('reservar_generacion', {
        p_cuenta: mia.cuenta.id, p_agente: 'recepcion', p_limite: 20,
      })
      if (eCupo) throw eCupo
      if (!hayCupo) return volver(lang, 'limite')

      const { data: perfil } = await mia.supabase.from('perfiles').select('tono').eq('cuenta_id', mia.cuenta.id).maybeSingle()
      const out = await responderConsulta(consulta, docs, mia.cuenta.nombre, perfil?.tono ?? '', lang)
      const citadas = out.fuentes.map((i) => docs[i].titulo).join(', ')
      const cuerpo = [
        `${r.client}: ${consulta}`,
        `${r.proposal}: ${out.respuesta}`,
        out.fuentes.length ? `${r.sources}: ${citadas}` : '',
        out.derivar ? r.handoffNote : '',
      ].filter(Boolean).join('\n\n')
      const { error } = await mia.supabase.rpc('proponer_respuesta', {
        p_cuenta: mia.cuenta.id, p_titulo: titulo, p_contenido: cuerpo, p_derivar: out.derivar,
      })
      if (error) throw error
      resultado = out.derivar ? 'recepcion-derivada' : 'recepcion-ok'
    }
  } catch {
    resultado = 'error'
  }
  revalidatePath('/[lang]/panel', 'layout')
  return volver(lang, resultado)
}

// ---------- Plan y cobro ----------

const volverPlan = (lang: ReturnType<typeof idioma>, msg: string) =>
  redirect(`${localizedPath(lang, '/panel/plan')}?msg=${msg}`)

/** Cuenta y correo de la persona dueña (solo ella maneja el cobro). */
async function miCuentaDueno() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return null
  if (!(await sesionCompleta(supabase))) return null
  const { data } = await supabase.from('miembros').select('rol, cuentas(id, nombre, plan)').order('creado_en', { ascending: true }).limit(1)
  const cuenta = (data?.[0]?.cuentas ?? null) as { id: string; nombre: string; plan: string } | null
  if (!cuenta || data?.[0]?.rol !== 'dueno') return null
  return { supabase, cuenta, email: user.email }
}

/** Crea la suscripción en Mercado Pago. El monto se calcula acá, nunca viene del formulario. */
export async function iniciarSuscripcion(formData: FormData) {
  const lang = idioma(formData)
  if (!cobroActivo() || !showsMercadoPago(lang)) return volverPlan(lang, 'error')
  const planId = String(formData.get('plan') ?? '')
  const plan = plans.find((p) => p.id === planId)
  const mia = await miCuentaDueno()
  const monto = plan ? pesosDesdeUsd(plan.monthlyUsd) : null
  if (!plan || !mia || !monto) return volverPlan(lang, 'error')

  const titulo = `${brand.product} · ${getDictionary(lang).services.plans[plan.id as PlanId].name}`
  let destino: string | null = null
  try {
    const mp = await crearSuscripcion({
      cuentaId: mia.cuenta.id,
      planId: plan.id,
      titulo,
      montoPesos: monto,
      email: mia.email,
      backUrl: `${brand.siteUrl}${localizedPath(lang, '/panel/plan')}?msg=vuelta`,
    })
    const { error } = await mia.supabase.rpc('iniciar_suscripcion', {
      p_cuenta: mia.cuenta.id, p_plan: plan.id, p_ciclo: 'mensual', p_ref: mp.id,
    })
    if (error) throw error
    destino = mp.url
  } catch {
    return volverPlan(lang, 'error')
  }
  revalidatePath('/[lang]/panel', 'layout')
  redirect(destino)
}

export async function cancelarSuscripcion(formData: FormData) {
  const lang = idioma(formData)
  const mia = await miCuentaDueno()
  if (!mia) return volverPlan(lang, 'error')
  const { data: s } = await mia.supabase.from('suscripciones').select('referencia').eq('cuenta_id', mia.cuenta.id).maybeSingle()
  try {
    if (s?.referencia && cobroActivo()) await cancelarEnMP(s.referencia)
    const { error } = await mia.supabase.rpc('cancelar_suscripcion', { p_cuenta: mia.cuenta.id })
    if (error) throw error
  } catch {
    return volverPlan(lang, 'error')
  }
  revalidatePath('/[lang]/panel', 'layout')
  return volverPlan(lang, 'cancelada')
}
