import { describe, expect, it } from 'vitest'
import { budgetRank, estimateCadr, exposureProxy, sumExposureProxy } from './indoorImpact'

describe('indoorImpact', () => {
  it('computes exposure proxy and sums hourly PM2.5', () => {
    expect(exposureProxy(50, 2)).toBe(100)
    expect(exposureProxy(null, 2)).toBeNull()
    expect(
      sumExposureProxy(
        [
          { time: '10:00', label: '10:00', pm25: 40, aqi: 60, category: 'Satisfactory' },
          { time: '11:00', label: '11:00', pm25: 60, aqi: 100, category: 'Satisfactory' },
        ],
        0,
        2,
      ),
    ).toBe(100)
  })

  it('estimates CADR and ranks budgets', () => {
    const cadr = estimateCadr({ areaSqFt: 150 })
    expect(cadr.cadrM3hLow).toBeGreaterThan(0)
    expect(cadr.cadrM3hHigh).toBeGreaterThanOrEqual(cadr.cadrM3hLow)
    expect(budgetRank('Free')).toBe(0)
    expect(budgetRank('Premium solutions')).toBe(3)
  })
})
