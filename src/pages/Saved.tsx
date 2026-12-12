import { useState } from 'react'
import Mannequin from '../components/Mannequin'
import { Chip, Header, Icon } from '../components/ui'
import { logWear, setFavorite } from '../lib/data'
import { useStore } from '../lib/store'
import { STYLE_LABEL, type Garment } from '../lib/types'

const fmt = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Saved() {
  const { outfits, wear, byId, profile, refresh } = useStore()
  const [tab, setTab] = useState<'fav' | 'hist'>('fav')
  const [busy, setBusy] = useState(false)
  const favs = outfits.filter((o) => o.favorite)
  const resolve = (ids: string[]) => ids.map((id) => byId.get(id)).filter(Boolean) as Garment[]
  const kind = profile?.mannequin ?? 'male'

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <Header title="Guardados" />
      <div className="chips">
        <Chip on={tab === 'fav'} onClick={() => setTab('fav')}>Favoritos</Chip>
        <Chip on={tab === 'hist'} onClick={() => setTab('hist')}>Historial</Chip>
      </div>

      {tab === 'fav' &&
        (favs.length === 0 ? (
          <div className="empty">
            <div className="hanger">{Icon.heart(40)}</div>
            <h2>Sin favoritos</h2>
            <p className="muted">Toca el corazón en un outfit para guardarlo aquí.</p>
          </div>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginTop: 14 }}>
            {favs.map((o) => {
              const items = resolve(o.garment_ids)
              return (
                <div key={o.id} className="tile" style={{ cursor: 'default' }}>
                  <div className="mini-stage">
                    <Mannequin kind={kind} garments={items} />
                  </div>
                  <div className="meta" style={{ justifyContent: 'space-between' }}>
                    <span>{o.occasion ? STYLE_LABEL[o.occasion] : 'Libre'}</span>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <button className="icon-btn" style={{ width: 34, height: 34 }} disabled={busy} aria-label="Lo uso hoy" onClick={() => run(() => logWear(o.garment_ids, o.id))}>
                        {Icon.check(16)}
                      </button>
                      <button
                        className="icon-btn active"
                        style={{ width: 34, height: 34 }}
                        disabled={busy}
                        aria-label="Quitar de favoritos"
                        onClick={() => run(() => setFavorite(o.id, false))}
                      >
                        {Icon.heart(16, true)}
                      </button>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}

      {tab === 'hist' &&
        (wear.length === 0 ? (
          <div className="empty">
            <h2>Sin historial</h2>
            <p className="muted">Cuando marques “Lo uso hoy”, aparecerá aquí.</p>
          </div>
        ) : (
          <div className="stack" style={{ marginTop: 14 }}>
            {wear.map((w) => (
              <div key={w.id} className="card list-item">
                <div style={{ width: 86 }}>
                  <div style={{ fontFamily: 'var(--serif)', fontSize: '1.15rem', textTransform: 'capitalize' }}>{fmt(w.worn_on)}</div>
                </div>
                <div className="thumbs">
                  {resolve(w.garment_ids).map((g) => (
                    <img key={g.id} src={g.url} alt={g.color_name} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  )
}
