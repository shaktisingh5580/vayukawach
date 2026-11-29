/**
 * GET /api/aqi serverless handler fetching official CPCB station observations.
 * Caches upstream data.gov.in responses and reports unavailable states honestly.
 */
import { z } from 'zod'
import { withVercelRuntime } from './_lib/adapter.js'
import {
  normalizeOfficialRecords,
  unavailableOfficial,
  type OfficialPollutant,
  type OfficialResult,
} from './_lib/officialNormalize.js'
import { checkRateLimit, clientKey } from './_lib/rateLimit.js'

export const config = { runtime: 'nodejs', maxDuration: 15 }
export type { OfficialPollutant }

const providerSchema = z.object({
  records: z.array(z.record(z.string(), z.unknown())).optional(),
})

const citySchema = z.string().trim().min(1).max(80)
  .regex(/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,'()-]*$/u)

interface CacheEntry {
  expiresAt: number
  value: OfficialResult
}

const cache = new Map<string, CacheEntry>()
const AVAILABLE_TTL_MS = 10 * 60 * 1000
const UNAVAILABLE_TTL_MS = 3 * 60 * 1000

/** Test-only: drop cached provider responses so cases stay independent. */
export function clearOfficialCache(): void {
  cache.clear()
}

async function queryResource(
  city: string,
  resourceId: string,
  apiKey: string,
  signal: AbortSignal,
): Promise<{ records: Record<string, unknown>[] } | { failure: string }> {
  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: '100',
    'filters[city]': city,
  })
  const response = await fetch(
    `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`,
    { headers: { Accept: 'application/json' }, signal },
  )
  if (response.status === 429) {
    return { failure: 'The official provider is rate-limiting this API key. Try again in a minute.' }
  }
  if (!response.ok) return { failure: 'The official provider returned an error.' }
  const raw: unknown = await response.json()
  const parsed = providerSchema.safeParse(raw)
  if (!parsed.success || !parsed.data.records) {
    return { failure: 'The official provider returned an unexpected response shape.' }
  }
  return { records: parsed.data.records }
}

async function fetchOfficial(city: string, resourceId: string, apiKey: string): Promise<OfficialResult> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  try {
    const primary = await queryResource(city, resourceId, apiKey, controller.signal)
    if ('failure' in primary) return unavailableOfficial(primary.failure)
    if (primary.records.length > 0) return normalizeOfficialRecords(primary.records, city)

    const words = city.split(/\s+/).filter(Boolean)
    const simpler = words.length > 1 ? words[words.length - 1] : null
    if (simpler && simpler.toLowerCase() !== city.toLowerCase()) {
      const secondary = await queryResource(simpler, resourceId, apiKey, controller.signal)
      if ('failure' in secondary) return unavailableOfficial(secondary.failure)
      if (secondary.records.length > 0) return normalizeOfficialRecords(secondary.records, city)
    }

    return normalizeOfficialRecords([], city)
  } catch (error) {
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? `${error.cause.message}${(error.cause as { code?: string }).code ? ` [${(error.cause as { code?: string }).code}]` : ''}`
        : ''
    console.error('official provider request failed:', error instanceof Error ? error.message : error, cause)
    return unavailableOfficial('The official provider is temporarily unavailable.')
  } finally {
    clearTimeout(timeout)
  }
}

async function handler(req: Request): Promise<Response> {
  const limit = await checkRateLimit(`aqi:${clientKey(req)}`, 60)
  if (!limit.allowed) {
    return Response.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'GET' } })
  }

  const parsedCity = citySchema.safeParse(new URL(req.url).searchParams.get('city') ?? '')
  if (!parsedCity.success) {
    return Response.json(unavailableOfficial('A valid city name is required.'), { status: 400 })
  }
  const city = parsedCity.data

  const cached = cache.get(city)
  if (cached && cached.expiresAt > Date.now()) {
    return Response.json(cached.value, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=300' },
    })
  }

  const apiKey = process.env.DATA_GOV_IN_API_KEY
  const resourceId = process.env.DATA_GOV_IN_RESOURCE_ID
  const result =
    !apiKey || !resourceId
      ? unavailableOfficial('Official CPCB provider is not configured on this deployment.')
      : await fetchOfficial(city, resourceId, apiKey)

  cache.set(city, {
    expiresAt: Date.now() + (result.available ? AVAILABLE_TTL_MS : UNAVAILABLE_TTL_MS),
    value: result,
  })

  return Response.json(result, {
    headers: { 'Cache-Control': result.available ? 'public, s-maxage=600, stale-while-revalidate=300' : 'no-store' },
  })
}

export default withVercelRuntime(handler)
