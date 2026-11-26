import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageHeading } from './PageHeading'

describe('PageHeading', () => {
  it('renders eyebrow, title, description, and optional action', () => {
    render(
      <PageHeading
        eyebrow="TODAY"
        title="Good evening"
        description="Summary description"
        action={<button type="button">Action</button>}
      />,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Good evening' })).toBeInTheDocument()
    expect(screen.getByText('Summary description')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument()
  })
})
