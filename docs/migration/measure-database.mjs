import { readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { PGlite } from '@electric-sql/pglite'
import { validatedHero } from '@vagabond/server/heroes'
import { advanceLevel } from '@vagabond/domain/advance'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'

const output = process.argv[2]
if (!output) throw new Error('Usage: npm exec -- tsx docs/migration/measure-database.mjs OUTPUT_FILE')
const fixture = JSON.parse(await readFile(new URL('../example-hazel.json', import.meta.url), 'utf8'))
const hero = validatedHero(fixture)
const db = new PGlite()
const migrations = new URL('../../supabase/migrations/', import.meta.url)
const request = () => ({ key: randomUUID(), hash: createHash('sha256').update(randomUUID()).digest('hex') })
const body = (value) => JSON.stringify(value)
const initial = splitCloudDesk(initialGmTable())

async function scoped(role, actor, callback) {
  return db.transaction(async (connection) => {
    await connection.exec('set local role ' + role)
    if (actor) await connection.query("select set_config('request.jwt.claim.sub', $1, true)", [actor])
    return callback(connection)
  })
}

async function changeHero(owner, record, payload, verb = 'replace') {
  const operation = request()
  return scoped('service_role', null, async (conn) => {
    const { rows } = await conn.query(
      'select public.apply_hero_mutation($1, $2, $3, $4, $5, $6, $7::jsonb) as result', [
        owner, verb, record?.id ?? null, record?.revision ?? null, operation.key, operation.hash, body(payload),
      ],
    )
    return rows[0].result
  })
}

async function changeCampaign(owner, record, payload, verb = 'save') {
  const operation = request()
  return scoped('service_role', null, async (conn) => {
    const { rows } = await conn.query(
      'select public.apply_campaign_mutation($1, $2, $3, $4, $5, $6, $7::jsonb) as result', [
        owner, verb, record?.id ?? null, record?.revision ?? null, operation.key, operation.hash, body(payload),
      ],
    )
    return rows[0].result
  })
}

function check(result) {
  if (result.outcome !== 'saved') throw new Error('Unexpected outcome: ' + result.outcome)
  return result.record
}

async function createSession() {
  const owner = randomUUID()
  await db.query('insert into auth.users (id) values ($1)', [owner])
  const player = check(await changeHero(owner, null, hero, 'create'))
  const campaign = check(await changeCampaign(owner, null, { name: 'Isolated load fixture', desk: initial }, 'create'))
  const asset = createHash('sha256').update(owner).digest('hex')
  await scoped('service_role', null, async (conn) => {
    await conn.query("select public.reserve_campaign_image($1, $2, $3, 'map.webp', 'image/webp', 1000, 800000000, 80000000, 38400000)",
      [owner, campaign.id, asset])
    await conn.query('select public.complete_campaign_image($1, $2, $3, 10, 10)', [owner, campaign.id, asset])
  })
  return { owner, player, campaign, asset }
}

const operations = [
  async ({ owner, player }) => scoped('authenticated', owner, async (connection) => {
    const result = await connection.query('select state from public.heroes where id = $1', [player.id])
    if (result.rows.length !== 1) throw new Error('Hero could not be retrieved.')
  }),
  async (session, index) => {
    const { owner, player } = session
    const saved = await changeHero(owner, player, { ...hero, estado: { ...hero.estado, notes: 'Revision ' + index } })
    session.player = check(saved)
  },
  async ({ owner, campaign }) => scoped('authenticated', owner, async (connection) => {
    const result = await connection.query('select public.read_campaign_desk($1) as desk', [campaign.id])
    if (!result.rows[0].desk) throw new Error('The saved desk could not be retrieved.')
  }),
  async (session, index) => {
    const { owner, campaign } = session
    const notes = 'Encounter note ' + index
    const encounters = [{ ...initial.encounters[0], state: { ...initial.encounters[0].state, notes } }]
    session.campaign = check(await changeCampaign(owner, campaign, { desk: { sessions: [], encounters } }))
  },
  async ({ owner, campaign, asset }) => scoped('authenticated', owner, async (connection) => {
    const result = await connection.query("select id from public.campaign_assets where campaign_id = $1 and id = $2 and status = 'ready'",
      [campaign.id, asset])
    if (result.rows.length !== 1) throw new Error('The verified map metadata could not be retrieved.')
  }),
]

try {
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
  for (const migration of (await readdir(migrations)).sort()) await db.exec(await readFile(new URL(migration, migrations), 'utf8'))
  const sessions = []
  for (let index = 0; index < 32; index++) sessions.push(await createSession())
  const results = []
  for (const users of [1, 5, 10, 21, 32]) {
    const started = performance.now()
    const cpu = process.cpuUsage()
    const samples = (await Promise.all(sessions.slice(0, users).map(async (session) => {
      const results = []
      for (let index = 0; index < 20; index++) {
        const start = performance.now()
        await operations[index % operations.length](session, index)
        results.push(performance.now() - start)
      }
      return results
    }))).flat().sort((a, b) => a - b)
    const cpuUsed = process.cpuUsage(cpu)
    const percentile = (p) => Math.round(samples[Math.ceil(samples.length * p) - 1] * 100) / 100
    results.push({ users, operations: samples.length, elapsedMs: Math.round(performance.now() - started), p50Ms: percentile(.5),
      p95Ms: percentile(.95), cpuMs: Math.round((cpuUsed.user + cpuUsed.system) / 1000), rssMiB: Math.round(process.memoryUsage.rss() / 2 ** 20) })
  }
  const session = sessions[0]
  const current = session.player.state
  const advanced = advanceLevel(current, 2, { stat: 'might' })
  if (current === advanced) throw new Error('The benchmark hero cannot advance with the modeled choices.')
  const validated = validatedHero({ ...fixture, schemaVersion: hero.schemaVersion, estado: advanced })
  const race = await Promise.all([
    changeHero(session.owner, session.player, validated),
    changeHero(session.owner, session.player, validated),
  ])
  const progressionRace = race.map((entry) => entry.outcome).sort()
  if (progressionRace.join(',') !== 'saved,stale') throw new Error('Concurrent progression changed the same revision twice.')
  await writeFile(output, body({ engine: 'PGlite', results, progressionRace }) + '\n')
  console.log(body({ results, progressionRace }))
} finally {
  await db.close()
}
