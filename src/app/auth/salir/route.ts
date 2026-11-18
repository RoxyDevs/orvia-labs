import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { authConfigurada } from '@/lib/supabase/config'

/** Solo POST: así un enlace externo no puede cerrar la sesión de nadie. */
export async function POST(request: NextRequest) {
  if (authConfigurada) await createClient().auth.signOut()
  return NextResponse.redirect(new URL('/ingresar', request.url), { status: 303 })
}
