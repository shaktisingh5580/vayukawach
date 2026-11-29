import { describe, expect, it } from 'vitest'
import { classifyPollution, guidanceRisk } from './airRisk'

describe('air risk guidance', () => {
  it.each([[0, 'low'], [100, 'low'], [101, 'elevated'], [200, 'elevated'], [201, 'severe'], [300, 'severe'], [301, 'very_high'], [500, 'very_high'], [null, 'unavailable'], [NaN, 'unavailable'], [-1, 'unavailable']] as const)('classifies %s', (aqi, expected) => {
    expect(classifyPollution(aqi)).toBe(expected)
  })
  it('never treats a relatively better but severe forecast as safe', () => {
    expect(guidanceRisk(40, 420)).toBe('very_high')
    expect(guidanceRisk(420, 40)).toBe('very_high')
    expect(guidanceRisk(40, null)).toBe('unavailable')
  })
})
