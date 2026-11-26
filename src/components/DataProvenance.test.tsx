import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OfficialCard, ProvenanceNote } from './DataProvenance'

describe('DataProvenance', () => {
  it('renders ProvenanceNote with stale indicator', () => {
    render(
      <ProvenanceNote
        provider="Open-Meteo"
        model="CAMS"
        fetchedAt="2026-11-27T10:00:00Z"
        stale
        averagingNote="Instantaneous model values."
      />,
    )
    expect(screen.getByText(/Open-Meteo/i)).toBeInTheDocument()
    expect(screen.getByText(/Instantaneous model values/i)).toBeInTheDocument()
  })

  it('renders OfficialCard for pollutant-only station data and unavailable state', () => {
    render(
      <div>
        <OfficialCard
          official={{
            available: true,
            aqi: null,
            category: null,
            station: 'BTM Station',
            distanceKm: null,
            observedAt: '2026-11-27 10:00',
            provider: 'data.gov.in',
            reason: null,
            pollutants: [{ id: 'PM25', label: 'PM2.5', value: 42, min: 20, max: 65, unit: 'µg/m³' }],
          }}
        />
        <OfficialCard
          official={{
            available: false,
            aqi: null,
            category: null,
            station: null,
            distanceKm: null,
            observedAt: null,
            provider: 'data.gov.in',
            reason: 'API key not configured',
            pollutants: [],
          }}
        />
      </div>,
    )
    expect(screen.getByText('BTM Station')).toBeInTheDocument()
    expect(screen.getAllByText(/Unavailable/i).length).toBeGreaterThan(0)
  })
})
