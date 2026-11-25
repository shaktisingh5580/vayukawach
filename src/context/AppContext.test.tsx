import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider, useApp } from './AppContext'

function Probe() {
  const { location, checklist, toggleChecklistItem, resetAllData, setOnboarded, onboarded } = useApp()
  return (
    <div>
      <span>{location.city}</span>
      <span>{String(onboarded)}</span>
      <span>{checklist.join(',')}</span>
      <button type="button" onClick={() => toggleChecklistItem('morning-windows')}>Toggle</button>
      <button type="button" onClick={() => setOnboarded(true)}>Onboard</button>
      <button type="button" onClick={resetAllData}>Reset</button>
    </div>
  )
}

describe('AppContext', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('throws when useApp is used outside AppProvider', () => {
    expect(() => render(<Probe />)).toThrow('useApp must be used within AppProvider')
  })

  it('manages checklist, onboarding, and resetAllData', () => {
    render(
      <AppProvider>
        <Probe />
      </AppProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Toggle' }))
    expect(screen.getByText('morning-windows')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Onboard' }))
    expect(screen.getByText('true')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText('false')).toBeInTheDocument()
  })
})
