/**
 * Client adapter for POST /api/chat with automatic deterministic fallback.
 * Sends bounded context snapshots and handles network or timeout failures cleanly.
 */
import { chatResponseSchema } from '../contracts/ai'
import { fetchJson } from './http'
import type { ChatAnswer } from '../types'
import { fallbackChatAnswer, type ChatContext } from './chatFallback'

export type { ChatContext } from './chatFallback'
export { fallbackChatAnswer } from './chatFallback'

export interface ChatRequest {
  message: string
  context: ChatContext
}

export async function askVayu(request: ChatRequest): Promise<ChatAnswer> {
  try {
    const raw = await fetchJson('/api/chat', {
      method: 'POST',
      timeoutMs: 30_000,
      body: {
        message: request.message.slice(0, 800),
        location: {
          city: request.context.city,
          aqi: request.context.aqi,
          pm25: request.context.pm25,
        },
        preferences: {
          commute: request.context.profile.commute,
          vulnerable:
            request.context.profile.respiratorySensitivity ||
            request.context.profile.cardiovascularSensitivity ||
            request.context.profile.children > 0 ||
            request.context.profile.elderly > 0,
          budget: request.context.profile.budget,
          roomAreaSqFt: request.context.profile.roomAreaSqFt,
          children: request.context.profile.children,
          elderly: request.context.profile.elderly,
        },
        forecast: {
          category: request.context.category,
          bestWindow: request.context.bestWindow,
          bestWindowPeakAqi: request.context.bestWindowPeakAqi ?? null,
          worstWindow: request.context.worstWindow,
        },
      },
    })

    const parsed = chatResponseSchema.safeParse(raw)
    if (!parsed.success) throw new Error('Assistant returned an unexpected response')
    if (parsed.data.source === 'fallback') {
      return fallbackChatAnswer(request.message, request.context)
    }
    return { answer: parsed.data.answer, sources: parsed.data.sources, source: 'gemini' }
  } catch {
    return fallbackChatAnswer(request.message, request.context)
  }
}
