import { describe, expect, it } from 'vitest'
import { buildCurve, curveY, frameAt, hslOf, rgbOf } from './peak-chart-math'

describe('peak-chart-math', () => {
  it('parses rgb/hex colors and builds monotone curves', () => {
    expect(rgbOf('#e3fbb0')).toEqual([227, 251, 176])
    expect(hslOf('#4f8ef7')?.[1]).toBeGreaterThan(0.5)
    const curve = buildCurve([10, 40, 25])
    expect(curve.lo).toBe(10)
    expect(curve.hi).toBe(40)
    expect(Number.isFinite(curveY(curve.ys, curve.peakX))).toBe(true)
  })

  it('computes timeline frames for resting and looping modes', () => {
    expect(frameAt(4, 0).draw).toBe(1)
    expect(frameAt(6, 8).grid).toBeGreaterThanOrEqual(0)
  })
})
