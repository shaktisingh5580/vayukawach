import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { compareTransport } from '../../utils/impact'
import { TransportPanel } from './TransportPanel'

describe('TransportPanel', () => {
  it('renders transport comparison results', () => {
    render(
      <TransportPanel
        distance={10}
        days={5}
        alternative="Metro"
        occupancy={2}
        comparison={{ value: compareTransport({ oneWayKm: 10, daysPerWeek: 5, alternative: 'Metro' }), error: null }}
        onDistanceChange={vi.fn()}
        onDaysChange={vi.fn()}
        onAlternativeChange={vi.fn()}
        onOccupancyChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByText(/ESTIMATED ANNUAL CO₂e SAVING/i)).toBeInTheDocument()
  })
})
