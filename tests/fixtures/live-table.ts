
import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { PGlite } from '@electric-sql/pglite'
import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import type { ImageTicket } from '@vagabond/contracts/assets'
import { campaignImageBucket, campaignOriginalBucket } from '@vagabond/contracts/assets'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { playCreatureProfiles } from '@vagabond/domain/play-creatures'
import { gmGenerateFootprint } from '@vagabond/domain/gm-footprint'
import type { GmToken } from '@vagabond/domain/gm-table'
import { identityServices } from '@vagabond/server/identity'
import { errorResponse } from '@vagabond/server/http'
import { serveRequest } from '@vagabond/server/node-http'
import { handleRequest } from '@vagabond/server/router'
import { advancedPlayClass } from './class-play'
import { presentationFixture } from './gm-presentation'
import { largeDemoHero, makeLargeDemo } from './live-table-large'
import { initializeCampaignDatabase, isolatedCampaignEnvironment, isolatedCampaignStorage, queryCampaignDatabase,
  nativeCampaignDatabase, startIsolatedIdentity } from './isolated-campaign'
import type { CampaignObjectStore } from './isolated-campaign'

export const demoAccounts = {
  gm: '00000000-0000-4000-8000-000000000001',
  player: '00000000-0000-4000-8000-000000000002',
  second: '00000000-0000-4000-8000-000000000003',
  outsider: '00000000-0000-4000-8000-000000000004',
}
type Role = keyof typeof demoAccounts
const roles = Object.keys(demoAccounts) as Role[]
export const demoName = 'Pátio das Marés'
export const demoCampaign = 'Piloto · Mesa ao Vivo'
export const demoPorts = [5173, 5174, 5175]

export async function startLiveDatabase(origins: readonly string[], beforeRpc?: (name: string) => Promise<void>,
  { spritePreview = false, largeEncounters = false, postgres, objectStore }: { spritePreview?: boolean; largeEncounters?: boolean; postgres?: string; objectStore?: CampaignObjectStore } = {}) {
  const local = postgres ? undefined : new PGlite()
  const db = local ?? nativeCampaignDatabase(postgres!)
  await initializeCampaignDatabase(db, Object.values(demoAccounts))
  const identity = await startIsolatedIdentity(local ?? postgres!, Object.values(demoAccounts), origins[0])
  await db.query('insert into private.gm_accounts values ($1)', [demoAccounts.gm])
  await db.query('insert into private.hero_directory_admins values ($1)', [demoAccounts.gm])
  const storage = isolatedCampaignStorage(objectStore)
  let api = ''
  const serviceSecret = 'sb_secret_' + randomBytes(32).toString('base64url')
  let pendingApi: Promise<void> = Promise.resolve()
  const environments = new Map<string, typeof identity.environment>()
  const usedEnvironments = new Set<typeof identity.environment>()
  const server = createServer((incoming, outgoing) => {
    void serveRequest(incoming, outgoing, async (request) => {
      const url = new URL(request.url)
      try {
        if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/storage/v1/')) {
          const service = request.headers.get('apikey') === serviceSecret
          const forwarded = new Request(isolatedCampaignEnvironment.SUPABASE_URL + url.pathname + url.search, request)
          if (service) forwarded.headers.set('apikey', isolatedCampaignEnvironment.SUPABASE_SECRET_KEY)
          else forwarded.headers.delete('apikey')
          const webOrigin = request.headers.get('Origin')
          const cors = webOrigin && origins.includes(webOrigin) ? {
            'Access-Control-Allow-Origin': webOrigin, 'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
            'Access-Control-Allow-Headers': 'content-type,x-upsert', 'Vary': 'Origin',
          } : undefined
          if (request.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors })
          if (url.pathname.startsWith('/rest/v1/')) return queryCampaignDatabase(db, forwarded, beforeRpc)
          const stored = await storage.handle(forwarded)
          const headers = new Headers(stored.headers)
          for (const [name, value] of Object.entries(cors ?? {})) headers.set(name, value)
          return new Response(stored.body, { status: stored.status, headers })
        }
        const proxyHost = incoming.headers.host ?? ''
        const webOrigin = request.headers.get('Origin')
        const directHost = api && new URL(api).host
        const directOrigin = proxyHost === directHost && webOrigin && origins.includes(webOrigin) ? webOrigin : undefined
        const env = environments.get(directOrigin ? new URL(directOrigin).host : proxyHost)
        if (!env) return new Response(null, { status: 404 })
        usedEnvironments.add(env)
        // The socket fixture shares PGlite's single PostgreSQL session. Queue
        // API entry points, while allowing each request's own RPC to finish.
        if (postgres) return handleRequest(request, env)
        const result = pendingApi.then(() => handleRequest(request, env))
        pendingApi = result.then(() => undefined, () => undefined)
        return await result
      } catch (error) {
        console.error('Local live-table fixture request failed', error)
        return errorResponse(error)
      }
    }).catch(() => {
      if (!outgoing.headersSent) outgoing.statusCode = 500
      outgoing.end()
    })
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  api = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  for (const origin of origins) {
    environments.set(new URL(origin).host, { ...identity.environment, BETTER_AUTH_URL: origin, SUPABASE_URL: api, SUPABASE_SECRET_KEY: serviceSecret })
  }
  const close = async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await Promise.all([...usedEnvironments].map((env) => identityServices(env)?.pool.end()))
    await identity.close()
    await db.close()
  }
  const call = (role: Role | undefined, path: string, method = 'GET', body?: unknown, headers?: HeadersInit) => {
    const origin = origins[Math.min(role ? roles.indexOf(role) : 0, origins.length - 1)]
    const outgoing = new Headers(headers)
    outgoing.set('Host', new URL(origin).host)
    outgoing.set('Origin', origin)
    if (role) outgoing.set('Cookie', identity.cookies.get(demoAccounts[role])!)
    if (!outgoing.has('Idempotency-Key')) outgoing.set('Idempotency-Key', randomUUID())
    if (body !== undefined) outgoing.set('Content-Type', 'application/json')
    return fetch(api + '/api/v1' + path, { method, headers: outgoing, body: body !== undefined ? JSON.stringify(body) : undefined })
  }
  async function expectJson<T>(response: Response) {
    assert.ok(response.ok, 'Expected successful response, got ' + response.status + ': ' + (response.ok ? '' : await response.text()))
    return response.json() as Promise<T>
  }

  try {
    const campaign = await expectJson<CampaignSummary>(await call('gm', '/campaigns', 'POST', { name: demoCampaign }))
    const path = '/campaigns/' + campaign.id
    const raw = await readFile(new URL('../../docs/example-hazel.json', import.meta.url), 'utf8')
    const backup = readCharacterBackup(raw)
    assert.ok('backup' in backup)
    const heroes: HeroRecord[] = []
    const wizard = advancedPlayClass('wizard', 1)
    let nilo = { ...backup.backup.state, name: 'Nilo' }
    if (largeEncounters) {
      const dog = playCreatureProfiles.get('dog-medium')!
      nilo = { ...nilo, trainings: { 0: 'leadership', 1: 'survival' },
        progress: { method: 'quick', xp: 15, milestones: 0, advances: [
          { method: 'quick', choices: { stat: 'presence' } },
          { method: 'quick', choices: { perk: { id: 'animal-companion' } } },
        ] },
        tracking: { ...nilo.tracking, creatures: { companion: { profileId: dog.id, name: 'Fagulha', hp: dog.hp } } } }
      assert.equal(deriveCharacter(nilo).countPerk('animal-companion'), 1)
    }
    for (const [index, role] of (['player', 'second'] as const).entries()) {
      await expectJson(await call('gm', path + '/members', 'POST', { userId: demoAccounts[role], role: 'player' }))
      const record = await expectJson<HeroRecord>(await call(role, '/heroes', 'POST', {
        estado: index === 0 ? { ...wizard, name: 'Lia', ...(spritePreview && { gender:'feminine', appearance:{hair:'cascade',outfit:'dancer',hornShape:'swept',hornColor:'ice'} }), ancestry: 'fiend', resistance: '', spells: { ...wizard.spells, ancestry: 'gas' } }
          : nilo,
      }))
      heroes.push(record)
      await expectJson(await call(role, path + '/heroes', 'POST', { heroId: record.id }))
    }

    if (largeEncounters) {
      const barbarian = advancedPlayClass('barbarian', 2)
      const druid = advancedPlayClass('druid', 7)
      for (const [role, estado] of [
        ['player', { ...barbarian, name: 'Mara', tracking: { ...barbarian.tracking, fatigue: 3 } }],
        ['second', { ...druid, name: 'Iara' }],
      ] as const) {
        const record = await expectJson<HeroRecord>(await call(role, '/heroes', 'POST', { estado }))
        heroes.push(record)
        await expectJson(await call(role, path + '/heroes', 'POST', { heroId: record.id }))
      }
    }

    const mimeType = 'image/png'
    async function uploadImage(image: Buffer, name: string, id: string, originalOf?: string) {
      const bucket = originalOf ? campaignOriginalBucket : campaignImageBucket
      const { upload } = await expectJson<ImageTicket>(await call('gm', path + '/assets', 'POST', {
        id, originalOf, filename: name, bytes: image.length, mimeType,
      }))
      assert.ok(upload?.url.includes('/object/upload/sign/'))
      const form = new FormData()
      form.append('', new Blob([image], { type: mimeType }))
      const stored = await fetch(upload.url, { method: 'PUT', body: form, headers: { 'x-upsert': 'false' } })
      assert.ok(stored.ok, 'Could not upload the demonstration map to ' + bucket)
      await expectJson(await call('gm', path + '/assets/' + id + '/complete', 'POST'))
    }
    async function addMap(name: string, image: Buffer) {
      const src = 'data:' + mimeType + ';base64,' + image.toString('base64')
      const id = createHash('sha256').update(src).digest('hex')
      await uploadImage(image, name + '.png', id)
      return { id, name, src }
    }
    const image = await readFile(new URL('./live-table-courtyard.png', import.meta.url))
    const map = await addMap(demoName, image)
    const { id: preview, src } = map
    const original = createHash('sha256').update(preview).update(image).digest('hex')
    await uploadImage(image, 'Original privado.png', original, preview)

    const { table, session, encounter, hero, creature } = presentationFixture()
    session.encounters = [encounter]
    session.name = 'Travessia costeira'
    table.mapLibrary = [map]
    table.heroes = heroes.map((record, index) => {
      const character = deriveCharacter(record.estado)
      const base = { ...hero, id: index + 1, name: record.name, cloudHeroId: record.id, conditions: [],
        ancestry: character.ancestry?.name ?? '', heroClass: character.heroClass?.name ?? '', level: character.level,
        combat: gmHeroCombat(character, record.estado.tracking), color: (['green', 'blue', 'red', 'purple'] as const)[index] }
      return largeEncounters ? largeDemoHero(record, base) : base
    })
    const base = { width: 1, height: 1, color: 'ink', symbol: 'initials' } as const
    const footprint = gmGenerateFootprint('elongated', 2, 12)!
    const tokens: GmToken[] = [
      { ...base, id: 1, kind: 'hero', name: 'Lia', heroId: 1, speeds: { walk: 40 }, x: 2, y: 6 },
      { ...base, id: 2, kind: 'hero', name: 'Nilo', heroId: 2, x: 3, y: 7 },
      { ...base, id: 3, ...footprint, facing: 'east', kind: 'npc', name: 'Bruma', enemyId: 1, speeds: { walk: 20 }, x: 4, y: 6 },
      { ...base, id: 4, kind: 'enemy', name: 'Sentinela', enemyId: 2, x: 7, y: 2 },
      { ...base, id: 5, kind: 'enemy', name: 'Batedor', enemyId: 3, x: 8, y: 4 },
      { ...base, id: 6, kind: 'enemy', name: 'Espião secreto', enemyId: 4, x: 8, y: 6 },
    ].map((token) => ({ ...token, instanceId: randomUUID() })) as GmToken[]
    Object.assign(encounter, {
      name: demoName,
      notes: 'GM_SECRET: a sentinela esconde a passagem.',
      heroIds: [1, 2],
      tokens,
      enemies: [
        { ...creature, id: 1, name: 'Bruma', profileId: 'bat-giant', kind: 'npc', color: 'purple', symbol: 'paw' },
        { ...creature, id: 2, name: 'Sentinela', color: 'red' },
        { ...creature, id: 3, name: 'Batedor', color: 'amber' },
        { ...creature, id: 4, name: 'Espião secreto' },
      ],
      underlay: { src, assetId: preview, x: 0, y: 0, width: 12, height: 9, scale: 100 },
      overlays: encounter.overlays?.map((overlay) => ({ ...overlay, instanceId: randomUUID(), origin: { x: 7, y: 3 } })),
    })
    if (largeEncounters) {
      const large = await makeLargeDemo(table.heroes, addMap)
      session.encounters.push(...large.encounters)
      session.activeEncounter = large.encounters[1].id
      session.nextEncounterId = large.encounters.at(-1)!.id + 1
      table.mapLibrary.push(...large.maps)
    }
    const saved = await expectJson<CampaignSummary>(await call('gm', path, 'PATCH', {
      revision: campaign.revision, desk: splitCloudDesk(table),
    }))
    return {
      api, db, call, close, campaign: saved, path, preview, original, table, heroes, demoAccounts,
      credentials: Object.fromEntries(roles.map((role) => [role, identity.credentials.get(demoAccounts[role])!])),
      desk: async () => expectJson<CampaignDesk>(await call('gm', path + '/desk')),
    }
  } catch (error) {
    await close()
    throw error
  }
}
