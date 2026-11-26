import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KeyReadings } from './KeyReadings'

describe('KeyReadings', () => {
  it('renders a labelled list of reading chips', () => {
    render(
      <KeyReadings
        label="Key readings"
        items={[
          { label: 'Estimated AQI', value: 112 },
          { label: 'Category', value: 'Moderate' },
        ]}
      />,
    )
    expect(screen.getByRole('list', { name: 'Key readings' })).toBeInTheDocument()
    expect(screen.getByText('112')).toBeInTheDocument()
    expect(screen.getByText('Moderate')).toBeInTheDocument()
  })
})
