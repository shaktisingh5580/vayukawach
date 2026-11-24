import { describe, expect, it } from 'vitest'
import {
  buildHourly,
  cleanMetric,
  describeWeather,
  startIndexFor,
  valuesFromCurrent,
  valuesFromHourly,
} from './aqiParser'

describe('aqiParser', () => {
  it('cleans invalid or negative numbers to null', () => {
    expect(cleanMetric(-1)).toBeNull()
    expect(cleanMetric(Number.NaN)).toBeNull()
    expect(cleanMetric(42.5)).toBe(42.5)
  })

  it('converts CO from µg/m³ to mg/m³ in current and hourly values', () => {
    const current = valuesFromCurrent({ pm2_5: 60, carbon_monoxide: 2000 })
    expect(current.pm25).toBe(60)
    expect(current.co).toBe(2)

    const hourly = valuesFromHourly({ time: ['2026-11-27T10:00'], carbon_monoxide: [1500], pm2_5: [45] }, 0)
    expect(hourly.co).toBe(1.5)
    expect(hourly.pm25).toBe(45)
  })

  it('finds start index and builds up to 24 hourly points', () => {
    const times = ['2026-11-27T09:00', '2026-11-27T10:00', '2026-11-27T11:00']
    expect(startIndexFor(times, '2026-11-27T10:15')).toBe(1)
    const points = buildHourly({ time: times, pm2_5: [40, 50, 60], pm10: [80, 90, 100], nitrogen_dioxide: [20, 25, 30] }, '2026-11-27T10:00')
    expect(points).toHaveLength(2)
    expect(points[0]?.label).toBe('10:00')
  })

  it('describes weather codes', () => {
    expect(describeWeather(null)).toBe('Conditions unavailable')
    expect(describeWeather(0)).toBe('Clear sky')
    expect(describeWeather(999)).toBe('Weather conditions')
  })
})
