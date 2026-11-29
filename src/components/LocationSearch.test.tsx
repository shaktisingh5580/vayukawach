import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as geocodingService from '../services/geocodingService'
import { LocationSearch } from './LocationSearch'

describe('LocationSearch', () => {
  it('validates short queries, searches cities, and selects a result', async () => {
    const searchSpy = vi.spyOn(geocodingService, 'searchCities').mockResolvedValue([
      { name: 'Jaipur', admin1: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
    ])
    const onSelect = vi.fn()
    render(<LocationSearch onSelect={onSelect} />)

    const input = screen.getByLabelText(/Search for a city/i)
    fireEvent.change(input, { target: { value: 'a' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(screen.getByRole('status')).toHaveTextContent(/at least two characters/i)

    fireEvent.change(input, { target: { value: 'Jaipur' } })
    fireEvent.submit(screen.getByRole('search'))
    await waitFor(() => expect(screen.getByText('Jaipur')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Jaipur/i }))
    expect(onSelect).toHaveBeenCalledWith({
      city: 'Jaipur',
      latitude: 26.9124,
      longitude: 75.7873,
      label: 'search',
    })
    searchSpy.mockRestore()
  })

  it('handles empty search results, search errors, geolocation, and manual coordinates', async () => {
    const searchSpy = vi.spyOn(geocodingService, 'searchCities').mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'))
    const onSelect = vi.fn()
    render(<LocationSearch onSelect={onSelect} compact />)

    const input = screen.getByLabelText(/Search for a city/i)
    fireEvent.change(input, { target: { value: 'zzzzz' } })
    fireEvent.submit(screen.getByRole('search'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/No matching place/i))

    fireEvent.change(input, { target: { value: 'Delhi' } })
    fireEvent.submit(screen.getByRole('search'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/City search is unavailable/i))

    fireEvent.click(screen.getByRole('button', { name: /Use my current location/i }))
    expect(screen.getByRole('status')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Enter coordinates/i }))
    fireEvent.change(screen.getByLabelText(/Latitude/i), { target: { value: '120' } })
    fireEvent.change(screen.getByLabelText(/Longitude/i), { target: { value: '77' } })
    fireEvent.click(screen.getByRole('button', { name: /Use coordinates/i }))
    expect(screen.getByRole('status')).toHaveTextContent(/between -90 and 90/i)

    fireEvent.change(screen.getByLabelText(/Latitude/i), { target: { value: '28.61' } })
    fireEvent.change(screen.getByLabelText(/Longitude/i), { target: { value: '77.21' } })
    fireEvent.click(screen.getByRole('button', { name: /Use coordinates/i }))
    expect(onSelect).toHaveBeenCalledWith({ city: 'Custom coordinates', latitude: 28.61, longitude: 77.21, label: 'manual' })
    searchSpy.mockRestore()
  })
})
