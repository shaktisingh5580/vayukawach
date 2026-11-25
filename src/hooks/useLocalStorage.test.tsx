import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useBooleanLocalStorage, useLocalStorageState } from './useLocalStorage'

describe('useLocalStorage', () => {
  it('reads, updates, and persists validated state', () => {
    const { result } = renderHook(() =>
      useLocalStorageState('test.key', raw => raw ?? 'default'),
    )
    expect(result.current[0]).toBe('default')

    act(() => result.current[1]('updated'))
    expect(result.current[0]).toBe('updated')
    expect(window.localStorage.getItem('test.key')).toBe('"updated"')
  })

  it('persists boolean flags', () => {
    const { result } = renderHook(() => useBooleanLocalStorage('test.flag', false))
    expect(result.current[0]).toBe(false)
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
    expect(window.localStorage.getItem('test.flag')).toBe('true')
  })
})
