/**
 * Ajuste de prendas al maniquí: deforma el recorte (foto en el suelo) para que siga
 * la silueta. Torso y piernas se remapean fila a fila hacia el ancho del cuerpo; las
 * mangas se separan y se giran/escalan sobre el eje de cada brazo.
 */
import { BODIES, bodyHalf, lerpTable, type BodyGeom } from './body'
import { cleanCutout, type Component } from './cutout'
import type { Category, Mannequin as Kind } from './types'

const R = 3 // píxeles por unidad del viewBox (200x500)
export const VIEW_W = 200
export const VIEW_H = 500
const CX = VIEW_W / 2

type Span = [number, number] | null

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const median = (xs: number[]) => {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  return s[s.length >> 1]
}

class Shape {
  W: number
  H: number
  a: Uint8Array
  canvas: HTMLCanvasElement
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.W = canvas.width
    this.H = canvas.height
    const d = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, this.W, this.H).data
    this.a = new Uint8Array(this.W * this.H)
    for (let i = 0; i < this.a.length; i++) this.a[i] = d[i * 4 + 3] > 110 ? 1 : 0
  }
  on(x: number, y: number) {
    return this.a[y * this.W + x] === 1
  }
  /** extremos opacos por fila dentro de [x0, x1] */
  spans(x0 = 0, x1 = this.W - 1): Span[] {
    const out: Span[] = []
    for (let y = 0; y < this.H; y++) {
      let l = -1
      let r = -1
      for (let x = x0; x <= x1; x++)
        if (this.on(x, y)) {
          if (l < 0) l = x
          r = x
        }
      out.push(l < 0 ? null : [l, r])
    }
    return out
  }
  count(x0: number, x1: number) {
    let n = 0
    for (let y = 0; y < this.H; y++) for (let x = x0; x <= x1; x++) n += this.a[y * this.W + x]
    return n
  }
}

/** Suaviza extremos por filas (media móvil) para evitar dientes de sierra. */
function smooth(spans: Span[], win: number): Span[] {
  return spans.map((s, i) => {
    if (!s) return null
    let l = 0
    let r = 0
    let n = 0
    for (let j = Math.max(0, i - win); j <= Math.min(spans.length - 1, i + win); j++) {
      const t = spans[j]
      if (t) {
        l += t[0]
        r += t[1]
        n++
      }
    }
    return [l / n, r / n]
  })
}

/** Dibuja filas de src [sy0, sy1] en destino [dy0, dy1] estirando cada franja a su tramo destino. */
function mapRows(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  sy0: number,
  sy1: number,
  dy0: number,
  dy1: number,
  srcSpan: (sy: number) => Span,
  dstSpan: (y: number, sy: number) => Span,
) {
  const step = 1 / R
  for (let y = dy0; y < dy1; y += step) {
    const v = (y - dy0) / (dy1 - dy0)
    const sy = clamp(Math.floor(sy0 + v * (sy1 - sy0 + 1)), sy0, sy1)
    const s = srcSpan(sy)
    const d = s && dstSpan(y, sy)
    if (!s || !d || d[1] - d[0] <= 0.2) continue
    ctx.drawImage(src, s[0], sy, Math.max(1, s[1] - s[0] + 1), 1, d[0], y, d[1] - d[0], step * 1.8)
  }
}

/** Medio ancho para prendas superiores: hombros constantes y luego el torso. */
function upperHalf(b: BodyGeom, y: number): number {
  // Hombros: cubre el deltoides para que no quede hueco entre torso y manga
  if (y <= 102) return lerpTable(b.armOuter, 102) * 0.95
  if (y <= 135) return lerpTable(b.armOuter, y) * 0.95
  if (y <= 165) {
    const t = (y - 135) / 30
    return lerpTable(b.armOuter, 135) * 0.95 * (1 - t) + bodyHalf(b, 165) * t
  }
  return bodyHalf(b, y)
}

function drawTop(ctx: CanvasRenderingContext2D, sh: Shape, b: BodyGeom, outer: boolean) {
  const { W, H } = sh
  const all = sh.spans()
  const hemRows = all.slice(Math.floor(H * 0.72), Math.floor(H * 0.95)).filter(Boolean) as [number, number][]
  let tx0 = Math.round(median(hemRows.map((s) => s[0])))
  let tx1 = Math.round(median(hemRows.map((s) => s[1])))
  if (!(tx1 - tx0 > W * 0.3)) {
    tx0 = 0
    tx1 = W - 1
  }
  // Mangas pegadas al cuerpo (foto de producto o doblada hacia abajo): la prenda ya está "de frente";
  // se mapea completa al ancho cuerpo + brazos.
  const upper = all.slice(Math.floor(H * 0.08), Math.floor(H * 0.45)).filter(Boolean) as [number, number][]
  const upperW = Math.max(...upper.map((s) => s[1] - s[0]))
  const hemW = tx1 - tx0
  if (hemW > upperW * 0.82) {
    drawFrontTop(ctx, sh, b, outer)
    return
  }
  const torsoW = tx1 - tx0
  const tSpans = sh.spans(tx0, tx1)
  const ty0 = tSpans.findIndex(Boolean)
  const ty1 = tSpans.length - 1 - [...tSpans].reverse().findIndex(Boolean)
  const ease = outer ? 1.2 : 1.1

  // Mangas (debajo del torso)
  const total = sh.count(0, W - 1)
  for (const side of [-1, 1] as const) {
    const [rx0, rx1] = side < 0 ? [0, tx0 - 1] : [tx1 + 1, W - 1]
    if (rx1 <= rx0) continue
    const n = sh.count(rx0, rx1)
    if (n < total * 0.03) continue
    // Eje de la manga: del centro de la sisa (raíz junto al torso) hacia el centroide de la manga
    const rootX = side < 0 ? Math.max(0, tx0 - 3) : Math.min(W - 1, tx1 + 3)
    let r0 = -1
    let r1 = -1
    for (let y = 0; y < H; y++)
      if (sh.on(rootX, y)) {
        if (r0 < 0) r0 = y
        r1 = y
      }
    const attach: [number, number] = [side < 0 ? tx0 : tx1, r0 < 0 ? ty0 + torsoW * 0.1 : (r0 + r1) / 2]
    let mx = 0
    let my = 0
    for (let y = 0; y < H; y++)
      for (let x = rx0; x <= rx1; x++)
        if (sh.on(x, y)) {
          mx += x
          my += y
        }
    mx /= n
    my /= n
    const aSrc = Math.atan2(my - attach[1], mx - attach[0])
    const ux = Math.cos(aSrc)
    const uy = Math.sin(aSrc)
    let L = 0
    for (let y = 0; y < H; y++)
      for (let x = rx0; x <= rx1; x++)
        if (sh.on(x, y)) L = Math.max(L, (x - attach[0]) * ux + (y - attach[1]) * uy)
    if (L < 4) continue
    const sleeve = document.createElement('canvas')
    sleeve.width = W
    sleeve.height = H
    const sctx = sleeve.getContext('2d')!
    sctx.drawImage(sh.canvas, 0, 0)
    if (side < 0) sctx.clearRect(tx0, 0, W - tx0, H)
    else sctx.clearRect(0, 0, tx1 + 1, H)
    // Quita lo que queda "detrás" de la sisa (restos del hombro), que al girar saldría hacia arriba
    const sd = sctx.getImageData(0, 0, W, H)
    for (let y = 0; y < H; y++)
      for (let x = rx0; x <= rx1; x++)
        if ((x - attach[0]) * ux + (y - attach[1]) * uy < L * 0.04) sd.data[(y * W + x) * 4 + 3] = 0
    sctx.putImageData(sd, 0, 0)

    const S: [number, number] = [CX + side * b.shoulder[0], b.shoulder[1] + 10]
    const Wr: [number, number] = [CX + side * b.wrist[0], b.wrist[1]]
    const armLen = Math.hypot(Wr[0] - S[0], Wr[1] - S[1])
    const lenFrac = clamp(L / torsoW / 1.05, 0.12, 1.04)
    const along = (armLen * lenFrac) / L
    const srcWidth = n / L
    let across = (b.armHalf * 2 * (outer ? 1.6 : 1.4)) / srcWidth
    across = clamp(across, along * 0.5, along * 2)
    const aDst = Math.atan2(Wr[1] - S[1], Wr[0] - S[0])
    ctx.save()
    ctx.translate(S[0], S[1])
    ctx.rotate(aDst)
    ctx.scale(along, across)
    ctx.rotate(-aSrc)
    ctx.translate(-attach[0], -attach[1])
    ctx.drawImage(sleeve, 0, 0)
    ctx.restore()
  }

  // Torso: columnas [tx0, tx1] → ancho del cuerpo con holgura
  const top = b.neckY + 1
  const chestHalf = upperHalf(b, 150) * ease
  const len = ((ty1 - ty0) / torsoW) * 2 * chestHalf * 0.95
  const hem = clamp(top + len, b.waistY + 8, outer ? 410 : b.crotchY + 30)
  mapRows(
    ctx,
    sh.canvas,
    ty0,
    ty1,
    top,
    hem,
    () => [tx0, tx1],
    (y) => {
      const h = upperHalf(b, y) * ease
      return [CX - h, CX + h]
    },
  )
}

/** Superior con mangas hacia abajo: filas completas → ancho de torso + brazos. */
function drawFrontTop(ctx: CanvasRenderingContext2D, sh: Shape, b: BodyGeom, outer: boolean) {
  const { W, H } = sh
  const spans = smooth(sh.spans(), Math.max(2, Math.round(H * 0.015)))
  const ref = spans.slice(Math.floor(H * 0.3), Math.floor(H * 0.6)).filter(Boolean) as [number, number][]
  const refW = median(ref.map((s) => s[1] - s[0])) || W
  const ease = outer ? 1.08 : 1.04
  const top = b.neckY + 1
  const fullHalf = (y: number) =>
    y <= 116 ? lerpTable(b.armOuter, Math.max(y, 116)) : y <= b.wrist[1] + 12 ? lerpTable(b.armOuter, y) : bodyHalf(b, y) * 1.12
  const len = (H / refW) * 2 * fullHalf(170) * ease
  const hem = clamp(top + len, b.waistY + 8, outer ? 410 : b.crotchY + 30)
  mapRows(ctx, sh.canvas, 0, H - 1, top, hem, () => [0, W - 1], (y) => {
    const h = fullHalf(y) * ease
    return [CX - h, CX + h]
  })
}

/** Busca la entrepierna: primera fila con hueco central entre piernas. */
function findCrotch(sh: Shape): { row: number; split: number[] } | null {
  const { W, H } = sh
  const split: number[] = new Array(H).fill(W / 2)
  let row = -1
  for (let y = Math.floor(H * 0.12); y < H; y++) {
    let best: [number, number] | null = null
    let runStart = -1
    let seenOn = false
    for (let x = 0; x < W; x++) {
      if (sh.on(x, y)) {
        if (runStart >= 0 && seenOn) {
          const c = (runStart + x) / 2
          if (c > W * 0.3 && c < W * 0.7 && (!best || x - runStart > best[1] - best[0])) best = [runStart, x]
        }
        runStart = -1
        seenOn = true
      } else if (runStart < 0) runStart = x
    }
    if (best && best[1] - best[0] >= W * 0.015) {
      if (row < 0) {
        if (y > H * 0.75) return null
        row = y
      }
      split[y] = (best[0] + best[1]) / 2
    } else if (row >= 0) split[y] = split[y - 1]
  }
  if (row < 0) return null
  for (let y = 0; y < row; y++) split[y] = split[row]
  return { row, split }
}

function drawBottom(ctx: CanvasRenderingContext2D, sh: Shape, b: BodyGeom) {
  const { W, H } = sh
  const spans = smooth(sh.spans(), Math.max(2, Math.round(H * 0.02)))
  // Ancho de cintura: percentil alto de las primeras filas (ignora presillas y ruido)
  const topW = (spans.slice(0, Math.max(5, Math.floor(H * 0.15))).filter(Boolean) as [number, number][])
    .map((s) => s[1] - s[0])
    .sort((a, c) => a - c)
  const waistW = Math.max(topW[Math.floor(topW.length * 0.8)] ?? W, W * 0.6)
  const waistDst = b.waistY + 6
  const hipHalf = (y: number) => bodyHalf(b, y) * 1.08
  const sx = (2 * hipHalf(waistDst)) / waistW
  let crotch = findCrotch(sh)
  // Sin hueco visible (recorte relleno): si es largo, son piernas; se parte al centro
  if (!crotch && H / W > 1.4) {
    const row = Math.floor(H * 0.3)
    const split = spans.map((s) => (s ? (s[0] + s[1]) / 2 : W / 2))
    crotch = { row, split }
  }

  if (!crotch) {
    // Falda: un solo tubo que puede abrirse
    const hem = clamp(waistDst + (H / waistW) * 2 * hipHalf(waistDst) * 0.9, b.hipY + 10, b.ankleY + 4)
    mapRows(ctx, sh.canvas, 0, H - 1, waistDst, hem, (sy) => spans[sy], (y, sy) => {
      const s = spans[sy]!
      const body = bodyHalf(b, y) * 1.08
      const h = clamp(((s[1] - s[0]) / 2) * sx, body, body * 1.9)
      return [CX - h, CX + h]
    })
    return
  }

  const crotchDst = b.crotchY + 3
  mapRows(ctx, sh.canvas, 0, crotch.row, waistDst, crotchDst, (sy) => spans[sy], (y) => [CX - hipHalf(y), CX + hipHalf(y)])

  const legRatio = (H - crotch.row) / waistW
  const fullLeg = b.ankleY + 8 - crotchDst
  // Pantalón largo (>70% de la pierna) llega al tobillo; shorts y capris quedan proporcionales
  const frac = clamp(legRatio / 1.9, 0.15, 1)
  const hem = crotchDst + fullLeg * (frac > 0.7 ? 1 : frac)
  for (const side of [-1, 1] as const) {
    mapRows(
      ctx,
      sh.canvas,
      crotch.row,
      H - 1,
      crotchDst,
      hem,
      (sy) => {
        const s = spans[sy]
        if (!s) return null
        return side < 0 ? [s[0], crotch.split[sy]] : [crotch.split[sy], s[1]]
      },
      (y, sy) => {
        const s = spans[sy]!
        const srcLegW = side < 0 ? crotch.split[sy] - s[0] : s[1] - crotch.split[sy]
        const outer = lerpTable(b.legOuter, y) * 1.08 + 1
        const inner = Math.max(0, lerpTable(b.legInner, y) - 1.5)
        const bodyW = outer - inner
        const w = clamp(srcLegW * sx, bodyW, bodyW * 1.6)
        const c = (outer + inner) / 2
        const x0 = c - w / 2
        const x1 = c + w / 2
        return side < 0 ? [CX - x1, CX - Math.max(0, x0)] : [CX + Math.max(0, x0), CX + x1]
      },
    )
  }
}

function drawDress(ctx: CanvasRenderingContext2D, sh: Shape, b: BodyGeom) {
  const { H } = sh
  const spans = smooth(sh.spans(), Math.max(2, Math.round(H * 0.01)))
  const ref = spans[Math.floor(H * 0.22)] ?? spans.find(Boolean)!
  const refHalf = (ref[1] - ref[0]) / 2 || 1
  const top = b.neckY + 3
  const chestHalf = upperHalf(b, 150) * 1.08
  const sx = chestHalf / refHalf
  const hem = clamp(top + H * sx * 0.92, b.hipY + 20, b.ankleY + 4)
  mapRows(ctx, sh.canvas, 0, H - 1, top, hem, (sy) => spans[sy], (y, sy) => {
    const s = spans[sy]!
    const body = y <= b.hipY ? upperHalf(b, y) * 1.08 : bodyHalf(b, y) * 1.1
    const h = y <= b.waistY ? body : Math.max(body, ((s[1] - s[0]) / 2) * sx)
    return [CX - h, CX + h]
  })
}

function drawShoes(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, parts: Component[], b: BodyGeom) {
  const two = parts.length >= 2 && parts[1].area > parts[0].area * 0.3
  const sole = b.foot.sole + 1
  if (two) {
    const pair = [parts[0], parts[1]].sort((p, q) => p.x0 - q.x0)
    pair.forEach((p, i) => {
      const side = i === 0 ? -1 : 1
      const w = b.foot.w * 1.25
      const h = w * clamp((p.y1 - p.y0) / (p.x1 - p.x0), 0.5, 1.4) * 0.55
      ctx.drawImage(canvas, p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0, CX + side * b.foot.x - w / 2, sole - h, w, h)
    })
  } else {
    const w = 2 * b.foot.x + b.foot.w * 1.25
    const h = clamp(w * (canvas.height / canvas.width), w * 0.25, w * 0.45)
    ctx.drawImage(canvas, CX - w / 2, sole - h, w, h)
  }
}

async function loadBitmap(url: string): Promise<ImageBitmap> {
  // Parámetro extra: evita respuestas opacas en caché de una carga <img> sin CORS
  const u = /^(blob|data):/.test(url) ? url : url + (url.includes('?') ? '&' : '?') + 'fit=1'
  const res = await fetch(u, { mode: 'cors' })
  if (!res.ok) throw new Error(`Imagen ${res.status}`)
  return createImageBitmap(await res.blob())
}

export async function renderFitted(src: CanvasImageSource & { width: number; height: number }, category: Category, kind: Kind): Promise<HTMLCanvasElement> {
  const b = BODIES[kind]
  const { canvas, parts } = cleanCutout(src)
  const out = document.createElement('canvas')
  out.width = VIEW_W * R
  out.height = VIEW_H * R
  const ctx = out.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.scale(R, R)
  if (category === 'shoes') drawShoes(ctx, canvas, parts, b)
  else {
    const sh = new Shape(canvas)
    if (category === 'top') drawTop(ctx, sh, b, false)
    else if (category === 'outerwear') drawTop(ctx, sh, b, true)
    else if (category === 'bottom') drawBottom(ctx, sh, b)
    else drawDress(ctx, sh, b)
  }
  return out
}

const cache = new Map<string, Promise<string>>()

/** URL (blob) de la prenda ya ajustada al maniquí, en coordenadas del viewBox completo. */
export function fittedUrl(id: string, url: string, category: Category, kind: Kind): Promise<string> {
  const key = `${id}:${category}:${kind}`
  let p = cache.get(key)
  if (!p) {
    p = (async () => {
      const bmp = await loadBitmap(url)
      const c = await renderFitted(bmp, category, kind)
      bmp.close()
      const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'))
      return URL.createObjectURL(blob)
    })()
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return p
}
