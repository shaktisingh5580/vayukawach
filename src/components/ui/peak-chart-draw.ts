/* Canvas frame renderer for PeakChart. */
import {
  BX, BY, CH, clamp01, CR, curveY, CW, DOT_DX, DOT_DY, easeInOut, easeOut,
  lineAlpha, PLOT_BOTTOM, PLOT_TOP, PLOT_X0, PLOT_X1, rgba, smooth, type Curve, type Frame,
} from "./peak-chart-math"

const LINE_W = 7.1
const LINE_COLOR = "#6496e2"
const LINE_CENTER = 12
const DOT_R = 13
const DOT_TOP = "#2680ff"
const DOT_MID = "#75aafa"
const DOT_BOTTOM = "#d0e4fd"
const DOT_GLOW = "#287dff"
const PULSE_COLOR = "#78afff"

export interface DrawState {
  ctx: CanvasRenderingContext2D
  canvas: HTMLCanvasElement
  field: HTMLCanvasElement
  bright: HTMLCanvasElement
  grid: HTMLCanvasElement
  halo: HTMLCanvasElement
  dpr: number
  u: number
  bx: number
  by: number
  t: number
  tLand: (frac: number) => number
  frame: Frame
  reduce: boolean
  curve: Curve
  from: Curve | null
  morph: number
  hoverX: number
  hoverMix: number
  labels?: string[]
  fmt?: (v: number) => string
  suffix: string
  readRef: HTMLDivElement | null
  readValRef: HTMLSpanElement | null
  readLabRef: HTMLSpanElement | null
}

export function drawPeakFrame(s: DrawState) {
  const { ctx, canvas, field, bright, grid, halo, dpr, u, bx, by, t, tLand, frame: F, reduce } = s
  const mk = easeInOut(s.morph)
  const C = s.curve
  const ys = s.from && s.morph < 1 ? new Float32Array(CW + 1) : C.ys
  if (ys !== C.ys && s.from) for (let x = 0; x <= CW; x++) ys[x] = s.from.ys[x] + (C.ys[x] - s.from.ys[x]) * mk
  const peakX = s.from && s.morph < 1 ? s.from.peakX + (C.peakX - s.from.peakX) * mk : C.peakX
  const lo = s.from && s.morph < 1 ? s.from.lo + (C.lo - s.from.lo) * mk : C.lo
  const hi = s.from && s.morph < 1 ? s.from.hi + (C.hi - s.from.hi) * mk : C.hi

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const scale = dpr * u
  ctx.setTransform(scale, 0, 0, scale, bx, by)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(halo, -BX, -BY, CW + 2 * BX, CH + 2 * BY)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(CR, 0)
  ctx.arcTo(CW, 0, CW, CH, CR)
  ctx.arcTo(CW, CH, 0, CH, CR)
  ctx.arcTo(0, CH, 0, 0, CR)
  ctx.arcTo(0, 0, CW, 0, CR)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(field, 0, 0, CW, CH)
  if (F.breath > 0.001) { ctx.globalAlpha = F.breath; ctx.drawImage(bright, 0, 0, CW, CH) }
  if (F.grid > 0.001) { ctx.globalAlpha = F.grid; ctx.drawImage(grid, 0, 0, CW, CH) }
  ctx.globalAlpha = 1

  const x0 = F.erase * CW
  const x1 = F.draw * CW
  if (x1 - x0 > 0.5) {
    const g = ctx.createLinearGradient(0, 0, CW, 0)
    const head = 0.95 * (1 - smooth((F.draw - 0.8) / 0.2))
    for (let i = 0; i <= 54; i++) {
      const x = (i / 54) * CW
      let a = lineAlpha(x - peakX - LINE_CENTER)
      if (head > 0.001 && x <= x1 + 10) a = Math.max(a, head * Math.exp(-Math.max(0, x1 - x) / 70))
      if (F.erase > 0) a *= smooth((x - x0) / 60)
      g.addColorStop(i / 54, rgba(LINE_COLOR, a))
    }
    ctx.strokeStyle = g
    ctx.lineWidth = LINE_W
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.beginPath()
    ctx.moveTo(x0, curveY(ys, x0))
    for (let x = Math.floor(x0) + 1; x < x1; x++) ctx.lineTo(x, ys[x])
    ctx.lineTo(x1, curveY(ys, x1))
    ctx.stroke()
  }

  if (F.dotA > 0.001) {
    const restX = peakX + DOT_DX
    const baseX = Math.min(x1, restX)
    const dx = baseX + (s.hoverX - baseX) * s.hoverMix
    const dy = curveY(ys, dx) + DOT_DY * (1 - s.hoverMix) * clamp01(baseX / restX)
    const sinceLand = t - tLand(restX / CW)
    const pulse = sinceLand > 0 && sinceLand < 1.1 && !reduce ? sinceLand / 1.1 : -1
    ctx.globalAlpha = F.dotA
    ctx.translate(dx, dy)
    ctx.scale(F.dotS, F.dotS)
    const boost = pulse >= 0 ? Math.sin(Math.PI * Math.min(1, pulse * 1.6)) : 0
    const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 30)
    const ha = (a: number) => rgba(DOT_GLOW, Math.min(1, a * (1 + 0.9 * boost)))
    hg.addColorStop(0, ha(0.47)); hg.addColorStop(0.5, ha(0.47)); hg.addColorStop(0.63, ha(0.31))
    hg.addColorStop(0.77, ha(0.1)); hg.addColorStop(1, ha(0))
    ctx.fillStyle = hg
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill()
    if (pulse >= 0) {
      ctx.strokeStyle = rgba(PULSE_COLOR, 0.55 * (1 - pulse) * (1 - pulse))
      ctx.lineWidth = 2.2 * (1 - pulse) + 0.6
      ctx.beginPath(); ctx.arc(0, 0, DOT_R + 26 * easeOut(pulse), 0, Math.PI * 2); ctx.stroke()
    }
    const bg = ctx.createLinearGradient(0, -DOT_R, 0, DOT_R)
    bg.addColorStop(0, DOT_TOP); bg.addColorStop(0.45, DOT_MID); bg.addColorStop(1, DOT_BOTTOM)
    ctx.fillStyle = bg
    ctx.beginPath(); ctx.arc(0, 0, DOT_R, 0, Math.PI * 2); ctx.fill()
    ctx.setTransform(scale, 0, 0, scale, bx, by)
    ctx.globalAlpha = 1

    const rd = s.readRef
    if (rd) {
      rd.style.opacity = s.hoverMix.toFixed(3)
      rd.style.transform = `translate(${(dx * u).toFixed(1)}px, ${((dy - 26) * u).toFixed(1)}px) translate(-50%, -100%) scale(${(0.92 + 0.08 * s.hoverMix).toFixed(3)})`
      if (s.hoverMix > 0.01) {
        const v = lo + ((PLOT_BOTTOM - curveY(ys, dx)) / (PLOT_BOTTOM - PLOT_TOP)) * (hi - lo)
        const txt = s.fmt ? s.fmt(v) : `${Math.round(v).toLocaleString("en-US")}${s.suffix}`
        if (s.readValRef && s.readValRef.textContent !== txt) s.readValRef.textContent = txt
        const idx = Math.round(((Math.max(PLOT_X0, Math.min(PLOT_X1, dx)) - PLOT_X0) / (PLOT_X1 - PLOT_X0)) * (C.n - 1))
        const lab = s.labels?.[idx] ?? ""
        if (s.readLabRef && s.readLabRef.textContent !== lab) s.readLabRef.textContent = lab
        if (s.readLabRef) s.readLabRef.style.display = lab ? "" : "none"
      }
    }
  }
  ctx.restore()
}
