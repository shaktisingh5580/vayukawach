import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AiBriefPanel } from './AiBriefPanel'
import { DEFAULT_PROFILE } from '../../constants/aqi'
import type { PlanRequest } from '../../services/planService'

const request: PlanRequest = {
  context: { city: 'Surat', aqi: 80, category: 'Satisfactory', pm25: 50, bestWindow: null, worstWindow: null, profile: DEFAULT_PROFILE },
  profile: DEFAULT_PROFILE,
  planner: { recommendations: [], bestWindow: null, worstWindow: null, generatedAt: '2026-11-29T12:00:00Z', contextSummary: 'Fixture' },
}
const success = { source: 'gemini', greeting: 'A validated brief', sections: [{ title: 'Commute', guidance: 'Use public transport when practical.' }], sources: [], reason: null }

describe('optional AI planner brief', () => {
  it('renders validated content and re-enables generation', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(success))))
    render(<AiBriefPanel request={request} />)
    fireEvent.click(screen.getByRole('button', { name: 'Generate brief' }))
    expect(await screen.findByText('Use public transport when practical.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate brief' })).toBeEnabled()
  })
  it('aborts a prior-city request and never displays the stale response', async () => {
    let resolveOld: (response: Response) => void = () => {}
    let oldSignal: AbortSignal | null = null
    const fetchMock = vi.fn()
      .mockImplementationOnce((_url: string, init: RequestInit) => {
        oldSignal = init.signal!
        return new Promise<Response>(resolve => { resolveOld = resolve })
      })
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...success, greeting: 'New city brief' })))
    vi.stubGlobal('fetch', fetchMock)
    const { rerender } = render(<AiBriefPanel key="Surat" request={request} />)
    fireEvent.click(screen.getByRole('button', { name: 'Generate brief' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    rerender(<AiBriefPanel key="Mumbai" request={{ ...request, context: { ...request.context, city: 'Mumbai' } }} />)
    expect(oldSignal!.aborted).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Generate brief' }))
    expect(await screen.findByText('New city brief')).toBeInTheDocument()
    await act(async () => { resolveOld(new Response(JSON.stringify(success))) })
    expect(screen.queryByText('A validated brief')).not.toBeInTheDocument()
  })
})
