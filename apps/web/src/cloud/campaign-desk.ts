import type { CampaignImage, ImageTicket } from '@vagabond/contracts/assets'
import type { CampaignPartyHero, CampaignRole } from '@vagabond/contracts/campaigns'
import { diffCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import type { DeskSnapshot } from '@vagabond/domain/gm-cloud'
import { isGmMapImage } from '@vagabond/domain/gm-table'
import type { GmMapAsset, GmTable } from '@vagabond/domain/gm-table'
import { loadCampaignDesk, sendCampaignDesk } from './campaign-transfer'
import type { CampaignTransfer } from './campaign-transfer'
import { CloudError, cloud } from './api'
import { deleteCampaignDraft, readCampaignDraft, writeCampaignDraft } from './campaign-draft'
import type { CampaignDraft } from './campaign-draft'
import { clearGmOriginalDrafts } from '../storage/gm-image-store'
import { clearGmOriginals, readGmOriginals, saveGmImageAssets } from '../storage/gm-map-library'
import { gmOriginal } from '../storage/gm-originals'
import type { GmOriginal } from '../storage/gm-originals'

const maxParallelImages = 4

const dataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const file = new FileReader()
  file.onload = () => typeof file.result === 'string' ? resolve(file.result) : reject(new Error('Invalid map response'))
  file.onerror = () => reject(new Error('Map could not be read'))
  file.readAsDataURL(blob)
})

async function batches<T>(items: readonly T[], each: (item: T) => Promise<void>) {
  for (let offset = 0; offset < items.length; offset += maxParallelImages) {
    await Promise.all(items.slice(offset, offset + maxParallelImages).map(each))
  }
}

const pathFor = (campaign: string) => '/campaigns/' + campaign

async function upload(path: string, account: string, blob: Blob, id: string, filename: string, originalOf?: string) {
  const result = await cloud<ImageTicket>(path + '/assets', {
    method: 'POST', account, data: { id, filename, bytes: blob.size, mimeType: blob.type, originalOf },
  })
  if (!result.upload) return
  const data = new FormData()
  data.append('cacheControl', '0')
  data.append('', blob)
  const response = await fetch(result.upload.url, { method: 'PUT', body: data, credentials: 'omit', headers: { 'x-upsert': 'false' } })
  // A prior attempt may have completed the PUT and lost its response. The finalizer verifies those same bytes.
  try { await cloud(path + '/assets/' + id + '/complete', { method: 'POST', account }) }
  catch (failure) { throw response.ok ? failure : new CloudError(response.status) }
}

async function loadImages(path: string, account: string, snapshot: DeskSnapshot, signal?: AbortSignal) {
  const refs = snapshot.head.mapLibrary ?? []
  const images = new Map<string, string>()
  if (!refs.length) return images
  const query = new URLSearchParams({ urls: refs.map(({ id }) => id).join(',') })
  const tickets = await cloud<{ items: { id: string; url: string; mimeType: string }[] }>(path + '/assets?' + query, { account, signal })
  const items = tickets?.items
  if (!Array.isArray(items) || items.length !== refs.length
    || items.some((item) => typeof item?.url !== 'string' || typeof item?.mimeType !== 'string')) {
    throw new Error('Invalid map download metadata')
  }
  await batches(items, async (item) => {
    const response = await fetch(item.url, { cache: 'no-store', credentials: 'omit', signal })
    if (!response.ok) throw new CloudError(response.status)
    const source = await dataUrl(new Blob([await response.blob()], { type: item.mimeType }))
    if (!isGmMapImage(source)) throw new Error('Invalid stored map')
    images.set(item.id, source)
  })
  return images
}

export type CampaignConnection = {
  id: string
  role: CampaignRole
  instance: string
  draft?: CampaignDraft
  recovery?: 'conflict' | 'maps-unavailable'
  name: string
  owner: string
  initialTable: GmTable
  cache: (table: GmTable) => Promise<unknown>
  clearCache: () => Promise<unknown>
  discardDraft: () => Promise<void>
  sharedHeroes: () => Promise<CampaignPartyHero[]>
  reload: (signal?: AbortSignal, retainDraft?: GmTable) => Promise<CampaignConnection>
  prepareImage: (asset: GmMapAsset, original?: File) => Promise<void>
  stageOriginals: (originals: readonly GmOriginal[]) => Promise<void>
  stagedOriginals: (assetIds: readonly string[]) => Promise<GmOriginal[]>
  backupOriginals: (assetIds: readonly string[], signal?: AbortSignal) => Promise<GmOriginal[]>
  save: (table: GmTable) => Promise<void>
}

const temporaryMapFailure = (error: unknown) => error instanceof TypeError
  || error instanceof CloudError && (error.status === 408 || error.status === 429 || error.status >= 500)

export async function connectCampaign(
  owner: string, id: string, signal?: AbortSignal, draftOverride?: CampaignDraft | null,
): Promise<CampaignConnection> {
  const path = pathFor(id)
  const originalScope = owner + ':' + id
  const [loaded, draft] = await Promise.all([loadCampaignDesk(path, owner, signal),
    draftOverride === undefined ? readCampaignDraft(owner, id).catch(() => undefined) : draftOverride ?? undefined])
  let recovery: CampaignConnection['recovery'] = draft && draft.revision !== loaded.campaign.revision ? 'conflict' : undefined
  let images: Map<string, string> | undefined
  if (!recovery) {
    try { images = await loadImages(path, owner, loaded.desk, signal) }
    catch (error) {
      signal?.throwIfAborted()
      if (draftOverride !== undefined || !draft || !temporaryMapFailure(error)) throw error
      recovery = 'maps-unavailable'
    }
  }
  signal?.throwIfAborted()
  const initialTable = images ? restoreCloudDesk(loaded.desk, images) : draft?.table
  if (!initialTable) throw new Error('The saved campaign cannot be restored.')
  let revision = loaded.campaign.revision
  let snapshot = recovery ? loaded.desk : splitCloudDesk(initialTable)
  const uploaded = new Set(images?.keys())
  const requireCloudBaseline = () => {
    if (recovery) throw new CloudError(recovery === 'conflict' ? 409 : 503)
  }
  let pending: { id: string; table: GmTable; next: DeskSnapshot; transfer?: CampaignTransfer } | undefined
  const prepareImage: CampaignConnection['prepareImage'] = async (asset, original) => {
    requireCloudBaseline()
    if (!uploaded.has(asset.id)) {
      const file = await (await fetch(asset.src)).blob()
      await upload(path, owner, file, asset.id, asset.name)
      uploaded.add(asset.id)
    }
    if (!original) return
    const { id } = await gmOriginal(asset.id, original)
    await upload(path, owner, original, id, original.name, asset.id)
  }
  const backupOriginals: CampaignConnection['backupOriginals'] = async (assetIds, signal) => {
    if (!assetIds.length) return []
    const staged = await readGmOriginals(assetIds, originalScope)
    const originals = new Map(staged.map((original) => [original.id, original]))
    const { items } = await cloud<{ items: CampaignImage[] }>(path + '/assets', { account: owner, signal })
    const wanted = new Set(assetIds)
    const remote = items.filter(({ id, originalOf, status }) => originalOf && wanted.has(originalOf) && status === 'ready' && !originals.has(id))
    for (let offset = 0; offset < remote.length; offset += maxParallelImages) {
      const query = new URLSearchParams({ urls: remote.slice(offset, offset + maxParallelImages).map(({ id }) => id).join(',') })
      const { items: tickets } = await cloud<{ items: (CampaignImage & { url: string })[] }>(path + '/assets?' + query, { account: owner, signal })
      await Promise.all(tickets.map(async (ticket) => {
        const download = await fetch(ticket.url, { cache: 'no-store', credentials: 'omit', signal })
        if (!download.ok) throw new CloudError(download.status)
        const blob = await download.blob()
        const original = await gmOriginal(ticket.originalOf!, new File([blob], ticket.filename, { type: ticket.mimeType }))
        if (original.id !== ticket.id || blob.size !== ticket.bytes) throw new Error('Invalid original image download')
        originals.set(original.id, original)
      }))
    }
    if (remote.some(({ id }) => !originals.has(id))) throw new Error('Incomplete original image download')
    return [...originals.values()]
  }
  const save = async (table: GmTable): Promise<void> => {
    requireCloudBaseline()
      // Replay a previously unacknowledged request with the same payload and identifier.
      const attempt = pending ?? { id: crypto.randomUUID(), table, next: splitCloudDesk(table) }
      const patch = diffCloudDesk(snapshot, attempt.next)
      const maps = new Map(attempt.table.mapLibrary?.map((asset) => [asset.id, asset]))
      const originals = await readGmOriginals([...maps.keys()], originalScope)
      for (const original of originals) await prepareImage(maps.get(original.assetId)!, original.file)
      await clearGmOriginals(originals, originalScope).catch(() => undefined)
      if (!patch.head && !patch.sessions.length && !patch.encounters.length) return
      await batches(attempt.table.mapLibrary ?? [], (image) => prepareImage(image))
      pending = attempt
      const result = await sendCampaignDesk(path, owner, revision, patch, attempt)
      if (result.revision !== revision + 1) throw new CloudError(409)
      revision = result.revision
      snapshot = attempt.next
      pending = undefined
      if (attempt.table !== table) await save(table)
  }
  return {
    id, role: loaded.campaign.role, owner, initialTable, name: loaded.campaign.name, recovery, draft, instance: crypto.randomUUID(),
    cache: (table) => writeCampaignDraft(owner, id, { table, revision: recovery && draft ? draft.revision : revision }),
    clearCache: () => deleteCampaignDraft(owner, id),
    discardDraft: async () => {
      await deleteCampaignDraft(owner, id)
      await clearGmOriginalDrafts(originalScope)
    },
    reload: (signal, retainDraft) => connectCampaign(owner, id, signal,
      retainDraft ? { table: retainDraft, revision: draft?.revision ?? revision } : null),
    sharedHeroes: () => cloud<CampaignPartyHero[]>(path + '/heroes', { account: owner }),
    prepareImage, save, backupOriginals,
    stageOriginals: (originals) => saveGmImageAssets([], originals, originalScope),
    stagedOriginals: (assetIds) => readGmOriginals(assetIds, originalScope),
  }
}
