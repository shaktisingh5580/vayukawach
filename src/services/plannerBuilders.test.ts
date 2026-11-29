import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE } from '../constants/aqi'
import { buildCoreRecommendations, buildHomeAndGroupRecommendations } from './plannerBuilders'

describe('plannerBuilders', () => {
  const ctx = {
    profile: { ...DEFAULT_PROFILE, children: 1, elderly: 1, outdoorWorker: true },
    context: 'Estimated AQI 220 (Poor).',
    best: { start: '14:00', end: '16:00', averageAqi: 140, averagePm25: 72 },
    bestLabel: '14:00–16:00',
    worstLabel: '07:00–09:00',
    pollutionState: 'severe' as const,
    isElevated: true,
    isSevere: true,
    isVeryHigh: false,
    beneficiaries: ['Everyone in the household', 'Children', 'Older adults', 'Outdoor worker'],
  }

  it('builds core morning, commute, and outdoor recommendations', () => {
    const core = buildCoreRecommendations(ctx)
    expect(core.map(item => item.id)).toEqual([
      'morning-windows',
      'commute-lower-exposure',
      'outdoor-activity',
    ])
  })

  it('builds household-specific school, elderly, and outdoor-worker guidance', () => {
    const rest = buildHomeAndGroupRecommendations(ctx)
    expect(rest.school?.id).toBe('school-protection')
    expect(rest.elderly?.id).toBe('elderly-precautions')
    expect(rest.outdoorWorker?.id).toBe('outdoor-worker')
    expect(rest.filtration.limitations).toContain('Never use ozone generators')
  })
})
