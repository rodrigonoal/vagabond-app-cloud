import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import type { PGlite } from '@electric-sql/pglite'

export const isolatedCampaignEnvironment = {
  SUPABASE_URL: 'https://isolated-campaign.invalid', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake', SUPABASE_SECRET_KEY: 'sb_secret_fake',
}

export async function initializeCampaignDatabase(db: PGlite, users: readonly string[]) {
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
  await db.query('insert into auth.users (id) select unnest($1::uuid[])', [users])
  const directory = new URL('../../supabase/migrations/', import.meta.url)
  for (const migration of (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort()) {
    await db.exec(await readFile(new URL(migration, directory), 'utf8'))
  }
}

const rpcArguments = new Map([
  ['read_campaign_desk', ['p_campaign']],
  ['read_campaign_desk_slice', ['p_campaign', 'p_offset', 'p_revision']],
  ['stage_campaign_desk_chunk', ['p_user', 'p_campaign', 'p_upload', 'p_revision', 'p_index', 'p_total', 'p_body']],
  ['read_campaign_desk_upload', ['p_user', 'p_campaign', 'p_upload', 'p_revision']],
  ['apply_campaign_mutation', ['p_user', 'p_action', 'p_campaign', 'p_revision', 'p_request', 'p_fingerprint', 'p_payload']],
  ['set_campaign_member', ['p_user', 'p_campaign', 'p_member', 'p_role']],
  ['read_campaign_heroes', ['p_campaign']],
  ['set_campaign_hero', ['p_user', 'p_campaign', 'p_hero', 'p_attach', 'p_revision', 'p_summary']],
  ['apply_hero_mutation', ['p_owner', 'p_action', 'p_id', 'p_revision', 'p_request_id', 'p_fingerprint', 'p_payload']],
  ['reserve_campaign_image', ['p_user', 'p_campaign', 'p_hash', 'p_filename', 'p_mime', 'p_bytes', 'p_global', 'p_user_quota',
    'p_campaign_quota', 'p_original_of']],
  ['complete_campaign_image', ['p_user', 'p_campaign', 'p_hash', 'p_width', 'p_height']],
])

export async function queryCampaignDatabase(db: PGlite, users: ReadonlyMap<string, string>, request: Request,
  beforeRpc?: (name: string) => Promise<void>) {
  const { origin, pathname, searchParams } = new URL(request.url)
  assert.equal(origin, isolatedCampaignEnvironment.SUPABASE_URL)
  const user = users.get(request.headers.get('authorization')?.slice(7) ?? '')
  const service = request.headers.get('apikey') === isolatedCampaignEnvironment.SUPABASE_SECRET_KEY
  if (pathname === '/auth/v1/user') {
    return user ? Response.json({ id: user, aud: 'authenticated' }) : Response.json({}, { status: 401 })
  }
  if (!user && !service) return Response.json({}, { status: 401 })

  const name = pathname.replace('/rest/v1/rpc/', '')
  const rpc = rpcArguments.get(name)
  if (rpc) await beforeRpc?.(name)
  return db.transaction(async (connection) => {
    await connection.exec(service ? 'set local role service_role' : 'set local role authenticated')
    if (user) await connection.query("select set_config('request.jwt.claim.sub', $1, true)", [user])
    if (rpc) {
      const input = await request.json() as Record<string, unknown>
      const args = rpc.map((key) => key === 'p_payload' || key === 'p_summary' ? JSON.stringify(input[key]) : input[key])
      const params = rpc.map((_, index) => '$' + (index + 1)).join(', ')
      const { rows } = await connection.query<{ result: unknown }>('select public.' + name + '(' + params + ') as result', args)
      return Response.json(rows[0].result)
    }
    const eq = (key: string) => searchParams.get(key)?.slice(3)
    const page = (rows: unknown[]) => {
      const offset = Number(searchParams.get('offset') ?? 0)
      const limit = Number(searchParams.get('limit') ?? rows.length)
      const items = rows.slice(offset, offset + limit)
      return Response.json(items, { headers: { 'Content-Range': items.length ? offset + '-' + (offset + items.length - 1) + '/' + rows.length : '*/' + rows.length } })
    }
    if (pathname === '/rest/v1/campaign_mutations') {
      return Response.json((await connection.query('select campaign_id, fingerprint from public.campaign_mutations where user_id = $1 and request_id = $2',
        [eq('user_id'), eq('request_id')])).rows)
    }
    if (pathname === '/rest/v1/campaigns') {
      return page((await connection.query(
        'select * from public.campaigns where ($1::uuid is null or id = $1)'
        + ' and ($2::text is null or (deleted_at is null) = ($2 = \'is.null\')) order by updated_at desc, id',
        [eq('id') ?? null, searchParams.get('deleted_at')],
      )).rows)
    }
    if (pathname === '/rest/v1/campaign_members') {
      return Response.json((await connection.query(
        'select * from public.campaign_members where ($1::uuid is null or campaign_id = $1) and ($2::uuid is null or user_id = $2)',
        [eq('campaign_id') ?? null, eq('user_id') ?? null],
      )).rows)
    }
    if (pathname === '/rest/v1/heroes') {
      return page((await connection.query(
        'select * from public.heroes where ($1::uuid is null or id = $1) and ($2::uuid is null or owner_id = $2)'
        + ' and ($3::text is null or (deleted_at is null) = ($3 = \'is.null\')) order by updated_at desc, id',
        [eq('id') ?? null, eq('owner_id') ?? null, searchParams.get('deleted_at')],
      )).rows)
    }
    if (pathname === '/rest/v1/hero_mutations') {
      return Response.json((await connection.query('select * from public.hero_mutations where owner_id = $1 and request_id = $2',
        [eq('owner_id'), eq('request_id')])).rows)
    }
    if (pathname === '/rest/v1/campaign_assets') {
      const id = searchParams.get('id')
      const ids = id?.startsWith('in.(') ? id.slice(4, -1).split(',') : id ? [eq('id')] : null
      return Response.json((await connection.query(
        'select * from public.campaign_assets where campaign_id = $1 and ($2::text[] is null or id = any($2))'
        + ' and ($3::text is null or status = $3) and (not $4 or original_of is null)',
        [eq('campaign_id'), ids, eq('status') ?? null, searchParams.get('original_of') === 'is.null'],
      )).rows)
    }
    if (pathname === '/rest/v1/campaign_desk_uploads' && request.method === 'DELETE') {
      await connection.query('delete from public.campaign_desk_uploads where user_id = $1 and campaign_id = $2 and upload_id = $3',
        [eq('user_id'), eq('campaign_id'), eq('upload_id')])
      return new Response(null, { status: 204 })
    }
    throw new Error('Unexpected Supabase route ' + pathname)
  })
}

export function isolatedCampaignStorage() {
  const objects = new Map<string, Blob>()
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
      if (request.method === 'PUT' && uploads.get(ticket) === key && !objects.has(key)) {
        const file = (await request.formData()).get('')
        if (!(file instanceof Blob)) return Response.json({ message: 'Missing file' }, { status: 400 })
        objects.set(key, file)
        return Response.json({ Key: key })
      }
      return Response.json({ message: 'Invalid ticket or object already exists' }, { status: 409 })
    }
    if (objectPath.startsWith('sign/')) {
      const key = objectPath.slice('sign/'.length)
      if (request.method === 'POST' && service) {
        const { paths, expiresIn } = await request.json() as { paths: string[]; expiresIn: number }
        assert.equal(expiresIn, 120)
        return Response.json(paths.map((path) => {
          assert.ok(objects.has(key + '/' + path))
          const signed = crypto.randomUUID()
          downloads.set(signed, key + '/' + path)
          return { path, signedURL: '/object/sign/' + key + '/' + path + '?token=' + signed }
        }))
      }
      if (downloads.get(ticket) === key) return new Response(objects.get(key))
    }
    if (request.method === 'GET' && service) {
      const file = objects.get(objectPath)
      return file ? new Response(file) : absent()
    }
    return absent()
  }
  return { handle, uploads, objects }
}
