import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_PROFILE } from '../../constants/aqi'
import { AlternativesPanel } from './AlternativesPanel'

describe('AlternativesPanel', () => {
  it('renders household and community alternatives sections', () => {
    render(
      <AlternativesPanel
        distance={10}
        days={5}
        occupancy={2}
        profile={DEFAULT_PROFILE}
        onAdjustTransport={vi.fn()}
      />,
    )
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cleaner routines at home' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Collective action nearby' })).toBeInTheDocument()
  })
})
