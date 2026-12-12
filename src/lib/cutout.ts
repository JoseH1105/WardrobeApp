/** Limpieza de recortes: elimina manchas sueltas, endurece el borde y recorta al contorno real. */

export interface Component {
  x0: number
  y0: number
  x1: number
  y1: number
  area: number
}

export interface CleanResult {
  canvas: HTMLCanvasElement
  /** componentes principales (coordenadas del canvas resultante) */
  parts: Component[]
}

const ALPHA_ON = 110

export function cleanCutout(src: CanvasImageSource & { width: number; height: number }): CleanResult {
  const W = src.width
  const H = src.height
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(src, 0, 0)
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data

  // Máscara reducida para etiquetar componentes conexas
  const f = Math.max(1, Math.ceil(Math.max(W, H) / 256))
  const mw = Math.ceil(W / f)
  const mh = Math.ceil(H / f)
  const mask = new Uint8Array(mw * mh)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > ALPHA_ON) mask[((y / f) | 0) * mw + ((x / f) | 0)] = 1

  const label = new Int32Array(mw * mh).fill(-1)
  const comps: Component[] = []
  const stack: number[] = []
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || label[i] >= 0) continue
    const id = comps.length
    const comp = { x0: mw, y0: mh, x1: 0, y1: 0, area: 0 }
    label[i] = id
    stack.push(i)
    while (stack.length) {
      const j = stack.pop()!
      const x = j % mw
      const y = (j / mw) | 0
      comp.area++
      if (x < comp.x0) comp.x0 = x
      if (x > comp.x1) comp.x1 = x
      if (y < comp.y0) comp.y0 = y
      if (y > comp.y1) comp.y1 = y
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= mw || ny >= mh) continue
        const k = ny * mw + nx
        if (mask[k] && label[k] < 0) {
          label[k] = id
          stack.push(k)
        }
      }
    }
    comps.push(comp)
  }
  if (comps.length === 0) throw new Error('No se detectó ninguna prenda en la foto')

  const maxArea = Math.max(...comps.map((c) => c.area))
  const keep = comps.map((c) => c.area >= maxArea * 0.04)

  // Aplica: quita lo que no pertenece a componentes grandes y endurece el alfa
  let bx0 = W
  let by0 = H
  let bx1 = 0
  let by1 = 0
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4
      let a = d[p + 3]
      if (a === 0) continue
      const mi = ((y / f) | 0) * mw + ((x / f) | 0)
      // Píxeles semitransparentes del borde: miran su celda o vecinas
      let lab = label[mi]
      if (lab < 0) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = ((x / f) | 0) + dx
          const ny = ((y / f) | 0) + dy
          if (nx >= 0 && ny >= 0 && nx < mw && ny < mh && label[ny * mw + nx] >= 0) {
            lab = label[ny * mw + nx]
            break
          }
        }
      }
      if (lab < 0 || !keep[lab]) a = 0
      else a = a < 40 ? 0 : a > 200 ? 255 : Math.round(((a - 40) / 160) * 255)
      d[p + 3] = a
      if (a > 0) {
        if (x < bx0) bx0 = x
        if (x > bx1) bx1 = x
        if (y < by0) by0 = y
        if (y > by1) by1 = y
      }
    }
  ctx.putImageData(img, 0, 0)

  const out = document.createElement('canvas')
  out.width = bx1 - bx0 + 1
  out.height = by1 - by0 + 1
  out.getContext('2d')!.drawImage(c, bx0, by0, out.width, out.height, 0, 0, out.width, out.height)

  const parts = comps
    .filter((_, i) => keep[i])
    .map((c) => ({
      x0: c.x0 * f - bx0,
      y0: c.y0 * f - by0,
      x1: (c.x1 + 1) * f - bx0,
      y1: (c.y1 + 1) * f - by0,
      area: c.area * f * f,
    }))
    .sort((a, b) => b.area - a.area)
  return { canvas: out, parts }
}
