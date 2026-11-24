import { describe, expect, it } from 'vitest'
import { cssVars } from './style'

describe('cssVars', () => {
  it('returns the custom property record typed as CSSProperties', () => {
    const result = cssVars({ '--band': '#7ee8d0' })
    expect(result).toEqual({ '--band': '#7ee8d0' })
  })
})
