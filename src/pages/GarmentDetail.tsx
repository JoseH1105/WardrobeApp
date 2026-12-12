import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import GarmentForm, { type GarmentFields } from '../components/GarmentForm'
import { Header, Icon } from '../components/ui'
import { deleteGarment, updateGarment } from '../lib/data'
import { useStore } from '../lib/store'

export default function GarmentDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { byId, refresh } = useStore()
  const g = id ? byId.get(id) : undefined
  const [fields, setFields] = useState<GarmentFields | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!g) return <div className="page no-tabs"><Header title="Prenda" back /><p className="muted">No encontrada.</p></div>

  const value: GarmentFields = fields ?? {
    category: g.category,
    color_hex: g.color_hex,
    color_name: g.color_name,
    styles: g.styles,
    tags: g.tags,
  }

  async function run(fn: () => Promise<void>, after?: () => void) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      await refresh()
      after?.()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page no-tabs">
      <Header title={g.color_name} sub={g.available ? 'Disponible' : 'En lavandería'} back />
      <div className="preview-cut card">{g.url && <img src={g.url} alt={g.color_name} />}</div>

      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn" onClick={() => nav(`/outfits?base=${g.id}`)}>
          {Icon.sparkle(20)} Combinar
        </button>
        <button className="btn ghost" disabled={busy} onClick={() => run(() => updateGarment(g.id, { available: !g.available }))}>
          {g.available ? 'A lavandería' : 'Ya está limpia'}
        </button>
      </div>

      <GarmentForm value={value} onChange={setFields} />
      {error && <p className="error">{error}</p>}

      {fields && (
        <button
          className="btn block"
          style={{ marginTop: 20 }}
          disabled={busy || value.styles.length === 0}
          onClick={() => run(() => updateGarment(g.id, value), () => setFields(null))}
        >
          {Icon.check()} Guardar cambios
        </button>
      )}

      <button
        className="btn danger block"
        style={{ marginTop: 28 }}
        disabled={busy}
        onClick={() => confirm('¿Eliminar esta prenda?') && run(() => deleteGarment(g), () => nav('/', { replace: true }))}
      >
        Eliminar prenda
      </button>
    </div>
  )
}
