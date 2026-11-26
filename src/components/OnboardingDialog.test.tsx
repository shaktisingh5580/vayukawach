import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider } from '../context/AppContext'
import { OnboardingDialog } from './OnboardingDialog'

describe('OnboardingDialog', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
  })

  it('renders onboarding steps when open', () => {
    render(
      <AppProvider>
        <OnboardingDialog open onClose={vi.fn()} />
      </AppProvider>,
    )
    expect(screen.getByRole('heading', { name: /Set up your household plan/i })).toBeInTheDocument()
  })
})
