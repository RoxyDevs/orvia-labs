import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'
import { defaultLocale, isLocale, localizedPath } from '@/i18n/config'

/** Solo POST: así un enlace externo no puede cerrar la sesión de nadie. */
export async function POST(request: NextRequest) {
  if (authConfigurada) await (await createClient()).auth.signOut()
  const cookieLang = request.cookies.get('lang')?.value
  const lang = isLocale(cookieLang) ? cookieLang : defaultLocale
  return NextResponse.redirect(new URL(localizedPath(lang, '/ingresar'), request.url), { status: 303 })
}
