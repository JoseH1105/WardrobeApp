import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import GarmentForm, { type GarmentFields } from '../components/GarmentForm'
import { Header, Icon } from '../components/ui'
import { suggest, warmUpClassifier } from '../lib/classify'
import { describeColor } from '../lib/color'
import { createGarment } from '../lib/data'
import { processPhoto, type ProcessedImage } from '../lib/image'
import { useStore } from '../lib/store'

type Phase = 'pick' | 'working' | 'review' | 'saving'

export default function AddGarment() {
  const nav = useNavigate()
  const { refresh } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<Phase>('pick')
  const [stage, setStage] = useState('')
  const [pct, setPct] = useState(0)
  const [img, setImg] = useState<ProcessedImage | null>(null)
  const [fields, setFields] = useState<GarmentFields | null>(null)
  const [source, setSource] = useState<'ia' | 'forma'>('ia')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => warmUpClassifier(), [])
  useEffect(() => () => void (img && URL.revokeObjectURL(img.previewUrl)), [img])

  async function onFile(file?: File) {
    if (!file) return
    setError(null)
    setPhase('working')
    try {
      const p = await processPhoto(file, (s, v) => {
        setStage(s)
        setPct(v)
      })
      setStage('Identificando la prenda')
      setPct(0.95)
      const sug = await suggest(p.canvas, p.aspect, p.fill)
      setImg(p)
      setSource(sug.source)
      setFields({
        category: sug.category,
        color_hex: p.colorHex,
        color_name: describeColor(p.colorHex).name,
        styles: sug.styles,
        tags: [],
      })
      setPhase('review')
    } catch (e) {
      setError((e as Error).message)
      setPhase('pick')
    }
  }

  async function save() {
    if (!img || !fields) return
    setPhase('saving')
    try {
      await createGarment({ blob: img.blob, ...fields })
      await refresh()
      nav('/', { replace: true })
    } catch (e) {
      setError((e as Error).message)
      setPhase('review')
    }
  }

  return (
    <div className="page no-tabs">
      <Header title="Nueva prenda" back />
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {phase === 'pick' && (
        <div className="stack">
          <div className="preview-cut card" style={{ flexDirection: 'column', gap: 14, padding: 24, textAlign: 'center' }}>
            <div className="hanger">{Icon.camera(44)}</div>
            <h2>Foto en el suelo</h2>
            <p className="muted small" style={{ maxWidth: 260, margin: 0 }}>
              Extiende la prenda sobre un fondo liso, con buena luz, y tómala desde arriba.
            </p>
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn block" onClick={() => fileRef.current?.click()}>
            {Icon.camera()} Tomar o elegir foto
          </button>
        </div>
      )}

      {phase === 'working' && (
        <div className="stack" style={{ alignItems: 'center', paddingTop: 60 }}>
          <div className="spinner" />
          <p>{stage}…</p>
          <div className="progress" style={{ width: '70%' }}>
            <div style={{ width: `${Math.round(pct * 100)}%` }} />
          </div>
          <p className="muted small" style={{ textAlign: 'center' }}>
            Todo se procesa en tu teléfono. La primera vez descarga los modelos.
          </p>
        </div>
      )}

      {(phase === 'review' || phase === 'saving') && img && fields && (
        <>
          <div className="preview-cut card">
            <img src={img.previewUrl} alt="Prenda recortada" />
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>
            {source === 'ia' ? 'Sugerencias de la IA. Corrige lo que haga falta.' : 'Sugerencia por forma. Revisa la categoría.'}
          </p>
          <GarmentForm value={fields} onChange={setFields} />
          {error && <p className="error">{error}</p>}
          <div className="row" style={{ marginTop: 24 }}>
            <button className="btn ghost" onClick={() => fileRef.current?.click()} disabled={phase === 'saving'}>
              Repetir
            </button>
            <button className="btn" onClick={save} disabled={phase === 'saving' || fields.styles.length === 0}>
              {phase === 'saving' ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
