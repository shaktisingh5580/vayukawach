/* @vitest-environment node */
import { describe, expect, it } from 'vitest'
import { briefSchema, clampGreeting, extractJsonObject, planRequestSchema } from './planSchema.js'

describe('planSchema', () => {
  it('clamps greeting at a word boundary under 160 characters', () => {
    const longText = `${'word '.repeat(35)}tail`
    const clamped = clampGreeting(longText)
    expect(clamped).not.toBeNull()
    expect(clamped!.length).toBeLessThanOrEqual(160)
    expect(clampGreeting(undefined)).toBeNull()
  })

  it('extracts a balanced JSON object from surrounding text', () => {
    expect(extractJsonObject('prefix {"a": 1, "b": {"c": "}"}} suffix')).toEqual({ a: 1, b: { c: '}' } })
    expect(extractJsonObject('no json here')).toBeNull()
    expect(extractJsonObject('{invalid')).toBeNull()
  })

  it('validates strict request and brief schemas', () => {
    const req = planRequestSchema.safeParse({
      location: { city: 'Delhi', aqi: 180, category: 'Moderate', pm25: 84 },
      windows: { best: null, worst: null },
      profile: {
        adults: 2, children: 1, elderly: 0, outdoorWorker: false,
        vulnerable: false, commute: 'Metro', budget: 'Free', hasPurifier: false, roomAreaSqFt: 150,
      },
    })
    expect(req.success).toBe(true)

    const brief = briefSchema.safeParse({
      greeting: 'Plan your morning indoors.',
      sections: [{ title: 'Morning routine', guidance: 'Keep windows closed until the cleaner window arrives.' }],
    })
    expect(brief.success).toBe(true)
  })
})
