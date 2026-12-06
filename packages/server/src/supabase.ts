import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ApiError } from './http'

export type SupabaseEnvironment = {
  SUPABASE_URL?: string
  SUPABASE_PUBLISHABLE_KEY?: string
  SUPABASE_SECRET_KEY?: string
  AUTH_OAUTH_PROVIDER?: string
  CAMPAIGN_IMAGE_GLOBAL_BYTES?: string
  CAMPAIGN_IMAGE_USER_BYTES?: string
  CAMPAIGN_IMAGE_CAMPAIGN_BYTES?: string
}

export function vercelEnvironment(environment: NodeJS.ProcessEnv): SupabaseEnvironment {
  if (environment.VERCEL_ENV === 'production') return environment

  const { SUPABASE_PREVIEW_URL, SUPABASE_PREVIEW_PUBLISHABLE_KEY, SUPABASE_PREVIEW_SECRET_KEY } = environment
  const projectHost = (url?: string) => url && URL.canParse(url) ? new URL(url).hostname : undefined
  const previewHost = projectHost(SUPABASE_PREVIEW_URL)
  const enabled = environment.VERCEL_ENV === 'preview' && previewHost && previewHost !== projectHost(environment.SUPABASE_URL)
    && SUPABASE_PREVIEW_PUBLISHABLE_KEY && SUPABASE_PREVIEW_SECRET_KEY
  return {
    ...environment,
    SUPABASE_URL: enabled ? SUPABASE_PREVIEW_URL : undefined,
    SUPABASE_PUBLISHABLE_KEY: enabled ? SUPABASE_PREVIEW_PUBLISHABLE_KEY : undefined,
    SUPABASE_SECRET_KEY: enabled ? SUPABASE_PREVIEW_SECRET_KEY : undefined,
  }
}

export function publicAuthConfig(environment: SupabaseEnvironment) {
  const { SUPABASE_URL: apiUrl, SUPABASE_PUBLISHABLE_KEY: publishableKey } = environment
  if (!apiUrl || !publishableKey) return { enabled: false } as const
  const allowedProvider = environment.AUTH_OAUTH_PROVIDER ?? 'github'
  if (allowedProvider !== 'github' && allowedProvider !== 'google') throw new ApiError('UNAVAILABLE', 'Authentication is misconfigured.')
  // Accept both new publishable keys and the legacy anon JWT (strictly the anon role).
  let anonymous = publishableKey.startsWith('sb_publishable_')
  if (!anonymous) {
    try {
      const payload = JSON.parse(Buffer.from(publishableKey.split('.')[1], 'base64url').toString('utf8')) as { role?: string }
      anonymous = payload.role === 'anon'
    } catch { anonymous = false }
  }
  if (!anonymous) throw new ApiError('UNAVAILABLE', 'Authentication is misconfigured.')
  return { enabled: true, url: apiUrl, publishableKey, provider: allowedProvider } as const
}

const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }

export type Principal = { id: string; email?: string; scoped: SupabaseClient }

export async function authenticate(request: Request, environment: SupabaseEnvironment): Promise<Principal> {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9._-]{20,8192})$/i)?.[1]
  if (!token) throw new ApiError('UNAUTHENTICATED', 'Sign in to continue.')
  const config = publicAuthConfig(environment)
  if (!config.enabled) throw new ApiError('UNAVAILABLE', 'Cloud access is unavailable.')
  const scoped = createClient(config.url, config.publishableKey, {
    auth: noSession, global: { headers: { Authorization: 'Bearer ' + token } },
  })
  const { data: { user }, error } = await scoped.auth.getUser(token)
  if (error?.status === 429) throw new ApiError('RATE_LIMITED', 'Please try again in a moment.')
  if (error && (!error.status || error.status >= 500)) throw new ApiError('UNAVAILABLE', 'The identity service is temporarily unavailable.')
  if (!user || error) throw new ApiError('UNAUTHENTICATED', 'Sign in again to continue.')
  return { id: user.id, email: user.email, scoped }
}

export function mutationClient(environment: SupabaseEnvironment) {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret } = environment
  if (!url || !secret) throw new ApiError('UNAVAILABLE', 'Cloud saves are unavailable.')
  return createClient(url, secret, { auth: noSession })
}
