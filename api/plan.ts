/**
 * POST /api/plan serverless handler generating optional Gemini daily plan briefs.
 * Screens outputs via aiOutput safety rules and keeps deterministic plans primary.
 */
import { GoogleGenAI } from '@google/genai'
import { inspectAiText, isPlanSectionRelevant, planSourceIds } from './_lib/aiOutput.js'
import { withVercelRuntime } from './_lib/adapter.js'
import { callGemini } from './_lib/gemini.js'
import {
  briefSchema,
  clampGreeting,
  extractJsonObject,
  geminiBriefSchema,
  PLAN_SYSTEM_INSTRUCTION,
  planRequestSchema,
  planResponseSchema,
  type PlanBody,
} from './_lib/planSchema.js'
import { parsePostRequest } from './_lib/postRequest.js'

export const config = { runtime: 'nodejs', maxDuration: 25 }

function unavailable(reason: string): Response {
  return Response.json(
    { source: 'unavailable', greeting: null, sections: [], sources: [], reason },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

function buildPromptData(body: PlanBody) {
  return {
    location: body.location,
    cleanerForecastWindow: body.windows.best,
    higherPollutionForecastWindow: body.windows.worst,
    household: body.profile,
  }
}

async function handler(req: Request): Promise<Response> {
  const parsed = await parsePostRequest(req, {
    rateLimitPrefix: 'plan',
    rateLimitMax: 10,
    maxBytes: 16_000,
    schema: planRequestSchema,
  })
  if (!parsed.ok) return parsed.response
  if (!process.env.GEMINI_API_KEY) return unavailable('Gemini is not configured; the deterministic plan remains active.')

  const body = parsed.data
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const result = await callGemini(signal => ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: JSON.stringify(buildPromptData(body)),
      config: {
        abortSignal: signal,
        systemInstruction: PLAN_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: geminiBriefSchema,
        maxOutputTokens: 900,
        temperature: 0.2,
      },
    }))

    const text = result.text?.trim()
    const candidate = text ? extractJsonObject(text) : null
    const output = candidate ? briefSchema.safeParse(candidate) : null
    if (!output || !output.success) {
      return unavailable(text ? 'Gemini returned an invalid brief.' : 'Gemini returned an empty brief.')
    }

    const safetyContext = { aqi: body.location.aqi, forecastPeakAqi: body.windows.best?.peakAqi ?? null }
    const greeting = clampGreeting(output.data.greeting)
    const greetingRejected = greeting ? inspectAiText(greeting, safetyContext) : []
    const rejected = output.data.sections
      .map(section => ({
        title: section.title,
        codes: [
          ...inspectAiText(section.guidance, safetyContext),
          ...(isPlanSectionRelevant(section.title, section.guidance) ? [] : ['off_topic' as const]),
        ],
      }))
      .filter(entry => entry.codes.length > 0)
    if (greetingRejected.length > 0 || rejected.length > 0) {
      console.warn('[api/plan] rejected AI brief:', JSON.stringify({ greetingRejected, rejected }))
      return unavailable('Gemini brief failed VayuKawach safety or relevance checks.')
    }

    const response = planResponseSchema.safeParse({
      source: 'gemini',
      greeting,
      sections: output.data.sections,
      sources: planSourceIds(body),
      reason: null,
    })
    if (!response.success) return unavailable('Gemini returned an invalid brief.')
    return Response.json(response.data, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return unavailable('Gemini is temporarily unavailable; the deterministic plan remains active.')
  }
}

export default withVercelRuntime(handler)
