import labels from './labelEmbeddings.json'
import type { Category, Style } from './types'

export interface Suggestion {
  category: Category
  styles: Style[]
  source: 'ia' | 'forma'
}

type Emb = Record<string, number[][]>
const LABELS = labels as { category: Emb; style: Emb }
const MODEL = 'Xenova/clip-vit-base-patch32'

let loader: Promise<(c: HTMLCanvasElement) => Promise<Float32Array>> | null = null

function getEmbedder() {
  loader ??= (async () => {
    const { AutoProcessor, CLIPVisionModelWithProjection, RawImage } = await import('@huggingface/transformers')
    const [processor, model] = await Promise.all([
      AutoProcessor.from_pretrained(MODEL),
      CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'q8', device: 'wasm' }),
    ])
    return async (canvas: HTMLCanvasElement) => {
      const inputs = await processor(RawImage.fromCanvas(canvas))
      const { image_embeds } = await model(inputs)
      const v = image_embeds.data as Float32Array
      const n = Math.hypot(...v)
      return v.map((x) => x / n)
    }
  })()
  loader.catch(() => (loader = null))
  return loader
}

function scores(img: Float32Array, group: Emb): Record<string, number> {
  const logits: [string, number][] = Object.entries(group).map(([label, vecs]) => [
    label,
    Math.max(...vecs.map((v) => v.reduce((s, x, i) => s + x * img[i], 0))) * 100,
  ])
  const max = Math.max(...logits.map(([, l]) => l))
  const exps = logits.map(([k, l]) => [k, Math.exp(l - max)] as const)
  const sum = exps.reduce((s, [, e]) => s + e, 0)
  return Object.fromEntries(exps.map(([k, e]) => [k, e / sum]))
}

/** Respaldo sin IA: por la forma del recorte (foto en el suelo). */
export function heuristic(aspect: number, fill: number): Category {
  if (aspect < 0.75) return 'shoes'
  if (aspect > 1.9) return fill > 0.6 ? 'dress' : 'bottom'
  if (aspect > 1.25) return fill > 0.55 ? 'dress' : 'bottom'
  return 'top'
}

const DEFAULT_STYLES: Record<Category, Style[]> = {
  top: ['casual'],
  bottom: ['casual'],
  shoes: ['casual'],
  outerwear: ['casual'],
  dress: ['casual'],
}

export async function suggest(canvas: HTMLCanvasElement, aspect: number, fill: number): Promise<Suggestion> {
  try {
    const embed = await getEmbedder()
    const img = await embed(canvas)
    const cat = scores(img, LABELS.category)
    const sty = scores(img, LABELS.style)
    const category = Object.entries(cat).sort((a, b) => b[1] - a[1])[0][0] as Category
    const ranked = Object.entries(sty).sort((a, b) => b[1] - a[1])
    const styles = ranked
      .filter(([, p], i) => i === 0 || p > ranked[0][1] * 0.6)
      .slice(0, 2)
      .map(([s]) => s as Style)
    return { category, styles, source: 'ia' }
  } catch (e) {
    console.warn('Clasificador IA no disponible, usando forma', e)
    const category = heuristic(aspect, fill)
    return { category, styles: DEFAULT_STYLES[category], source: 'forma' }
  }
}

/** Precarga el modelo en segundo plano. */
export const warmUpClassifier = () => void getEmbedder().catch(() => {})
