import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import { campaignDeskChunkUnits, campaignDeskTransferBytes, campaignDeskWriteBytes } from '@vagabond/contracts/campaign-transfer'
import type { CampaignDeskSlice } from '@vagabond/contracts/campaign-transfer'
import type { DeskPatch } from '@vagabond/domain/gm-cloud'
import { CloudError, cloud } from './api'

const isLarge = (error: unknown) => error instanceof CloudError && error.status === 413
const isIncomplete = (error: unknown) => error instanceof CloudError && typeof error.details === 'object'
  && error.details !== null && 'reason' in error.details && error.details.reason === 'incomplete_upload'

export async function loadCampaignDesk(campaign: string, account: string, signal?: AbortSignal): Promise<CampaignDesk> {
  const path = campaign + '/desk'
  try {
    return await cloud<CampaignDesk>(path, { account, signal })
  } catch (error) {
    if (!isLarge(error)) throw error
  }

  let part = await cloud<CampaignDeskSlice>(path + '?offset=0', { account, signal })
  const { revision, total } = part
  if (part.offset !== 0 || !Number.isSafeInteger(revision) || revision < 1 || !Number.isSafeInteger(total) || total < 1) {
    throw new Error('Invalid campaign download metadata.')
  }
  const parts: string[] = []
  for (;;) {
    if (typeof part.body !== 'string' || part.body.length === 0) throw new Error('Missing campaign download content.')
    parts.push(part.body)
    const next = part.nextOffset
    if (next === null) break
    if (!Number.isSafeInteger(next) || next <= part.offset || next >= total) throw new Error('Invalid campaign download offset.')
    part = await cloud<CampaignDeskSlice>(path + '?offset=' + next + '&revision=' + revision, { account, signal })
    if (part.offset !== next || part.revision !== revision || part.total !== total) {
      throw new Error('Invalid campaign download revision.')
    }
  }
  return JSON.parse(parts.join('')) as CampaignDesk
}

export type CampaignTransfer = { chunks: string[]; next: number }

function transfer(patch: DeskPatch): CampaignTransfer {
  const data = JSON.stringify(patch)
  if (new TextEncoder().encode(data).byteLength > campaignDeskTransferBytes) throw new CloudError(413)
  const chunks = []
  for (let offset = 0; offset < data.length;) {
    let end = Math.min(data.length, offset + campaignDeskChunkUnits)
    const previous = data.charCodeAt(end - 1)
    if (end < data.length && previous >= 0xd800 && previous <= 0xdbff) end--
    chunks.push(data.slice(offset, end))
    offset = end
  }
  return { chunks, next: 0 }
}

export async function sendCampaignDesk(
  campaign: string, account: string, revision: number, patch: DeskPatch, attempt: { id: string; transfer?: CampaignTransfer },
) {
  if (!attempt.transfer) {
    const data = { revision, desk: patch }
    if (new TextEncoder().encode(JSON.stringify(data)).byteLength <= campaignDeskWriteBytes) {
      try {
        return await cloud<CampaignSummary>(campaign, { method: 'PATCH', account, key: attempt.id, data })
      } catch (error) {
        if (!isLarge(error)) throw error
      }
    }
    attempt.transfer = transfer(patch)
  }
  const { chunks } = attempt.transfer
  const path = campaign + '/desk/uploads/' + attempt.id
  const send = async () => {
    const progress = attempt.transfer!
    while (progress.next < chunks.length) {
      const index = progress.next
      await cloud(path, { method: 'PUT', account, data: { revision, index, total: chunks.length, body: chunks[index] } })
      progress.next++
    }
    return cloud<CampaignSummary>(path, { method: 'POST', account, key: attempt.id, data: { revision } })
  }
  try {
    return await send()
  } catch (error) {
    if (!isIncomplete(error) || !attempt.transfer.next) throw error
    // An abandoned upload can expire during a disconnect. Resend its immutable slices once.
    attempt.transfer.next = 0
    return send()
  }
}
