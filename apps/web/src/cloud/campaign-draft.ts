import type { GmTable } from '@vagabond/domain/gm-table'

export type CampaignDraft = { revision: number; table: GmTable }

const store = 'drafts'
let database: Promise<IDBDatabase> | undefined

function openCache() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('vagabond-cloud-campaign-drafts', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(store)
    opening.onsuccess = () => {
      const connected = opening.result
      connected.onversionchange = () => { connected.close(); database = undefined }
      resolve(connected)
    }
    opening.onerror = () => reject(opening.error)
    opening.onblocked = () => reject(new Error('Campaign drafts database is blocked.'))
  }).catch((error: unknown) => { database = undefined; throw error })
  return database
}

async function transaction<T>(mode: IDBTransactionMode, access: (items: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openCache()
  return new Promise((resolve, reject) => {
    const change = db.transaction(store, mode)
    const request = access(change.objectStore(store))
    change.onabort = () => reject(change.error ?? request.error)
    change.oncomplete = () => resolve(request.result)
  })
}

export const readCampaignDraft = (owner: string, campaign: string): Promise<CampaignDraft | undefined> =>
  transaction('readonly', (items) => items.get([owner, campaign]))
export const writeCampaignDraft = (owner: string, campaign: string, draft: CampaignDraft) =>
  transaction('readwrite', (items) => items.put(draft, [owner, campaign]))
export const deleteCampaignDraft = (owner: string, campaign: string) =>
  transaction('readwrite', (items) => items.delete([owner, campaign]))
export const deleteAccountCampaignDrafts = (owner: string) =>
  transaction('readwrite', (items) => items.delete(IDBKeyRange.bound([owner, ''], [owner, '\uffff'])))
