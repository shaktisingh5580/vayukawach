import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import ImpactSimulator from './ImpactSimulator'

describe('ImpactSimulator page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders Impact simulator heading and scenario tabs', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <ImpactSimulator />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Impact simulator' })).toBeInTheDocument()
    expect(screen.getByRole('tablist', { name: 'Impact scenarios' })).toBeInTheDocument()
  })
})
