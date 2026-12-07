import { apiPrefix } from '@vagabond/contracts/api'
import type { ApiErrorResponse } from '@vagabond/contracts/api'
import { campaignImageQuotaReason } from '@vagabond/contracts/assets'

export class CloudError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, error?: ApiErrorResponse['error']) {
    super(error?.message ?? 'Cloud storage is temporarily unavailable.')
    this.status = status
    this.code = error?.code ?? 'UNAVAILABLE'
    this.details = error?.details
  }
}

export function isCampaignImageQuota(error: unknown) {
  return error instanceof CloudError && error.status === 409
    && typeof error.details === 'object' && error.details !== null
    && 'reason' in error.details && error.details.reason === campaignImageQuotaReason
}

export const cloudSessionCheck = 'vagabond:check-cloud-session'

export async function cloud<T>(path: string, options: { account?: string; signal?: AbortSignal; method?: string; data?: unknown; key?: string } = {}) {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.account) headers.set('X-Vagabond-Account', options.account)
  if (options.key) headers.set('Idempotency-Key', options.key)
  if (options.data !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(apiPrefix + path, {
    method: options.method, signal: options.signal, headers, cache: 'no-store', credentials: 'same-origin',
    body: options.data === undefined ? undefined : JSON.stringify(options.data),
  })
  const data = await response.json().catch(() => undefined)
  if (response.status === 401 && options.account && typeof window !== 'undefined') window.dispatchEvent(new Event(cloudSessionCheck))
  if (!response.ok || data === undefined) throw new CloudError(response.status, data?.error)
  return data as T
}
