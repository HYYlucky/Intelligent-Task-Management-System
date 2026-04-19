type ApiErrorPayload = {
  error?: {
    message?: string
    code?: string
    details?: unknown
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000'

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase()
  const hasBody = init?.body != null && method !== 'GET' && method !== 'HEAD'
  const controller = new AbortController()
  const timeoutMs = 10_000
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs)

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    signal: controller.signal,
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  })
    .catch((err: unknown) => {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('Request timed out')
      }
      throw err
    })
    .finally(() => window.clearTimeout(timeout))

  const text = await res.text()
  const json = text ? (JSON.parse(text) as unknown) : null

  if (!res.ok) {
    const payload = (json ?? {}) as ApiErrorPayload
    const message = payload?.error?.message ?? `Request failed (${res.status})`
    throw new Error(message)
  }

  return json as T
}
