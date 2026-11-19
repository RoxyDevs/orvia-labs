'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/browser'

export default function FormularioIngreso({ modoInicial = 'ingresar' }: { modoInicial?: 'ingresar' | 'crear' }) {
  const router = useRouter()
  const [modo, setModo] = useState<'ingresar' | 'crear'>(modoInicial)
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAviso('')
    if (modo === 'crear' && clave.length < 12) {
      setError('Usá una contraseña de al menos 12 caracteres.')
      return
    }
    setCargando(true)
    const supabase = createClient()
    if (modo === 'crear') {
      const { error: err } = await supabase.auth.signUp({
        email,
        password: clave,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      setCargando(false)
      if (err) return setError('No pudimos crear la cuenta. Revisá los datos e intentá de nuevo.')
      return setAviso('Te enviamos un correo para confirmar tu dirección. Abrilo y volvé a ingresar.')
    }
    const { error: err } = await supabase.auth.signInWithPassword({ email, password: clave })
    setCargando(false)
    // Mensaje único: no revelamos si el correo existe.
    if (err) return setError('Correo o contraseña incorrectos.')
    router.replace('/panel')
    router.refresh()
  }

  const campo =
    'w-full rounded-xl border border-line bg-night/60 px-4 py-3 text-sm outline-none focus:border-aurora-teal'
  return (
    <form onSubmit={enviar} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm text-mute">Correo</label>
        <input id="email" type="email" required autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} className={campo} />
      </div>
      <div>
        <label htmlFor="clave" className="mb-1.5 block text-sm text-mute">Contraseña</label>
        <input id="clave" type="password" required minLength={modo === 'crear' ? 12 : 1}
          autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={clave}
          onChange={(e) => setClave(e.target.value)} className={campo} />
        {modo === 'crear' && <p className="mt-1.5 text-xs text-mute">Mínimo 12 caracteres. Un gestor de contraseñas ayuda.</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {aviso && <p role="status" className="text-sm text-aurora-teal">{aviso}</p>}
      <button disabled={cargando}
        className="w-full rounded-full bg-ink px-6 py-3 text-sm font-semibold text-night transition-opacity hover:opacity-90 disabled:opacity-50">
        {cargando ? 'Un momento…' : modo === 'ingresar' ? 'Ingresar' : 'Crear mi cuenta'}
      </button>
      <button type="button" onClick={() => { setModo(modo === 'ingresar' ? 'crear' : 'ingresar'); setError(''); setAviso('') }}
        className="w-full text-center text-sm text-mute hover:text-ink">
        {modo === 'ingresar' ? '¿Primera vez? Creá tu cuenta' : 'Ya tengo cuenta'}
      </button>
    </form>
  )
}
