import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExposurePanel } from './ExposurePanel'

describe('ExposurePanel', () => {
  it('renders exposure proxy comparison', () => {
    render(
      <ExposurePanel
        hours={2}
        currentPm25={90}
        alternativePm25={45}
        baselineProxy={180}
        alternativeProxy={90}
        proxyChange={90}
        windowProxy={90}
        cleanerWindow="14:00–16:00"
        onHoursChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByText('Shift activity time')).toBeInTheDocument()
  })
})
