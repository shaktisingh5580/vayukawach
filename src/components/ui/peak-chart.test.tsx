import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PeakChart } from './peak-chart'

describe('PeakChart', () => {
  it('renders headline value, title, caption, updated text, and period button', () => {
    render(
      <PeakChart
        data={[85, 110, 145, 120]}
        labels={['08:00', '09:00', '10:00', '11:00']}
        value={145}
        valueSuffix=" µg/m³"
        decimals={1}
        title="Peak PM2.5"
        caption="Model concentration peak"
        updatedText="Open-Meteo CAMS"
        periods={['Next 12h', 'Next 24h']}
        defaultPeriod="Next 24h"
      />,
    )

    expect(screen.getByText('Peak PM2.5')).toBeInTheDocument()
    expect(screen.getByText('Model concentration peak')).toBeInTheDocument()
    expect(screen.getByText('Open-Meteo CAMS')).toBeInTheDocument()
    expect(screen.getByText('µg/m³')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Next 24h/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens the period listbox, calls onPeriodChange, and closes on Escape', () => {
    const onPeriodChange = vi.fn()
    render(
      <PeakChart
        data={[120, 180, 150]}
        value={180}
        valueSuffix=""
        title="Peak estimated AQI"
        periods={['Next 12h', 'Next 24h']}
        defaultPeriod="Next 24h"
        onPeriodChange={onPeriodChange}
      />,
    )

    const trigger = screen.getByRole('button', { name: /Next 24h/i })
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const option12h = screen.getByRole('option', { name: 'Next 12h' })
    fireEvent.click(option12h)
    expect(onPeriodChange).toHaveBeenCalledWith('Next 12h')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('supports rendering multiple independent PeakChart instances with distinct accents', () => {
    render(
      <div>
        <PeakChart title="Peak estimated AQI" value={210} valueSuffix="" accent="#e0965e" />
        <PeakChart title="Peak PM2.5" value={92.4} valueSuffix=" µg/m³" decimals={1} accent="#2ec99a" />
      </div>,
    )

    expect(screen.getByText('Peak estimated AQI')).toBeInTheDocument()
    expect(screen.getByText('Peak PM2.5')).toBeInTheDocument()
    expect(document.querySelectorAll('[data-peak-chart]').length).toBe(2)
  })
})
