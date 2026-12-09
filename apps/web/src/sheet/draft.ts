import { initialDecisions } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { decodeDraftChoices, materializeAlpha4Perks, removeRetiredHomebrew } from '@vagabond/domain/decisions-codec'

const key = 'vagabond-character-draft'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
export type DraftIssue = 'unreadable' | 'version' | 'unavailable'

export function loadDraft(): { state: Decisions; issue?: DraftIssue } {
  let contents: string | null
  try { contents = localStorage.getItem(key) } catch {
    return { state: initialDecisions, issue: 'unavailable' }
  }
  if (contents === null) return { state: initialDecisions }
  try {
    const stored: unknown = JSON.parse(contents)
    if (record(stored)) {
      if (stored.version !== 1 && stored.version !== 2 && stored.version !== 3) return { state: initialDecisions, issue: 'version' }
      const state = decodeDraftChoices(stored.choices, stored.version === 1 ? 1 : 2)
      if (state) return { state: removeRetiredHomebrew(stored.version === 3 ? state : materializeAlpha4Perks(state)) }
    }
  } catch { /* An unreadable draft must not prevent use of the builder. */ }
  return { state: initialDecisions, issue: 'unreadable' }
}

export function readDraft(): Decisions {
  return loadDraft().state
}

export function writeDraft(choices: Decisions) {
  try {
    if (choices === initialDecisions) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ version: 3, choices }))
    return true
  } catch {
    return false
  }
}
