import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  beforeEach(() => {
    window.localStorage.setItem('vayu.onboarded.v1', 'true')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('toggles the sidebar rail open and closed via the logo button', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<div>Home content</div>} />
            </Route>
          </Routes>
        </AppProvider>
      </MemoryRouter>,
    )
    const expandBtn = screen.getByRole('button', { name: 'Expand navigation' })
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(expandBtn)
    expect(screen.getByRole('button', { name: 'Collapse navigation' })).toHaveAttribute('aria-expanded', 'true')
  })
})
