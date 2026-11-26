import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AlternativeCard } from './AlternativeCard'

describe('AlternativeCard', () => {
  it('renders alternative title, domain, and qualitative benefit', () => {
    render(
      <AlternativeCard
        item={{
          id: 'alt-1',
          domain: 'household',
          title: 'Damp mopping',
          currentBehaviour: 'Dry sweeping',
          alternative: 'Use damp cloth',
          cost: 'Free',
          practicality: 'High',
          environmentalBenefit: 'Reduces resuspended dust.',
          estimatedAvoidedEmissions: 'Qualitative only — no kg figure claimed',
          evidenceLevel: 'Established',
          methodology: 'WHO indoor guidance',
          limitations: 'Does not remove gases.',
          sources: ['WHO global air quality guidelines (2021)'],
        }}
      />,
    )
    expect(screen.getByText('Damp mopping')).toBeInTheDocument()
    expect(screen.getByText('Reduces resuspended dust.')).toBeInTheDocument()
  })
})
