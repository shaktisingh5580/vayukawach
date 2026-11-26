import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE } from '../../constants/aqi'
import { estimateCadr } from '../../utils/impact'
import { IndoorPanel } from './IndoorPanel'

describe('IndoorPanel', () => {
  it('renders CADR sizing summary and link to indoor air page', () => {
    render(
      <MemoryRouter>
        <IndoorPanel profile={DEFAULT_PROFILE} cadr={estimateCadr({ areaSqFt: 150 })} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Compare interventions' })).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/indoor')
  })
})
