import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { authConfigurada, supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config'
import { destinoSeguro } from '@/lib/destino'
import { defaultLocale, isLocale, localizedPath, type Locale } from '@/i18n/config'

/**
 * 1) Idioma: el español vive en la raíz ("/") y se reescribe por dentro a "/es";
 *    el resto lleva prefijo ("/en", "/de"...). "/es/..." redirige a la versión sin prefijo.
 * 2) Sesión: refresca la sesión y protege /panel (exige segundo factor, nivel "aal2").
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const first = pathname.split('/')[1]

  if (first === defaultLocale) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(defaultLocale.length + 1) || '/'
    return NextResponse.redirect(url, 308)
  }

  const lang: Locale = isLocale(first) ? first : defaultLocale
  const rest = isLocale(first) ? pathname.slice(first.length + 1) || '/' : pathname
  const rewriteTo = isLocale(first) ? null : new URL(`/${defaultLocale}${pathname === '/' ? '' : pathname}${search}`, request.url)

  const headers = new Headers(request.headers)
  headers.set('x-lang', lang)

  const build = () =>
    (rewriteTo ? NextResponse.rewrite(rewriteTo, { request: { headers } }) : NextResponse.next({ request: { headers } }))
  let response = build()
  const remember = (r: NextResponse) => {
    r.cookies.set('lang', lang, { path: '/', maxAge: 31536000, sameSite: 'lax' })
    return r
  }
  remember(response)

  const enPanel = rest.startsWith('/panel')
  const enIngreso = rest === '/ingresar'
  if (!enPanel && !enIngreso) return response

  // Si la sesión se cerró, volvemos a pedir ingreso avisando el motivo y guardando a dónde iba la persona.
  const toLogin = () => {
    const url = new URL(localizedPath(lang, '/ingresar'), request.url)
    if (enPanel) {
      url.searchParams.set('motivo', 'sesion')
      const destino = destinoSeguro(rest)
      if (destino) url.searchParams.set('volver', destino)
    }
    return remember(NextResponse.redirect(url))
  }
  if (!authConfigurada) return enPanel ? toLogin() : response

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value))
        response = remember(build())
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // getUser() valida el token con el servidor de autenticación (getSession() no alcanza).
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (enPanel) {
    if (!user) return toLogin()
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    const necesitaSegundoFactor = aal?.currentLevel !== 'aal2'
    if (necesitaSegundoFactor && !rest.startsWith('/panel/seguridad')) {
      const url = new URL(localizedPath(lang, '/panel/seguridad'), request.url)
      const destino = destinoSeguro(rest)
      if (destino) url.searchParams.set('volver', destino)
      return remember(NextResponse.redirect(url))
    }
  }
  if (enIngreso && user) {
    const destino = destinoSeguro(request.nextUrl.searchParams.get('volver')) ?? '/panel'
    return remember(NextResponse.redirect(new URL(localizedPath(lang, destino), request.url)))
  }
  return response
}

export const config = {
  // Excluye archivos (con punto), /_next, /auth y /brand.
  matcher: ['/((?!_next|auth|brand|api|.*\\..*).*)'],
}
