import { describe, expect, it } from 'vitest'
import { SOURCE_METADATA } from './sources'

describe('sources constants', () => {
  it('maps every source id to a valid URL or doc path and name', () => {
    for (const meta of Object.values(SOURCE_METADATA)) {
      expect(meta.name.length).toBeGreaterThan(0)
      expect(meta.url).toMatch(/^(\/|https:\/\/)/)
    }
  })
})
