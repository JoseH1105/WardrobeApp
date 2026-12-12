import { useEffect, useState } from 'react'
import { BODIES, type Pt } from '../lib/body'
import { fittedUrl } from '../lib/fit'
import { LAYER_ORDER } from '../lib/outfits'
import type { Garment, Mannequin as Kind } from '../lib/types'

function closedSmoothPath(pts: Pt[]): string {
  const n = pts.length
  const p = (i: number) => pts[(i + n) % n]
  let d = `M${p(0)[0]},${p(0)[1]}`
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    const t = 0.17
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return d + 'Z'
}

const pathCache = new Map<Kind, string>()
function bodyPath(kind: Kind) {
  let d = pathCache.get(kind)
  if (!d) {
    const side = BODIES[kind].side
    const right = side.map(([x, y]) => [100 + x, y] as Pt)
    const left = side
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [100 - x, y] as Pt)
    d = closedSmoothPath([...right, ...left])
    pathCache.set(kind, d)
  }
  return d
}

/** Prendas ajustadas (deformadas) para un maniquí. */
function useFitted(kind: Kind, garments: Garment[]) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const key = garments.map((g) => g.id).join()
  useEffect(() => {
    let alive = true
    for (const g of garments) {
      if (!g.url) continue
      fittedUrl(g.id, g.url, g.category, kind)
        .then((u) => alive && setUrls((m) => (m[g.id + kind] === u ? m : { ...m, [g.id + kind]: u })))
        .catch((e) => console.warn('No se pudo ajustar la prenda', e))
    }
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, key])
  return (g: Garment) => urls[g.id + kind]
}

export default function Mannequin({ kind, garments = [] }: { kind: Kind; garments?: Garment[] }) {
  const b = BODIES[kind]
  const layers = [...garments].sort((a, c) => LAYER_ORDER[a.category] - LAYER_ORDER[c.category])
  const fitted = useFitted(kind, layers)
  const id = `mq-${kind}`
  const d = bodyPath(kind)
  return (
    <svg viewBox="0 0 200 500" className="mannequin" role="img" aria-label="Maniquí con el outfit">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" x2="1">
          <stop offset="0" stopColor="#CFCCC8" />
          <stop offset="0.35" stopColor="#ECEAE7" />
          <stop offset="0.55" stopColor="#F1EFEC" />
          <stop offset="1" stopColor="#C9C6C2" />
        </linearGradient>
        <radialGradient id={`${id}-head`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#F3F1EE" />
          <stop offset="0.7" stopColor="#DCD9D5" />
          <stop offset="1" stopColor="#BEBAB5" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <path d={d} />
        </clipPath>
        <filter id={`${id}-blur6`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`${id}-blur2`}>
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" floodColor="#3d3730" floodOpacity="0.25" />
        </filter>
      </defs>

      <ellipse cx="100" cy="484" rx="66" ry="6" fill="#DCD5CA" opacity="0.8" />
      {/* Cuerpo con sombreado de volumen */}
      <path d={d} fill={`url(#${id}-fill)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <path d={d} fill="none" stroke="#A9A5A0" strokeWidth="12" filter={`url(#${id}-blur6)`} opacity="0.75" />
        <g fill="none" stroke="#9E9A95" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" filter={`url(#${id}-blur2)`}>
          {b.details.map((p, i) => (
            <path key={i} d={p} />
          ))}
        </g>
      </g>
      <ellipse cx="100" cy={b.head.cy} rx={b.head.rx} ry={b.head.ry} fill={`url(#${id}-head)`} />

      <g filter={`url(#${id}-shadow)`}>
        {layers.map((g) => {
          const u = fitted(g)
          return u ? <image key={g.id} href={u} x="0" y="0" width="200" height="500" /> : null
        })}
      </g>
    </svg>
  )
}
