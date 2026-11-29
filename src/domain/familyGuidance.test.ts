import { describe, expect, it } from 'vitest'
import { familyGuidance } from './familyGuidance'

describe('precautions across household groups', () => {
  it('never treats missing AQI or forecast as low risk', () => {
    for (const guidance of Object.values(familyGuidance('unavailable'))) {
      expect(guidance).toContain('unavailable')
      expect(guidance).not.toMatch(/normal activity|usual activity|safe to/i)
    }
  })
  it.each(['severe', 'very_high'] as const)('limits exertion under %s pollution', risk => {
    const guidance = familyGuidance(risk)
    expect(guidance.children).toContain('move strenuous games indoors')
    expect(guidance.elderly).toContain('Avoid strenuous outdoor exertion')
    expect(guidance.worker).toContain('cleaner indoor area')
  })
  it('keeps elevated and lower guidance distinct', () => {
    expect(familyGuidance('elevated').respiratory).toContain('Reduce prolonged')
    expect(familyGuidance('low').children).toContain('current readings remain low')
  })
})
