import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'

/** Recibe el enlace del correo de confirmación y abre la sesión. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  if (authConfigurada && code) {
    const { error } = await createClient().auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}/panel`)
  }
  return NextResponse.redirect(`${origin}/ingresar`)
}
