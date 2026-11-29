import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { compareTransport } from '../../utils/impact'
import { TransportPanel } from './TransportPanel'

describe('TransportPanel', () => {
  it('renders transport comparison results and triggers control callbacks', () => {
    const onDistanceChange = vi.fn()
    const onDaysChange = vi.fn()
    const onAlternativeChange = vi.fn()
    const onOccupancyChange = vi.fn()

    render(
      <TransportPanel
        distance={10}
        days={5}
        alternative="Carpool"
        occupancy={3}
        comparison={{ value: compareTransport({ oneWayKm: 10, daysPerWeek: 5, alternative: 'Carpool', occupancy: 3 }), error: null }}
        onDistanceChange={onDistanceChange}
        onDaysChange={onDaysChange}
        onAlternativeChange={onAlternativeChange}
        onOccupancyChange={onOccupancyChange}
      />,
    )

    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByText(/ESTIMATED ANNUAL CO₂e SAVING/i)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/One-way distance/i), { target: { value: '15' } })
    fireEvent.change(screen.getByLabelText(/Travel days each week/i), { target: { value: '6' } })
    fireEvent.change(screen.getByLabelText(/Alternative mode/i), { target: { value: 'Metro' } })
    fireEvent.change(screen.getByLabelText(/Carpool occupants/i), { target: { value: '4' } })

    expect(onDistanceChange).toHaveBeenCalledWith(15)
    expect(onDaysChange).toHaveBeenCalledWith(6)
    expect(onAlternativeChange).toHaveBeenCalledWith('Metro')
    expect(onOccupancyChange).toHaveBeenCalledWith(4)
  })

  it('renders validation error state when comparison fails', () => {
    render(
      <TransportPanel
        distance={0}
        days={5}
        alternative="Metro"
        occupancy={2}
        comparison={{ value: null, error: 'Distance must be positive.' }}
        onDistanceChange={vi.fn()}
        onDaysChange={vi.fn()}
        onAlternativeChange={vi.fn()}
        onOccupancyChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Distance must be positive.')
  })
})
