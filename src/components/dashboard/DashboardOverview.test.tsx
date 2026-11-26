import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { assessAqi } from '../../utils/aqi'
import { DashboardOverview } from './DashboardOverview'

describe('DashboardOverview', () => {
  it('renders AQI card, weather stats, and cleaner window', () => {
    const assessment = assessAqi({ pm25: 90, pm10: 110, no2: 45, so2: 12, co: 1.1, o3: 40, nh3: 15 }, 'model')
    render(
      <MemoryRouter>
        <DashboardOverview
          city="Delhi"
          assessment={assessment}
          weather={{
            temperatureC: 24,
            humidityPct: 55,
            windKmh: 12,
            weatherCode: 0,
            description: 'Clear sky',
            observedAt: null,
          }}
          bestWindow={{ start: '14:00', end: '16:00', averageAqi: 130, averagePm25: 65 }}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Delhi' })).toBeInTheDocument()
    expect(screen.getByText('24°')).toBeInTheDocument()
    expect(screen.getByText('55%')).toBeInTheDocument()
  })
})
