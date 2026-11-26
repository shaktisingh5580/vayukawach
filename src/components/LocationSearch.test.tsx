import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LocationSearch } from './LocationSearch'

describe('LocationSearch', () => {
  it('renders search form and recent city buttons', () => {
    const onSelect = vi.fn()
    render(<LocationSearch onSelect={onSelect} />)
    expect(screen.getByRole('search')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /New Delhi/i }))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})
