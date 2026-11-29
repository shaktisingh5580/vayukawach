import { describe, expect, it } from 'vitest'
import { hasConsecutiveHours } from './forecastTime'
import type { HourlyPoint } from '../types'

function points(...times: string[]): HourlyPoint[] {
  return times.map(time => ({ time, label: '00:00', aqi: 50, pm25: 25, category: 'Good' }))
}
describe('forecast temporal continuity', () => {
  it('accepts local civil times across midnight', () => {
    expect(hasConsecutiveHours(points('2026-11-29T23:00', '2026-11-30T00:00'))).toBe(true)
  })
  it('rejects a single malformed timestamp', () => {
    expect(hasConsecutiveHours(points('invalid'))).toBe(false)
  })
  it('honours explicit UTC timestamps', () => {
    expect(hasConsecutiveHours(points('2026-11-29T23:00:00Z', '2026-11-30T00:00:00Z'))).toBe(true)
  })
  it.each([['2026-11-29T10:00', '2026-11-29T12:00'], ['2026-11-29T10:00','2026-11-29T10:00'], ['invalid', '2026-11-29T11:00']])(
    'rejects missing or duplicated hours (%s, %s)', (first, second) => {
      expect(hasConsecutiveHours(points(first, second))).toBe(false)
    },
  )
})
