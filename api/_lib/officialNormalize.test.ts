/* @vitest-environment node */
import { describe, expect, it } from 'vitest'
import { normalizeOfficialRecords, unavailableOfficial } from './officialNormalize.js'

describe('officialNormalize', () => {
  it('returns unavailableOfficial when records are empty', () => {
    const res = unavailableOfficial('No data')
    expect(res.available).toBe(false)
    expect(res.aqi).toBeNull()
    expect(res.reason).toBe('No data')
    expect(normalizeOfficialRecords([], 'Delhi').available).toBe(false)
  })

  it('extracts an official AQI when present and within 0..500', () => {
    const res = normalizeOfficialRecords(
      [{ city: 'Delhi', aqi: '214', station: 'ITO', distancekm: '3.44', lastupdate: '2026-11-27 10:00' }],
      'Delhi',
    )
    expect(res.available).toBe(true)
    expect(res.aqi).toBe(214)
    expect(res.station).toBe('ITO')
    expect(res.distanceKm).toBe(3.4)
  })

  it('groups pollutant-only rows by station without fabricating an official AQI', () => {
    const res = normalizeOfficialRecords(
      [
        { city: 'Bengaluru', station: 'BTM', pollutant_id: 'PM2.5', avg_value: '45', min_value: '20', max_value: '70' },
        { city: 'Bengaluru', station: 'BTM', pollutant_id: 'NO2', avg_value: '28' },
      ],
      'Bengaluru',
    )
    expect(res.available).toBe(true)
    expect(res.aqi).toBeNull()
    expect(res.station).toBe('BTM')
    expect(res.pollutants.map(p => p.id)).toEqual(['PM25', 'NO2'])
  })
})
