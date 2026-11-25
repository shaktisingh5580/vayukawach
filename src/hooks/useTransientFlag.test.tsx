import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useTransientFlag } from './useTransientFlag'

describe('useTransientFlag', () => {
  it('sets true on trigger and clears after duration', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useTransientFlag(1000))
    expect(result.current[0]).toBe(false)

    act(() => result.current[1]())
    expect(result.current[0]).toBe(true)

    act(() => vi.advanceTimersByTime(1000))
    expect(result.current[0]).toBe(false)
    vi.useRealTimers()
  })
})
