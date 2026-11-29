/** Shared fetch wrapper: bounded attempts, timeout, and caller cancellation. */
export class HttpError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number
  retries?: number
  signal?: AbortSignal
  headers?: Record<string, string>
  method?: 'GET' | 'POST'
  body?: unknown
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function decodeResponse(response: Response): Promise<unknown> {
  if (!response.ok) throw new HttpError(`Request failed with status ${response.status}`, response.status)
  const text = await response.text()
  if (!text) throw new Error('Provider returned an empty response')
  try {
    const payload: unknown = JSON.parse(text)
    return payload
  } catch {
    throw new Error('Provider returned invalid JSON')
  }
}

async function fetchAttempt(url: string, options: FetchJsonOptions): Promise<unknown> {
  options.signal?.throwIfAborted()
  const controller = new AbortController()
  const externalAbort = () => controller.abort(options.signal?.reason)
  options.signal?.addEventListener('abort', externalAbort, { once: true })
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 9_000)
  try {
    return await decodeResponse(await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    }))
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener('abort', externalAbort)
  }
}

function canRetry(error: unknown, options: FetchJsonOptions): boolean {
  if (options.signal?.aborted || options.method === 'POST') return false
  return !(error instanceof HttpError) || error.status >= 500
}

export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const retries = options.method === 'POST' ? 0 : Math.max(0, options.retries ?? 1)
  for (let attempt = 0; ; attempt += 1) {
    options.signal?.throwIfAborted()
    try {
      return await fetchAttempt(url, options)
    } catch (error) {
      if (attempt < retries && canRetry(error, options)) {
        await delay(300 * 2 ** attempt)
        continue
      }
      options.signal?.throwIfAborted()
      if (error instanceof Error && error.name === 'AbortError') throw new Error('Provider request timed out')
      if (error instanceof Error) throw error
      throw new Error('Provider request failed')
    }
  }
}
