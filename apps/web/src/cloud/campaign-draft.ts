import type { GmTable } from '@vagabond/domain/gm-table'
import { indexedStore } from '../storage/indexed-store'

export type CampaignDraft = { revision: number; table: GmTable }

const transaction = indexedStore('vagabond-cloud-campaign-drafts', 'drafts', 'Campaign drafts database is blocked.')

export const readCampaignDraft = (owner: string, campaign: string): Promise<CampaignDraft | undefined> =>
  transaction('readonly', (items) => items.get([owner, campaign]))
export const writeCampaignDraft = (owner: string, campaign: string, draft: CampaignDraft) =>
  transaction('readwrite', (items) => items.put(draft, [owner, campaign]))
export const deleteCampaignDraft = (owner: string, campaign: string) =>
  transaction('readwrite', (items) => items.delete([owner, campaign]))
export const deleteAccountCampaignDrafts = (owner: string) =>
  transaction('readwrite', (items) => items.delete(IDBKeyRange.bound([owner, ''], [owner, '\uffff'])))
