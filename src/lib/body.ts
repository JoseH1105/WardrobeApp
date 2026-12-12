import type { Mannequin as Kind } from './types'

/** [x desde el eje central, y] en el viewBox 200x500 */
export type Pt = [number, number]

export interface BodyGeom {
  /** contorno derecho: coronilla → cuello → brazo → torso → pierna → entrepierna */
  side: Pt[]
  head: { cy: number; rx: number; ry: number }
  /** medio ancho del torso (sin brazos) por altura */
  torso: Pt[] // [y, half]
  legOuter: Pt[] // [y, x]
  /** borde exterior del brazo por altura [y, x] */
  armOuter: Pt[]
  legInner: Pt[] // [y, x]
  neckY: number
  shoulderY: number
  /** punto de unión de la manga (x, y) */
  shoulder: Pt
  wrist: Pt
  armHalf: number
  waistY: number
  hipY: number
  crotchY: number
  ankleY: number
  foot: { x: number; w: number; sole: number }
  /** detalles de anatomía (líneas suaves) */
  details: string[]
}

export const BODIES: Record<Kind, BodyGeom> = {
  male: {
    head: { cy: 45, rx: 24.5, ry: 35 },
    side: [
      [0, 10], [13, 12], [21, 19], [24.5, 31], [24.5, 45], [22, 58], [17.5, 69], [12, 77.5], [13, 83], [17, 88.5], [37, 93], [57, 102], [68, 116], [73.5, 146], [80, 175], [84, 200], [86, 230],
      [86.6, 257], [90, 276], [86, 292], [77, 297], [66, 290], [63, 278], [71, 257], [68, 225], [62, 194],
      [55, 165], [47, 145], [44.5, 172], [39.5, 204], [47, 236], [46, 278], [45, 304], [44.6, 346],
      [43, 377], [37, 409], [35.7, 438], [44, 452], [59, 468], [57, 480], [27, 481], [25, 456], [23.6, 435],
      [18, 409], [15.8, 383], [14.2, 346], [11, 318], [5.3, 288], [0, 259],
    ],
    torso: [[88, 20], [93, 37], [102, 54], [116, 56], [145, 47], [172, 44.5], [204, 39.5], [236, 47], [259, 46]],
    armOuter: [[93, 37], [102, 57], [116, 68], [146, 73.5], [175, 80], [200, 84], [230, 86], [257, 86.6], [276, 90]],
    legOuter: [[236, 47], [278, 46], [304, 45], [346, 44.6], [377, 43], [409, 37], [438, 35.7], [452, 40]],
    legInner: [[259, 0], [288, 5.3], [318, 11], [346, 14.2], [383, 15.8], [409, 18], [435, 23.6], [452, 25]],
    neckY: 82,
    shoulderY: 90,
    shoulder: [60, 108],
    wrist: [80, 262],
    armHalf: 8.5,
    waistY: 204,
    hipY: 236,
    crotchY: 259,
    ankleY: 440,
    foot: { x: 42, w: 32, sole: 481 },
    details: [
      'M90,79 Q100,85 110,79', // mentón
      'M78,96 Q90,92 98,97', // clavícula izq
      'M122,96 Q110,92 102,97',
      'M70,140 Q85,152 100,146 Q115,152 130,140', // pectorales
      'M100,150 L100,226', // línea alba
      'M86,190 Q100,196 114,190',
      'M74,232 Q88,250 100,258 Q112,250 126,232', // ingle
      'M65,340 q6,6 12,0', // rodillas
      'M123,340 q6,6 12,0',
    ],
  },
  female: {
    head: { cy: 48, rx: 21.5, ry: 32 },
    side: [
      [0, 16], [11.5, 18], [18.5, 25], [21.5, 37], [21, 50], [19, 61], [14.5, 71], [9.5, 79], [10.5, 85], [14, 89.5], [30, 94], [48, 102], [57, 114], [61, 146], [66, 172], [69, 197], [71, 228],
      [72, 254], [75, 272], [72, 286], [64, 291], [55, 285], [53, 274], [60, 254], [57, 224], [52, 192],
      [46, 162], [40, 142], [42, 158], [37, 178], [31, 204], [44, 226], [50, 242], [48, 280], [44, 306],
      [39, 346], [39, 378], [32, 410], [29, 438], [36, 452], [47, 468], [45, 480], [21, 481], [19, 456],
      [18, 436], [14, 410], [11, 383], [9, 346], [7, 318], [4, 290], [0, 262],
    ],
    torso: [[90, 16], [94, 30], [102, 46], [114, 48], [142, 40], [158, 42], [178, 37], [204, 31], [226, 44], [242, 50], [262, 48]],
    armOuter: [[94, 30], [102, 48], [114, 57], [146, 61], [172, 66], [197, 69], [228, 71], [254, 72], [272, 75]],
    legOuter: [[242, 50], [280, 48], [306, 44], [346, 39], [378, 39], [410, 32], [438, 29], [452, 33]],
    legInner: [[262, 0], [290, 4], [318, 7], [346, 9], [383, 11], [410, 14], [436, 18], [452, 19]],
    neckY: 84,
    shoulderY: 92,
    shoulder: [51, 108],
    wrist: [66, 258],
    armHalf: 7,
    waistY: 204,
    hipY: 242,
    crotchY: 262,
    ankleY: 440,
    foot: { x: 33, w: 26, sole: 481 },
    details: [
      'M92,80 Q100,85 108,80',
      'M82,98 Q92,94 98,99',
      'M118,98 Q108,94 102,99',
      'M66,160 Q80,178 97,168', // busto
      'M134,160 Q120,178 103,168',
      'M100,186 L100,226',
      'M72,236 Q88,254 100,262 Q112,254 128,236',
      'M78,340 q6,6 12,0',
      'M110,340 q6,6 12,0',
    ],
  },
}

/** Interpolación lineal en una tabla [[clave, valor], ...] ordenada por clave. */
export function lerpTable(t: Pt[], k: number): number {
  if (k <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    if (k <= t[i][0]) {
      const [k0, v0] = t[i - 1]
      const [k1, v1] = t[i]
      return v0 + ((v1 - v0) * (k - k0)) / (k1 - k0)
    }
  }
  return t[t.length - 1][1]
}

/** Medio ancho exterior del cuerpo (torso o pierna exterior) a la altura y, sin brazos. */
export function bodyHalf(b: BodyGeom, y: number): number {
  return y <= b.hipY ? lerpTable(b.torso, y) : lerpTable(b.legOuter, y)
}
