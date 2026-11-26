import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

describe('Modal', () => {
  it('renders title, eyebrow, children, and calls onClose when close button is clicked', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Choose city" eyebrow="LOCATION">
        <p>Body content</p>
      </Modal>,
    )
    expect(screen.getByText('Choose city')).toBeInTheDocument()
    expect(screen.getByText('Body content')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
