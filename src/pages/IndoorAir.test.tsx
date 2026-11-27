import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import IndoorAir from './IndoorAir'

describe('IndoorAir page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders Indoor air heading and room configurator', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <IndoorAir />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Indoor air' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bedroom setup' })).toBeInTheDocument()
  })
})
