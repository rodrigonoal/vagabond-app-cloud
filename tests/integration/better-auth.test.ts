import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { createConnection, createServer } from 'node:net'
import type { AddressInfo, Socket } from 'node:net'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import pg from 'pg'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { closeIdentityServices, identityAccount, identityResponse, invitationDigest, makeIdentity } from '../../packages/server/src/identity'
import { handleRequest } from '../../packages/server/src/router'

const database = new PGlite()
const server = new PGLiteSocketServer({ db: database, host: '127.0.0.1', port: 0, maxConnections: 2 })
const origin = 'https://vagabond-preview.example.test'
const secret = randomBytes(48).toString('base64url')
let pool: pg.Pool
let settings: Parameters<typeof makeIdentity>[0]
let auth: ReturnType<typeof makeIdentity>
let recoveryCode: string | undefined
const password = 'Long random password for the test'
const revised = 'A different password for testing'
const runCommand = promisify(execFile)
const accountScript = fileURLToPath(new URL('../../scripts/manage-accounts.ts', import.meta.url))

beforeAll(async () => {
  await database.exec('create role anon; create role authenticated; create role service_role;')
  for (const migration of ['202612060005_better_auth.sql', '202612060007_disable_accounts.sql']) {
    await database.exec(await readFile(new URL('../../supabase/migrations/' + migration, import.meta.url), 'utf8'))
  }
  await server.start()
  const connectionString = 'postgresql://postgres:postgres@' + server.getServerConn() + '/postgres'
  pool = new pg.Pool({ connectionString, max: 1 })
  pool.on('error', () => {})
  settings = { connectionString, origin, secret, hosted: true }
  auth = makeIdentity(settings, pool, async ({ token }) => { recoveryCode = token })
}, 30_000)

afterAll(async () => {
  await pool?.end()
  await server.stop()
  await database.close()
})

const makeRequest = (path: string, data?: object, cookie?: string, requestOrigin = origin, ip = '192.0.2.31') => new Request(origin + '/api/v1/auth/' + path, {
  method: data ? 'POST' : 'GET',
  headers: { origin: requestOrigin, 'content-type': 'application/json', 'x-vercel-forwarded-for': ip, ...(cookie ? { cookie } : {}) },
  body: data && JSON.stringify(data),
})

const call = (path: string, data?: object, cookie?: string) => identityResponse(makeRequest(path, data, cookie), path, { auth, settings })

test('issues invitations and recovery codes and revokes sessions through the administrator CLI', async () => {
  const command = async (...args: string[]) => {
    const result = await runCommand(process.execPath, ['--import', 'tsx', accountScript, ...args], {
      env: {
        ...process.env, DATABASE_URL: settings.connectionString, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret,
      },
    })
    return result.stdout.trim()
  }
  const api = (path: string, data?: object, cookie?: string) => identityResponse(
    makeRequest(path, data, cookie, origin, '192.0.2.33'), path, { auth, settings },
  )
  const username = 'admin.fixture'
  const invitation = await command('invite', '1')
  expect(invitation).toMatch(/^[a-zA-Z0-9_-]{43}$/)
  expect((await api('register', { username, password, invitation })).status).toBe(200)
  const login = async (credential: string) => (await api('sign-in/username', { username, password: credential }))
    .headers.getSetCookie()[0].split(';', 1)[0]
  const first = await login(password)
  expect((await (await api('get-session', undefined, first)).json()).user.username).toBe(username)
  await expect(command('revoke', 'Admin.Fixture')).resolves.toBe('Sessions revoked.')
  expect(await (await api('get-session', undefined, first)).json()).toEqual({ user: null })
  const second = await login(password)
  const recovery = await command('recover', username)
  expect((await api('reset-password', { token: recovery, newPassword: revised })).status).toBe(200)
  expect(await (await api('get-session', undefined, second)).json()).toEqual({ user: null })
  const third = await login(revised)
  expect((await (await api('get-session', undefined, third)).json()).user.username).toBe(username)
  const pendingRecovery = await command('recover', username)
  await expect(command('disable', 'Admin.Fixture')).resolves.toBe('Account disabled and sessions revoked.')
  expect(await (await api('get-session', undefined, third)).json()).toEqual({ user: null })
  expect((await api('sign-in/username', { username, password: revised })).status).toBe(401)
  expect((await api('reset-password', { token: pendingRecovery, newPassword: password })).ok).toBe(false)
  await expect(command('recover', username)).rejects.toThrow('Enable this account before issuing a recovery code.')
  await expect(command('list')).resolves.toContain(username)
  await expect(command('enable', username)).resolves.toBe('Account enabled.')
  expect(await (await api('get-session', undefined, third)).json()).toEqual({ user: null })
  expect((await api('sign-in/username', { username, password: revised })).status).toBe(200)
}, 30_000)

test('requires a one-use invitation and keeps Better Auth session tokens in secure cookies', async () => {
  const invitation = randomBytes(32).toString('base64url')
  await pool.query("insert into vagabond_identity.invitation values ($1, now() + interval '1 hour', null)", [invitationDigest(invitation)])
  await expect(call('sign-up/email', { username: 'wizard', password })).rejects.toMatchObject({ code: 'NOT_FOUND' })
  await expect(identityResponse(makeRequest('register', { username: 'wizard', password, invitation }, undefined, 'https://other.example.test'),
    'register', { auth, settings })).rejects.toMatchObject({ code: 'FORBIDDEN' })
  expect((await call('register', { username: 'wizard', password, invitation })).status).toBe(200)
  expect((await call('register', { username: 'other', password, invitation })).status).toBe(422)
  const accounts = await pool.query(`select username, "invitationDigest" from vagabond_identity."user"
    where username in ('wizard', 'other')`)
  expect(accounts.rows).toEqual([{ username: 'wizard', invitationDigest: null }])
  const stored = await pool.query(`select a.password from vagabond_identity.account a
    join vagabond_identity."user" u on a."userId" = u.id where u.username = 'wizard'`)
  expect(stored.rows[0].password).not.toContain(password)

  const login = await call('sign-in/username', { username: 'Wizard', password })
  expect(login.status).toBe(200)
  const cookies = login.headers.getSetCookie()
  expect(cookies[0]).toMatch(/^__Secure-vagabond\.session_token=/)
  expect(cookies[0]).toContain('HttpOnly')
  expect(cookies[0]).toContain('Secure')
  expect(cookies[0]).toContain('SameSite=Lax')
  const cookie = cookies[0].split(';', 1)[0]
  const { user } = await login.json()
  expect(user).toEqual({ id: expect.any(String), username: 'wizard' })
  expect(await (await call('get-session', undefined, cookie)).json()).toEqual({ user })
  expect(await identityAccount(makeRequest('get-session', undefined, cookie), auth)).toEqual(user)

  const change = await call('change-password', { currentPassword: password, newPassword: revised }, cookie)
  expect(change.status).toBe(200)
  expect(await change.json()).toEqual({ ok: true })
  expect(await identityAccount(makeRequest('get-session', undefined, cookie), auth)).toBeNull()
  expect((await call('sign-in/username', { username: 'wizard', password })).status).toBe(401)
  const changedCookie = change.headers.getSetCookie()[0].split(';', 1)[0]
  expect(await identityAccount(makeRequest('get-session', undefined, changedCookie), auth)).toEqual(user)

  const { rows } = await pool.query('select email from vagabond_identity."user" where id = $1', [user.id])
  await expect(call('request-password-reset', { email: rows[0].email })).rejects.toMatchObject({ code: 'NOT_FOUND' })
  await auth.api.requestPasswordReset({ body: { email: rows[0].email } })
  expect(recoveryCode).toBeTruthy()
  expect((await call('reset-password', { token: recoveryCode, newPassword: password })).status).toBe(200)
  expect((await call('reset-password', { token: recoveryCode, newPassword: revised })).ok).toBe(false)
  expect(await identityAccount(makeRequest('get-session', undefined, changedCookie), auth)).toBeNull()

  const recovered = await call('sign-in/username', { username: 'wizard', password })
  expect(await recovered.json()).toEqual({ user })
  const recoveredCookie = recovered.headers.getSetCookie()[0].split(';', 1)[0]
  const logout = await call('sign-out', {}, recoveredCookie)
  expect(logout.status).toBe(200)
  expect(await identityAccount(makeRequest('get-session', undefined, recoveredCookie), auth)).toBeNull()
  const expiring = await call('sign-in/username', { username: 'wizard', password })
  expect(expiring.status).toBe(200)
  const expiringCookie = expiring.headers.getSetCookie()[0].split(';', 1)[0]
  await pool.query('update vagabond_identity.session set "expiresAt" = now() where "userId" = $1', [user.id])
  expect(await identityAccount(makeRequest('get-session', undefined, expiringCookie), auth)).toBeNull()
}, 30_000)

test('expires invitations and limits repeated sign-in attempts across handler instances', async () => {
  const invitation = randomBytes(32).toString('base64url')
  await pool.query("insert into vagabond_identity.invitation values ($1, now() - interval '1 minute', null)", [invitationDigest(invitation)])
  expect((await call('register', { username: 'expired', password, invitation })).ok).toBe(false)
  const signIn = (instance: typeof auth) => identityResponse(
    makeRequest('sign-in/username', { username: 'unknown', password }, undefined, origin, '192.0.2.30'),
    'sign-in/username', { auth: instance, settings },
  )
  for (let attempt = 0; attempt < 8; attempt++) expect((await signIn(auth)).status).toBe(401)
  const limited = await signIn(makeIdentity(settings, pool))
  expect(limited.status).toBe(429)
  expect(limited.headers.get('Retry-After')).toBeTruthy()
}, 30_000)

test('preserves the session across a temporary PostgreSQL connection loss', async () => {
  const username = 'outage.fixture'
  const invitation = randomBytes(32).toString('base64url')
  await pool.query("insert into vagabond_identity.invitation values ($1, now() + interval '1 hour', null)", [invitationDigest(invitation)])
  const api = (path: string, data: object) =>
    identityResponse(makeRequest(path, data, undefined, origin, '192.0.2.34'), path, { auth, settings })
  expect((await api('register', { username, password, invitation })).status).toBe(200)
  const login = await api('sign-in/username', { username, password })
  expect(login.status).toBe(200)
  const cookie = login.headers.getSetCookie()[0].split(';', 1)[0]

  const upstream = new URL(settings.connectionString)
  let online = true
  const sockets = new Set<Socket>()
  const proxy = createServer((client) => {
    if (!online) {
      client.destroy()
      return
    }
    const databaseSocket = createConnection({ host: upstream.hostname, port: Number(upstream.port) })
    for (const [incoming, outgoing] of [[client, databaseSocket], [databaseSocket, client]]) {
      sockets.add(incoming)
      incoming.on('error', () => outgoing.destroy())
      incoming.once('close', () => { sockets.delete(incoming); outgoing.destroy() })
    }
    client.pipe(databaseSocket).pipe(client)
  })
  proxy.listen(0, '127.0.0.1')
  await once(proxy, 'listening')
  const proxied = new URL(upstream)
  proxied.port = String((proxy.address() as AddressInfo).port)
  const environment = { DATABASE_URL: proxied.toString(), BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret }
  const getAccount = () => handleRequest(new Request(origin + '/api/v1/account', { headers: { cookie } }), environment)
  try {
    expect(await (await getAccount()).json()).toMatchObject({ username })
    online = false
    for (const socket of sockets) socket.destroy()
    const unavailable = await getAccount()
    expect(unavailable.status).toBe(503)
    expect(unavailable.headers.getSetCookie()).toEqual([])
    online = true
    expect(await (await getAccount()).json()).toMatchObject({ username })
  } finally {
    for (const socket of sockets) socket.destroy()
    await new Promise<void>((resolve) => proxy.close(() => resolve()))
    await closeIdentityServices(environment)
  }
}, 30_000)
