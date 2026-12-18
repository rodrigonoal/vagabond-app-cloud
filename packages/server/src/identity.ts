import { createHash, randomBytes } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { APIError } from 'better-auth/api'
import { getSessionCookie } from 'better-auth/cookies'
import { username } from 'better-auth/plugins'
import { PostgresDialect } from 'kysely'
import pg from 'pg'
import { apiPrefix } from '@vagabond/contracts/api'
import type { AccountIdentity } from '@vagabond/contracts/api'
import { ApiError, exactObject, json, methodNotAllowed, object, readJson } from './http'
import { postgresPoolConfig } from './postgres'

const authPath = apiPrefix + '/auth'
const cookiePrefix = 'vagabond'
const day = 86_400
const usernamePattern = /^[a-z0-9._]{3,32}$/
const invitationPattern = /^[A-Za-z0-9_-]{43}$/

export type IdentityEnvironment = {
  DATABASE_URL?: string
  BETTER_AUTH_URL?: string
  BETTER_AUTH_SECRET?: string
  VERCEL?: string
}

export function identitySettings(environment: IdentityEnvironment) {
  const { DATABASE_URL: connectionString, BETTER_AUTH_URL: baseURL, BETTER_AUTH_SECRET: secret } = environment
  if (!connectionString || !baseURL || !secret || secret.length < 32 || !URL.canParse(baseURL)) return
  const address = new URL(baseURL)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(address.hostname)
  const hosted = environment.VERCEL === '1'
  if (address.username || address.password || address.search || address.hash || address.pathname !== '/') return
  if (address.protocol !== 'https:' && !(address.protocol === 'http:' && loopback && !hosted)) return
  return { connectionString, secret, origin: address.origin, hosted }
}

export const invitationDigest = (token: string) => createHash('sha256').update(token).digest('hex')
export const hasSessionCookie = (request: Request) => Boolean(getSessionCookie(request, { cookiePrefix }))

export function makeIdentity(
  settings: NonNullable<ReturnType<typeof identitySettings>>,
  pool: pg.Pool,
  deliverRecovery?: (recovery: { token: string; user: { id: string } }) => Promise<void>,
) {
  return betterAuth({
    appName: 'Vagabond Codex',
    baseURL: settings.origin,
    basePath: authPath,
    secret: settings.secret,
    trustedOrigins: [settings.origin],
    database: { dialect: new PostgresDialect({ pool }), type: 'postgres', schemaName: 'vagabond_identity', transaction: true },
    advanced: {
      database: { generateId: 'uuid' },
      cookiePrefix,
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      useSecureCookies: settings.origin.startsWith('https:'),
      ipAddress: { ipAddressHeaders: [settings.hosted ? 'x-vercel-forwarded-for' : 'x-vagabond-local-ip'] },
    },
    session: { expiresIn: 7 * day, updateAge: day, freshAge: 15 * 60, cookieCache: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 30 * 60,
      sendResetPassword: deliverRecovery,
    },
    user: {
      additionalFields: {
        invitationDigest: { type: 'string', required: false, returned: false },
        disabledAt: { type: 'date', fieldName: 'disabled_at', input: false, required: false, returned: false },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session, context) => {
            if (!context) return
            const user = await context.context.internalAdapter.findUserById(session.userId)
            if (user && 'disabledAt' in user && user.disabledAt) {
              throw new APIError('UNAUTHORIZED', { message: 'Invalid credentials.' })
            }
          },
        },
      },
    },
    verification: { storeIdentifier: 'hashed' },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 120,
      customRules: {
        '/sign-in/username': { window: 60, max: 8 },
        '/sign-up/email': { window: 60, max: 6 },
        '/change-password': { window: 60, max: 6 },
        '/reset-password': { window: 60, max: 6 },
      },
    },
    plugins: [username({ minUsernameLength: 3, maxUsernameLength: 32, usernameValidator: (value) => usernamePattern.test(value) })],
  })
}

type Identity = ReturnType<typeof makeIdentity>

const instances = new Map<string, { auth: Identity; pool: pg.Pool }>()

export function identityServices(environment: IdentityEnvironment) {
  const settings = identitySettings(environment)
  if (!settings) return
  const key = JSON.stringify(settings)
  let service = instances.get(key)
  if (!service) {
    const pool = new pg.Pool({ ...postgresPoolConfig(settings.connectionString), max: 4, connectionTimeoutMillis: 4_000, allowExitOnIdle: true })
    pool.on('error', () => console.error('Vagabond PostgreSQL idle connection failed'))
    service = { auth: makeIdentity(settings, pool), pool }
    instances.set(key, service)
  }
  return { ...service, settings }
}

export async function closeIdentityServices(environment: IdentityEnvironment) {
  const settings = identitySettings(environment)
  if (!settings) return
  const key = JSON.stringify(settings)
  const service = instances.get(key)
  if (!service) return
  instances.delete(key)
  await service.pool.end()
}

const writes = new Set(['sign-in/username', 'sign-out', 'register', 'change-password', 'reset-password', 'revoke-other-sessions'])
const passwordFields = ['currentPassword', 'newPassword']

export function requireSameOrigin(request: Request, origin: string) {
  if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new ApiError('FORBIDDEN', 'The request must come from this application.')
  }
}

function publicAccount(value: unknown): AccountIdentity | null {
  return object(value) && typeof value.id === 'string' && typeof value.username === 'string'
    ? { id: value.id, username: value.username } : null
}

export async function identityAccount(request: Request, auth: Identity) {
  const result = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true, disableRefresh: true } })
  return publicAccount(result?.user)
}

export async function identityResponse(
  request: Request,
  path: string,
  service: { settings: NonNullable<ReturnType<typeof identitySettings>>; auth: Identity },
) {
  const { settings, auth } = service
  const getSession = path === 'get-session'
  if (!getSession && !writes.has(path)) throw new ApiError('NOT_FOUND', 'API route not found.')
  const method = getSession ? 'GET' : 'POST'
  if (request.method !== method) return methodNotAllowed([method])
  const headers = new Headers(request.headers)
  if (!settings.hosted) headers.set('x-vagabond-local-ip', '127.0.0.1')
  let body: Record<string, unknown> | undefined
  if (!getSession) {
    requireSameOrigin(request, settings.origin)
    const expected = headers.get('X-Vagabond-Account')
    if (expected !== null && (await identityAccount(request, auth))?.id !== expected) {
      throw new ApiError('UNAUTHENTICATED', 'The signed-in account changed.')
    }
    if (path === 'register') {
      const input = exactObject(await readJson(request, 4096), ['username', 'password', 'invitation'])
      const login = typeof input.username === 'string' ? input.username.trim().toLowerCase() : ''
      if (!usernamePattern.test(login) || typeof input.password !== 'string'
        || typeof input.invitation !== 'string' || !invitationPattern.test(input.invitation)) {
        throw new ApiError('INVALID_DATA', 'Provide a valid username, password and invitation.')
      }
      body = {
        name: login,
        username: login,
        email: randomBytes(16).toString('hex') + '@users.vagabond.invalid',
        password: input.password,
        invitationDigest: invitationDigest(input.invitation),
      }
    } else if (path === 'sign-in/username') {
      const input = exactObject(await readJson(request, 4096), ['username', 'password'])
      body = { username: typeof input.username === 'string' ? input.username.trim().toLowerCase() : '', password: input.password }
    } else if (path === 'change-password') {
      const input = exactObject(await readJson(request, 4096), passwordFields)
      body = { ...input, revokeOtherSessions: true }
    } else if (path === 'reset-password') {
      body = exactObject(await readJson(request, 4096), ['token', 'newPassword'])
    } else {
      body = {}
    }
    headers.set('Content-Type', 'application/json')
    headers.delete('Content-Length')
  }
  const endpoint = path === 'register' ? 'sign-up/email' : path
  const response = await auth.handler(new Request(settings.origin + authPath + '/' + endpoint, {
    method, headers, body: body && JSON.stringify(body),
  }))
  const responseHeaders = new Headers()
  for (const cookie of response.headers.getSetCookie()) responseHeaders.append('Set-Cookie', cookie)
  const retryAfter = response.headers.get('Retry-After') ?? response.headers.get('X-Retry-After')
  if (retryAfter) responseHeaders.set('Retry-After', retryAfter)
  if (!response.ok) {
    return json({ error: {
      code: response.status === 429 ? 'RATE_LIMITED' : 'AUTHENTICATION_FAILED',
      message: path === 'register' ? 'Registration could not be completed.' : 'The account request could not be completed.',
    } }, { status: response.status, headers: responseHeaders })
  }
  if (getSession || path === 'sign-in/username') {
    const result: unknown = await response.json()
    return json({ user: object(result) ? publicAccount(result.user) : null }, { headers: responseHeaders })
  }
  return json({ ok: true }, { headers: responseHeaders })
}
