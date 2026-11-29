import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExposurePanel } from './ExposurePanel'

describe('ExposurePanel', () => {
  it('renders exposure proxy comparison and handles hours slider', () => {
    const onHoursChange = vi.fn()
    render(
      <ExposurePanel
        hours={2}
        currentPm25={90}
        alternativePm25={45}
        baselineProxy={180}
        alternativeProxy={90}
        proxyChange={-50}
        windowProxy={90}
        cleanerWindow="14:00–16:00"
        onHoursChange={onHoursChange}
      />,
    )
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByText('-50%')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Time outdoors/i), { target: { value: '4' } })
    expect(onHoursChange).toHaveBeenCalledWith(4)
  })

  it('renders unavailable state when PM2.5 readings are incomplete', () => {
    render(
      <ExposurePanel
        hours={1}
        currentPm25={null}
        alternativePm25={null}
        baselineProxy={null}
        alternativeProxy={null}
        proxyChange={null}
        windowProxy={null}
        cleanerWindow={null}
        onHoursChange={vi.fn()}
      />,
    )
    expect(screen.getByText(/Hourly PM2.5 is incomplete/i)).toBeInTheDocument()
  })
})
