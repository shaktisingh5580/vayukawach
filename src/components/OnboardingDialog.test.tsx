import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import { OnboardingDialog } from './OnboardingDialog'

describe('OnboardingDialog', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('navigates across onboarding steps and saves preferences', () => {
    const onClose = vi.fn()
    render(
      <AppProvider>
        <OnboardingDialog open onClose={onClose} />
      </AppProvider>,
    )
    expect(screen.getByRole('heading', { name: /Set up your household plan/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Next/i }))
    expect(screen.getByLabelText(/^Adults/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Next/i }))
    expect(screen.getByLabelText(/^Budget/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Next/i }))
    expect(screen.getByRole('button', { name: /Save and continue/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Save and continue/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
