import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Mannequin from '../components/Mannequin'
import { Chip, Header, Icon } from '../components/ui'
import { outfitColorScore } from '../lib/color'
import { lastWornMap, logWear, saveOutfit, setFavorite } from '../lib/data'
import { generateOutfits } from '../lib/outfits'
import { useStore } from '../lib/store'
import { STYLES, STYLE_LABEL, type Outfit, type Style } from '../lib/types'

export default function Outfits() {
  const { garments, wear, profile, byId, refresh } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const base = params.get('base') ? byId.get(params.get('base')!) ?? null : null
  const [occasion, setOccasion] = useState<Style | null>(null)
  const [seed, setSeed] = useState(0)
  const [idx, setIdx] = useState(0)
  const [saved, setSaved] = useState<Outfit | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const candidates = useMemo(
    () => generateOutfits(garments, { occasion, base, lastWorn: lastWornMap(wear), limit: 40 }),
    // seed fuerza una nueva tanda aleatoria
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [garments, wear, occasion, base, seed],
  )
  const current = candidates.length ? candidates[idx % candidates.length] : null
  const harmony = current ? Math.round(outfitColorScore(current.garments.map((g) => g.color_hex)) * 100) : 0

  const reset = () => {
    setIdx(0)
    setSaved(null)
    setDone(null)
  }
  const next = () => {
    if (idx + 1 >= candidates.length) {
      setSeed((s) => s + 1)
      setIdx(0)
    } else setIdx(idx + 1)
    setSaved(null)
    setDone(null)
  }

  async function ensureSaved(favorite: boolean): Promise<Outfit> {
    if (saved) {
      if (favorite && !saved.favorite) {
        await setFavorite(saved.id, true)
        return { ...saved, favorite: true }
      }
      return saved
    }
    return saveOutfit(current!.garments.map((g) => g.id), current!.occasion, favorite)
  }

  async function act(kind: 'fav' | 'wear') {
    if (!current) return
    setBusy(true)
    try {
      const o = await ensureSaved(kind === 'fav')
      setSaved(o)
      if (kind === 'wear') {
        await logWear(o.garment_ids, o.id)
        setDone('Anotado para hoy')
      } else setDone('Guardado en favoritos')
      await refresh()
    } catch (e) {
      setDone((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <Header title="Outfits" sub={current?.occasion ? `Look ${STYLE_LABEL[current.occasion].toLowerCase()}` : 'Elige una ocasión'} />

      <div className="chips">
        <Chip on={!occasion} onClick={() => (setOccasion(null), reset())}>Sorpréndeme</Chip>
        {STYLES.map((s) => (
          <Chip key={s.id} on={occasion === s.id} onClick={() => (setOccasion(s.id), reset())}>
            {s.label}
          </Chip>
        ))}
      </div>

      {base && (
        <div className="chips wrap" style={{ margin: '8px 0 4px' }}>
          <Chip sage on onClick={() => (setParams({}), reset())}>
            Con {base.color_name.toLowerCase()} <span className="x">×</span>
          </Chip>
        </div>
      )}

      {current ? (
        <>
          <div className="stage" style={{ marginTop: 10 }}>
            <Mannequin kind={profile?.mannequin ?? 'male'} garments={current.garments} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0' }}>
            <div className="thumbs">
              {current.garments.map((g) => (
                <img key={g.id} src={g.url} alt={g.color_name} onClick={() => nav(`/prenda/${g.id}`)} />
              ))}
            </div>
            <div className="score">
              <b>{harmony}%</b>
              <span className="muted small">armonía</span>
            </div>
          </div>

          <div className="row">
            <button className="btn" disabled={busy || done === 'Anotado para hoy'} onClick={() => act('wear')}>
              {done === 'Anotado para hoy' ? <>{Icon.check()} Listo para hoy</> : 'Lo uso hoy'}
            </button>
            <button className={`icon-btn ${saved?.favorite ? 'active' : ''}`} style={{ height: 52, width: 52 }} disabled={busy} onClick={() => act('fav')} aria-label="Favorito">
              {Icon.heart(22, !!saved?.favorite)}
            </button>
          </div>
          <button className="btn ghost block" style={{ marginTop: 10 }} onClick={next}>
            {Icon.refresh()} Otra opción
          </button>
          {done && done !== 'Anotado para hoy' && <p className="muted small" style={{ textAlign: 'center' }}>{done}</p>}
        </>
      ) : (
        <div className="empty">
          <div className="hanger">{Icon.sparkle(40)}</div>
          <h2>Aún no hay combinaciones</h2>
          <p className="muted">
            {garments.length === 0
              ? 'Agrega prendas a tu armario para empezar.'
              : 'Necesitas al menos un superior y un pantalón (o un vestido) disponibles con la misma ocasión.'}
          </p>
        </div>
      )}
    </div>
  )
}
