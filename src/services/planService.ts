/**
 * Client adapter for POST /api/plan optional Gemini daily brief generation.
 * Returns structured sections or a clean unavailable state without blocking the plan.
 */
import { planResponseSchema } from '../contracts/ai'
import { fetchJson } from './http'
import type { AiBrief, PlannerResult, Profile } from '../types'
import type { ChatContext } from './chatService'

export interface PlanRequest {
  context: ChatContext
  profile: Profile
  planner: PlannerResult
}

export async function requestAiBrief(request: PlanRequest, signal?: AbortSignal): Promise<AiBrief> {
  const unavailable = (reason: string): AiBrief => ({
    source: 'unavailable',
    greeting: null,
    sections: [],
    sources: [],
    reason,
  })

  try {
    const raw = await fetchJson('/api/plan', {
      method: 'POST',
      timeoutMs: 30_000,
      signal,
      body: {
        location: {
          city: request.context.city,
          aqi: request.context.aqi,
          category: request.context.category,
          pm25: request.context.pm25,
        },
        windows: {
          best: request.planner.bestWindow,
          worst: request.planner.worstWindow,
        },
        profile: {
          adults: request.profile.adults,
          children: request.profile.children,
          elderly: request.profile.elderly,
          outdoorWorker: request.profile.outdoorWorker,
          vulnerable: request.profile.respiratorySensitivity || request.profile.cardiovascularSensitivity,
          commute: request.profile.commute,
          budget: request.profile.budget,
          hasPurifier: request.profile.hasPurifier,
          roomAreaSqFt: request.profile.roomAreaSqFt,
        },
      },
    })

    const parsed = planResponseSchema.safeParse(raw)
    if (!parsed.success) throw new Error('Plan service returned an unexpected response')
    const data = parsed.data
    if (data.source === 'unavailable' || data.sections.length === 0) {
      return unavailable(data.reason ?? 'AI brief is unavailable.')
    }
    return {
      source: 'gemini',
      greeting: data.greeting ?? null,
      sections: data.sections.map(section => ({ title: section.title, guidance: section.guidance })),
      sources: data.sources,
      reason: null,
    }
  } catch {
    return unavailable('AI brief is unavailable, so the deterministic plan remains active.')
  }
}
