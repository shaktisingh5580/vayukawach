import { describe, expect, it } from 'vitest'
import { INDOOR_ACTIONS } from './indoorActions'

describe('INDOOR_ACTIONS', () => {
  it('lists non-empty indoor actions without unsafe ozone recommendations', () => {
    expect(INDOOR_ACTIONS.length).toBeGreaterThan(0)
    for (const action of INDOOR_ACTIONS) {
      expect(action.title.length).toBeGreaterThan(0)
      expect(action.detail).not.toMatch(/recommend.*ozone/i)
    }
  })
})
