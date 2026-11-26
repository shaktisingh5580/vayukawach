import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SourceLinks } from './SourceLinks'

describe('SourceLinks', () => {
  it('renders registry source links and returns null for empty lists', () => {
    const { container } = render(<SourceLinks sources={[]} />)
    expect(container.firstChild).toBeNull()

    render(<SourceLinks sources={['OPEN_METEO_MODEL', 'CPCB_AQI_METHODOLOGY']} prefix="Sources: " />)
    expect(screen.getByRole('link', { name: 'Open-Meteo CAMS model' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'CPCB National AQI methodology' })).toBeInTheDocument()
  })
})
