import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import Dashboard from './Dashboard'

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders dashboard greeting and spatial stage once loaded', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Dashboard />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /Do these three things today/i })).toBeInTheDocument()
    expect(document.querySelector('.spatial-stage')).toBeInTheDocument()
  })
})
