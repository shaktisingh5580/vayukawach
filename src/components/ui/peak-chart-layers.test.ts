import { describe, expect, it } from 'vitest'
import { buildField, buildGrid, buildHalo, grainTile } from './peak-chart-layers'

describe('peak-chart-layers', () => {
  it('safely builds canvas layers in jsdom', () => {
    expect(buildField(120, 11).rest.width).toBe(120)
    expect(buildGrid(120).width).toBe(120)
    expect(buildHalo(120).width).toBeGreaterThan(0)
    expect(typeof grainTile()).toBe('string')
  })
})
