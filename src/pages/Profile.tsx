import { useState } from 'react'
import Mannequin from '../components/Mannequin'
import { Chip, Header } from '../components/ui'
import { setMannequin } from '../lib/data'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import type { Mannequin as Kind } from '../lib/types'

export default function Profile() {
  const { profile, setProfile, session, garments, wear } = useStore()
  const [error, setError] = useState<string | null>(null)
  const kind = profile?.mannequin ?? 'male'

  async function choose(k: Kind) {
    if (!profile || k === kind) return
    setProfile({ ...profile, mannequin: k })
    try {
      await setMannequin(k)
    } catch (e) {
      setError((e as Error).message)
      setProfile(profile)
    }
  }

  const away = garments.filter((g) => !g.available).length

  return (
    <div className="page">
      <Header title="Perfil" sub={session?.user.email} />

      <div className="section-label">Tu maniquí</div>
      <div className="chips wrap" style={{ marginBottom: 12 }}>
        <Chip on={kind === 'male'} onClick={() => choose('male')}>Masculino</Chip>
        <Chip on={kind === 'female'} onClick={() => choose('female')}>Femenino</Chip>
      </div>
      <div className="stage">
        <Mannequin kind={kind} />
      </div>
      {error && <p className="error">{error}</p>}

      <div className="section-label">Resumen</div>
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: 16, textAlign: 'center' }}>
        <div><h2>{garments.length}</h2><div className="muted small">prendas</div></div>
        <div><h2>{away}</h2><div className="muted small">lavando</div></div>
        <div><h2>{wear.length}</h2><div className="muted small">looks usados</div></div>
      </div>

      <button className="btn ghost block" style={{ marginTop: 28 }} onClick={() => supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </div>
  )
}
