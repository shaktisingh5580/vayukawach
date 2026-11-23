import { describe, expect, it } from 'vitest'
import {
  BUDGET_BANDS,
  COMMUTE_MODES,
  COOKING_FUELS,
  EXERCISE_FREQUENCIES,
  VENTILATION_QUALITIES,
  WORK_TIMINGS,
} from './profileOptions'

describe('profileOptions', () => {
  it('provides non-empty readonly option tuples', () => {
    expect(COMMUTE_MODES.length).toBeGreaterThan(0)
    expect(BUDGET_BANDS.length).toBeGreaterThan(0)
    expect(WORK_TIMINGS.length).toBeGreaterThan(0)
    expect(EXERCISE_FREQUENCIES.length).toBeGreaterThan(0)
    expect(COOKING_FUELS.length).toBeGreaterThan(0)
    expect(VENTILATION_QUALITIES.length).toBeGreaterThan(0)
  })
})
