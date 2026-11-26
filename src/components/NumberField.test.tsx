import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NumberField } from './NumberField'

describe('NumberField', () => {
  it('validates range and restores previous value on blur if blank', () => {
    const onChange = vi.fn()
    render(<NumberField id="adults" label="Adults" value={2} min={0} max={20} onChange={onChange} />)
    const input = screen.getByLabelText('Adults')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '25' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a value between 0 and 20.')
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '3' } })
    expect(onChange).toHaveBeenCalledWith(3)

    fireEvent.change(input, { target: { value: '' } })
    fireEvent.blur(input)
    expect(input).toHaveValue(2)
  })
})
