import { createClient } from '@supabase/supabase-js'
import type { QueryResultRow } from 'pg'
import { ApiError } from './http'
import { hasSessionCookie, identityAccount, identityServices, identitySettings, requireSameOrigin } from './identity'
import type { IdentityEnvironment } from './identity'
import { databaseLocation } from './postgres'

export type SupabaseEnvironment = IdentityEnvironment & {
  VERCEL_ENV?: string
  SUPABASE_URL?: string
  SUPABASE_SECRET_KEY?: string
  CAMPAIGN_IMAGE_GLOBAL_BYTES?: string
  CAMPAIGN_IMAGE_USER_BYTES?: string
  CAMPAIGN_IMAGE_CAMPAIGN_BYTES?: string
}

const productionOrigins = new Set([
  'https://vagabond-app-cloud.vercel.app',
  'https://vagabond-app-vercel-deploy.vercel.app',
])

export function cloudEnvironmentForRequest(request: Request, environment: SupabaseEnvironment): SupabaseEnvironment {
  if (environment.VERCEL !== '1' || environment.VERCEL_ENV !== 'production'
    || !productionOrigins.has(environment.BETTER_AUTH_URL ?? '')) return environment
  const origin = new URL(request.url).origin
  return productionOrigins.has(origin) ? { ...environment, BETTER_AUTH_URL: origin } : environment
}

const storageHost = (url?: string) => url && URL.canParse(url) ? new URL(url).hostname : undefined
const storageProject = (host?: string) => host?.match(/^([a-z0-9-]+)\.supabase\.co$/)?.[1]

const disabledCloud = {
  DATABASE_URL: undefined,
  BETTER_AUTH_URL: undefined,
  BETTER_AUTH_SECRET: undefined,
  SUPABASE_URL: undefined,
  SUPABASE_SECRET_KEY: undefined,
}

export function coherentCloudEnvironment(environment: SupabaseEnvironment): SupabaseEnvironment {
  const database = databaseLocation(environment.DATABASE_URL)
  const storage = storageProject(storageHost(environment.SUPABASE_URL))
  if ((!database && environment.DATABASE_URL) || (database?.project && storage && database.project !== storage)) {
    return { ...environment, ...disabledCloud }
  }
  return environment
}

export function vercelEnvironment(environment: NodeJS.ProcessEnv): SupabaseEnvironment {
  if (environment.VERCEL_ENV === 'production') return coherentCloudEnvironment(environment)

  const productionDatabase = databaseLocation(environment.DATABASE_URL)
  const productionStorage = storageHost(environment.SUPABASE_URL)
  const productionProjects = new Set([
    productionDatabase?.project,
    storageProject(productionStorage),
    environment.SUPABASE_PRODUCTION_PROJECT_REF?.trim().toLowerCase(),
  ].filter(Boolean))
  const previewDatabase = databaseLocation(environment.DATABASE_PREVIEW_URL)
  const previewStorage = storageHost(environment.SUPABASE_PREVIEW_URL)
  const previewOrigin = environment.BETTER_AUTH_PREVIEW_URL ?? (environment.VERCEL_URL && 'https://' + environment.VERCEL_URL)
  const enabled = environment.VERCEL_ENV === 'preview' && previewDatabase && previewStorage && previewOrigin
    && previewDatabase.identifier !== productionDatabase?.identifier && previewStorage !== productionStorage
    && !productionProjects.has(previewDatabase.project) && !productionProjects.has(storageProject(previewStorage))
    && environment.BETTER_AUTH_PREVIEW_SECRET && environment.BETTER_AUTH_PREVIEW_SECRET !== environment.BETTER_AUTH_SECRET
    && environment.SUPABASE_PREVIEW_SECRET_KEY && environment.SUPABASE_PREVIEW_SECRET_KEY !== environment.SUPABASE_SECRET_KEY
  if (!enabled) return { ...environment, ...disabledCloud }
  return coherentCloudEnvironment({
    ...environment,
    DATABASE_URL: environment.DATABASE_PREVIEW_URL,
    BETTER_AUTH_URL: previewOrigin,
    BETTER_AUTH_SECRET: environment.BETTER_AUTH_PREVIEW_SECRET,
    SUPABASE_URL: environment.SUPABASE_PREVIEW_URL,
    SUPABASE_SECRET_KEY: environment.SUPABASE_PREVIEW_SECRET_KEY,
  })
}

export function publicAuthConfig(environment: SupabaseEnvironment) {
  return { enabled: !!identitySettings(environment) && !!environment.SUPABASE_URL && !!environment.SUPABASE_SECRET_KEY }
}

const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }

export type Principal = {
  id: string
  username: string
  read: <Row extends QueryResultRow>(sql: string, values: readonly unknown[]) => Promise<Row[]>
}

export async function authenticate(request: Request, environment: SupabaseEnvironment): Promise<Principal> {
  if (!hasSessionCookie(request)) throw new ApiError('UNAUTHENTICATED', 'Sign in to continue.')
  const service = identityServices(environment)
  if (!service) throw new ApiError('UNAVAILABLE', 'Cloud access is unavailable.')
  if (request.method !== 'GET' && request.method !== 'HEAD') requireSameOrigin(request, service.settings.origin)
  const account = await identityAccount(request, service.auth).catch(() => {
    throw new ApiError('UNAVAILABLE', 'The identity service is temporarily unavailable.')
  })
  if (!account) throw new ApiError('UNAUTHENTICATED', 'Sign in again to continue.')
  const expected = request.headers.get('X-Vagabond-Account')
  if (expected !== null && expected !== account.id) throw new ApiError('UNAUTHENTICATED', 'The signed-in account changed.')
  return {
    ...account,
    async read<Row extends QueryResultRow>(sql: string, values: readonly unknown[]) {
      const connection = await service.pool.connect().catch(() => {
        throw new ApiError('UNAVAILABLE', 'Cloud storage is temporarily unavailable.')
      })
      let broken = false
      try {
        await connection.query('begin read only')
        await connection.query('set local role vagabond_reader')
        await connection.query("select set_config('vagabond.account_id', $1, true)", [account.id])
        const { rows } = await connection.query<Row>(sql, [...values])
        await connection.query('commit')
        return rows
      } catch {
        try { await connection.query('rollback') } catch { broken = true }
        throw new ApiError('UNAVAILABLE', 'Cloud storage is temporarily unavailable.')
      } finally { connection.release(broken) }
    },
  }
}

export function mutationClient(environment: SupabaseEnvironment) {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret } = environment
  if (!url || !secret) throw new ApiError('UNAVAILABLE', 'Cloud saves are unavailable.')
  return createClient(url, secret, { auth: noSession })
}
