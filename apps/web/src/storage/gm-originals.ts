import { campaignImageTypes, campaignOriginalMaxBytes } from '@vagabond/contracts/assets'
import { decodeGmArchive, gmBackup, parseGmArchive } from '@vagabond/domain/gm-table'
import type { GmTable } from '@vagabond/domain/gm-table'

export type GmOriginal = { id: string; assetId: string; file: File }

const isImageType = (type: string) => campaignImageTypes.some((supported) => supported === type)
const isDigest = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)
const isRecord = (record: unknown): record is Record<string, unknown> => Boolean(record) && typeof record === 'object' && !Array.isArray(record)

export async function gmOriginal(assetId: string, file: File): Promise<GmOriginal> {
  if (!isDigest(assetId) || !isImageType(file.type) || !file.size || file.size > campaignOriginalMaxBytes || !file.name.trim() || file.name.length > 200) {
    throw new Error('Invalid original image')
  }
  const marker = new TextEncoder().encode(assetId)
  const contents = new Uint8Array(marker.byteLength + file.size)
  contents.set(marker)
  contents.set(new Uint8Array(await file.arrayBuffer()), marker.byteLength)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', contents))
  const id = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return { id, assetId, file }
}

function dataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid image'))
    reader.onerror = () => reject(reader.error ?? new Error('Image could not be read'))
    reader.readAsDataURL(blob)
  })
}

export async function gmPortableBackup(table: GmTable, originals: readonly GmOriginal[]): Promise<Blob> {
  if (!originals.length) return new Blob([gmBackup(table)], { type: 'application/json' })
  const base = gmBackup(table, false)
  const parts: BlobPart[] = [base.slice(0, -1), ',"originals":[']
  for (const [index, original] of originals.entries()) {
    if (index) parts.push(',')
    parts.push(JSON.stringify({ id: original.id, assetId: original.assetId, name: original.file.name, src: await dataUrl(original.file) }))
  }
  parts.push(']}')
  return new Blob(parts, { type: 'application/json' })
}

export async function readGmPortableBackup(content: string, signal?: AbortSignal) {
  const archive = parseGmArchive(content)
  const table = decodeGmArchive(archive)
  if (!table || !isRecord(archive)) return
  const originals: GmOriginal[] = []
  if (archive.originals === undefined) return { table, originals }
  if (!Array.isArray(archive.originals)) return
  const maps = new Set(table.mapLibrary?.map(({ id }) => id))
  const seen = new Set<string>()
  for (const original of archive.originals) {
    signal?.throwIfAborted()
    if (!isRecord(original) || !isDigest(original.id) || !isDigest(original.assetId) || !maps.has(original.assetId) || seen.has(original.id) ||
      typeof original.name !== 'string' || typeof original.src !== 'string' || original.src.length > 64 + Math.ceil(campaignOriginalMaxBytes / 3) * 4 ||
      !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(original.src)) return
    const blob = await (await fetch(original.src, { signal })).blob()
    const entry = await gmOriginal(original.assetId, new File([blob], original.name, { type: blob.type }))
    if (entry.id !== original.id) return
    seen.add(entry.id)
    originals.push(entry)
  }
  return { table, originals }
}
