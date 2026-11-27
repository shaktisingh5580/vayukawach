import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import AIAdvisor from './AIAdvisor'

describe('AIAdvisor page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders AI advisor assistant heading and question input', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <AIAdvisor />
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'VayuKawach assistant' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Ask VayuKawach a question' })).toBeInTheDocument()
  })
})
