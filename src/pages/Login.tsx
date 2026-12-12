import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Icon } from '../components/ui'

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const res =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
    setBusy(false)
    if (res.error) setMsg(res.error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos' : res.error.message)
    else if (mode === 'up' && !res.data.session) setMsg('Revisa tu correo para confirmar la cuenta.')
  }

  return (
    <div className="page no-tabs" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100dvh' }}>
      <div className="hanger">{Icon.hanger(40)}</div>
      <div className="brand">Armario</div>
      <p className="muted" style={{ textAlign: 'center', marginTop: 4, marginBottom: 36 }}>
        Tu clóset, tus looks, sin pensarlo dos veces.
      </p>
      <form className="stack" onSubmit={submit}>
        <input className="input" type="email" placeholder="Correo" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          className="input"
          type="password"
          placeholder="Contraseña"
          autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {msg && <div className="error">{msg}</div>}
        <button className="btn block" disabled={busy}>
          {mode === 'in' ? 'Entrar' : 'Crear cuenta'}
        </button>
        <button type="button" className="btn ghost block" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Crear una cuenta' : 'Ya tengo cuenta'}
        </button>
      </form>
    </div>
  )
}
