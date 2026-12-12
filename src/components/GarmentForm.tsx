import { useState } from 'react'
import { describeColor } from '../lib/color'
import { CATEGORIES, CATEGORY_SINGULAR, STYLES, type Category, type Style } from '../lib/types'
import { Chip } from './ui'

export interface GarmentFields {
  category: Category
  color_hex: string
  color_name: string
  styles: Style[]
  tags: string[]
}

export default function GarmentForm({ value, onChange }: { value: GarmentFields; onChange: (v: GarmentFields) => void }) {
  const [tag, setTag] = useState('')
  const set = (p: Partial<GarmentFields>) => onChange({ ...value, ...p })
  const toggleStyle = (s: Style) =>
    set({ styles: value.styles.includes(s) ? value.styles.filter((x) => x !== s) : [...value.styles, s] })
  const addTag = () => {
    const t = tag.trim().toLowerCase()
    if (t && !value.tags.includes(t)) set({ tags: [...value.tags, t] })
    setTag('')
  }

  return (
    <div>
      <div className="section-label">Categoría</div>
      <div className="chips wrap">
        {CATEGORIES.map((c) => (
          <Chip key={c.id} on={value.category === c.id} onClick={() => set({ category: c.id })}>
            {CATEGORY_SINGULAR[c.id]}
          </Chip>
        ))}
      </div>

      <div className="section-label">Color</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <label className="swatch" style={{ background: value.color_hex }} aria-label="Cambiar color">
          <input
            type="color"
            value={value.color_hex}
            onChange={(e) => set({ color_hex: e.target.value, color_name: describeColor(e.target.value).name })}
          />
        </label>
        <div>
          <div>{value.color_name}</div>
          <div className="muted small">{describeColor(value.color_hex).neutral ? 'Neutro, combina con todo' : 'Color de acento'}</div>
        </div>
      </div>

      <div className="section-label">Ocasión</div>
      <div className="chips wrap">
        {STYLES.map((s) => (
          <Chip key={s.id} sage on={value.styles.includes(s.id)} onClick={() => toggleStyle(s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>

      <div className="section-label">Etiquetas</div>
      <div className="chips wrap" style={{ marginBottom: 10 }}>
        {value.tags.map((t) => (
          <Chip key={t} onClick={() => set({ tags: value.tags.filter((x) => x !== t) })}>
            {t} <span className="x">×</span>
          </Chip>
        ))}
      </div>
      <input
        className="input"
        style={{ width: '100%' }}
        placeholder="Añadir etiqueta (ej. lino, rayas)"
        value={tag}
        enterKeyHint="done"
        onChange={(e) => setTag(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
        onBlur={addTag}
      />
    </div>
  )
}
