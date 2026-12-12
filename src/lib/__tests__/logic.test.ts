import { describe, expect, it } from 'vitest'
import { describeColor, outfitColorScore, pairHarmony } from '../color'
import { generateOutfits } from '../outfits'
import type { Garment } from '../types'

let n = 0
const g = (category: Garment['category'], color_hex: string, styles: Garment['styles'], available = true): Garment => ({
  id: `g${++n}`, user_id: 'u', category, color_hex, color_name: describeColor(color_hex).name,
  styles, tags: [], image_path: '', available, created_at: '',
})

describe('color', () => {
  it('nombra neutros', () => {
    expect(describeColor('#111111')).toEqual({ name: 'Negro', neutral: true })
    expect(describeColor('#fafafa').neutral).toBe(true)
    expect(describeColor('#1c2a4a').name).toBe('Azul marino')
    expect(describeColor('#d9c6a5').name).toBe('Beige')
    expect(describeColor('#d62828').neutral).toBe(false)
  })
  it('armonía', () => {
    expect(pairHarmony('#ff0000', '#ff2200')).toBe(1) // mono
    expect(pairHarmony('#ff0000', '#00ffff')).toBe(0.8) // complementario
    expect(pairHarmony('#ff0000', '#80ff00')).toBe(0.2) // choque
    expect(outfitColorScore(['#111111', '#ffffff'])).toBe(0.85)
    expect(outfitColorScore(['#111111', '#d62828'])).toBe(0.95)
  })
})

describe('generador', () => {
  const closet = [
    g('top', '#ffffff', ['casual', 'formal']),
    g('top', '#d62828', ['casual']),
    g('bottom', '#1c2a4a', ['casual', 'formal']),
    g('bottom', '#7ac70c', ['casual']),
    g('shoes', '#111111', ['casual', 'formal']),
    g('outerwear', '#d9c6a5', ['formal']),
    g('dress', '#d62828', ['noche']),
    g('top', '#000000', ['formal'], false),
  ]
  it('respeta la ocasión y la disponibilidad', () => {
    const res = generateOutfits(closet, { occasion: 'formal', rng: () => 0.5 })
    expect(res.length).toBeGreaterThan(0)
    for (const c of res) {
      expect(c.garments.every((x) => x.styles.includes('formal') && x.available)).toBe(true)
      expect(c.garments.some((x) => x.category === 'shoes')).toBe(true)
    }
  })
  it('prioriza combinaciones armónicas', () => {
    const res = generateOutfits(closet, { occasion: 'casual', rng: () => 0.5 })
    const top = res[0].garments.map((x) => x.color_hex)
    expect(top).not.toEqual(expect.arrayContaining(['#d62828', '#7ac70c']))
  })
  it('incluye la prenda base', () => {
    const base = closet[3]
    const res = generateOutfits(closet, { base, rng: () => 0.5 })
    expect(res.every((c) => c.garments.includes(base))).toBe(true)
  })
  it('sin ocasión exige estilo compartido', () => {
    const res = generateOutfits(closet, { rng: () => 0.3 })
    for (const c of res) expect(c.garments.every((x) => x.styles.includes(c.occasion!))).toBe(true)
  })
  it('penaliza lo usado recientemente', () => {
    const worn = new Map([[closet[0].id, 0]])
    const res = generateOutfits(closet, { occasion: 'formal', lastWorn: worn, rng: () => 0.5 })
    expect(res.length).toBeGreaterThan(0)
  })
})
