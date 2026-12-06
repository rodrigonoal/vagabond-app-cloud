import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { handleRequest } from '@vagabond/server/router'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import example from '../../docs/example-hazel.json'

const db = new PGlite()
const owner = '00000000-0000-4000-8000-000000000001'
const outsider = '00000000-0000-4000-8000-000000000002'
const users = new Map([
  ['owner-authenticated-test-token', owner],
  ['outsider-authenticated-test-token', outsider],
])
const environment = {
  SUPABASE_URL: 'http://isolated-db.invalid', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake', SUPABASE_SECRET_KEY: 'sb_secret_fake',
}
const nonce = () => crypto.randomUUID()

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `)
  await db.query('insert into auth.users(id) values ($1), ($2)', [owner, outsider])
  await db.exec(await readFile(new URL('../../supabase/migrations/202612060001_heroes.sql', import.meta.url), 'utf8'))
  // Supabase's HTTP transport is simulated. The actual policies and mutation RPCs execute in PostgreSQL.
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname, searchParams, origin } = new URL(request.url)
    if (origin !== environment.SUPABASE_URL) throw new Error('Unexpected upstream origin.')
    const bearer = request.headers.get('authorization')?.replace(/^Bearer /i, '')
    const user = users.get(bearer ?? '')
    const service = request.headers.get('apikey') === environment.SUPABASE_SECRET_KEY
    if (pathname === '/auth/v1/user') {
      return user ? Response.json({ id: user, aud: 'authenticated', email: 'tester@example.test' })
        : Response.json({ message: 'Invalid token', code: 'bad_jwt' }, { status: 401 })
    }
    if (!user && !service) return Response.json({ code: '42501' }, { status: 403 })
    return db.transaction(async (connection) => {
      await connection.exec(service ? 'set local role service_role' : 'set local role authenticated')
      if (user) await connection.query("select set_config('request.jwt.claim.sub', $1, true)", [user])
      if (pathname === '/rest/v1/rpc/apply_hero_mutation' && service) {
        const { p_owner, p_action, p_id, p_revision, p_request_id, p_fingerprint, p_payload } = await request.json()
        const { rows } = await connection.query<{ result: unknown }>(
          'select public.apply_hero_mutation($1, $2, $3, $4, $5, $6, $7::jsonb) as result', [
            p_owner, p_action, p_id, p_revision, p_request_id, p_fingerprint, JSON.stringify(p_payload),
          ],
        )
        return Response.json(rows[0].result)
      }
      const isHeroes = pathname === '/rest/v1/heroes'
      const isReceipts = pathname === '/rest/v1/hero_mutations' && service
      if (request.method !== 'GET' || !isHeroes && !isReceipts) return Response.json({ code: 'PGRST404' }, { status: 404 })
      const conditions: string[] = []
      const bindings: (string | number)[] = []
      const columnSet = isHeroes ? ['id', 'owner_id'] : ['owner_id', 'request_id']
      for (const column of columnSet) {
        const value = searchParams.get(column)
        if (!value) continue
        if (!value.startsWith('eq.')) throw new Error('Unsupported test filter.')
        bindings.push(value.slice(3))
        conditions.push(column + ' = $' + bindings.length)
      }
      if (searchParams.get('deleted_at') === 'is.null') conditions.push('deleted_at is null')
      if (searchParams.get('deleted_at') === 'not.is.null') conditions.push('deleted_at is not null')
      const table = isHeroes ? 'public.heroes' : 'public.hero_mutations'
      const result = await connection.query('select * from ' + table + (conditions.length ? ' where ' + conditions.join(' and ') : ''), bindings)
      return Response.json(result.rows, { headers: { 'Content-Range': '0-' + Math.max(0, result.rows.length - 1) + '/' + result.rows.length } })
    })
  })
})
afterAll(async () => { vi.unstubAllGlobals(); await db.close() })

const call = (path: string, method = 'GET', body?: unknown, who = 'owner', key = nonce()) =>
  handleRequest(new Request('http://127.0.0.1/api/v1/heroes' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + who + '-authenticated-test-token', 'Content-Type': 'application/json', 'Idempotency-Key': key,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), environment)

it('imports, retrieves, edits, advances, duplicates, exports, archives and restores with a verified owner', async () => {
  const key = nonce()
  const imported = await call('/import', 'POST', example, 'owner', key)
  expect(imported.status).toBe(201)
  const hero = await imported.json() as HeroRecord
  const path = '/' + hero.id
  expect((await call('/import', 'POST', example, 'owner', key)).headers.get('Idempotency-Replayed')).toBe('true')
  expect((await call(path)).status).toBe(200)
  expect((await call('', 'GET')).status).toBe(200)
  expect((await call(path, 'GET', undefined, 'outsider')).status).toBe(404)

  const edit = { revision: 1, estado: { ...hero.estado, notes: 'Private note' } }
  expect((await call(path, 'PATCH', { ...edit, owner_id: outsider })).status).toBe(422)
  expect((await call(path, 'PATCH', edit, 'outsider')).status).toBe(404)
  expect((await call(path + '?revision=1', 'DELETE', undefined, 'outsider')).status).toBe(404)
  const updated = await call(path, 'PATCH', edit)
  expect(updated.status).toBe(200)
  expect((await updated.json()).revision).toBe(2)
  expect((await call(path, 'PATCH', edit)).status).toBe(409)

  const advance = { revision: 2, level: 2, method: 'manual', choices: { stat: 'might' } }
  const advances = await Promise.all([call(path + '/level-up', 'POST', advance), call(path + '/level-up', 'POST', advance)])
  expect(advances.map(({ status }) => status).sort()).toEqual([200, 409])
  const exported = await call(path + '/export')
  expect(exported.status).toBe(200)
  expect(await exported.json()).toMatchObject({ schemaVersion: 2, estado: { notes: 'Private note' } })
  expect((await call(path + '/duplicate', 'POST', { name: 'Copy' })).status).toBe(201)
  expect((await call(path + '?revision=3', 'DELETE')).status).toBe(200)
  expect((await call(path)).status).toBe(404)
  expect((await call(path + '/restore', 'POST', { revision: 4 }, 'outsider')).status).toBe(404)
  expect((await call(path + '/restore', 'POST', { revision: 4 })).status).toBe(200)
  expect((await call(path)).status).toBe(200)
})
