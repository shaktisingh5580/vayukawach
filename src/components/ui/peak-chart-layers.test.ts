import { describe, expect, it } from 'vitest'
import { buildField, buildGrid, buildHalo, grainTile, SERIES } from './peak-chart-layers'

describe('peak-chart-layers', () => {
  it('exports default period series and safely builds canvas objects in jsdom', () => {
    expect(SERIES.Weekly.data.length).toBe(7)
    expect(SERIES.Monthly.data.length).toBe(30)
    expect(SERIES.Yearly.data.length).toBe(12)
    expect(buildField(120, 11).rest.width).toBe(120)
    expect(buildGrid(120).width).toBe(120)
    expect(buildHalo(120).width).toBeGreaterThan(0)
    expect(typeof grainTile()).toBe('string')
  })
})
