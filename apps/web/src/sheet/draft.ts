import { initialDecisions } from '@vagabond/domain/choices'
import { localRecord } from '../storage/local-record'
import type { Decisions } from '@vagabond/domain/choices'
import { decodeDraftChoices, materializeAlpha4Perks, removeRetiredHomebrew } from '@vagabond/domain/decisions-codec'

const key = 'vagabond-character-draft'
export const characterRecord = () => localRecord(key)
export const initialDraft: Decisions = { ...initialDecisions, pack: 'basic', backpack: 'backpack' }

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
type DraftIssue = 'unreadable' | 'version' | 'unavailable'

export function loadDraft(recordSource = characterRecord()): { state: Decisions; issue?: DraftIssue } {
  let contents: string | null
  try { contents = recordSource.read() } catch {
    return { state: initialDraft, issue: 'unavailable' }
  }
  if (contents === null) return { state: initialDraft }
  try {
    const stored: unknown = JSON.parse(contents)
    if (record(stored)) {
      if (stored.version !== 1 && stored.version !== 2 && stored.version !== 3) return { state: initialDraft, issue: 'version' }
      const state = decodeDraftChoices(stored.choices, stored.version === 1 ? 1 : 2)
      if (state) return { state: removeRetiredHomebrew(stored.version === 3 ? state : materializeAlpha4Perks(state)) }
    }
  } catch { /* An unreadable draft must not prevent use of the builder. */ }
  return { state: initialDraft, issue: 'unreadable' }
}

export function readDraft(): Decisions {
  return loadDraft().state
}

export function writeDraft(choices: Decisions, target?: ReturnType<typeof characterRecord>) {
  try {
    const record = target ?? characterRecord()
    if (!target) record.read()
    record.write(choices === initialDraft ? null : JSON.stringify({ version: 3, choices }))
    return true
  } catch {
    return false
  }
}
