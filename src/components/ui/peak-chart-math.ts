/* Pure maths, color helpers, curve interpolation, and timeline keyframes for PeakChart. */
export const CW = 540
export const CH = 696
export const CR = 56
export const HN = CH / CW
export const RN = CR / CW
export const BX = 0.32 * CW
export const BY = 0.16 * CW

export const PLOT_X0 = 20.29
export const PLOT_X1 = 503.69
export const PLOT_TOP = 158.49
export const PLOT_BOTTOM = 385.28
export const DOT_DX = 8
export const DOT_DY = 2.6

export const T_GRID = 0.9
export const T_DRAW0 = 0.25
export const T_DRAW = 2.1
export const T_NUM0 = 1.0
export const T_NUM = 1.7
export const T_ARROW = 2.65
export const T_REST = 3.3
export const T_BREATH = 4.6
export const T_MORPH = 0.75

export const BASE_ACCENT = "#4f8ef7"

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const smooth = (x: number) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
export const easeInOut = (x: number) => {
  const t = clamp01(x)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
export const backOut = (x: number) => {
  const t = clamp01(x)
  const c = 1.9
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)
}

function erf(x: number) {
  const s = x < 0 ? -1 : 1
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a)
  return s * y
}

export const phi = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2))

export function sdf(u: number, v: number) {
  const qx = Math.abs(u - 0.5) - (0.5 - RN)
  const qy = Math.abs(v - HN / 2) - (HN / 2 - RN)
  return Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2) + Math.min(Math.max(qx, qy), 0) - RN
}

export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rgbOf(color: string): [number, number, number] {
  const c = color.trim()
  const hex = /^#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/i.exec(c)
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split("").map(d => d + d).join("") : hex[1]
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(c)
  return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0]
}

export const rgba = (color: string, a: number) => `rgba(${rgbOf(color).join(",")},${a.toFixed(4)})`

export function hslOf(color: string): [number, number] | null {
  if (!/^\s*(#|rgb)/i.test(color)) return null
  const [r, g, b] = rgbOf(color).map(v => v / 255)
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const d = mx - mn
  if (d === 0) return [0, 0]
  const sat = d / (1 - Math.abs(mx + mn - 1))
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, sat]
}

export type Curve = { ys: Float32Array; peakX: number; lo: number; hi: number; n: number }

export function buildCurve(data: number[]): Curve {
  const vals = data.length >= 2 ? data : data.length === 1 ? [data[0], data[0]] : [0, 0]
  const n = vals.length
  let lo = Infinity
  let hi = -Infinity
  let pk = 0
  for (let i = 0; i < n; i++) {
    if (vals[i] < lo) lo = vals[i]
    if (vals[i] > hi) { hi = vals[i]; pk = i }
  }
  const span = hi - lo || 1
  const yv = vals.map(v =>
    hi === lo ? (PLOT_TOP + PLOT_BOTTOM) / 2 : PLOT_TOP + (1 - (v - lo) / span) * (PLOT_BOTTOM - PLOT_TOP),
  )
  const h = (PLOT_X1 - PLOT_X0) / (n - 1)
  const sl = Array.from({ length: n - 1 }, (_, i) => (yv[i + 1] - yv[i]) / h)
  const m = [sl[0], ...sl.slice(1).map((b, i) => {
    const a = sl[i]
    return (Math.sign(a) + Math.sign(b)) * Math.min(Math.abs(a), Math.abs(b), 0.25 * Math.abs(a + b))
  }), sl[n - 2]]
  const ys = new Float32Array(CW + 1)
  for (let x = 0; x <= CW; x++) {
    if (x <= PLOT_X0) ys[x] = yv[0] + (x - PLOT_X0) * m[0]
    else if (x >= PLOT_X1) ys[x] = yv[n - 1] + (x - PLOT_X1) * m[n - 1]
    else {
      const t = (x - PLOT_X0) / h
      const i = Math.min(n - 2, Math.floor(t))
      const f = t - i
      const f2 = f * f
      const f3 = f2 * f
      ys[x] = (2 * f3 - 3 * f2 + 1) * yv[i] + (f3 - 2 * f2 + f) * h * m[i] + (-2 * f3 + 3 * f2) * yv[i + 1] + (f3 - f2) * h * m[i + 1]
    }
  }
  return { ys, peakX: PLOT_X0 + pk * h, lo, hi, n }
}

export function curveY(ys: Float32Array, x: number) {
  const xc = Math.max(0, Math.min(CW, x))
  const i = Math.min(CW - 1, Math.floor(xc))
  return ys[i] * (1 - (xc - i)) + ys[i + 1] * (xc - i)
}

export const lineAlpha = (d: number) => Math.exp(-Math.pow(Math.abs(d) / 108, 1.44))

export type Frame = {
  grid: number; draw: number; erase: number; dotS: number; dotA: number
  num: number; numA: number; numY: number; arrow: number; arrowA: number; breath: number
}

export function inverseEase(target: number) {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    if (easeInOut(m) < target) lo = m
    else hi = m
  }
  return (lo + hi) / 2
}

export function frameAt(t: number, loop: number): Frame {
  const f: Frame = {
    grid: smooth(t / T_GRID), draw: easeInOut((t - T_DRAW0) / T_DRAW), erase: 0,
    dotS: backOut((t - T_DRAW0) / 0.4), dotA: smooth((t - T_DRAW0) / 0.2),
    num: easeOut((t - T_NUM0) / T_NUM), numA: smooth((t - T_NUM0) / 0.45), numY: 1 - easeOut((t - T_NUM0) / 0.7),
    arrow: backOut((t - T_ARROW) / 0.45), arrowA: smooth((t - T_ARROW) / 0.18), breath: 0,
  }
  if (loop > 0) {
    const L = loop
    const out = (a: number, d: number) => 1 - smooth((t - (L - a)) / d)
    f.erase = easeInOut((t - (L - 1.4)) / 1.15)
    const dk = out(1.05, 0.45)
    f.dotA *= dk; f.dotS *= 0.6 + 0.4 * dk
    const nk = out(1.3, 0.55)
    f.numA *= nk; f.arrowA *= nk; f.numY -= (1 - nk) * 0.7; f.grid *= out(1.1, 0.85)
    const s = (((t - (L - 2.2)) % L) + L) % L
    f.breath = s < T_BREATH ? Math.pow(Math.sin((Math.PI * s) / T_BREATH), 2) : 0
  } else if (t > T_REST) {
    f.breath = 0.6 * Math.pow(Math.sin((Math.PI * (t - T_REST)) / 7), 2)
  }
  return f
}
