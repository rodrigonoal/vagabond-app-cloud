export const campaignOriginalBucket = 'vagabond-campaign-originals'
export const campaignOriginalMaxBytes = 20 * 1024 * 1024
export const campaignImageBucket = 'vagabond-campaign-maps'
export const campaignImageTypes = ['image/png', 'image/jpeg', 'image/webp'] as const
export const campaignImageMaxBytes = 480_000
export const campaignImageQuotaReason = 'image_storage_quota'
export type CampaignImageType = typeof campaignImageTypes[number]
export type CampaignImage = {
  id: string
  originalOf?: string
  filename: string
  mimeType: CampaignImageType
  bytes: number
  width: number | null
  height: number | null
  status: 'pending' | 'ready' | 'deleting'
}
export type ImageTicket = {
  asset: CampaignImage
  upload?: { path: string; token: string }
}
