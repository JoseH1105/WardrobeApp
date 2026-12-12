export interface HSL {
  h: number // 0-360
  s: number // 0-1
  l: number // 0-1
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

export function rgbToHsl(r: number, g: number, b: number): HSL {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  h *= 60
  if (h < 0) h += 360
  return { h, s, l }
}

export const hexToHsl = (hex: string) => rgbToHsl(...hexToRgb(hex))

/** Color dominante de los píxeles opacos (k-means sencillo, k=3). */
export function dominantColor(data: Uint8ClampedArray): string {
  const px: [number, number, number][] = []
  const step = Math.max(1, Math.floor(data.length / 4 / 6000))
  for (let i = 0; i < data.length; i += 4 * step) {
    if (data[i + 3] > 200) px.push([data[i], data[i + 1], data[i + 2]])
  }
  if (px.length === 0) return '#808080'
  const k = Math.min(3, px.length)
  let centers = Array.from({ length: k }, (_, i) => px[Math.floor((i * px.length) / k)])
  let counts = new Array(k).fill(0)
  for (let iter = 0; iter < 10; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0])
    counts = new Array(k).fill(0)
    for (const p of px) {
      let best = 0
      let bd = Infinity
      for (let c = 0; c < k; c++) {
        const d = (p[0] - centers[c][0]) ** 2 + (p[1] - centers[c][1]) ** 2 + (p[2] - centers[c][2]) ** 2
        if (d < bd) {
          bd = d
          best = c
        }
      }
      counts[best]++
      sums[best][0] += p[0]
      sums[best][1] += p[1]
      sums[best][2] += p[2]
    }
    centers = centers.map((c, i) =>
      counts[i] ? ([sums[i][0] / counts[i], sums[i][1] / counts[i], sums[i][2] / counts[i]] as [number, number, number]) : c,
    )
  }
  const idx = counts.indexOf(Math.max(...counts))
  return rgbToHex(...centers[idx])
}

/** Nombre en español y si se comporta como neutro en moda. */
export function describeColor(hex: string): { name: string; neutral: boolean } {
  const { h, s, l } = hexToHsl(hex)
  if (l < 0.13) return { name: 'Negro', neutral: true }
  if (l > 0.9 && s < 0.5) return { name: 'Blanco', neutral: true }
  if (s < 0.12) return { name: l > 0.65 ? 'Gris claro' : l > 0.35 ? 'Gris' : 'Gris oscuro', neutral: true }
  if (h >= 20 && h < 50 && s < 0.5) {
    if (l > 0.7) return { name: 'Beige', neutral: true }
    if (l > 0.45) return { name: 'Camel', neutral: true }
    return { name: 'Marrón', neutral: true }
  }
  if (h >= 200 && h < 250 && l < 0.3) return { name: 'Azul marino', neutral: true }
  if (h >= 195 && h < 230 && s < 0.5 && l < 0.65) return { name: 'Denim', neutral: true }
  if (h >= 60 && h < 100 && s < 0.35 && l < 0.45) return { name: 'Verde oliva', neutral: true }
  const names: [number, string][] = [
    [12, 'Rojo'],
    [22, 'Coral'],
    [42, 'Naranja'],
    [62, 'Amarillo'],
    [85, 'Lima'],
    [160, 'Verde'],
    [190, 'Turquesa'],
    [250, 'Azul'],
    [285, 'Morado'],
    [330, 'Rosa'],
    [361, 'Rojo'],
  ]
  let name = names.find(([max]) => h < max)![1]
  if (name === 'Rojo' && l < 0.32) name = 'Vino'
  if (name === 'Rosa' && l > 0.75) name = 'Rosa pastel'
  if (name === 'Verde' && s < 0.3) name = 'Salvia'
  return { name, neutral: false }
}

function hueDist(a: number, b: number) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Armonía entre dos colores no neutros, 0..1 (teoría del color). */
export function pairHarmony(a: string, b: string): number {
  const ha = hexToHsl(a)
  const hb = hexToHsl(b)
  const d = hueDist(ha.h, hb.h)
  if (d <= 15) return 1 // monocromático
  if (d <= 45) return 0.9 // análogo
  if (d >= 150) return 0.8 // complementario
  if (d >= 105 && d <= 135) return 0.7 // triádico
  return 0.2
}

/** Puntaje de color de un outfit, 0..1. */
export function outfitColorScore(hexes: string[]): number {
  const loud = hexes.filter((h) => !describeColor(h).neutral)
  if (loud.length === 0) return 0.85
  if (loud.length === 1) return 0.95
  let min = 1
  for (let i = 0; i < loud.length; i++)
    for (let j = i + 1; j < loud.length; j++) min = Math.min(min, pairHarmony(loud[i], loud[j]))
  return loud.length === 2 ? min : min * 0.85
}
