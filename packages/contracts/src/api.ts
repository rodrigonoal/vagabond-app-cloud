export const apiPrefix = '/api/v1'

export type ApiErrorCode = 'BAD_REQUEST' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED' | 'CONFLICT' | 'TOO_LARGE' | 'UNSUPPORTED_MEDIA_TYPE' | 'INVALID_DATA'
  | 'RATE_LIMITED' | 'UNAVAILABLE' | 'INTERNAL'
export type ApiErrorResponse = { error: { code: ApiErrorCode; message: string; details?: unknown } }
export type Page<T> = { items: T[]; total: number; offset: number; limit: number }
export type Language = 'pt' | 'en'
export type AccountIdentity = { id: string; username: string }
