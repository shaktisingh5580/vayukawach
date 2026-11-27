import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import FamilyProtection from './FamilyProtection'

describe('FamilyProtection page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders Family protection heading and share summary card', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <FamilyProtection />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Family protection' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pass this on' })).toBeInTheDocument()
  })
})
