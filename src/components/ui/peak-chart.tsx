"use client"

/**
 * Interactive Canvas 2D PeakChart card for 24-hour AQI and PM2.5 forecast trends.
 * Replaces heavy charting dependencies with a custom, responsive spatial visualization.
 */
import * as React from "react"
import { drawPeakFrame } from "./peak-chart-draw"
import { buildField, buildGrid, buildHalo, grainTile, MONTH_DATA, SERIES } from "./peak-chart-layers"
import {
  BASE_ACCENT, buildCurve, BX, BY, CH, CR, CW, DOT_DX, easeInOut, easeOut, frameAt, HN,
  hslOf, inverseEase, PLOT_X0, PLOT_X1, T_DRAW, T_DRAW0, T_MORPH, T_REST, type Curve,
} from "./peak-chart-math"

const DEFAULT_PERIODS: readonly string[] = ["Weekly", "Monthly", "Yearly"]

export interface PeakChartProps {
  data?: number[]; labels?: string[]; value?: number; valueSuffix?: string; decimals?: number
  title?: string; caption?: string; updatedText?: string; trend?: "up" | "down" | "none"
  periods?: readonly string[]; period?: string; defaultPeriod?: string; onPeriodChange?: (period: string) => void
  accent?: string; width?: number; loop?: number; backdrop?: boolean
  formatValue?: (value: number) => string; font?: string; className?: string; style?: React.CSSProperties
}

export function PeakChart({
  data, labels, value = 400, valueSuffix = "%", decimals = 0,
  title = "Conversion rate", caption = "Increase vs last month", updatedText = "Data updated 2h ago",
  trend = "up", periods = DEFAULT_PERIODS, period, defaultPeriod = "Monthly",
  onPeriodChange, accent = BASE_ACCENT, width = 420, loop = 0, backdrop = false, formatValue,
  font = 'Manrope, Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  className, style,
}: PeakChartProps) {
  const [innerPeriod, setInnerPeriod] = React.useState(defaultPeriod)
  const current = period ?? innerPeriod
  const [open, setOpen] = React.useState(false)
  const [grain, setGrain] = React.useState<string | null>(null)
  const u = width / CW, series = data ?? SERIES[current]?.data ?? MONTH_DATA, builtIn = SERIES[current]
  const pointLabels = labels ?? (builtIn && builtIn.data.length === series.length ? builtIn.labels : undefined)
  const cardRef = React.useRef<HTMLDivElement>(null), canvasRef = React.useRef<HTMLCanvasElement>(null)
  const digitsRef = React.useRef<HTMLSpanElement>(null), numRef = React.useRef<HTMLDivElement>(null)
  const arrowRef = React.useRef<SVGSVGElement>(null), readRef = React.useRef<HTMLDivElement>(null)
  const readValRef = React.useRef<HTMLSpanElement>(null), readLabRef = React.useRef<HTMLSpanElement>(null)
  const pillRef = React.useRef<HTMLButtonElement>(null), menuRef = React.useRef<HTMLDivElement>(null)

  const live = React.useRef({
    curve: buildCurve(series), from: null as Curve | null, morph: 1, labels: pointLabels,
    value, shownValue: 0, valueFrom: 0, valueT: 1, hover: null as number | null, hoverX: 0, hoverMix: 0,
    fmt: formatValue, suffix: valueSuffix, decimals, loop, kick: () => {},
  })
  live.current.labels = pointLabels; live.current.fmt = formatValue
  live.current.suffix = valueSuffix; live.current.decimals = decimals; live.current.loop = loop

  const key = series.join(",")
  const firstData = React.useRef(true)
  React.useEffect(() => {
    if (firstData.current) { firstData.current = false; return }
    const L = live.current
    const next = buildCurve(series)
    const t = easeInOut(L.morph)
    if (L.from && L.morph < 1) {
      const ys = new Float32Array(CW + 1)
      for (let x = 0; x <= CW; x++) ys[x] = L.from.ys[x] + (L.curve.ys[x] - L.from.ys[x]) * t
      L.from = { ...L.curve, ys, peakX: L.from.peakX + (L.curve.peakX - L.from.peakX) * t }
    } else L.from = L.curve
    L.curve = next; L.morph = 0; L.kick()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  React.useEffect(() => {
    const L = live.current
    if (L.value === value) return
    L.valueFrom = L.shownValue; L.value = value; L.valueT = 0; L.kick()
  }, [value])

  React.useEffect(() => { if (backdrop && !grain) setGrain(grainTile()) }, [backdrop, grain])

  React.useEffect(() => {
    const canvas = canvasRef.current
    const card = cardRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !card || !ctx) return
    const L = live.current
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    const bxc = Math.ceil(BX * u), byc = Math.ceil(BY * u), bx = bxc * dpr, by = byc * dpr
    canvas.width = Math.ceil(CW * u * dpr + 2 * bx)
    canvas.height = Math.ceil(CH * u * dpr + 2 * by)
    canvas.style.left = `${-bxc}px`; canvas.style.top = `${-byc}px`
    canvas.style.width = `${canvas.width / dpr}px`; canvas.style.height = `${canvas.height / dpr}px`
    const { rest: field, lift: bright } = buildField(Math.min(width * dpr, Math.max(width, 700)), 11)
    const grid = buildGrid(width * dpr)
    const halo = buildHalo(width)
    const tLand = (frac: number) => T_DRAW0 + T_DRAW * inverseEase(frac)

    let clock = reduce ? T_REST + 0.01 : 0, started = reduce, visible = true, raf = 0, last = performance.now()
    const draw = (dt: number) => {
      const loopS = L.loop > 0 ? Math.max(6, L.loop) : 0
      const hovering = L.hover !== null
      if (started && !reduce) {
        const tl = loopS ? clock % loopS : clock
        if (!(hovering && tl >= T_REST && (!loopS || tl < loopS - 2.2))) clock += dt
      }
      const t = loopS ? clock % loopS : clock
      const F = started ? frameAt(t, loopS) : frameAt(0, 0)
      if (reduce) F.breath = 0
      if (L.morph < 1) L.morph = reduce ? 1 : Math.min(1, L.morph + dt / T_MORPH)
      const landed = t >= tLand((L.curve.peakX + DOT_DX) / CW) && F.erase <= 0 && F.dotA > 0.99
      const wantHover = hovering && (landed || reduce)
      if (L.hover !== null) L.hoverX = reduce ? L.hover : L.hoverX + (L.hover - L.hoverX) * (1 - Math.exp(-dt * 14))
      L.hoverMix = reduce ? (wantHover ? 1 : 0) : L.hoverMix + ((wantHover ? 1 : 0) - L.hoverMix) * (1 - Math.exp(-dt * 10))
      if (L.valueT < 1) L.valueT = reduce ? 1 : Math.min(1, L.valueT + dt / 0.9)
      const shown = (L.valueFrom + (L.value - L.valueFrom) * easeOut(L.valueT)) * F.num
      L.shownValue = shown
      if (digitsRef.current) {
        const txt = shown.toLocaleString("en-US", { minimumFractionDigits: L.decimals, maximumFractionDigits: L.decimals })
        if (digitsRef.current.textContent !== txt) digitsRef.current.textContent = txt
      }
      if (numRef.current) {
        numRef.current.style.opacity = String(F.numA)
        numRef.current.style.transform = `translateY(${(F.numY * 5 * u).toFixed(2)}px)`
        const blur = Math.abs(F.numY) * 6 * u
        numRef.current.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : ""
      }
      if (arrowRef.current) { arrowRef.current.style.opacity = String(F.arrowA); arrowRef.current.style.transform = `scale(${Math.max(0, F.arrow).toFixed(3)})` }
      drawPeakFrame({ ctx, canvas, field, bright, grid, halo, dpr, u, bx, by, t, tLand, frame: F, reduce, curve: L.curve, from: L.from, morph: L.morph, hoverX: L.hoverX, hoverMix: L.hoverMix, labels: L.labels, fmt: L.fmt, suffix: L.suffix, readRef: readRef.current, readValRef: readValRef.current, readLabRef: readLabRef.current })
    }
    const tick = () => {
      raf = 0; const now = performance.now(); const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; draw(dt)
      if (visible && !document.hidden && started && (!reduce || L.morph < 1 || Math.abs(L.hoverMix - (L.hover !== null ? 1 : 0)) > 0.001)) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    L.kick = kick; draw(0)
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { started = true; kick() } else if (raf) { cancelAnimationFrame(raf); raf = 0 } }) : null
    io?.observe(card)
    const onVis = () => { if (!document.hidden) kick() }
    document.addEventListener("visibilitychange", onVis)
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", onVis); if (raf) cancelAnimationFrame(raf); L.kick = () => {} }
  }, [width, u])

  React.useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node) && !pillRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); pillRef.current?.focus() } }
    window.addEventListener("pointerdown", down); window.addEventListener("keydown", onKey)
    return () => { window.removeEventListener("pointerdown", down); window.removeEventListener("keydown", onKey) }
  }, [open])

  const choose = (p: string) => { setOpen(false); if (p !== current) { if (period === undefined) setInnerPeriod(p); onPeriodChange?.(p) } }
  const onMove = (e: React.PointerEvent) => {
    if (!cardRef.current) return
    const r = cardRef.current.getBoundingClientRect()
    const nx = Math.max(PLOT_X0, Math.min(PLOT_X1, ((e.clientX - r.left) / r.width) * CW))
    if (live.current.hover === null && live.current.hoverMix < 0.02) live.current.hoverX = nx
    live.current.hover = nx; live.current.kick()
  }
  const tint = (() => {
    const a = hslOf(accent), b = hslOf(BASE_ACCENT)
    if (!a || !b) return undefined
    let d = a[0] - b[0]; if (d > 180) d -= 360; if (d < -180) d += 360
    const k = b[1] > 0 ? a[1] / b[1] : 1
    return Math.abs(d) < 0.5 && Math.abs(k - 1) < 0.02 ? undefined : `hue-rotate(${d.toFixed(1)}deg) saturate(${k.toFixed(3)})`
  })()
  const px = (n: number) => `${(n * u).toFixed(3)}px`
  const textBase: React.CSSProperties = { position: "absolute", whiteSpace: "nowrap", fontFamily: font, fontStretch: "110%", fontWeight: 300, margin: 0, lineHeight: 1 }
  const finalDigits = value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

  const cardEl = (
    <div ref={cardRef} data-peak-chart="" style={{ position: "relative", width, height: width * HN, borderRadius: px(CR), flex: "none", fontFamily: font, color: "#fff", userSelect: "none", WebkitUserSelect: "none" }}>
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", filter: tint }} />
      <div onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => { live.current.hover = null; live.current.kick() }} onPointerCancel={() => { live.current.hover = null; live.current.kick() }} style={{ position: "absolute", left: 0, top: px(96), width: "100%", height: px(330), touchAction: "pan-y", cursor: "crosshair" }} />
      <p data-part="updated" style={{ ...textBase, left: px(45.6), top: px(43.6), fontSize: px(18.6), fontStretch: "107.7%", fontWeight: 200, color: "#99a3b6" }}>{updatedText}</p>
      <button ref={pillRef} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ position: "absolute", right: px(46), top: px(35), height: px(37), borderRadius: px(18.5), border: 0, padding: `0 ${px(19.8)} 0 ${px(19.4)}`, display: "flex", alignItems: "flex-start", gap: px(6.72), background: "rgba(255,255,255,0.13)", cursor: "pointer", color: "#b9cdf2", fontFamily: font, outlineOffset: 2 }}>
        <span data-part="period" style={{ ...textBase, position: "relative", display: "block", marginTop: px(10.6), fontSize: px(17.2), fontStretch: "115%", fontWeight: 200, color: "#acc1e7" }}>{current}</span>
        <svg viewBox="0 0 12 7" aria-hidden style={{ flex: "none", marginTop: px(15.9), width: px(12), height: px(7), overflow: "visible", transition: "transform .2s ease", transform: open ? "rotate(180deg)" : "none" }}><path d="M0.8 0.8 L6 6 L11.2 0.8" fill="none" stroke="#9fb7e0" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
      </button>
      <div ref={menuRef} role="listbox" tabIndex={-1} aria-label="Period" onKeyDown={e => { if (e.key === "Escape") { setOpen(false); pillRef.current?.focus() } }} style={{ position: "absolute", right: px(46), top: px(80), minWidth: px(150), padding: px(6), borderRadius: px(16), zIndex: 3, background: "rgba(20,34,64,0.55)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "0 18px 40px -12px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)", backdropFilter: "blur(18px) saturate(150%)", WebkitBackdropFilter: "blur(18px) saturate(150%)", transformOrigin: "top right", transition: "opacity .18s ease, transform .22s cubic-bezier(.2,.9,.3,1.2), visibility .22s", opacity: open ? 1 : 0, transform: open ? "none" : `translateY(${px(-6)}) scale(0.96)`, visibility: open ? "visible" : "hidden" }}>
        {periods.map(p => (
          <button key={p} type="button" role="option" aria-selected={p === current} onClick={() => choose(p)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: px(36), padding: `0 ${px(12)}`, border: 0, borderRadius: px(10), background: p === current ? "rgba(255,255,255,0.09)" : "transparent", cursor: "pointer", color: p === current ? "#e6eeff" : "#aebcd6", fontFamily: font, fontStretch: "116%", fontSize: px(15.5), textAlign: "left" }}>
            {p}
            {p === current && <svg viewBox="0 0 12 9" aria-hidden style={{ width: px(12), height: px(9) }}><path d="M1 4.6 L4.4 8 L11 1" fill="none" stroke="#9fc0ff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>}
          </button>
        ))}
      </div>
      <div ref={readRef} aria-hidden style={{ position: "absolute", left: 0, top: 0, opacity: 0, pointerEvents: "none", zIndex: 2, display: "flex", alignItems: "baseline", gap: px(7), padding: `${px(7)} ${px(11)}`, borderRadius: px(11), background: "rgba(18,36,72,0.55)", border: "1px solid rgba(160,195,255,0.18)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", whiteSpace: "nowrap", fontFamily: font, fontStretch: "116%" }}>
        <span ref={readValRef} style={{ fontSize: px(16), fontWeight: 600, color: "#fff" }} />
        <span ref={readLabRef} style={{ fontSize: px(12.5), color: "#9fb0cc" }} />
      </div>
      <p data-part="title" style={{ ...textBase, left: 0, right: 0, textAlign: "center", top: px(441.4), fontSize: px(20.2), fontStretch: "115%", fontWeight: 200, color: "#9298a5" }}>{title}</p>
      <div ref={numRef} style={{ position: "absolute", left: 0, right: 0, top: px(469), display: "flex", justifyContent: "center", opacity: 0 }}>
        <div data-part="value" style={{ position: "relative", fontFamily: font, fontWeight: 500, fontSize: px(89.2), lineHeight: 1, letterSpacing: px(-0.5), whiteSpace: "nowrap", marginLeft: px(-8.5) }}>
          <span style={{ position: "relative", display: "inline-block", fontVariantNumeric: "tabular-nums", fontStretch: "106%" }}><span style={{ visibility: "hidden" }}>{finalDigits}</span><span ref={digitsRef} style={{ position: "absolute", right: 0, top: 0 }}>{finalDigits}</span></span>
          <span data-part="suffix" style={{ display: "inline-block", fontStretch: "76%", marginLeft: px(1.5), marginRight: px(-4), transform: "scaleX(0.93)", transformOrigin: "0 50%" }}>{valueSuffix}</span>
          {trend !== "none" && <svg ref={arrowRef} viewBox="0 0 8 8" aria-hidden style={{ position: "absolute", left: "100%", marginLeft: px(5.5), top: px(16.4), width: px(7), height: px(7), overflow: "visible", transformOrigin: "0% 100%", opacity: 0, rotate: trend === "down" ? "90deg" : undefined }}><path d="M0.6 7.4 L7.2 0.8 M2 0.6 L7.4 0.6 L7.4 6" fill="none" stroke={trend === "down" ? "#f08a8a" : "#93cfa2"} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>}
        </div>
      </div>
      <p data-part="caption" style={{ ...textBase, left: 0, right: 0, textAlign: "center", top: px(560.9), fontSize: px(11.6), fontStretch: "108%", fontWeight: 250, color: "#9299a8" }}>{caption}</p>
    </div>
  )
  return backdrop ? <div className={className} style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "#08101a", backgroundImage: grain ? `url(${grain})` : undefined, backgroundSize: "160px 160px", ...style }}>{cardEl}</div> : <div className={className} style={{ display: "inline-block", ...style }}>{cardEl}</div>
}

export default PeakChart
