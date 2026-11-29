/* @vitest-environment node */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { parsePostRequest } from './postRequest.js'

const testSchema = z.object({ message: z.string().min(1) }).strict()

describe('parsePostRequest', () => {
  it('rejects non-POST requests with 405', async () => {
    const req = new Request('https://example.test/api/test', {
      method: 'GET',
      headers: { 'x-forwarded-for': '203.0.113.10' },
    })
    const result = await parsePostRequest(req, {
      rateLimitPrefix: 'test-get',
      rateLimitMax: 10,
      maxBytes: 1024,
      schema: testSchema,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.response.status).toBe(405)
  })

  it('rejects invalid schema payloads with 400', async () => {
    const req = new Request('https://example.test/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      body: JSON.stringify({ message: '' }),
    })
    const result = await parsePostRequest(req, {
      rateLimitPrefix: 'test-invalid',
      rateLimitMax: 10,
      maxBytes: 1024,
      schema: testSchema,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.response.status).toBe(400)
  })

  it('returns parsed data for valid POST payloads', async () => {
    const req = new Request('https://example.test/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.12' },
      body: JSON.stringify({ message: 'hello' }),
    })
    const result = await parsePostRequest(req, {
      rateLimitPrefix: 'test-valid',
      rateLimitMax: 10,
      maxBytes: 1024,
      schema: testSchema,
    })
    expect(result).toEqual({ ok: true, data: { message: 'hello' } })
  })
})
