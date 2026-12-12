import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES, type Category } from '../lib/types'
import { useStore } from '../lib/store'
import { Chip, Dot, Header, Icon } from '../components/ui'

export default function Closet() {
  const { garments, profile, loading, error } = useStore()
  const [cat, setCat] = useState<Category | 'all'>('all')
  const nav = useNavigate()
  const list = cat === 'all' ? garments : garments.filter((g) => g.category === cat)
  const name = profile?.display_name

  return (
    <div className="page">
      <Header title="Mi armario" sub={name ? `Hola, ${name} · ${garments.length} prendas` : `${garments.length} prendas`} />

      <div className="chips">
        <Chip on={cat === 'all'} onClick={() => setCat('all')}>Todo</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      {error && <p className="error">{error}</p>}

      {!loading && garments.length === 0 ? (
        <div className="empty">
          <div className="hanger">{Icon.hanger(44)}</div>
          <h2>Tu armario está vacío</h2>
          <p className="muted">Pon una prenda en el suelo, tómale una foto y la app hace el resto.</p>
          <button className="btn" onClick={() => nav('/agregar')} style={{ marginTop: 12 }}>
            {Icon.camera()} Agregar prenda
          </button>
        </div>
      ) : (
        <div className="grid" style={{ marginTop: 14 }}>
          {list.map((g) => (
            <button key={g.id} className={`tile ${g.available ? '' : 'off'}`} onClick={() => nav(`/prenda/${g.id}`)}>
              <div className="img">{g.url && <img src={g.url} alt={g.color_name} loading="lazy" />}</div>
              {!g.available && <span className="badge">Lavando</span>}
              <div className="meta">
                <Dot hex={g.color_hex} />
                {g.color_name}
              </div>
            </button>
          ))}
        </div>
      )}
      {loading && garments.length === 0 && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <div className="spinner" />
        </div>
      )}

      <button className="fab" aria-label="Agregar prenda" onClick={() => nav('/agregar')}>
        {Icon.plus(26)}
      </button>
    </div>
  )
}
