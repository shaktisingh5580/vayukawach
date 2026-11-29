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

  it('does not join forecast points across a missing reading', () => {
    render(<HourlyPeakCharts hourly={[
      { time: '2026-11-27T10:00', label: '10:00', pm25: 40, aqi: 80, category: 'Satisfactory' },
      { time: '2026-11-27T11:00', label: '11:00', pm25: null, aqi: null, category: null },
      { time: '2026-11-27T12:00', label: '12:00', pm25: 100, aqi: 180, category: 'Moderate' },
    ]} />)
    expect(screen.getByText(/Estimated AQI hourly trend is unavailable/)).toBeInTheDocument()
    expect(screen.getByText(/PM2.5 hourly trend is unavailable/)).toBeInTheDocument()
    expect(screen.getByText('View the hourly data as a table')).toBeInTheDocument()
  })

  it('renders explicit unavailable copy when hourly is empty', () => {
    render(<HourlyPeakCharts hourly={[]} />)
    expect(screen.getByText(/No hourly forecast is available/i)).toBeInTheDocument()
  })
})
