import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCATION, readChecklist, readLocation, STORAGE_KEYS } from './appStorage'

describe('appStorage', () => {
  it('reads valid location JSON and falls back to DEFAULT_LOCATION on invalid input', () => {
    expect(readLocation(null)).toEqual(DEFAULT_LOCATION)
    expect(readLocation('{bad')).toEqual(DEFAULT_LOCATION)
    const valid = readLocation(
      JSON.stringify({ city: 'Pune', latitude: 18.52, longitude: 73.85, label: 'search' }),
    )
    expect(valid.city).toBe('Pune')
  })

  it('sanitizes checklist JSON and defines storage keys', () => {
    expect(readChecklist(null)).toEqual({})
    expect(readChecklist('[]')).toEqual({})
    expect(readChecklist(JSON.stringify({ '2026-11-27': ['a', 1] }))).toEqual({})
    expect(readChecklist(JSON.stringify({ '2026-11-27': ['a'] }))).toEqual({ '2026-11-27': ['a'] })
    expect(STORAGE_KEYS.profile).toBe('vayu.profile.v1')
  })
})
