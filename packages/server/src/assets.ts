import { createHash } from 'node:crypto'
import { imageSize } from 'image-size'
import type { CampaignSummary } from '@vagabond/contracts/campaigns'
import { campaignImageBucket, campaignImageMaxBytes, campaignImageQuotaReason, campaignImageTypes, campaignOriginalBucket, campaignOriginalMaxBytes } from '@vagabond/contracts/assets'
import type { CampaignImage, CampaignImageType, ImageTicket } from '@vagabond/contracts/assets'
import { gmLimits } from '@vagabond/domain/gm-table'
import { ApiError, exactObject, integer, json, methodNotAllowed, readJson } from './http'
import { mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'

type AssetRow = {
  id: string; original_of: string | null; campaign_id: string; uploader_id: string | null; filename: string; mime_type: CampaignImageType
  bytes: number; width: number | null; height: number | null; status: CampaignImage['status']
}
type Reservation = { outcome: 'pending' | 'ready'; asset: AssetRow } | { outcome: 'conflict' | 'quota' | 'missing' }
const fields = 'id,original_of,campaign_id,uploader_id,filename,mime_type,bytes,width,height,status'
const bucketFor = (asset: Pick<AssetRow, 'original_of'>) => asset.original_of ? campaignOriginalBucket : campaignImageBucket
const maxBytes = (original: string | null) => original ? campaignOriginalMaxBytes : campaignImageMaxBytes
const pathFor = (campaign: string, hash: string) => campaign + '/' + hash
const notFound = () => new ApiError('NOT_FOUND', 'Campaign image not found.')
const unavailable = () => new ApiError('UNAVAILABLE', 'Campaign image storage is temporarily unavailable.')
const expose = ({ id, original_of, filename, mime_type, bytes, width, height, status }: AssetRow): CampaignImage =>
  ({ id, originalOf: original_of ?? undefined, filename, mimeType: mime_type, bytes, width, height, status })

function assetId(value: unknown) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) throw new ApiError('INVALID_DATA', 'Invalid campaign image identifier.')
  return value
}

const mime = (type: unknown): type is CampaignImageType => campaignImageTypes.some((item) => item === type)

function byteQuota(value: string | undefined, defaultQuota: number) {
  if (!value) return defaultQuota
  const quota = Number(value)
  if (!Number.isSafeInteger(quota) || quota < campaignImageMaxBytes || quota > 1_000_000_000) {
    throw new ApiError('UNAVAILABLE', 'Storage quotas are misconfigured.')
  }
  return quota
}

const quotas = (environment: SupabaseEnvironment) => ({
  global: byteQuota(environment.CAMPAIGN_IMAGE_GLOBAL_BYTES, 800_000_000),
  user: byteQuota(environment.CAMPAIGN_IMAGE_USER_BYTES, 80_000_000),
  campaign: byteQuota(environment.CAMPAIGN_IMAGE_CAMPAIGN_BYTES, 38_400_000),
})

export function verifyImage(bytes: Buffer, contentType: CampaignImageType, hash: string, originalOf: string | null = null) {
  try {
    if (bytes.length > maxBytes(originalOf)) return
    const size = imageSize(bytes)
    const type = size.type === 'jpg' ? 'image/jpeg' : 'image/' + size.type
    if (type !== contentType || size.width < 1 || size.height < 1 || size.width > 16000 || size.height > 16000
      || size.width * size.height > 32_000_000) return
    const digest = createHash('sha256')
    const checksum = (originalOf ? digest.update(originalOf).update(bytes)
      : digest.update('data:' + contentType + ';base64,' + bytes.toString('base64'))).digest('hex')
    if (checksum === hash) return { width: size.width, height: size.height }
  } catch { /* Corrupt or unsupported image. */ }
}

export async function assertReadyImages(principal: Principal, campaign: string, ids: readonly string[]) {
  if (!ids.length) return
  const { data, error } = await principal.scoped.from('campaign_assets').select('id').eq('campaign_id', campaign)
    .eq('status', 'ready').is('original_of', null).in('id', ids).returns<{ id: string }[]>()
  if (error) throw unavailable()
  if (data.length !== ids.length) throw new ApiError('INVALID_DATA', 'One or more map images have not been verified.')
}

export async function campaignImages(request: Request, principal: Principal, environment: SupabaseEnvironment,
  campaign: CampaignSummary, query: URLSearchParams, hash?: string, action?: string,
) {
  if (campaign.deletedAt || campaign.role === 'player') throw notFound()
  const campaignId = campaign.id
  if (hash !== undefined) assetId(hash)
  if (action !== undefined && action !== 'complete') throw notFound()

  if (!hash && request.method === 'GET') {
    const ids = query.get('urls')?.split(',').map(assetId)
    if (ids && (ids.length > gmLimits.maps || ids.length !== new Set(ids).size)) throw new ApiError('BAD_REQUEST', 'Invalid image list.')
    const filter = principal.scoped.from('campaign_assets').select(fields).eq('campaign_id', campaignId).order('created_at')
    const { data, error } = await (ids ? filter.in('id', ids).eq('status', 'ready') : filter).returns<AssetRow[]>()
    if (error) throw unavailable()
    if (ids) {
      if (ids.length !== data.length) throw notFound()
      const storage = mutationClient(environment).storage
      const assets = await Promise.all([campaignImageBucket, campaignOriginalBucket].map(async (bucket) => {
        const rows = data.filter((asset) => bucketFor(asset) === bucket)
        if (!rows.length) return []
        const signed = await storage.from(bucket).createSignedUrls(rows.map((asset) => pathFor(campaignId, asset.id)), 120,
          bucket === campaignOriginalBucket ? { download: true } : undefined)
        if (signed.error || signed.data.some((item) => item.error || !item.signedUrl)) throw unavailable()
        const urlByPath = new Map(signed.data.map((item) => [item.path, item.signedUrl]))
        return rows.map((asset) => ({ ...expose(asset), url: urlByPath.get(pathFor(campaignId, asset.id)) }))
      }))
      return json({ items: assets.flat() })
    }
    const limits = quotas(environment)
    return json({
      items: data.map(expose), bytes: data.reduce((bytes, item) => bytes + (item.status === 'ready' ? item.bytes : maxBytes(item.original_of)), 0),
      limitBytes: limits.campaign, countLimit: gmLimits.maps,
    })
  }
  if (!hash && request.method === 'POST') {
    const input = exactObject(await readJson(request, 4096), ['id', 'filename', 'mimeType', 'bytes', 'originalOf'])
    const id = assetId(input.id)
    const filename = typeof input.filename === 'string' ? input.filename.trim() : ''
    if (!filename || filename.length > 200 || !mime(input.mimeType)) throw new ApiError('INVALID_DATA', 'Invalid map image name or format.')
    const originalOf = input.originalOf === undefined ? null : assetId(input.originalOf)
    const bytes = integer(input.bytes, 1, maxBytes(originalOf), 'bytes')
    const quota = quotas(environment)
    const service = mutationClient(environment)
    const { data, error } = await service.rpc('reserve_campaign_image', {
      p_user: principal.id, p_campaign: campaignId, p_hash: id, p_filename: filename, p_mime: input.mimeType, p_bytes: bytes,
      p_global: quota.global, p_user_quota: quota.user, p_campaign_quota: quota.campaign, p_original_of: originalOf,
    })
    const result = data as unknown as Reservation | null
    if (error || !result) throw unavailable()
    if (result.outcome === 'missing') throw notFound()
    if (result.outcome === 'quota') throw new ApiError('CONFLICT', 'The map storage limit has been reached.', { reason: campaignImageQuotaReason })
    if (result.outcome !== 'pending' && result.outcome !== 'ready') {
      throw new ApiError('CONFLICT', 'This image already has an outstanding upload. Retry or remove the expired upload.')
    }
    const asset = expose(result.asset)
    if (result.outcome === 'ready') return json({ asset } satisfies ImageTicket)
    const target = await service.storage.from(bucketFor(result.asset)).createSignedUploadUrl(pathFor(campaignId, id), { upsert: false })
    if (target.error) throw unavailable()
    return json({ asset, upload: { path: target.data.path, token: target.data.token } } satisfies ImageTicket, { status: 201 })
  }
  if (!hash) return methodNotAllowed(['GET', 'POST'])

  if (action === 'complete' && request.method === 'POST') {
    const { data, error } = await principal.scoped.from('campaign_assets').select(fields)
      .eq('campaign_id', campaignId).eq('id', hash).maybeSingle<AssetRow>()
    if (error) throw unavailable()
    if (!data) throw notFound()
    if (data.status === 'ready') return json(expose(data))
    if (data.uploader_id !== principal.id || data.status !== 'pending') throw notFound()
    const service = mutationClient(environment)
    const store = service.storage.from(bucketFor(data))
    const path = pathFor(campaignId, hash)
    const downloaded = await store.download(path)
    if (downloaded.error) throw new ApiError('CONFLICT', 'The image upload is incomplete.')
    const blob = downloaded.data
    const dimensions = data.bytes === blob.size && verifyImage(Buffer.from(await blob.arrayBuffer()), data.mime_type, hash, data.original_of)
    if (!dimensions) throw new ApiError('INVALID_DATA', 'The uploaded content does not match the map image reservation.')
    const completed = await service.rpc('complete_campaign_image', {
      p_user: principal.id, p_campaign: campaignId, p_hash: hash, p_width: dimensions.width, p_height: dimensions.height,
    })
    if (completed.error) throw unavailable()
    if (!completed.data) throw notFound()
    return json({ ...expose(data), ...dimensions, status: 'ready' } satisfies CampaignImage)
  }
  if (!action && request.method === 'DELETE') {
    const service = mutationClient(environment)
    const claimed = await service.rpc('claim_campaign_image_cleanup', {
      p_user: principal.id, p_campaign: campaignId, p_hash: hash, p_expired: query.get('expired') === 'true',
    })
    if (claimed.error) throw unavailable()
    if (claimed.data === 'missing') throw notFound()
    if (claimed.data !== 'deleting') throw new ApiError('CONFLICT', 'The map is in use or its upload reservation has not expired.')
    const row = await service.from('campaign_assets').select('original_of').eq('campaign_id', campaignId).eq('id', hash)
      .maybeSingle<Pick<AssetRow, 'original_of'>>()
    if (row.error) throw unavailable()
    if (!row.data) return json({ id: hash })
    const removed = await service.storage.from(bucketFor(row.data)).remove([pathFor(campaignId, hash)])
    if (removed.error) throw unavailable()
    const deleted = await service.from('campaign_assets').delete().eq('campaign_id', campaignId).eq('id', hash).eq('status', 'deleting')
    if (deleted.error) throw unavailable()
    return json({ id: hash })
  }
  return methodNotAllowed(action ? ['POST'] : ['DELETE'])
}
