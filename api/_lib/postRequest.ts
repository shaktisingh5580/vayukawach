/**
 * Shared POST request pipeline for serverless AI routes (/api/chat and /api/plan).
 * Enforces rate limiting, HTTP POST method, size-bounded JSON parsing, and Zod validation.
 */
import type { z } from 'zod'
import { readJsonBody } from './requestBody.js'
import { checkRateLimit, clientKey } from './rateLimit.js'

export interface PostRequestOptions<T> {
  rateLimitPrefix: string
  rateLimitMax: number
  maxBytes: number
  schema: z.ZodType<T>
}

export type PostRequestResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: Response }

export async function parsePostRequest<T>(
  req: Request,
  options: PostRequestOptions<T>,
): Promise<PostRequestResult<T>> {
  const limit = await checkRateLimit(`${options.rateLimitPrefix}:${clientKey(req)}`, options.rateLimitMax)
  if (!limit.allowed) {
    return {
      ok: false,
      response: Response.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
      ),
    }
  }
  if (req.method !== 'POST') {
    return {
      ok: false,
      response: Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } }),
    }
  }

  const bodyResult = await readJsonBody(req, options.maxBytes)
  if (!bodyResult.ok) {
    return {
      ok: false,
      response: Response.json(
        { error: bodyResult.status === 413 ? 'Request too large' : 'Invalid JSON' },
        { status: bodyResult.status },
      ),
    }
  }

  const parsed = options.schema.safeParse(bodyResult.value)
  if (!parsed.success) {
    return { ok: false, response: Response.json({ error: 'Invalid request' }, { status: 400 }) }
  }

  return { ok: true, data: parsed.data }
}
