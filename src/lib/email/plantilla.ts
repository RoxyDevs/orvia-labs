import { brand } from '@/config/brand'

/**
 * Plantilla de correo de novedades. HTML con tablas y estilos en línea (lo único que los programas de correo
 * entienden bien), versión de texto plano y pie con identificación y baja en un clic.
 * No envía nada: solo arma el contenido.
 */

export interface Bloque {
  titulo: string
  texto: string
  /** Botón opcional al final del bloque. */
  enlace?: { texto: string; url: string }
}

export interface Novedad {
  asunto: string
  /** Texto corto que se ve junto al asunto en la bandeja de entrada. */
  resumen: string
  titulo: string
  intro: string
  bloques: Bloque[]
}

const COLOR = { fondo: '#f3f6fa', tarjeta: '#ffffff', tinta: '#030817', suave: '#4a5568', linea: '#dde4ee', acento: '#1d4fd8' }

/** Escapa texto para HTML: todo lo que viene de personas o de la IA se trata como texto, nunca como código. */
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** Solo se aceptan enlaces https. */
const urlSegura = (u: string) => (/^https:\/\//i.test(u) ? esc(u) : '')

export function renderNovedad(n: Novedad, opts: { urlBaja: string; bannerUrl?: string }) {
  const banner = opts.bannerUrl ?? `${brand.siteUrl}/email/banner.jpg`
  const bloques = n.bloques
    .map((b) => {
      const url = b.enlace ? urlSegura(b.enlace.url) : ''
      const boton =
        b.enlace && url
          ? `<p style="margin:16px 0 0"><a href="${url}" style="display:inline-block;background:${COLOR.tinta};color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:999px">${esc(b.enlace.texto)}</a></p>`
          : ''
      return `<tr><td style="padding:24px 32px 0">
<h2 style="margin:0 0 8px;font-size:18px;line-height:1.3;color:${COLOR.tinta}">${esc(b.titulo)}</h2>
<p style="margin:0;font-size:15px;line-height:1.65;color:${COLOR.suave}">${esc(b.texto)}</p>${boton}</td></tr>`
    })
    .join('\n')

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(n.asunto)}</title></head>
<body style="margin:0;padding:0;background:${COLOR.fondo};font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(n.resumen)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLOR.fondo}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${COLOR.tarjeta};border-radius:16px;overflow:hidden;border:1px solid ${COLOR.linea}">
<tr><td><img src="${esc(banner)}" width="600" alt="${esc(brand.name)}: novedades e ideas para tu negocio" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:32px 32px 0">
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:${COLOR.tinta}">${esc(n.titulo)}</h1>
<p style="margin:0;font-size:16px;line-height:1.65;color:${COLOR.suave}">${esc(n.intro)}</p></td></tr>
${bloques}
<tr><td style="padding:32px"><div style="border-top:1px solid ${COLOR.linea};padding-top:20px;font-size:12px;line-height:1.6;color:${COLOR.suave}">
<p style="margin:0 0 8px">Recibís este correo porque aceptaste recibir novedades de ${esc(brand.descriptor)} al crear tu cuenta. ${esc(brand.descriptor)}, ${esc(brand.location)}.</p>
<p style="margin:0">Si no querés recibir más, <a href="${esc(opts.urlBaja)}" style="color:${COLOR.acento}">podés darte de baja desde acá</a>. Se aplica en el momento.</p>
</div></td></tr></table></td></tr></table></body></html>`

  const texto = [
    n.titulo,
    '',
    n.intro,
    ...n.bloques.flatMap((b) => ['', b.titulo, b.texto, ...(b.enlace && /^https:\/\//i.test(b.enlace.url) ? [`${b.enlace.texto}: ${b.enlace.url}`] : [])]),
    '',
    '--',
    `Recibís este correo porque aceptaste recibir novedades de ${brand.descriptor} al crear tu cuenta. ${brand.descriptor}, ${brand.location}.`,
    `Para no recibir más: ${opts.urlBaja}`,
  ].join('\n')

  return { asunto: n.asunto, html, texto }
}

/** Cabeceras que Gmail y Yahoo exigen para la baja de un clic (RFC 8058). `urlApi` es la dirección /api/novedades/baja con la firma. */
export const cabecerasDeBaja = (urlApi: string) => ({
  'List-Unsubscribe': `<${urlApi}>`,
  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
})
