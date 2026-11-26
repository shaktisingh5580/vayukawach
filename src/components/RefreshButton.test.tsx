import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RefreshButton } from './RefreshButton'

describe('RefreshButton', () => {
  it('renders label, disables when refreshing, and calls onClick', () => {
    const onClick = vi.fn()
    const { rerender } = render(<RefreshButton onClick={onClick} refreshing={false} />)
    const btn = screen.getByRole('button', { name: 'Refresh data' })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(<RefreshButton onClick={onClick} refreshing />)
    expect(screen.getByRole('button', { name: 'Refreshing…' })).toBeDisabled()
  })
})
