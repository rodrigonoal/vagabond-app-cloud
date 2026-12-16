import { expect, it } from 'vitest'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { buyer } from './fixtures/purchases'

const lights = [
  'torch-basic',
  'torch-frigidflame',
  'torch-repel-beast',
  'torch-sentry',
  'lamp',
  'bullseye-lantern',
  'hooded-lantern',
]
const state: Decisions = {
  ...buyer,
  ancestry: 'harpy',
  resistance: '',
  ancestryCastSkill: 'performance',
  purchases: [...lights, 'longbow'].map((id) => ({ id, quantity: 1 })),
}
function equip(s: Decisions, hand: 'left' | 'right', key: string) {
  const { gear } = deriveCharacter(s)
  return { ...s, ...toggleHandItem(gear, handLoadout(s, gear), hand, key) }
}
it.each(lights)('only displays %s when held in a hand', (id) => {
  const { sprite } = deriveCharacter(state)
  expect(sprite.left || sprite.right).toBeUndefined()
  const held = equip(state, 'left', id)
  const sheet = deriveCharacter(held)
  expect(sheet.sprite.left).toBe(id.startsWith('torch') ? 'torch' : 'lantern')
  expect(sheet.gear.hands).toBe(1)
  expect(deriveCharacter(equip(held, 'left', id)).sprite).toEqual(sprite)
  const stored = planInventoryChange(held, sheet, { id, quantity: 1, carried: 0 })
  expect(stored.error).toBeUndefined()
  expect(deriveCharacter({ ...held, ...stored.patch }).sprite).toEqual(sprite)
})
it('round trips explicit hands, transfers a light and frees both hands for a bow', () => {
  const fresh = {
    ...state,
    purchases: state.purchases.filter(({ id }) => ['torch-basic', 'lamp', 'longbow'].includes(id)),
  }
  const held = equip(equip(fresh, 'right', 'torch-basic'), 'left', 'lamp')
  expect(deriveCharacter(held).issues.filter((i) => i.severity === 'error')).toEqual([])
  expect(readCharacterBackup(serializeSheet(held))).toMatchObject({
    backup: { character: { sprite: { left: 'lantern', right: 'torch' } }, state: { heldLights: held.heldLights } },
  })
  const moved = equip(held, 'right', 'lamp')
  expect(deriveCharacter(moved).gear.hands).toBe(1)
  const bow = equip(moved, 'right', 'longbow')
  expect(bow.heldLights).toBeUndefined()
  expect(deriveCharacter(bow).sprite).toMatchObject({ right: 'bow', both: true })
})
