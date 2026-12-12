import { outfitColorScore } from './color'
import type { Garment, Style } from './types'

export interface Candidate {
  garments: Garment[]
  occasion: Style | null
  score: number
}

export interface GenerateOptions {
  occasion?: Style | null
  base?: Garment | null
  /** id de prenda -> días desde su último uso */
  lastWorn?: Map<string, number>
  limit?: number
  rng?: () => number
}

const MAX_COMBOS = 60000

function sharedStyles(items: Garment[]): Style[] {
  if (items.length === 0) return []
  return items.reduce<Style[]>((acc, g) => acc.filter((s) => g.styles.includes(s)), [...items[0].styles])
}

function freshness(items: Garment[], lastWorn?: Map<string, number>) {
  if (!lastWorn) return 1
  const vals = items.map((g) => {
    const d = lastWorn.get(g.id)
    return d === undefined ? 1 : Math.min(1, d / 7)
  })
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

/** Genera outfits ordenados por puntaje (color, frescura, variedad). */
export function generateOutfits(all: Garment[], opts: GenerateOptions = {}): Candidate[] {
  const rng = opts.rng ?? Math.random
  const occ = opts.occasion ?? null
  const base = opts.base ?? null
  const pool = all.filter(
    (g) => (g.available || g.id === base?.id) && (!occ || g.styles.includes(occ)),
  )
  const by = (c: Garment['category']) => {
    if (base?.category === c) return [base]
    return pool.filter((g) => g.category === c)
  }
  const tops = by('top')
  const bottoms = by('bottom')
  const dresses = by('dress')
  const shoes = by('shoes')
  const coats = by('outerwear')

  const cores: Garment[][] = []
  if (base?.category !== 'dress') for (const t of tops) for (const b of bottoms) cores.push([t, b])
  if (!base || base.category === 'dress' || base.category === 'shoes' || base.category === 'outerwear')
    for (const d of dresses) cores.push([d])

  const shoeOpts: (Garment | null)[] = shoes.length ? shoes : [null]
  const coatOpts: (Garment | null)[] = base?.category === 'outerwear' ? [base] : [null, ...coats]

  const total = cores.length * shoeOpts.length * coatOpts.length
  const keepProb = total > MAX_COMBOS ? MAX_COMBOS / total : 1

  const out: Candidate[] = []
  for (const core of cores)
    for (const s of shoeOpts)
      for (const c of coatOpts) {
        if (keepProb < 1 && rng() > keepProb) continue
        const items = [...core, ...(c ? [c] : []), ...(s ? [s] : [])]
        let occasion: Style | null = occ
        if (!occasion) {
          const shared = sharedStyles(items)
          if (shared.length === 0) continue
          occasion = shared[Math.floor(rng() * shared.length)]
        }
        let score =
          outfitColorScore(items.map((g) => g.color_hex)) * 0.6 +
          freshness(items, opts.lastWorn) * 0.3 +
          rng() * 0.1
        if (c && (occasion === 'formal' || occasion === 'noche')) score += 0.05
        if (c && (occasion === 'playa' || occasion === 'deportivo')) score -= 0.15
        out.push({ garments: items, occasion, score })
      }

  out.sort((a, b) => b.score - a.score)
  // Variedad: evita repetir el mismo núcleo (superior/pantalón o vestido) seguido
  const seen = new Set<string>()
  const result: Candidate[] = []
  const rest: Candidate[] = []
  for (const cand of out) {
    const key = cand.garments.filter((g) => g.category !== 'shoes' && g.category !== 'outerwear').map((g) => g.id).join()
    if (seen.has(key)) rest.push(cand)
    else {
      seen.add(key)
      result.push(cand)
    }
  }
  return [...result, ...rest].slice(0, opts.limit ?? 30)
}

/** Orden para dibujar en el maniquí (de atrás hacia adelante). */
export const LAYER_ORDER: Record<Garment['category'], number> = {
  shoes: 0,
  bottom: 1,
  dress: 2,
  top: 3,
  outerwear: 4,
}
