import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LocationDialog } from './LocationDialog'

describe('LocationDialog', () => {
  it('renders location dialog when open and forwards selection and close', () => {
    const onClose = vi.fn()
    const onSelect = vi.fn()
    render(<LocationDialog open onClose={onClose} onSelect={onSelect} />)
    expect(screen.getByRole('search')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /New Delhi/i }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
