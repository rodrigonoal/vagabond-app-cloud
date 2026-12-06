import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { validatedHero } from '@vagabond/server/heroes'
import example from '../../docs/example-hazel.json'

const owner = '00000000-0000-4000-8000-000000000001'
const outsider = '00000000-0000-4000-8000-000000000002'
const requestId = (id: number) => '00000000-0000-4000-8000-' + String(id).padStart(12, '0')
const db = new PGlite()
const payload = validatedHero(example)

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `)
  await db.query('insert into auth.users (id) values ($1), ($2)', [owner, outsider])
  await db.exec(await readFile(new URL('../../supabase/migrations/202612060001_heroes.sql', import.meta.url), 'utf8'))
})
afterAll(() => db.close())

async function action(user: string, operation: string, id: string | null, revision: number | null, key: number, fingerprint = 'a') {
  await db.exec('set role service_role')
  try {
    const { rows } = await db.query<{ result: { outcome: string; record?: { id: string; revision: number; deleted_at: string | null } } }>(
      'select public.apply_hero_mutation($1, $2, $3, $4, $5, $6, $7::jsonb) as result', [
        user, operation, id, revision, requestId(key), fingerprint.repeat(64), JSON.stringify(payload),
      ],
    )
    return rows[0].result
  } finally { await db.exec('reset role') }
}

it('creates once, detects stale revisions, and archives and restores only for the owner', async () => {
  const created = await action(owner, 'create', null, null, 1)
  expect(created.outcome).toBe('saved')
  const id = created.record!.id
  expect(await action(owner, 'create', null, null, 1)).toMatchObject({ outcome: 'replayed', record: { id, revision: 1 } })
  expect(await action(owner, 'create', null, null, 1, 'b')).toMatchObject({ outcome: 'idempotency_conflict' })
  for (const operation of ['replace', 'archive', 'restore']) {
    expect(await action(outsider, operation, id, 1, 2)).toMatchObject({ outcome: 'missing' })
  }
  expect(await action(owner, 'replace', id, 1, 3)).toMatchObject({ outcome: 'saved', record: { revision: 2 } })
  expect(await action(owner, 'replace', id, 1, 4)).toMatchObject({ outcome: 'stale', revision: 2 })
  expect(await action(owner, 'archive', id, 2, 5)).toMatchObject({ outcome: 'saved', record: { deleted_at: expect.any(String) } })
  expect(await action(owner, 'replace', id, 3, 6)).toMatchObject({ outcome: 'missing' })
  expect(await action(owner, 'restore', id, 3, 7)).toMatchObject({ outcome: 'saved', record: { revision: 4, deleted_at: null } })

  await db.exec('set role authenticated')
  try {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [outsider])
    expect((await db.query('select id from public.heroes')).rows).toEqual([])
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [owner])
    expect((await db.query('select id from public.heroes')).rows).toEqual([{ id }])
    await expect(db.query('update public.heroes set level = 10 where id = $1', [id])).rejects.toThrow(/permission denied/)
    await expect(db.query("select public.apply_hero_mutation($1, 'archive', $2, 4, $3, $4, null)",
      [owner, id, requestId(8), 'a'.repeat(64)])).rejects.toThrow(/permission denied/)
    await expect(db.query('select * from public.hero_mutations')).rejects.toThrow(/permission denied/)
  } finally { await db.exec('reset role') }
})
