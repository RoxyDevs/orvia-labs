import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { authConfigurada, supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config'

/**
 * Refresca la sesión en cada pedido y protege /panel.
 * Además exige segundo factor: sin nivel de seguridad "aal2" solo se puede ver /panel/seguridad.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (!authConfigurada) {
    if (pathname.startsWith('/panel')) {
      return NextResponse.redirect(new URL('/ingresar', request.url))
    }
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // getUser() valida el token con el servidor de autenticación (getSession() no alcanza).
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (pathname.startsWith('/panel')) {
    if (!user) return NextResponse.redirect(new URL('/ingresar', request.url))
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    const necesitaSegundoFactor = aal?.currentLevel !== 'aal2'
    if (necesitaSegundoFactor && !pathname.startsWith('/panel/seguridad')) {
      return NextResponse.redirect(new URL('/panel/seguridad', request.url))
    }
  }
  if (pathname === '/ingresar' && user) {
    return NextResponse.redirect(new URL('/panel', request.url))
  }
  return response
}

export const config = {
  matcher: ['/panel/:path*', '/ingresar', '/auth/:path*'],
}
