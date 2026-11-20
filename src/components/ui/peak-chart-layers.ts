/* Offscreen canvas layers and demo series for PeakChart. */
import { BX, BY, CH, CW, HN, phi, rgbOf, rng, sdf, smooth } from "./peak-chart-math"

const FIELD_FILL = "#1678ff"
const FIELD_SHADES = [
  { shape: [0.4748, 0.8152, 0.7509, 0.8801, 0.7026], color: "#000000", opacity: 1.0 },
  { shape: [0.3741, 0.2723, 0.7371, 0.3009, 0.1168], color: "#020000", opacity: 1.0 },
  { shape: [0.7846, 0.0251, 0.3833, 0.1301, -0.5566], color: "#2e85ff", opacity: 0.4756 },
  { shape: [0.6206, -0.2018, 0.1282, 0.5909, 0.2754], color: "#3584ff", opacity: 0.3146 },
  { shape: [0.6, 1.2391, 0.827, 0.2111, -1.6357], color: "#000d1e", opacity: 1.0 },
  { shape: [0.0964, 0.5388, 1000.0, 0.1285, 0.5421], color: "#000005", opacity: 0.2298 },
]
const FIELD_RIMS = [
  { shape: [0.1207, -0.0365, 0.0492], color: "#2667ff", opacity: 1.0 },
  { shape: [0.0667, -0.0166, 0.0176], color: "#467dff", opacity: 1.0 },
  { shape: [0.037, -0.0134, 0.0154], color: "#c2ffff", opacity: 0.8091 },
]
const HALO = { cx: 0.4996, cy: 0.6438, sx: 0.2498, sy: 0.2433, opacity: 0.845, color: "#0e50ff" }
const BREATH_GAIN = 0.42
const GRAIN = 1.7
const BACKDROP = "#08101a"
const GRID_DX = 40.64
const GRID_DY = 40.07
const GRID_Y0 = 468.7
const GRID_COLOR = "#5a87e1"
const GRID_ALPHA = 0.23

export const MONTH_DATA = [
  60, 75, 91, 110, 120, 122, 116, 106, 96, 89, 88, 95, 112, 150, 339, 384, 400, 388, 318, 240, 182, 146, 126, 117, 115,
  117, 121, 127, 134, 143,
]
export const SERIES: Record<string, { data: number[]; labels: string[] }> = {
  Weekly: { data: [128, 152, 141, 226, 384, 262, 214], labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
  Monthly: { data: MONTH_DATA, labels: MONTH_DATA.map((_, i) => `Day ${i + 1}`) },
  Yearly: {
    data: [92, 108, 104, 146, 171, 158, 214, 246, 231, 397, 322, 288],
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export function buildField(px: number, seed: number) {
  const w = Math.round(px)
  const h = Math.round(px * HN)
  const rest = makeCanvas(w, h)
  const lift = makeCanvas(w, h)
  const c1 = rest.getContext("2d")
  const c2 = lift.getContext("2d")
  if (!c1 || !c2) return { rest, lift }

  const i1 = c1.createImageData(w, h)
  const i2 = c2.createImageData(w, h)
  const d1 = i1.data
  const d2 = i2.data
  const rand = rng(seed)
  const fill = rgbOf(FIELD_FILL)
  const shades = FIELD_SHADES.map(({ shape: [cx, cy, sx, sy, th], color, opacity }) => ({
    cx, cy, isx: 1 / Math.abs(sx), isy: 1 / Math.abs(sy), c: Math.cos(th), s: Math.sin(th), rgb: rgbOf(color), a: opacity,
  }))
  const rims = FIELD_RIMS.map(({ shape: [off, sp, sg], color, opacity }) => ({ off, sp, sg, rgb: rgbOf(color), a: opacity }))
  const k2 = 1 + BREATH_GAIN

  for (let j = 0; j < h; j++) {
    const v = (j + 0.5) / w
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w
      let [r, g, b] = fill
      for (const o of shades) {
        const du = u - o.cx, dv = v - o.cy
        const x = (o.c * du + o.s * dv) * o.isx
        const y = (-o.s * du + o.c * dv) * o.isy
        const m = o.a * Math.exp(-0.5 * (x * x + y * y))
        r += m * (o.rgb[0] - r); g += m * (o.rgb[1] - g); b += m * (o.rgb[2] - b)
      }
      let r2 = r, g2 = g, b2 = b
      for (const o of rims) {
        const vs = v + o.off
        const dx = Math.min(u, 1 - u), dy = Math.min(vs, HN - vs)
        const ratio = Math.min(1, phi((-sdf(u, vs) - o.sp) / o.sg) / Math.max(1e-9, phi((Math.min(dx, dy) - o.sp) / o.sg)))
        const m = o.a * (1 - phi((dx - o.sp) / o.sg) * phi((dy - o.sp) / o.sg) * ratio)
        r += m * (o.rgb[0] - r); g += m * (o.rgb[1] - g); b += m * (o.rgb[2] - b)
        const m2 = Math.min(1, m * k2)
        r2 += m2 * (o.rgb[0] - r2); g2 += m2 * (o.rgb[1] - g2); b2 += m2 * (o.rgb[2] - b2)
      }
      const n = (rand() + rand() + rand() - 1.5) * 2 * GRAIN
      const p = (j * w + i) * 4
      d1[p] = r + n; d1[p + 1] = g + n; d1[p + 2] = b + n; d1[p + 3] = 255
      d2[p] = r2 + n; d2[p + 1] = g2 + n; d2[p + 2] = b2 + n; d2[p + 3] = 255
    }
  }
  c1.putImageData(i1, 0, 0)
  c2.putImageData(i2, 0, 0)
  return { rest, lift }
}

export function buildHalo(px: number) {
  const s = 0.25
  const w = Math.max(8, Math.round(((CW + 2 * BX) * px * s) / CW))
  const h = Math.max(8, Math.round(((CH + 2 * BY) * px * s) / CW))
  const c = makeCanvas(w, h)
  const ctx = c.getContext("2d")
  if (!ctx) return c
  const img = ctx.createImageData(w, h)
  const [hr, hg, hb] = rgbOf(HALO.color)
  for (let j = 0; j < h; j++) {
    const v = (((j + 0.5) / h) * (CH + 2 * BY) - BY) / CW
    for (let i = 0; i < w; i++) {
      const u = (((i + 0.5) / w) * (CW + 2 * BX) - BX) / CW
      const k = Math.exp(-0.5 * (((u - HALO.cx) / HALO.sx) ** 2 + ((v - HALO.cy) / HALO.sy) ** 2)) * HALO.opacity
      const p = (j * w + i) * 4
      img.data[p] = hr; img.data[p + 1] = hg; img.data[p + 2] = hb; img.data[p + 3] = Math.min(255, k * 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

export function buildGrid(px: number) {
  const w = Math.round(px)
  const h = Math.round(px * HN)
  const c = makeCanvas(w, h)
  const ctx = c.getContext("2d")
  if (!ctx) return c
  ctx.scale(px / CW, px / CW)
  ctx.strokeStyle = GRID_COLOR
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let k = -6; k <= 6; k++) {
    const x = CW / 2 + GRID_DX * k
    ctx.moveTo(x, 250); ctx.lineTo(x, CH)
    const y = GRID_Y0 + GRID_DY * k
    if (y >= 250 && y <= CH) { ctx.moveTo(0, y); ctx.lineTo(CW, y) }
  }
  ctx.stroke()

  const mw = 64, mh = Math.round(64 * HN)
  const m = makeCanvas(mw, mh)
  const mc = m.getContext("2d")
  if (!mc) return c
  const img = mc.createImageData(mw, mh)
  for (let j = 0; j < mh; j++) {
    const my = smooth((((j + 0.5) / mh) * CH - 350) / 230)
    for (let i = 0; i < mw; i++) {
      const mx = Math.exp(-0.5 * Math.pow((((i + 0.5) / mw) * CW - CW / 2) / 92, 2))
      img.data[(j * mw + i) * 4 + 3] = Math.round(255 * GRID_ALPHA * mx * my)
    }
  }
  mc.putImageData(img, 0, 0)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = "destination-in"
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(m, 0, 0, w, h)
  return c
}

export function grainTile() {
  const base = rgbOf(BACKDROP)
  const n = 160
  const c = makeCanvas(n, n)
  const ctx = c.getContext("2d")
  if (!ctx) return ""
  const img = ctx.createImageData(n, n)
  const rand = rng(7)
  for (let p = 0; p < n * n * 4; p += 4) {
    const k = (rand() + rand() + rand() - 1.5) * 2 * GRAIN
    img.data[p] = base[0] + k; img.data[p + 1] = base[1] + k; img.data[p + 2] = base[2] + k; img.data[p + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}
