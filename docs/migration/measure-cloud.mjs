import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { performance } from 'node:perf_hooks'
import pg from 'pg'
import { invitationDigest, identityServices } from '@vagabond/server/identity'
import { serveRequest } from '@vagabond/server/node-http'
import { handleRequest } from '@vagabond/server/router'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initializeCampaignDatabase, isolatedCampaignEnvironment, isolatedCampaignStorage, queryCampaignDatabase } from '../../tests/fixtures/isolated-campaign'

const output = process.argv[2]
const connectionString = process.env.VAGABOND_BENCH_DATABASE_URL
if (!output || !connectionString) throw new Error('Provide an output file and the URL of a disposable local PostgreSQL cluster in VAGABOND_BENCH_DATABASE_URL.')
const database = new URL(connectionString)
assert.equal(database.protocol, 'postgresql:')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.pathname, '/postgres')
assert.ok(database.port && database.port !== '5432', 'Use a dedicated benchmark port.')

const example = JSON.parse(await readFile(new URL('../example-hazel.json', import.meta.url), 'utf8'))
const postgres = new pg.Pool({ connectionString, max: 4, connectionTimeoutMillis: 4_000 })
const db = {
  exec: (sql) => postgres.query(sql),
  query: (sql, args) => postgres.query(sql, args),
  async transaction(run) {
    const client = await postgres.connect()
    try {
      await client.query('begin')
      const result = await run({ exec: (sql) => client.query(sql), query: (sql, args) => client.query(sql, args) })
      await client.query('commit')
      return result
    } catch (error) {
      await client.query('rollback')
      throw error
    } finally { client.release() }
  },
}
const server = createServer((incoming, outgoing) => {
  void serveRequest(incoming, outgoing, (request) => handleRequest(request, environment)).catch(() => outgoing.destroy())
})
const storage = isolatedCampaignStorage()
const fetchHttp = globalThis.fetch
const actors = Array.from({ length: 32 }, () => randomUUID())
const image = new Blob([Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4tX3KfwAHeQMVXn++dwAAAABJRU5ErkJggg==', 'base64',
)], { type: 'image/png' })
const imageSource = 'data:image/png;base64,' + Buffer.from(await image.arrayBuffer()).toString('base64')
const assetId = createHash('sha256').update(imageSource).digest('hex')
const originalDesk = splitCloudDesk(initialGmTable())
let environment
let identity
let upstreamTimes = []

const quantile = (samples, p) => {
  const sorted = [...samples].sort((a, b) => a - b)
  return Math.round((sorted[Math.ceil(sorted.length * p) - 1] ?? 0) * 100) / 100
}

async function call(session, path, method = 'GET', body, expected = 200) {
  const response = await fetchHttp(environment.BETTER_AUTH_URL + '/api/v1' + path, {
    method,
    headers: {
      Cookie: session.cookie, Origin: environment.BETTER_AUTH_URL, 'X-Vagabond-Account': session.actor,
      'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const result = await response.json()
  assert.equal(response.status, expected, method + ' ' + path + ' returned ' + (result.error?.code ?? response.status))
  return result
}

async function seed(actor, index) {
  const username = 'bench.' + index
  const password = randomBytes(24).toString('base64url')
  const digest = invitationDigest(randomBytes(32).toString('base64url'))
  await postgres.query("insert into vagabond_identity.invitation (digest, expires_at, account_id) values ($1, now() + interval '1 hour', $2)", [digest, actor])
  await identity.auth.api.signUpEmail({ body: { name: username, email: username + '@benchmark.invalid', username, password, invitationDigest: digest } })
  const login = await identity.auth.api.signInUsername({ body: { username, password }, asResponse: true })
  assert.equal(login.status, 200)
  assert.equal((await login.json()).user.id, actor)
  await postgres.query('insert into private.gm_accounts (account_id) values ($1)', [actor])
  const session = { actor, cookie: login.headers.getSetCookie()[0].split(';', 1)[0] }
  session.hero = await call(session, '/heroes/import', 'POST', example, 201)
  const campaign = await call(session, '/campaigns', 'POST', { name: 'Isolated benchmark' }, 201)
  session.campaign = campaign
  const assets = '/campaigns/' + campaign.id + '/assets'
  const { upload } = await call(session, assets, 'POST', { id: assetId, filename: 'map.png', bytes: image.size, mimeType: image.type }, 201)
  const form = new FormData()
  form.append('', image)
  assert.equal((await globalThis.fetch(upload.url, { method: 'PUT', body: form })).status, 200)
  await call(session, assets + '/' + assetId + '/complete', 'POST')
  return session
}

const operations = {
  search: (session) => call(session, '/rules/search?q=forca&limit=20'),
  derive: (session) => call(session, '/characters/derive', 'POST', { estado: session.hero.estado }),
  session: (session) => call(session, '/account'),
  hero: (session) => call(session, '/heroes/' + session.hero.id),
  async saveHero(session, index) {
    session.hero = await call(session, '/heroes/' + session.hero.id, 'PATCH', {
      revision: session.hero.revision, estado: { ...session.hero.estado, notes: 'Benchmark ' + index },
    })
  },
  campaign: (session) => call(session, '/campaigns/' + session.campaign.id + '/desk'),
  async saveEncounter(session, index) {
    const current = originalDesk.encounters[0]
    session.campaign = await call(session, '/campaigns/' + session.campaign.id, 'PATCH', {
      revision: session.campaign.revision,
      desk: { sessions: [], encounters: [{ ...current, state: { ...current.state, notes: 'Benchmark ' + index } }] },
    })
  },
  async map(session) {
    const signed = await call(session, '/campaigns/' + session.campaign.id + '/assets?urls=' + assetId)
    const downloaded = await globalThis.fetch(signed.items[0].url)
    assert.equal(downloaded.status, 200)
    assert.equal((await downloaded.arrayBuffer()).byteLength, image.size)
  },
}

try {
  const existing = await postgres.query("select exists (select 1 from pg_roles where rolname in ('anon','authenticated','service_role','vagabond_reader')) as found")
  assert.equal(existing.rows[0].found, false, 'Use a fresh disposable PostgreSQL cluster.')
  await initializeCampaignDatabase(db, actors)
  const { rows } = await postgres.query('show server_version')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  environment = {
    ...isolatedCampaignEnvironment, DATABASE_URL: connectionString,
    BETTER_AUTH_URL: 'http://127.0.0.1:' + server.address().port, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  }
  identity = identityServices(environment)
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init)
    if (new URL(request.url).origin !== isolatedCampaignEnvironment.SUPABASE_URL) return fetchHttp(input, init)
    if (new URL(request.url).pathname.startsWith('/storage/')) return storage.handle(request)
    const started = performance.now()
    try { return await queryCampaignDatabase(db, request) }
    finally { upstreamTimes.push(performance.now() - started) }
  }
  const sessions = []
  for (const [index, actor] of actors.entries()) sessions.push(await seed(actor, index))
  const actions = Object.entries(operations)
  const results = []
  for (const users of [1, 5, 10, 21, 32]) {
    const started = performance.now()
    const cpu = process.cpuUsage()
    upstreamTimes = []
    let peakPoolWait = 0
    const poolSamples = setInterval(() => { peakPoolWait = Math.max(peakPoolWait, identity.pool.waitingCount, postgres.waitingCount) }, 2)
    let samples
    try {
      samples = (await Promise.all(sessions.slice(0, users).map(async (session) => {
        const samples = []
        for (let index = 0; index < 24; index++) {
          const [name, run] = actions[index % actions.length]
          const start = performance.now()
          await run(session, users + '-' + index)
          samples.push({ name, ms: performance.now() - start })
        }
        return samples
      }))).flat()
    } finally { clearInterval(poolSamples) }
    const used = process.cpuUsage(cpu)
    const times = samples.map(({ ms }) => ms)
    results.push({
      users, operations: samples.length, errors: 0, elapsedMs: Math.round(performance.now() - started),
      p50Ms: quantile(times, .5), p95Ms: quantile(times, .95), processCpuMs: Math.round((used.user + used.system) / 1000),
      rssMiB: Math.round(process.memoryUsage.rss() / 2 ** 20), peakPoolWait,
      writeTransportP95Ms: quantile(upstreamTimes, .95),
      operationP95Ms: Object.fromEntries(actions.map(([name]) => [name, quantile(samples.filter((sample) => sample.name === name).map(({ ms }) => ms), .95)])),
    })
  }
  const session = sessions[0]
  const path = '/heroes/' + session.hero.id + '/level-up'
  const body = { revision: session.hero.revision, level: 2, method: 'manual', choices: { stat: 'might' } }
  const race = await Promise.allSettled([call(session, path, 'POST', body), call(session, path, 'POST', body)])
  assert.equal(race.filter(({ status }) => status === 'fulfilled').length, 1)
  const conflict = race.find(({ status }) => status === 'rejected')
  assert.match(conflict.reason.message, /returned CONFLICT/)
  const report = { engine: rows[0].server_version, operationsPerUser: 24, results, progressionRace: [200, 409] }
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally {
  globalThis.fetch = fetchHttp
  if (server.listening) await new Promise((resolve) => server.close(resolve))
  await identity?.pool.end()
  await postgres.end()
}
