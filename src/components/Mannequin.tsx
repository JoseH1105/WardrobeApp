import { LAYER_ORDER } from '../lib/outfits'
import type { Category, Garment, Mannequin as Kind } from '../lib/types'

type Pt = [number, number]

// Contorno del lado derecho (x = desplazamiento desde el eje central), de cuello a entrepierna.
const BODY: Record<Kind, { side: Pt[]; head: { ry: number; rx: number } }> = {
  male: {
    head: { rx: 17, ry: 22 },
    side: [
      [10, 60], [11, 76], [38, 84], [52, 95], [56, 130], [58, 180], [57, 228], [53, 258], [49, 272],
      [43, 266], [45, 232], [45, 185], [41, 142], [35, 128], [34, 162], [30, 200], [34, 226],
      [32, 300], [26, 380], [21, 444], [20, 456], [29, 476], [24, 482], [6, 480], [6, 456],
      [7, 380], [6, 300], [3, 244], [0, 238],
    ],
  },
  female: {
    head: { rx: 15.5, ry: 20.5 },
    side: [
      [8, 62], [9, 78], [31, 85], [43, 95], [46, 130], [47, 176], [45, 222], [42, 250], [39, 264],
      [33, 259], [36, 226], [37, 180], [34, 140], [29, 128], [32, 152], [23, 194], [37, 232],
      [33, 292], [23, 372], [21, 410], [15, 452], [22, 474], [19, 481], [5, 479], [5, 454],
      [7, 380], [8, 300], [3, 250], [0, 246],
    ],
  },
}

function closedSmoothPath(pts: Pt[]): string {
  const n = pts.length
  const p = (i: number) => pts[(i + n) % n]
  let d = `M${p(0)[0]},${p(0)[1]}`
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    const t = 0.18
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return d + 'Z'
}

function bodyPath(kind: Kind) {
  const side = BODY[kind].side
  const right = side.map(([x, y]) => [100 + x, y] as Pt)
  const left = side
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [100 - x, y] as Pt)
  return closedSmoothPath([...right, ...left])
}

// Zona de cada categoría: x, y, ancho, alto, anclaje
const ZONES: Record<Kind, Record<Category, [number, number, number, number, string]>> = {
  male: {
    top: [32, 74, 136, 168, 'xMidYMin meet'],
    outerwear: [24, 72, 152, 196, 'xMidYMin meet'],
    bottom: [62, 204, 76, 258, 'xMidYMin meet'],
    dress: [40, 76, 120, 300, 'xMidYMin meet'],
    shoes: [60, 444, 80, 44, 'xMidYMax meet'],
  },
  female: {
    top: [40, 76, 120, 160, 'xMidYMin meet'],
    outerwear: [32, 74, 136, 190, 'xMidYMin meet'],
    bottom: [60, 196, 80, 262, 'xMidYMin meet'],
    dress: [42, 78, 116, 300, 'xMidYMin meet'],
    shoes: [62, 444, 76, 42, 'xMidYMax meet'],
  },
}

export default function Mannequin({ kind, garments = [] }: { kind: Kind; garments?: Garment[] }) {
  const head = BODY[kind].head
  const layers = [...garments].sort((a, b) => LAYER_ORDER[a.category] - LAYER_ORDER[b.category])
  const gid = `mq-${kind}`
  return (
    <svg viewBox="0 0 200 500" className="mannequin" role="img" aria-label="Maniquí con el outfit">
      <defs>
        <linearGradient id={`${gid}-skin`} x1="0" x2="1">
          <stop offset="0" stopColor="#ECE6DC" />
          <stop offset="0.45" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E6DFD3" />
        </linearGradient>
        <filter id={`${gid}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.8" floodColor="#5b4b3a" floodOpacity="0.22" />
        </filter>
      </defs>
      <ellipse cx="100" cy="488" rx="46" ry="6" fill="#E4DBCD" opacity="0.7" />
      <g fill={`url(#${gid}-skin)`} stroke="#CFC3B2" strokeWidth="0.8">
        <path d={bodyPath(kind)} />
        <ellipse cx="100" cy={60 - head.ry + 4} rx={head.rx} ry={head.ry} />
      </g>
      <g filter={`url(#${gid}-shadow)`}>
        {layers.map((g) => {
          const [x, y, w, h, par] = ZONES[kind][g.category]
          return g.url ? (
            <image key={g.id} href={g.url} x={x} y={y} width={w} height={h} preserveAspectRatio={par} />
          ) : null
        })}
      </g>
    </svg>
  )
}
