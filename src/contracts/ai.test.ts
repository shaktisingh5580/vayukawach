import { describe, expect, it } from 'vitest'
import { chatResponseSchema, planResponseSchema, briefSchema } from './ai'

const commute = { title: 'Commute', guidance: 'Choose the metro when practical.' }
const gemini = { source: 'gemini', greeting: null, sections: [commute], sources: ['OPEN_METEO_MODEL'], reason: null }
const unavailable = { source: 'unavailable', greeting: null, sections: [], sources: [], reason: 'Provider unavailable' }

describe('shared AI response contracts', () => {
  it('accepts a valid success and a distinct unavailable response', () => {
    expect(planResponseSchema.safeParse(gemini).success).toBe(true)
    expect(planResponseSchema.safeParse(unavailable).success).toBe(true)
  })
  it.each([
    { sections: [] },
    { sections: [commute, commute] },
    { sections: [{ ...commute, title: 'Invented section' }] },
    { sections: [{ ...commute, guidance: 'Short' }] },
    { greeting: 'a'.repeat(161) },
    { reason: 'Not a successful answer' },
    { sources: ['UNKNOWN_SOURCE'] },
    { extra: true },
  ])('rejects invalid success data: %j', change => {
    expect(planResponseSchema.safeParse({ ...gemini, ...change }).success).toBe(false)
  })
  it.each([{ sections: [commute] }, { reason: null }, { greeting: 'Hello' }, { sources: ['OPEN_METEO_MODEL'] }])(
    'does not mix success data into an unavailable response: %j', change => {
      expect(planResponseSchema.safeParse({ ...unavailable, ...change }).success).toBe(false)
    },
  )
  it('enforces the same unique-section contract on the model itself', () => {
    expect(briefSchema.safeParse({ sections: [commute, commute] }).success).toBe(false)
    expect(briefSchema.safeParse({ sections: [commute] }).success).toBe(true)
  })
  it('requires a bounded answer with known sources and no extra fields', () => {
    const valid = { source: 'gemini', answer: 'Check the model reading.', sources: ['OPEN_METEO_MODEL'] }
    expect(chatResponseSchema.safeParse(valid).success).toBe(true)
    expect(chatResponseSchema.safeParse({ ...valid, answer: '' }).success).toBe(false)
    expect(chatResponseSchema.safeParse({ ...valid, source: 'other' }).success).toBe(false)
    expect(chatResponseSchema.safeParse({ ...valid, sources: ['UNKNOWN'] }).success).toBe(false)
    expect(chatResponseSchema.safeParse({ ...valid, secret: 'untrusted' }).success).toBe(false)
  })
})
