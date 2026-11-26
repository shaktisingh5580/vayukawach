import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { RecommendationCard } from './RecommendationCard'

describe('RecommendationCard', () => {
  it('renders recommendation details and toggles completion', () => {
    const onToggle = vi.fn()
    render(
      <MemoryRouter>
        <RecommendationCard
          checked={false}
          onToggle={onToggle}
          item={{
            id: 'morning-windows',
            title: 'Protect the morning indoor environment',
            category: 'morning',
            action: 'Keep windows closed.',
            suggestedTime: 'Until 14:00',
            explanation: 'Outdoor particles are elevated.',
            environmentalContext: 'AQI 200',
            beneficiaries: ['Everyone'],
            cost: 'Free',
            effort: 'Low',
            benefitType: 'Lower exposure',
            evidenceLevel: 'Established',
            limitations: 'Model estimate only.',
            sources: ['OPEN_METEO_MODEL'],
          }}
        />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Mark complete/i }))
    expect(onToggle).toHaveBeenCalledWith('morning-windows')
    expect(screen.getByRole('link', { name: /Check the hourly forecast/i })).toBeInTheDocument()
  })
})
