import { dominantColor } from './color'

export interface ProcessedImage {
  blob: Blob
  previewUrl: string
  colorHex: string
  /** alto / ancho del recorte */
  aspect: number
  /** fracción del rectángulo cubierta por la prenda */
  fill: number
  /** canvas RGB para el clasificador */
  canvas: HTMLCanvasElement
}

async function toCanvas(src: Blob, maxSide: number): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(src, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}

const canvasToBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob falló'))), type, q))

export type Progress = (stage: string, pct: number) => void

/** Foto -> prenda recortada sin fondo, con color dominante y métricas de forma. */
export async function processPhoto(file: Blob, onProgress?: Progress): Promise<ProcessedImage> {
  onProgress?.('Preparando foto', 0)
  const input = await toCanvas(file, 1024)
  const inputBlob = await canvasToBlob(input, 'image/jpeg', 0.92)

  const { removeBackground } = await import('@imgly/background-removal')
  const cut = await removeBackground(inputBlob, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (key, cur, total) => {
      if (key.startsWith('fetch')) onProgress?.('Descargando modelo (solo la primera vez)', total ? cur / total : 0)
      else onProgress?.('Quitando el fondo', 0.5)
    },
  })
  onProgress?.('Recortando', 0.9)

  const full = await toCanvas(cut, 1024)
  const ctx = full.getContext('2d', { willReadFrequently: true })!
  const { data, width, height } = ctx.getImageData(0, 0, full.width, full.height)

  // Bounding box de píxeles opacos
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  let opaque = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 40) {
        opaque++
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  if (maxX < 0) throw new Error('No se detectó ninguna prenda en la foto')

  const bw = maxX - minX + 1
  const bh = maxY - minY + 1
  const scale = Math.min(1, 800 / Math.max(bw, bh))
  const out = document.createElement('canvas')
  out.width = Math.round(bw * scale)
  out.height = Math.round(bh * scale)
  const octx = out.getContext('2d', { willReadFrequently: true })!
  octx.drawImage(full, minX, minY, bw, bh, 0, 0, out.width, out.height)
  const outData = octx.getImageData(0, 0, out.width, out.height).data

  // WebP con alfa si el navegador lo soporta (Safari cae a PNG)
  let blob = await canvasToBlob(out, 'image/webp', 0.9)
  if (blob.type !== 'image/webp') blob = await canvasToBlob(out, 'image/png')

  // Canvas con fondo blanco para el clasificador
  const rgb = document.createElement('canvas')
  rgb.width = out.width
  rgb.height = out.height
  const rctx = rgb.getContext('2d')!
  rctx.fillStyle = '#fff'
  rctx.fillRect(0, 0, rgb.width, rgb.height)
  rctx.drawImage(out, 0, 0)

  onProgress?.('Listo', 1)
  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    colorHex: dominantColor(outData),
    aspect: bh / bw,
    fill: opaque / (bw * bh),
    canvas: rgb,
  }
}
