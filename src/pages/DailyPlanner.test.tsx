import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import DailyPlanner from './DailyPlanner'

describe('DailyPlanner page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders Daily planner heading and AI brief section', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <DailyPlanner />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Daily planner' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'AI daily brief' })).toBeInTheDocument()
  })
})
