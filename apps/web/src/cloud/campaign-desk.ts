import type { SupabaseClient } from '@supabase/supabase-js'
import { campaignImageBucket, campaignOriginalBucket } from '@vagabond/contracts/assets'
import type { ImageTicket } from '@vagabond/contracts/assets'
import type { CampaignPartyHero } from '@vagabond/contracts/campaigns'
import { diffCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import type { DeskSnapshot } from '@vagabond/domain/gm-cloud'
import { isGmMapImage } from '@vagabond/domain/gm-table'
import type { GmMapAsset, GmTable } from '@vagabond/domain/gm-table'
import { loadCampaignDesk, sendCampaignDesk } from './campaign-transfer'
import type { CampaignTransfer } from './campaign-transfer'
import { CloudError, cloud } from './api'
import { deleteCampaignDraft, readCampaignDraft, writeCampaignDraft } from './campaign-draft'
import type { CampaignDraft } from './campaign-draft'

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

async function accessToken(client: SupabaseClient, owner: string) {
  const result = await client.auth.getSession()
  const session = result.data.session
  if (result.error || !session || session.user.id !== owner) throw new CloudError(401)
  return session.access_token
}

const pathFor = (campaign: string) => '/campaigns/' + campaign

async function upload(client: SupabaseClient, path: string, token: string, blob: Blob, id: string, filename: string, originalOf?: string) {
  const result = await cloud<ImageTicket>(path + '/assets', {
    method: 'POST', token, data: { id, filename, bytes: blob.size, mimeType: blob.type, originalOf },
  })
  if (!result.upload) return
  const destination = result.upload
  const { error } = await client.storage.from(originalOf ? campaignOriginalBucket : campaignImageBucket).uploadToSignedUrl(destination.path, destination.token, blob,
    { contentType: blob.type, upsert: false })
  // A prior attempt may have completed the PUT and lost its response. The finalizer verifies those same bytes.
  try { await cloud(path + '/assets/' + id + '/complete', { method: 'POST', token }) }
  catch (failure) { throw error ?? failure }
}

async function loadImages(path: string, token: string, snapshot: DeskSnapshot, signal?: AbortSignal) {
  const refs = snapshot.head.mapLibrary ?? []
  const images = new Map<string, string>()
  if (!refs.length) return images
  const query = new URLSearchParams({ urls: refs.map(({ id }) => id).join(',') })
  const tickets = await cloud<{ items: { id: string; url: string; mimeType: string }[] }>(path + '/assets?' + query, { token, signal })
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
  instance: string
  draft?: CampaignDraft
  recovery?: 'conflict' | 'maps-unavailable'
  name: string
  owner: string
  initialTable: GmTable
  cache: (table: GmTable) => Promise<unknown>
  clearCache: () => Promise<unknown>
  sharedHeroes: () => Promise<CampaignPartyHero[]>
  reload: (signal?: AbortSignal, retainDraft?: GmTable) => Promise<CampaignConnection>
  prepareImage: (asset: GmMapAsset, original?: File) => Promise<void>
  save: (table: GmTable) => Promise<void>
}

const temporaryMapFailure = (error: unknown) => error instanceof TypeError
  || error instanceof CloudError && (error.status === 408 || error.status === 429 || error.status >= 500)

export async function connectCampaign(
  client: SupabaseClient, owner: string, id: string, signal?: AbortSignal, draftOverride?: CampaignDraft | null,
): Promise<CampaignConnection> {
  const path = pathFor(id)
  const token = await accessToken(client, owner)
  const [loaded, draft] = await Promise.all([loadCampaignDesk(path, token, signal),
    draftOverride === undefined ? readCampaignDraft(owner, id).catch(() => undefined) : draftOverride ?? undefined])
  let recovery: CampaignConnection['recovery'] = draft && draft.revision !== loaded.campaign.revision ? 'conflict' : undefined
  let images: Map<string, string> | undefined
  if (!recovery) {
    try { images = await loadImages(path, token, loaded.desk, signal) }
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
      await upload(client, path, await accessToken(client, owner), file, asset.id, asset.name)
      uploaded.add(asset.id)
    }
    if (!original) return
    const marker = new TextEncoder().encode(asset.id)
    const contents = new Uint8Array(marker.byteLength + original.size)
    contents.set(marker)
    contents.set(new Uint8Array(await original.arrayBuffer()), marker.byteLength)
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', contents))
    const hash = Array.from(bytes, (item) => item.toString(16).padStart(2, '0')).join('')
    await upload(client, path, await accessToken(client, owner), original, hash, original.name, asset.id)
  }
  const save = async (table: GmTable): Promise<void> => {
    requireCloudBaseline()
      // Replay a previously unacknowledged request with the same payload and identifier.
      const attempt = pending ?? { id: crypto.randomUUID(), table, next: splitCloudDesk(table) }
      const patch = diffCloudDesk(snapshot, attempt.next)
      if (!patch.head && !patch.sessions.length && !patch.encounters.length) return
      await batches(attempt.table.mapLibrary ?? [], (image) => prepareImage(image))
      pending = attempt
      const result = await sendCampaignDesk(path, await accessToken(client, owner), revision, patch, attempt)
      if (result.revision !== revision + 1) throw new CloudError(409)
      revision = result.revision
      snapshot = attempt.next
      pending = undefined
      if (attempt.table !== table) await save(table)
  }
  return {
    id, owner, initialTable, name: loaded.campaign.name, recovery, draft, instance: crypto.randomUUID(),
    cache: (table) => writeCampaignDraft(owner, id, { table, revision: recovery && draft ? draft.revision : revision }),
    clearCache: () => deleteCampaignDraft(owner, id),
    reload: (signal, retainDraft) => connectCampaign(client, owner, id, signal,
      retainDraft ? { table: retainDraft, revision: draft?.revision ?? revision } : null),
    sharedHeroes: async () => cloud<CampaignPartyHero[]>(path + '/heroes', { token: await accessToken(client, owner) }),
    prepareImage, save,
  }
}
