import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HourlyPeakCharts } from './HourlyPeakCharts'

describe('HourlyPeakCharts', () => {
  it('renders both PeakChart cards and optional hourly table', () => {
    render(
      <HourlyPeakCharts
        showTable
        hourly={[
          { time: '2026-11-27T10:00', label: '10:00', pm25: 42.5, aqi: 71, category: 'Satisfactory' },
          { time: '2026-11-27T11:00', label: '11:00', pm25: 65.0, aqi: 117, category: 'Moderate' },
        ]}
      />,
    )
    expect(screen.getByText('Peak estimated AQI')).toBeInTheDocument()
    expect(screen.getByText('Peak PM2.5 (µg/m³)')).toBeInTheDocument()
    expect(screen.getByText('View the hourly data as a table')).toBeInTheDocument()
  })

  it('renders explicit unavailable copy when hourly is empty', () => {
    render(<HourlyPeakCharts hourly={[]} />)
    expect(screen.getByText(/No hourly forecast is available/i)).toBeInTheDocument()
  })
})
