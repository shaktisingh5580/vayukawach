import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { assessAqi } from '../../utils/aqi'
import { DashboardHero } from './DashboardHero'

describe('DashboardHero', () => {
  it('renders priority headline, key readings, and progress counter', () => {
    const assessment = assessAqi({ pm25: 90, pm10: 110, no2: 45, so2: 12, co: 1.1, o3: 40, nh3: 15 }, 'model')
    render(
      <MemoryRouter>
        <DashboardHero
          city="Bengaluru"
          assessment={assessment}
          bestWindow={{ start: '14:00', end: '16:00', averageAqi: 120, averagePm25: 60 }}
          completedActions={2}
          totalActions={3}
        />
      </MemoryRouter>,
    )
    expect(screen.getByText(/RIGHT NOW IN BENGALURU/i)).toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open today's plan/i })).toBeInTheDocument()
  })
})
