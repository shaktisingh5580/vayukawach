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
import { readJsonBody } from './_lib/requestBody.js'
import { checkRateLimit, clientKey } from './_lib/rateLimit.js'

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
  const limit = await checkRateLimit(`plan:${clientKey(req)}`, 10)
  if (!limit.allowed) {
    return Response.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } })
  }
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })
  }

  const bodyResult = await readJsonBody(req, 16_000)
  if (!bodyResult.ok) {
    return Response.json({ error: bodyResult.status === 413 ? 'Request too large' : 'Invalid JSON' }, { status: bodyResult.status })
  }
  const parsed = planRequestSchema.safeParse(bodyResult.value)
  if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400 })
  if (!process.env.GEMINI_API_KEY) return unavailable('Gemini is not configured; the deterministic plan remains active.')

  const body = parsed.data
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const result = await callGemini(() => ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: JSON.stringify(buildPromptData(body)),
      config: {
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

    const rejected = output.data.sections
      .map(section => ({
        title: section.title,
        codes: [
          ...inspectAiText(section.guidance, { aqi: body.location.aqi }),
          ...(isPlanSectionRelevant(section.title, section.guidance) ? [] : ['off_topic' as const]),
        ],
      }))
      .filter(entry => entry.codes.length > 0)
    if (rejected.length > 0) {
      console.warn('[api/plan] rejected AI brief:', JSON.stringify(rejected))
      return unavailable('Gemini brief failed VayuKawach safety or relevance checks.')
    }

    const response = planResponseSchema.safeParse({
      source: 'gemini',
      greeting: clampGreeting(output.data.greeting),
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
