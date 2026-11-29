import { CW, DOT_DX, easeInOut, easeOut, frameAt, T_MORPH, T_REST, type Curve } from './peak-chart-math'

export interface LiveMotion {
  curve: Curve
  from: Curve | null
  morph: number
  labels?: string[]
  value: number
  shownValue: number
  valueFrom: number
  valueT: number
  hover: number | null
  hoverX: number
  hoverMix: number
  fmt?: (value: number) => string
  suffix: string
  decimals: number
  loop: number
  kick: () => void
}

export function interpolateCurve(from: Curve | null, curve: Curve, morph: number): Curve {
  if (!from || morph >= 1) return curve
  const amount = easeInOut(morph)
  const interpolate = (a: number, b: number) => a + (b - a) * amount
  const ys = new Float32Array(CW + 1)
  for (let x = 0; x <= CW; x++) ys[x] = interpolate(from.ys[x], curve.ys[x])
  return { ...curve, ys, peakX: interpolate(from.peakX, curve.peakX), lo: interpolate(from.lo, curve.lo), hi: interpolate(from.hi, curve.hi) }
}

interface MotionInput {
  clock: number
  started: boolean
  reduce: boolean
  dt: number
  tLand: (fraction: number) => number
}

function nextClock(clock: number, loop: number, hovering: boolean, input: MotionInput): number {
  if (!input.started || input.reduce) return clock
  const time = loop ? clock % loop : clock
  if (hovering && time >= T_REST && (!loop || time < loop - 2.2)) return clock
  return clock + input.dt
}

export function advanceMotion(live: LiveMotion, input: MotionInput) {
  const { reduce, dt, tLand } = input
  const loop = live.loop > 0 ? Math.max(6, live.loop) : 0
  const hovering = live.hover !== null
  const clock = nextClock(input.clock, loop, hovering, input)
  const time = loop ? clock % loop : clock
  const frame = input.started ? frameAt(time, loop) : frameAt(0, 0)
  if (reduce) frame.breath = 0
  if (live.morph < 1) live.morph = reduce ? 1 : Math.min(1, live.morph + dt / T_MORPH)
  const landed = time >= tLand((live.curve.peakX + DOT_DX) / CW) && frame.erase <= 0 && frame.dotA > 0.99
  const hoverTarget = Number(hovering && (landed || reduce))
  if (live.hover !== null) live.hoverX = reduce ? live.hover : live.hoverX + (live.hover - live.hoverX) * (1 - Math.exp(-dt * 14))
  live.hoverMix = reduce ? hoverTarget : live.hoverMix + (hoverTarget - live.hoverMix) * (1 - Math.exp(-dt * 10))
  if (live.valueT < 1) live.valueT = reduce ? 1 : Math.min(1, live.valueT + dt / 0.9)
  const shown = (live.valueFrom + (live.value - live.valueFrom) * easeOut(live.valueT)) * frame.num
  live.shownValue = shown
  return { clock, time, frame, shown }
}

export function needsFrame(live: LiveMotion, reduce: boolean): boolean {
  return !reduce || live.morph < 1 || Math.abs(live.hoverMix - Number(live.hover !== null)) > 0.001
}
