import { createClient } from '@supabase/supabase-js'

// La publishable key es pública por diseño (va en el bundle); la seguridad la dan las políticas RLS.
// Se pueden sobreescribir con VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://werxjcdfqkohodtxmlyt.supabase.co'
const key =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_n6z8SGYIBbJuuIsuqQAk4g_lk7XOAC-'

export const isConfigured = Boolean(url && key)

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
})
