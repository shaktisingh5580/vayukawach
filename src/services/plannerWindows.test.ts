import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE } from '../constants/aqi'
import { assessAqi } from '../utils/aqi'
import { beneficiariesFor, describeContext, findBestWorstWindows } from './plannerWindows'

describe('plannerWindows', () => {
  it('selects best and worst consecutive windows and skips discontinuous hours', () => {
    const result = findBestWorstWindows([
      { time: '2026-11-27T08:00', label: '08:00', pm25: 30, aqi: 50, category: 'Good' },
      { time: '2026-11-27T09:00', label: '09:00', pm25: 40, aqi: 70, category: 'Satisfactory' },
      { time: '2026-11-27T12:00', label: '12:00', pm25: 120, aqi: 300, category: 'Poor' },
      { time: '2026-11-27T13:00', label: '13:00', pm25: 140, aqi: 320, category: 'Very Poor' },
    ])
    expect(result.best?.start).toBe('08:00')
    expect(result.worst?.start).toBe('12:00')
  })

  it('describes insufficient coverage without inventing AQI', () => {
    const assessment = assessAqi({ pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null, nh3: null })
    expect(describeContext(assessment, null, null)).toContain('Model AQI is unavailable')
  })

  it('derives beneficiaries from profile and honours exclusions', () => {
    const list = beneficiariesFor({ ...DEFAULT_PROFILE, children: 1, elderly: 1, outdoorWorker: true }, ['Children'])
    expect(list).toContain('Older adults')
    expect(list).toContain('Outdoor worker')
    expect(list).not.toContain('Children')
  })
})
