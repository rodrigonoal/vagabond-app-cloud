import type { ApiErrorCode, ApiErrorResponse } from '@vagabond/contracts/api'

const statuses = {
  BAD_REQUEST: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405, CONFLICT: 409, TOO_LARGE: 413, UNSUPPORTED_MEDIA_TYPE: 415, INVALID_DATA: 422,
  RATE_LIMITED: 429, UNAVAILABLE: 503, INTERNAL: 500,
} satisfies Record<ApiErrorCode, number>

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly details?: unknown

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message)
    this.code = code
    this.details = details
  }
}

function jsonHeaders(init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'private, no-store')
  return headers
}

export function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, { ...init, headers: jsonHeaders(init) })
}

export function serializedJson(body: string) {
  const headers = jsonHeaders()
  headers.set('Content-Type', 'application/json')
  return new Response(body, { headers })
}

export function errorResponse(error: unknown) {
  if (!(error instanceof ApiError)) {
    console.error('Vagabond API request failed', error instanceof Error ? error.name : 'UnknownError')
    error = new ApiError('INTERNAL', 'An unexpected error occurred.')
  }
  const { code, message, details } = error as ApiError
  return json({ error: { code, message, details } } satisfies ApiErrorResponse, {
    status: statuses[code],
  })
}

export function methodNotAllowed(allowed: readonly string[]) {
  return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed.' } } satisfies ApiErrorResponse, {
    status: 405, headers: { Allow: allowed.join(', ') },
  })
}

export const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseJson(body: string): unknown {
  try {
    const decoded: unknown = JSON.parse(body)
    const verify = (value: unknown, depth: number) => {
      if (depth > 32) throw new ApiError('INVALID_DATA', 'The JSON structure is too deeply nested.')
      if (Array.isArray(value)) {
        for (const item of value) verify(item, depth + 1)
      } else if (object(value)) {
        for (const [key, item] of Object.entries(value)) {
          if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
            throw new ApiError('INVALID_DATA', 'Invalid property name.')
          }
          verify(item, depth + 1)
        }
      }
    }
    verify(decoded, 0)
    return decoded
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('BAD_REQUEST', 'Invalid JSON body.')
  }
}

export async function readJson(request: Request, maxBytes = 1024 * 1024): Promise<unknown> {
  const type = request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase()
  if (type !== 'application/json') throw new ApiError('UNSUPPORTED_MEDIA_TYPE', 'Use application/json.')
  if (Number(request.headers.get('Content-Length')) > maxBytes) throw new ApiError('TOO_LARGE', 'Request body is too large.')
  if (!request.body) throw new ApiError('BAD_REQUEST', 'Provide a JSON request body.')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let body = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined)
        throw new ApiError('TOO_LARGE', 'Request body is too large.')
      }
      body += decoder.decode(value, { stream: true })
    }
    return parseJson(body + decoder.decode())
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('BAD_REQUEST', 'Invalid JSON body.')
  } finally {
    reader.releaseLock()
  }
}

export function exactObject(value: unknown, fields: readonly string[]) {
  if (!object(value) || Object.keys(value).some((key) => !fields.includes(key))) {
    throw new ApiError('INVALID_DATA', 'The request contains unsupported fields.')
  }
  return value
}

export function integer(value: unknown, min: number, max: number, name: string) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new ApiError('INVALID_DATA', `${name} must be an integer from ${min} to ${max}.`)
  }
  return value
}

export function queryInt(value: string | null, fallback: number, min: number, max: number, name: string) {
  if (value === null) return fallback
  if (!/^\d{1,8}$/.test(value)) throw new ApiError('BAD_REQUEST', `Invalid ${name}.`)
  return integer(Number(value), min, max, name)
}

export function uuid(value: unknown, name = 'id'): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new ApiError('INVALID_DATA', `Invalid ${name}.`)
  }
  return value.toLowerCase()
}
