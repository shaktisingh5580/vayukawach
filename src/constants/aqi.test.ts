import { describe, expect, it } from 'vitest'
import { AQI_CATEGORY_RANGES, DEFAULT_PROFILE, POPULAR_CITIES } from './aqi'

describe('aqi constants', () => {
  it('defines 6 CPCB categories, popular cities, and default profile', () => {
    expect(AQI_CATEGORY_RANGES).toHaveLength(6)
    expect(POPULAR_CITIES.length).toBeGreaterThan(0)
    expect(DEFAULT_PROFILE.adults).toBeGreaterThan(0)
  })
})
