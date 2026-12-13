import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import type { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import pg from 'pg'
import { identityResponse, invitationDigest, makeIdentity } from '@vagabond/server/identity'

export const isolatedCampaignEnvironment = {
  SUPABASE_URL: 'https://isolated-campaign.invalid', SUPABASE_SECRET_KEY: 'sb_secret_fake',
}

type FixtureSql = {
  exec: (sql: string) => Promise<unknown>
  query: <T = Record<string, unknown>>(sql: string, values?: unknown[]) => Promise<{ rows: T[] }>
}
export type CampaignTestDatabase = FixtureSql & {
  transaction: <T>(run: (connection: FixtureSql) => Promise<T>) => Promise<T>
  close: () => Promise<void>
}

export function nativeCampaignDatabase(connectionString: string): CampaignTestDatabase {
  const address = new URL(connectionString)
  if (address.protocol !== 'postgresql:' || address.hostname !== '127.0.0.1' || address.search ||
    !/^\/vagabond_live_test_[a-z\d_]+$/.test(address.pathname)) throw new Error('Use a disposable loopback Live Table test database.')
  const pool = new pg.Pool({ connectionString, max: 12, statement_timeout: 15_000 })
  const sql = (connection: pg.Pool | pg.PoolClient): FixtureSql => ({
    exec: (text) => connection.query(text),
    query: async <T>(text: string, values?: unknown[]) => ({ rows: (await connection.query(text, values)).rows as T[] }),
  })
  return {
    ...sql(pool), close: () => pool.end(),
    transaction: async (run) => {
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const result = await run(sql(client))
        await client.query('COMMIT')
        return result
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally { client.release() }
    },
  }
}

export async function initializeCampaignDatabase(db: FixtureSql, users: readonly string[], beforeIdentitySwitch?: () => Promise<void>) {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key);
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `)
  const directory = new URL('../../supabase/migrations/', import.meta.url)
  for (const migration of (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort()) {
    if (migration === '202612060006_better_auth_access.sql') await beforeIdentitySwitch?.()
    await db.exec(await readFile(new URL(migration, directory), 'utf8'))
  }
  await db.query('insert into private.account_ids (id) select unnest($1::uuid[]) on conflict do nothing', [users])
}

export async function startIsolatedIdentity(db: PGlite | string, users: readonly string[], origin = 'http://localhost') {
  const socket = typeof db === 'string' ? undefined : new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1', maxConnections: 10 })
  await socket?.start()
  const connectionString = typeof db === 'string' ? db : 'postgresql://postgres:postgres@' + socket!.getServerConn() + '/postgres'
  const secret = randomBytes(48).toString('base64url')
  const settings = { connectionString, secret, origin, hosted: false }
  const pool = new pg.Pool({ connectionString, max: 1 })
  const auth = makeIdentity(settings, pool)
  const cookies = new Map<string, string>()
  const credentials = new Map<string, { username: string; password: string }>()
  const call = (path: string, data: object) => identityResponse(new Request(origin + '/api/v1/auth/' + path, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  }), path, { auth, settings })
  try {
    for (const [index, id] of users.entries()) {
      const username = 'fixture.' + index
      const password = randomBytes(24).toString('base64url')
      const invitation = randomBytes(32).toString('base64url')
      await pool.query("insert into vagabond_identity.invitation (digest, expires_at, account_id) values ($1, now() + interval '1 hour', $2)",
        [invitationDigest(invitation), id])
      assert.equal((await call('register', { username, password, invitation })).status, 200)
      const signedIn = await call('sign-in/username', { username, password })
      assert.equal(signedIn.status, 200)
      assert.equal((await signedIn.json()).user.id, id)
      cookies.set(id, signedIn.headers.getSetCookie()[0].split(';', 1)[0])
      credentials.set(id, { username, password })
    }
    return {
      cookies,
      credentials,
      environment: { ...isolatedCampaignEnvironment, DATABASE_URL: connectionString, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret },
      close: async () => { await pool.end(); await socket?.stop() },
    }
  } catch (error) {
    await pool.end(); await socket?.stop()
    throw error
  }
}

const rpcArguments = new Map([
  ['live_table_command', ['p_user', 'p_campaign', 'p_id', 'p_action', 'p_input']],
  ['stage_campaign_desk_chunk', ['p_user', 'p_campaign', 'p_upload', 'p_revision', 'p_index', 'p_total', 'p_body']],
  ['read_campaign_desk_upload', ['p_user', 'p_campaign', 'p_upload', 'p_revision']],
  ['apply_campaign_mutation', ['p_user', 'p_action', 'p_campaign', 'p_revision', 'p_request', 'p_fingerprint', 'p_payload']],
  ['set_campaign_member', ['p_user', 'p_campaign', 'p_member', 'p_role']],
  ['set_campaign_member_by_username', ['p_user', 'p_campaign', 'p_username', 'p_role']],
  ['set_hero_gm_share', ['p_user', 'p_hero', 'p_gm', 'p_granted']],
  ['set_campaign_hero', ['p_user', 'p_campaign', 'p_hero', 'p_attach', 'p_revision', 'p_summary']],
  ['record_dice_roll', ['p_user', 'p_id', 'p_hero', 'p_configuration', 'p_results']],
  ['apply_hero_mutation', ['p_owner', 'p_action', 'p_id', 'p_revision', 'p_request_id', 'p_fingerprint', 'p_payload']],
  ['moderate_hero', ['p_actor', 'p_action', 'p_hero', 'p_revision', 'p_request_id', 'p_fingerprint']],
  ['set_hero_portrait', ['p_owner', 'p_hero', 'p_expected', 'p_version', 'p_image_hex']],
  ['create_hero_with_portrait', ['p_owner', 'p_request_id', 'p_fingerprint', 'p_payload', 'p_version', 'p_image_hex']],
  ['reserve_campaign_image', ['p_user', 'p_campaign', 'p_hash', 'p_filename', 'p_mime', 'p_bytes', 'p_global', 'p_user_quota',
    'p_campaign_quota', 'p_original_of']],
  ['complete_campaign_image', ['p_user', 'p_campaign', 'p_hash', 'p_width', 'p_height']],
  ['claim_campaign_image_cleanup', ['p_user', 'p_campaign', 'p_hash', 'p_expired']],
])

export async function queryCampaignDatabase(db: CampaignTestDatabase, request: Request,
  beforeRpc?: (name: string) => Promise<void>) {
  const { origin, pathname, searchParams } = new URL(request.url)
  assert.equal(origin, isolatedCampaignEnvironment.SUPABASE_URL)
  if (request.headers.get('apikey') !== isolatedCampaignEnvironment.SUPABASE_SECRET_KEY) return Response.json({}, { status: 401 })

  const name = pathname.replace('/rest/v1/rpc/', '')
  const rpc = rpcArguments.get(name)
  if (rpc) await beforeRpc?.(name)
  return db.transaction(async (connection) => {
    await connection.exec('set local role service_role')
    if (rpc) {
      const input = await request.json() as Record<string, unknown>
      const args = rpc.map((key) => ['p_payload', 'p_summary', 'p_configuration', 'p_results', 'p_input'].includes(key) ? JSON.stringify(input[key]) : input[key])
      const params = rpc.map((_, index) => '$' + (index + 1)).join(', ')
      const { rows } = await connection.query<{ result: unknown }>('select public.' + name + '(' + params + ') as result', args)
      return Response.json(rows[0].result)
    }
    const eq = (key: string) => searchParams.get(key)?.slice(3)
    if (pathname === '/rest/v1/campaign_mutations') {
      return Response.json((await connection.query('select campaign_id, fingerprint from public.campaign_mutations where user_id = $1 and request_id = $2',
        [eq('user_id'), eq('request_id')])).rows)
    }
    if (pathname === '/rest/v1/hero_mutations') {
      return Response.json((await connection.query('select * from public.hero_mutations where owner_id = $1 and request_id = $2',
        [eq('owner_id'), eq('request_id')])).rows)
    }
    if (pathname === '/rest/v1/campaign_desk_uploads' && request.method === 'DELETE') {
      await connection.query('delete from public.campaign_desk_uploads where user_id = $1 and campaign_id = $2 and upload_id = $3',
        [eq('user_id'), eq('campaign_id'), eq('upload_id')])
      return new Response(null, { status: 204 })
    }
    if (pathname === '/rest/v1/campaign_assets') {
      if (request.method === 'DELETE') {
        await connection.query('delete from public.campaign_assets where campaign_id = $1 and id = $2 and status = $3',
          [eq('campaign_id'), eq('id'), eq('status')])
        return new Response(null, { status: 204 })
      }
      return Response.json((await connection.query('select original_of from public.campaign_assets where campaign_id = $1 and id = $2',
        [eq('campaign_id'), eq('id')])).rows)
    }
    throw new Error('Unexpected Supabase route ' + pathname)
  })
}

export type CampaignObjectStore = {
  get: (key: string) => Promise<Blob | undefined>
  put: (key: string, file: Blob) => Promise<void>
  delete: (key: string) => Promise<boolean>
}

export function isolatedCampaignStorage(backing?: CampaignObjectStore) {
  const objects = new Map<string, Blob>()
  const store = backing ?? {
    get: async (key: string) => objects.get(key),
    put: async (key: string, file: Blob) => { objects.set(key, file) },
    delete: async (key: string) => objects.delete(key),
  }
  const uploads = new Map<string, string>()
  const downloads = new Map<string, string>()
  const signedObjects = '/storage/v1/object/'
  const absent = () => Response.json({ message: 'Object not found' }, { status: 404 })
  async function handle(request: Request) {
    const url = new URL(request.url)
    assert.equal(url.origin, isolatedCampaignEnvironment.SUPABASE_URL)
    const service = request.headers.get('apikey') === isolatedCampaignEnvironment.SUPABASE_SECRET_KEY
    const ticket = url.searchParams.get('token') ?? ''
    const objectPath = url.pathname.slice(signedObjects.length)
    if (objectPath.startsWith('upload/sign/')) {
      const key = objectPath.slice('upload/sign/'.length)
      if (request.method === 'POST' && service) {
        assert.notEqual(request.headers.get('x-upsert'), 'true')
        const signed = crypto.randomUUID()
        uploads.set(signed, key)
        return Response.json({ url: '/object/upload/sign/' + key + '?token=' + signed })
      }
      if (request.method === 'PUT' && uploads.get(ticket) === key && !await store.get(key)) {
        const file = (await request.formData()).get('')
        if (!(file instanceof Blob)) return Response.json({ message: 'Missing file' }, { status: 400 })
        await store.put(key, file)
        return Response.json({ Key: key })
      }
      return Response.json({ message: 'Invalid ticket or object already exists' }, { status: 409 })
    }
    if (objectPath.startsWith('sign/')) {
      const key = objectPath.slice('sign/'.length)
      if (request.method === 'POST' && service) {
        const { paths, expiresIn } = await request.json() as { paths: string[]; expiresIn: number }
        assert.equal(expiresIn, 120)
        return Response.json(await Promise.all(paths.map(async (path) => {
          assert.ok(await store.get(key + '/' + path))
          const signed = crypto.randomUUID()
          downloads.set(signed, key + '/' + path)
          return { path, signedURL: '/object/sign/' + key + '/' + path + '?token=' + signed }
        })))
      }
      if (downloads.get(ticket) === key) {
        const file = await store.get(key)
        return file ? new Response(file) : absent()
      }
    }
    if (request.method === 'DELETE' && service) {
      const { prefixes } = await request.json() as { prefixes: string[] }
      const removed = await Promise.all(prefixes.map(async (name) => await store.delete(objectPath + '/' + name) ? [{ name }] : []))
      return Response.json(removed.flat())
    }
    if (request.method === 'GET' && service) {
      const file = await store.get(objectPath)
      return file ? new Response(file) : absent()
    }
    return absent()
  }
  return { handle, uploads, objects }
}
