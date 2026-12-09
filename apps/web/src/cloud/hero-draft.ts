import { decodeDraftChoices, materializeAlpha4Perks, removeRetiredHomebrew } from '@vagabond/domain/decisions-codec'
import type { Decisions } from '@vagabond/domain/choices'
import type { HeroRecord } from '@vagabond/contracts/heroes'

export type CloudHero = { owner: string; record: HeroRecord; draftRevision?: number }
const prefix = (owner: string) => 'vagabond-cloud-hero:' + owner + ':'
const key = (hero: CloudHero) => prefix(hero.owner) + hero.record.id

export function cloudHeroDraft(hero: CloudHero) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(hero)) ?? 'null') as {
      revision: number; state: unknown; editingBaseline?: unknown; version?: number
    } | null
    if (saved && Number.isSafeInteger(saved.revision)) {
      const readChoices = (value: unknown) => {
        const decoded = decodeDraftChoices(value, 2)
        return decoded && removeRetiredHomebrew(saved.version === undefined ? materializeAlpha4Perks(decoded) : decoded)
      }
      const state = readChoices(saved.state)
      const editingBaseline = readChoices(saved.editingBaseline)
      if (state && (saved.editingBaseline === undefined || editingBaseline)) return { state, revision: saved.revision, editingBaseline }
    }
  } catch { /* The server copy can still be opened. */ }
}

export function storeCloudHeroDraft(hero: CloudHero, state: Decisions, editingBaseline?: Decisions) {
  try {
    localStorage.setItem(key(hero), JSON.stringify({ version: 3, revision: hero.draftRevision ?? hero.record.revision, state, editingBaseline }))
    return true
  } catch { return false }
}

export function removeCloudHeroDraft(hero: CloudHero) {
  try { localStorage.removeItem(key(hero)) } catch { /* The server remains the source of the saved version. */ }
}

export function clearCloudHeroDrafts(owner: string) {
  try {
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const item = localStorage.key(index)
      if (item?.startsWith(prefix(owner))) localStorage.removeItem(item)
    }
  } catch { /* The cache belongs to this user and the UI has already closed it. */ }
}
