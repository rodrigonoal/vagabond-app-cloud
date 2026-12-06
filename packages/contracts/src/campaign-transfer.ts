export const campaignDeskWriteBytes = 3 * 1024 * 1024
export const campaignDeskTransferBytes = 16 * 1024 * 1024

// JSON quoting can double backslashes, while other characters use up to three bytes per UTF-16 unit.
export const campaignDeskChunkUnits = 240_000

export type CampaignDeskSlice = { revision: number; offset: number; total: number; body: string; nextOffset: number | null }
