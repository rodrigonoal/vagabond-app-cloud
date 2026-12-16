// @vitest-environment jsdom

import { afterEach, expect, it, vi } from 'vitest'
import { initialDecisions } from '@vagabond/domain/choices'
import { characterRecord, initialDraft, loadDraft, readDraft, writeDraft } from '../apps/web/src/sheet/draft'
import { buyer } from './fixtures/purchases'

const key = 'vagabond-character-draft'
const play = {
  hp: 2, fatigue: 1, conditions: ['prone'] as ['prone'], breatherUsed: true, secondWindUsed: true, manaPotionUsed: true,
  rounds: 11, breath: 4, effects: [{ id: 'burning', source: 'Combustão', duration: { kind: 'countdown', sides: 4 }, damage: 'countdown' }] as const,
  supplies: { rations: { received: 2, usedReceived: 1, usedStarting: 0 } },
}
const progress = { method: 'epic' as const, xp: 8, milestones: 1 }

afterEach(() => localStorage.clear())

it('preserves changes from another window until the editor reloads the record', () => {
  const first = characterRecord()
  const second = characterRecord()
  loadDraft(first)
  loadDraft(second)
  expect(writeDraft(buyer, first)).toBe(true)
  expect(writeDraft({ ...buyer, name: 'Stale' }, second)).toBe(false)
  expect(second.conflict).toBe(true)
  expect(writeDraft(initialDraft, second)).toBe(false)
  expect(loadDraft(second).state).toMatchObject({ name: buyer.name })
  expect(writeDraft({ ...buyer, name: 'New' }, second)).toBe(true)
  expect(writeDraft(initialDraft, first)).toBe(false)
  expect(readDraft().name).toBe('New')
})

it('skips identical writes and retries a failed write without advancing the stored version', () => {
  const editor = characterRecord()
  loadDraft(editor)
  const store = vi.spyOn(Storage.prototype, 'setItem')
  try {
    expect(writeDraft(buyer, editor)).toBe(true)
    expect(writeDraft(buyer, editor)).toBe(true)
    expect(store).toHaveBeenCalledTimes(1)
    store.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError') })
    const changed = { ...buyer, name: 'Retry' }
    expect(writeDraft(changed, editor)).toBe(false)
    expect(readDraft().name).toBe(buyer.name)
    expect(writeDraft(changed, editor)).toBe(true)
    expect(readDraft().name).toBe('Retry')
  } finally { store.mockRestore() }
})

it('migra os registros de personagem do formato de sessão para a ficha do jogador', () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: { ...buyer, play, progress } }))
  const migrated = readDraft()
  expect(migrated).toMatchObject({ ...buyer, progress, tracking: {
    hp: 2, fatigue: 1, conditions: [{ id: 'prone', note: '' }, { id: 'burning', note: 'Combustão · Cd4' }],
    inventory: [{ id: 'rations', quantity: 1 }],
  } })
  expect(migrated).not.toHaveProperty('play')
  expect(migrated.tracking).not.toHaveProperty('rounds')
  expect(writeDraft(migrated)).toBe(true)
  expect(JSON.parse(localStorage.getItem(key)!).version).toBe(3)
  expect(readDraft()).toEqual(migrated)
  expect(writeDraft(initialDraft)).toBe(true)
  expect(localStorage.getItem(key)).toBeNull()
})

it('preserva valores distintos quando entradas legadas individuais estão corrompidas', () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: {
    ...buyer, play: { ...play, fatigue: 6 }, progress: { ...progress, xp: -1 },
  } }))
  const draft = readDraft()
  expect(draft).toMatchObject({ ...buyer, tracking: { hp: 2 } })
  expect(draft.tracking?.fatigue).toBeUndefined()
  expect(draft.progress).toBeUndefined()
})

it('preserva a perícia élfica anteriormente usada por um conjurador em rascunhos v1', () => {
  const elf = { ...buyer, ancestry: 'elf', heroClass: 'wizard', elfSkill: '' }
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: elf }))
  expect(readDraft().elfSkill).toBe('arcana')
  localStorage.setItem(key, JSON.stringify({ version: 1, choices: { ...elf, elfSkill: 'medicine' } }))
  expect(readDraft().elfSkill).toBe('medicine')
  localStorage.setItem(key, JSON.stringify({ version: 2, choices: elf }))
  expect(readDraft().elfSkill).toBe('')
})

it('preserva Brutamontes no Orc antigo e deixa a escolha livre numa ficha nova', () => {
  const orc = { ...initialDecisions, ancestry: 'orc' }
  localStorage.setItem(key, JSON.stringify({ version: 2, choices: orc }))
  expect(readDraft().perks['ancestry-beefy']).toEqual({ id: 'bully' })
  expect(writeDraft(orc)).toBe(true)
  expect(readDraft().perks['ancestry-beefy']).toBeUndefined()
})
