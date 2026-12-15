import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { defaultLocale, isLocale, localizedPath } from '@/i18n/config'

/** Recibe el enlace del correo (confirmación de cuenta o recuperación de contraseña) y abre la sesión. El idioma viene de la cookie "lang". */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url)
  const cookieLang = request.cookies.get('lang')?.value
  const lang = isLocale(cookieLang) ? cookieLang : defaultLocale
  const code = searchParams.get('code')
  // Único destino alternativo permitido: la pantalla para crear una contraseña nueva.
  const recuperar = searchParams.get('next') === 'restablecer'
  if (authConfigurada && code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${localizedPath(lang, recuperar ? '/restablecer' : '/panel')}`)
  }
  return NextResponse.redirect(`${origin}${localizedPath(lang, recuperar ? '/recuperar?enlace=invalido' : '/ingresar')}`)
}
