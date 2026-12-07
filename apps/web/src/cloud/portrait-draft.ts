export type PortraitSource = { url: string; width: number; height: number }
export type PortraitFrame = { zoom: number; x: number; y: number }
export type PortraitDraft = { source: PortraitSource; frame: PortraitFrame; preview: string }

export const centeredPortrait: PortraitFrame = { zoom: 1, x: 0, y: 0 }
export const maxPortraitZoom = 4
export const portraitJpegPrefix = 'data:image/jpeg;base64,'

export function framePortrait(source: PortraitSource, frame: PortraitFrame) {
  const zoom = Math.min(maxPortraitZoom, Math.max(1, frame.zoom))
  const side = Math.min(source.width, source.height)
  const width = source.width / side * zoom
  const height = source.height / side * zoom
  const limit = (offset: number, size: number) => Math.min((size - 1) / 2, Math.max((1 - size) / 2, offset))
  return { zoom, x: limit(frame.x, width), y: limit(frame.y, height), width, height }
}

const localKey = 'vagabond-local-portrait'

export function readLocalPortrait(): PortraitDraft | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(localKey) ?? 'null') as PortraitDraft | null
    if (saved?.source.url.startsWith(portraitJpegPrefix) && saved.preview.startsWith(portraitJpegPrefix) &&
      saved.source.width >= 1 && saved.source.height >= 1 && [saved.frame.zoom, saved.frame.x, saved.frame.y].every(Number.isFinite)) return saved
  } catch { /* An unreadable portrait leaves the local sheet usable. */ }
}

export function writeLocalPortrait(portrait: PortraitDraft | null) {
  try {
    if (portrait) localStorage.setItem(localKey, JSON.stringify(portrait))
    else localStorage.removeItem(localKey)
    return true
  } catch { return false }
}

const store = 'portraits'
let database: Promise<IDBDatabase> | undefined

function openCache() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('vagabond-portrait-sources', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(store)
    opening.onsuccess = () => {
      const connected = opening.result
      connected.onversionchange = () => { connected.close(); database = undefined }
      resolve(connected)
    }
    opening.onerror = () => reject(opening.error)
    opening.onblocked = () => reject(new Error('The portrait cache is blocked.'))
  }).catch((error: unknown) => { database = undefined; throw error })
  return database
}

type CachedPortrait = { portrait: PortraitDraft; version: string }
async function transaction<T>(mode: IDBTransactionMode, access: (items: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openCache()
  return new Promise((resolve, reject) => {
    const change = db.transaction(store, mode)
    const request = access(change.objectStore(store))
    change.onabort = () => reject(change.error ?? request.error)
    change.oncomplete = () => resolve(request.result)
  })
}

export async function readCloudPortrait(owner: string, hero: string, version: string) {
  const cached: CachedPortrait | undefined = await transaction('readonly', (items) => items.get([owner, hero]))
  if (cached?.version === version) return cached.portrait
}

export async function cacheCloudPortrait(owner: string, hero: string, version: string | null, portrait: PortraitDraft | null) {
  if (!version || !portrait) return transaction('readwrite', (items) => items.delete([owner, hero]))
  const bytes = Uint8Array.from(atob(portrait.preview.slice(portraitJpegPrefix.length)), (character) => character.charCodeAt(0))
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
  // A replay can return a hero whose portrait was changed after the first save.
  if (hash === version) await transaction('readwrite', (items) => items.put({ version, portrait }, [owner, hero]))
}

export const clearAccountPortraits = (owner: string) => transaction('readwrite', (items) =>
  items.delete(IDBKeyRange.bound([owner, ''], [owner, '\uffff'])))
