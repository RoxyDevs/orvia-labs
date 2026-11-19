'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { defaultLocale, isLocale, localizedPath } from '@/i18n/config'
import { agenteContenidoActivo, generarIdeasDeContenido } from '@/lib/agentes/contenido'
import { agenteRecepcionActivo, responderConsulta } from '@/lib/agentes/recepcion'
import { getDictionary } from '@/i18n'

/** Toda la autorización vive en la base (RLS + funciones): acá solo se valida la forma de los datos. */
export async function crearCuenta(formData: FormData) {
  const nombre = String(formData.get('nombre') ?? '').trim()
  if (nombre.length < 2 || nombre.length > 120) return
  await createClient().rpc('crear_cuenta', { p_nombre: nombre })
  revalidatePath('/[lang]/panel', 'layout')
}

const estados = ['aprobada', 'cambios', 'rechazada'] as const

export async function decidir(formData: FormData) {
  const id = String(formData.get('id') ?? '')
  const estado = String(formData.get('estado') ?? '')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuid.test(id) || !(estados as readonly string[]).includes(estado)) return
  await createClient().rpc('decidir_aprobacion', { p_id: id, p_estado: estado })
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
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('miembros').select('rol, cuentas(id, nombre)').limit(1)
  const cuenta = (data?.[0]?.cuentas ?? null) as { id: string; nombre: string } | null
  const rol = data?.[0]?.rol as string | undefined
  if (!cuenta || (rol !== 'dueno' && rol !== 'editor')) return null
  return { supabase, cuenta }
}

const recortar = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max)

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
  })
  revalidatePath('/[lang]/panel', 'layout')
  return volver(lang, error ? 'error' : 'perfil-ok')
}

export async function generarContenido(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteContenidoActivo()) return volver(lang, 'off')
  const mia = await miCuenta()
  if (!mia) return volver(lang, 'error')

  const { data: perfil } = await mia.supabase
    .from('perfiles')
    .select('descripcion, publico, tono, evitar')
    .eq('cuenta_id', mia.cuenta.id)
    .maybeSingle()
  if (!perfil || perfil.descripcion.trim().length < 10) return volver(lang, 'perfil')

  // El cupo se reserva antes de gastar en el modelo.
  const { data: hayCupo, error: eCupo } = await mia.supabase.rpc('reservar_generacion', {
    p_cuenta: mia.cuenta.id,
    p_agente: 'contenido',
  })
  if (eCupo) return volver(lang, 'error')
  if (!hayCupo) return volver(lang, 'limite')

  let resultado = 'ok'
  try {
    const ideas = await generarIdeasDeContenido(perfil, mia.cuenta.nombre, lang)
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
  await createClient().rpc('reabrir_aprobacion', { p_id: id })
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
  const { error } = await createClient().rpc('borrar_conocimiento', { p_id: id })
  revalidatePath('/[lang]/panel', 'layout')
  return volverConocimiento(lang, error ? 'error' : 'borrado')
}

// ---------- Agente de Recepción (probador) ----------

export async function probarRecepcion(formData: FormData) {
  const lang = idioma(formData)
  if (!agenteRecepcionActivo()) return volver(lang, 'off')
  const mia = await miCuenta()
  if (!mia) return volver(lang, 'error')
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
