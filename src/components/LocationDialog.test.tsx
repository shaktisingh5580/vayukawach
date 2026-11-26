import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LocationDialog } from './LocationDialog'

describe('LocationDialog', () => {
  it('renders location dialog when open', () => {
    render(<LocationDialog open onClose={vi.fn()} onSelect={vi.fn()} />)
    expect(screen.getByRole('search')).toBeInTheDocument()
  })
})
