import { expect, test } from 'vitest'
import { buyer } from './fixtures/purchases'
import { coin } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { validateBackupChoices } from '@vagabond/domain/backup'
import {
  initialProgress,
  isProgressState,
  recordProgress,
  sessionXp,
  treasureGoal,
  type SessionProgress,
} from '@vagabond/domain/progress'
import {
  planInventoryChange,
  planInventoryPurchase,
  planInventoryReceipt,
  planLootReceipt,
} from '@vagabond/domain/sheet-inventory'

test('only explicit free receipts count new copies, in copper, with no automatic XP', () => {
  const state = {
    ...buyer,
    progress: {
      ...initialProgress,
      xp: 3,
      session: {
        answers: ['quest'] as ['quest'],
        treasure: treasureGoal - 2 * coin.silver,
      },
    },
  }
  const sheet = deriveCharacter(state)
  const torches = { id: 'torch-basic', quantity: 2 }
  const receipt = planLootReceipt(state, sheet, torches)
  expect(receipt.error).toBeUndefined()
  const next = { ...state, ...receipt.patch }
  expect(next.progress).toEqual({ xp: 3, milestones: 0, session: { answers: ['quest'], treasure: treasureGoal } })
  expect(sessionXp(next.progress.session!)).toBe(2)
  const restored = validateBackupChoices(JSON.parse(JSON.stringify(next)))!
  expect(restored.progress).toEqual(next.progress)
  const again = planLootReceipt(restored, deriveCharacter(restored), torches)
  expect(again.patch?.progress.session.treasure).toBe(treasureGoal + 2 * coin.silver)
  const discard = planInventoryChange(next, deriveCharacter(next), { id: 'torch-basic', quantity: 0, carried: 0 })
  expect(discard.error).toBeUndefined()
  expect({ ...next, ...discard.patch }.progress).toEqual(next.progress)
  for (const add of [planInventoryPurchase, planInventoryReceipt]) {
    const other = add(state, sheet, torches)
    expect(other.error).toBeUndefined()
    expect({ ...state, ...other.patch }.progress).toEqual(state.progress)
  }
  expect(planLootReceipt(state, sheet, { id: 'armor-of-vulnerability', quantity: 1 }).patch).not.toHaveProperty(
    'progress',
  )
  expect(planLootReceipt(state, sheet, { id: 'dagger', quantity: 10000 }).patch).toBeUndefined()
})

test('saving keeps the total independent and applying grants at most six XP once', () => {
  const session: SessionProgress = {
    answers: ['boss', 'failure', 'quest', 'discovery', 'hindered'],
    treasure: treasureGoal * 3,
  }
  const saved = recordProgress(initialProgress, { type: 'xp', total: 3, session })
  expect(saved).toEqual({ xp: 3, milestones: 0, session })
  const applied = recordProgress(saved, { type: 'xp', total: 5, session, apply: true })
  expect(applied).toEqual({ xp: 11, milestones: 0 })
  expect(isProgressState(saved)).toBe(true)
  for (const bad of [
    { answers: ['quest', 'quest'], treasure: 0 },
    { answers: ['treasure'], treasure: 0 },
    { answers: [], treasure: -1 },
  ])
    expect(isProgressState({ ...saved, session: bad })).toBe(false)
})
