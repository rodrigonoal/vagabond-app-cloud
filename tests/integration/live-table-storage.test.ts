import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { expect, test } from 'vitest'
import type { CampaignSummary } from '@vagabond/contracts/campaigns'
import type { LiveScene } from '@vagabond/contracts/live-table'
import { campaignImageBucket, campaignOriginalBucket } from '@vagabond/contracts/assets'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { demoAccounts, startLiveDatabase } from '../fixtures/live-table'

const endpoint = process.env.VAGABOND_LIVE_TEST_S3
const sdkManifest = process.env.VAGABOND_LIVE_TEST_S3_MANIFEST
const passwordFile = process.env.VAGABOND_LIVE_TEST_S3_PASSWORD_FILE

type StorageClient = { send(command: unknown): Promise<{
  Body?: { transformToByteArray(): Promise<Uint8Array> }; ContentType?: string
}>; destroy(): void }
type StorageSdk = {
  S3Client: new (options: object) => StorageClient
  GetObjectCommand: new (input: object) => unknown
  PutObjectCommand: new (input: object) => unknown
  DeleteObjectCommand: new (input: object) => unknown
}

test.skipIf(!endpoint || !sdkManifest || !passwordFile)('approved Live Table maps use a real private S3 backing store', async () => {
  const local = new URL(endpoint!)
  if (local.protocol !== 'http:' || local.hostname !== '127.0.0.1' || local.pathname !== '/' ||
    local.username || local.password || local.search || local.hash) throw new Error('Use an isolated loopback S3 server.')
  const aws = createRequire(sdkManifest!)('@aws-sdk/client-s3') as StorageSdk
  const accessKeyId = 'vagabond-local-validation'
  const secretAccessKey = (await readFile(passwordFile!, 'utf8')).trim()
  const provider = new aws.S3Client({
    endpoint, region: 'us-east-1', forcePathStyle: true, credentials: { accessKeyId, secretAccessKey },
  })
  const bucket = 'vagabond-validation'
  const prefix = 'live-table-' + randomUUID() + '/'
  const keys = new Set<string>()
  const object = (key: string) => ({ Bucket: bucket, Key: prefix + key })
  let objectReads = 0
  const objectStore = {
    async get(key: string) {
      objectReads++
      try {
        const response = await provider.send(new aws.GetObjectCommand(object(key)))
        if (response.Body) return new Blob([new Uint8Array(await response.Body.transformToByteArray())], { type: response.ContentType })
      } catch (error) {
        if (!(error instanceof Error && (error.name === 'NoSuchKey' || error.name === 'NotFound'))) throw error
      }
    },
    async put(key: string, file: Blob) {
      await provider.send(new aws.PutObjectCommand({ ...object(key), Body: Buffer.from(await file.arrayBuffer()), ContentType: file.type }))
      keys.add(key)
    },
    async delete(key: string) {
      await provider.send(new aws.DeleteObjectCommand(object(key)))
      return keys.delete(key)
    },
  }
  const pilot = await startLiveDatabase(['http://127.0.0.1:44517'], undefined, { objectStore, largeEncounters: true })
  const evidence: Record<string, unknown> = {}
  const digest = (id: string) => createHash('sha256').update(id).digest('base64url')
  try {
    const { call, desk, campaign, path, preview, original } = pilot
    const mainOperator = '/live/campaigns/' + campaign.id
    const opened = await call('gm', mainOperator, 'POST', {
      revision: campaign.revision, sessionKey: 1, encounterKey: 1, background: false, areas: [], pawns: [],
    })
    expect(opened.status).toBe(201)
    const room = '/live/' + (await opened.json()).id
    const map = room + '/map?v=' + digest(preview)
    expect((await call('player', map)).status).toBe(404)
    const { room: { version } } = await (await call('gm', mainOperator)).json()
    expect((await call('gm', room + '/publication', 'POST', {
      background: true, areas: [], pawns: [], revision: (await desk()).campaign.revision, version,
    })).status).toBe(200)
    const scene = await (await call('player', room)).json() as LiveScene
    expect(scene.background?.src).toBe('/api/v1' + map)
    expect(JSON.stringify(scene)).not.toContain(preview)
    expect(JSON.stringify(scene)).not.toContain(original)
    expect(JSON.stringify(scene)).not.toContain(accessKeyId)
    expect(JSON.stringify(scene)).not.toContain(secretAccessKey)
    const image = await call('player', map)
    expect(image.status).toBe(200)
    expect(image.headers.get('Cache-Control')).toBe('private, no-store')
    expect(image.headers.get('Content-Type')).toBe('image/png')
    const bytes = Buffer.from(await image.arrayBuffer())
    const originalBytes = await readFile(new URL('../fixtures/live-table-courtyard.png', import.meta.url))
    expect(bytes.equals(originalBytes)).toBe(true)
    const readsBeforeDenial = objectReads
    const unauthenticated = await call(undefined, map)
    expect(unauthenticated.status).toBe(401)
    const outsider = await call('outsider', map)
    expect(outsider.status).toBe(404)
    const privateOriginal = await call('player', room + '/map?v=' + digest(original))
    expect(privateOriginal.status).toBe(404)
    expect((await call('player', path + '/assets?urls=' + original)).status).toBe(404)
    const hidden = (await desk()).desk.head.mapLibrary!.find(({ id }) => id !== preview)!
    expect((await call('player', room + '/map?v=' + digest(hidden.id))).status).toBe(404)
    expect(objectReads).toBe(readsBeforeDenial)

    const outside = await (await call('gm', '/campaigns', 'POST', { name: 'Isolated private map boundary' })).json() as CampaignSummary
    const otherPath = '/campaigns/' + outside.id
    const privateBytes = await readFile(new URL('../fixtures/live-table-dungeon.png', import.meta.url))
    const src = 'data:image/png;base64,' + privateBytes.toString('base64')
    const foreign = createHash('sha256').update(src).digest('hex')
    const ticket = await call('gm', otherPath + '/assets', 'POST', {
      id: foreign, filename: 'Private validation map.png', bytes: privateBytes.length, mimeType: 'image/png',
    })
    expect(ticket.status).toBe(201)
    const { upload } = await ticket.json()
    const form = new FormData()
    form.append('', new Blob([privateBytes], { type: 'image/png' }))
    expect((await fetch(upload.url, { method: 'PUT', body: form })).ok).toBe(true)
    expect((await call('gm', otherPath + '/assets/' + foreign + '/complete', 'POST')).ok).toBe(true)
    const table = initialGmTable()
    const otherMap = { id: foreign, name: 'Private validation map', src }
    const encounter = table.sessions[0].encounters[0]
    table.mapLibrary = [otherMap]
    encounter.underlay = { src, assetId: foreign, width: 40, height: 30, x: 0, y: 0, scale: 100 }
    const otherDesk = await call('gm', otherPath, 'PATCH', { revision: outside.revision, desk: splitCloudDesk(table) })
    expect(otherDesk.status).toBe(200)
    const foreignRoom = await call('gm', '/live/campaigns/' + outside.id, 'POST', {
      revision: (await otherDesk.json()).revision, sessionKey: 1, encounterKey: 1, background: true, areas: [], pawns: [],
    })
    expect(foreignRoom.status).toBe(201)
    const foreignMap = '/live/' + (await foreignRoom.json()).id + '/map?v=' + digest(foreign)
    const foreignReadCount = objectReads
    expect((await call('player', foreignMap)).status).toBe(404)
    expect((await call('player', room + '/map?v=' + digest(foreign))).status).toBe(404)
    expect(objectReads).toBe(foreignReadCount)

    const directKey = prefix + campaignImageBucket + '/' + campaign.id + '/' + preview
    const directOriginal = prefix + campaignOriginalBucket + '/' + campaign.id + '/' + original
    const directStatuses = await Promise.all([directKey, directOriginal].map(async (key) => (await fetch(local.origin + '/' + bucket + '/' + key)).status))
    expect(directStatuses).toEqual([403, 403])
    expect((await call('gm', path + '/members/' + demoAccounts.player, 'DELETE')).status).toBe(200)
    const finalReads = objectReads
    const revoked = await call('player', map)
    expect(revoked.status).toBe(404)
    expect(objectReads).toBe(finalReads)
    Object.assign(evidence, { backing: 'SeaweedFS S3 with private credentials', transport: 'test Supabase Storage API adapter',
      published: image.status, bytes: bytes.length, anonymous: unauthenticated.status, outsider: outsider.status,
      original: privateOriginal.status, unpublished: 404, unrelatedCampaign: 404, unsignedDirect: directStatuses,
      revoked: revoked.status, blockedRequestsReadStorage: false })
  } finally {
    await pilot.close()
    await Promise.all([...keys].map((key) => objectStore.delete(key)))
    provider.destroy()
    if (process.env.VAGABOND_LIVE_NATIVE_EVIDENCE) {
      await mkdir('docs/ui-review/live-table-readiness', { recursive: true })
      await writeFile('docs/ui-review/live-table-readiness/storage.json', JSON.stringify(evidence, null, 2))
    }
  }
}, 90_000)
