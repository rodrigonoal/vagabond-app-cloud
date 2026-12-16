import { expect, it } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import { buyer } from './fixtures/purchases'

function equip(state: Decisions, hand: 'left' | 'right', item: string) {
  const { gear } = deriveCharacter(state)
  return { ...state, ...toggleHandItem(gear, handLoadout(state, gear), hand, item) }
}

for (const { id: ancestry } of ancestries) {
  it('keeps independent hand selections for ' + ancestry, () => {
    for (const gender of ['masculine', 'feminine'] as const) {
      const initial: Decisions = {
        ...buyer, ancestry, gender,
        purchases: ['shortsword', 'dagger', 'shield', 'torch-basic', 'lamp', 'greatsword']
          .map(id => ({ id, quantity: 1 })),
      }
      for (const hand of ['left', 'right'] as const) {
        const other = hand === 'left' ? 'right' : 'left'
        const armed = equip(initial, hand, 'shortsword')
        for (const [item, family] of Object.entries({
          dagger: 'knife', shield: 'shield', 'torch-basic': 'torch', lamp: 'lantern',
        })) {
          const dual = equip(armed, other, item)
          const { gear, sprite } = deriveCharacter(dual)
          expect(sprite).toMatchObject({ ancestry, gender, [hand]: 'sword', [other]: family })
          expect(sprite.both).toBeFalsy()
          expect(gear.hands).toBe(2)
          const released = deriveCharacter(equip(dual, other, item)).sprite
          expect(released[hand]).toBe('sword')
          expect(released[other]).toBeUndefined()
        }
        const heavy = equip(equip(initial, other, 'lamp'), hand, 'greatsword')
        const { gear, sprite } = deriveCharacter(heavy)
        expect(sprite).toMatchObject({ both: true, right: 'sword' })
        expect(sprite.left).toBeUndefined()
        expect(gear.hands).toBe(2)
        expect(heavy.heldLights).toBeUndefined()
      }
    }
  })
}
