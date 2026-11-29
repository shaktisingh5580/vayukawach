import * as React from "react"
import { drawPeakFrame } from "./peak-chart-draw"
import { buildField, buildGrid, buildHalo } from "./peak-chart-layers"
import { BX, BY, CH, CW, buildCurve, inverseEase, PLOT_X0, PLOT_X1, T_DRAW, T_DRAW0, T_REST } from "./peak-chart-math"
import { advanceMotion, interpolateCurve, needsFrame, type LiveMotion } from "./peak-chart-motion"

interface AnimationInput {
  width: number
  u: number
  data: number[]
  labels?: string[]
  value: number
  formatValue?: (value: number) => string
  valueSuffix: string
  decimals: number
  loop: number
}

export function usePeakAnimation({ width, u, data, labels, value, formatValue, valueSuffix, decimals, loop }: AnimationInput) {
  const cardRef = React.useRef<HTMLDivElement>(null), canvasRef = React.useRef<HTMLCanvasElement>(null)
  const digitsRef = React.useRef<HTMLSpanElement>(null), numRef = React.useRef<HTMLDivElement>(null)
  const arrowRef = React.useRef<SVGSVGElement>(null), readRef = React.useRef<HTMLDivElement>(null)
  const readValRef = React.useRef<HTMLSpanElement>(null), readLabRef = React.useRef<HTMLSpanElement>(null)
  const live = React.useRef<LiveMotion>({
    curve: buildCurve(data), from: null, morph: 1, labels,
    value, shownValue: 0, valueFrom: 0, valueT: 1, hover: null, hoverX: 0, hoverMix: 0,
    fmt: formatValue, suffix: valueSuffix, decimals, loop, kick: () => {},
  })
  const key = data.join(",")
  const previousKey = React.useRef(key)
  React.useEffect(() => {
    if (previousKey.current === key) return
    previousKey.current = key
    const L = live.current
    L.from = interpolateCurve(L.from, L.curve, L.morph)
    L.curve = buildCurve(data); L.morph = 0; L.kick()
  }, [data, key])

  React.useEffect(() => {
    const L = live.current
    L.labels = labels; L.fmt = formatValue; L.suffix = valueSuffix; L.decimals = decimals; L.loop = loop
    if (L.value !== value) {
      L.valueFrom = L.shownValue; L.value = value; L.valueT = 0
    }
    L.kick()
  }, [value, labels, formatValue, valueSuffix, decimals, loop])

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
      const motion = advanceMotion(L, { clock, started, reduce, dt, tLand })
      clock = motion.clock
      const { frame: F, time: t, shown } = motion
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
      if (visible && !document.hidden && started && needsFrame(L, reduce)) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    L.kick = kick; draw(0)
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible) { started = true; kick() }
        else if (raf) { cancelAnimationFrame(raf); raf = 0 }
      })
    } else {
      started = true
      kick()
    }
    io?.observe(card)
    const onVis = () => { if (!document.hidden) kick() }
    document.addEventListener("visibilitychange", onVis)
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", onVis); if (raf) cancelAnimationFrame(raf); L.kick = () => {} }
  }, [width, u])

  const onMove = (event: React.PointerEvent) => {
    const bounds = cardRef.current?.getBoundingClientRect()
    if (!bounds || bounds.width <= 0) return
    const nx = Math.max(PLOT_X0, Math.min(PLOT_X1, ((event.clientX - bounds.left) / bounds.width) * CW))
    const L = live.current
    if (L.hover === null && L.hoverMix < 0.02) L.hoverX = nx
    L.hover = nx; L.kick()
  }
  const clearHover = () => { live.current.hover = null; live.current.kick() }
  return { cardRef, canvasRef, digitsRef, numRef, arrowRef, readRef, readValRef, readLabRef, onMove, clearHover }
}
