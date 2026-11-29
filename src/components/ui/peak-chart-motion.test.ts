import { describe, expect, it } from 'vitest'
import { advanceMotion, interpolateCurve, needsFrame, type LiveMotion } from './peak-chart-motion'
import { buildCurve, T_REST } from './peak-chart-math'

function motion(): LiveMotion {
  return {
    curve: buildCurve([20, 40, 60]), from: buildCurve([40, 80, 20]), morph: 0.25,
    value: 60, shownValue: 20, valueFrom: 20, valueT: 0.5, hover: 200,
    hoverX: 100, hoverMix: 0, suffix: '', decimals: 0, loop: 0, kick: () => {},
  }
}

describe('chart motion and interpolation', () => {
  it('preserves endpoints and interpolates the value range together with the curve', () => {
    const live = motion()
    const from = live.from!
    expect(interpolateCurve(from, live.curve, 1)).toBe(live.curve)
    expect(interpolateCurve(null, live.curve, 0)).toBe(live.curve)
    const halfway = interpolateCurve(from, live.curve, 0.5)
    expect(halfway.hi).toBe(70)
    expect(halfway.peakX).toBeCloseTo((from.peakX + live.curve.peakX) / 2)
    expect(halfway.ys[100]).toBeCloseTo((from.ys[100] + live.curve.ys[100]) / 2)
  })
  it('settles immediately with reduced motion', () => {
    const live = motion()
    const output = advanceMotion(live, { clock: T_REST + 1, started: true, reduce: true, dt: 0.05, tLand: () => 0 })
    expect(live.morph).toBe(1)
    expect(live.hoverX).toBe(200)
    expect(live.hoverMix).toBe(1)
    expect(output.shown).toBeCloseTo(60)
    expect(output.frame.breath).toBe(0)
    expect(needsFrame(live, true)).toBe(false)
  })
  it('does not advance an animation before it is started', () => {
    const live = motion()
    const output = advanceMotion(live, { clock: 0, started: false, reduce: false, dt: 0.1, tLand: () => 0 })
    expect(output.clock).toBe(0)
    expect(output.frame.draw).toBe(0)
  })
  it('freezes the resting animation while the user hovers and resumes after leaving', () => {
    const live = motion()
    const clock = T_REST + 1
    expect(advanceMotion(live, { clock, started: true, reduce: false, dt: 0.1, tLand: () => 0 }).clock).toBe(clock)
    live.hover = null
    expect(advanceMotion(live, { clock, started: true, reduce: false, dt: 0.1, tLand: () => 0 }).clock).toBeCloseTo(clock + 0.1)
  })
})
