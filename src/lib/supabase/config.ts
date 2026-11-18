export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
/** Sin estas dos variables el panel se muestra como "no configurado" y no rompe el sitio. */
export const authConfigurada = Boolean(supabaseUrl && supabaseAnonKey)
