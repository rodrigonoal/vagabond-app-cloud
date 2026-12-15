import { expect, test } from 'vitest'
import { itemById, isMusicalInstrument, weaponGrips } from '@vagabond/domain/gear'
import { namedRelicBase } from '@vagabond/domain/relic-equipment'
import { heldProp } from '@vagabond/domain/sprite'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialDecisions } from '@vagabond/domain/choices'

test('every carryable weapon resolves through the equipped sheet including relics and League entries', () => {
  const weapons = [...itemById.values()].filter((i) => i.weapon)
  expect(weapons.length).toBeGreaterThanOrEqual(57)
  const families = new Set()
  for (const item of weapons) {
    const base = namedRelicBase(item.id)
    if (base) expect(heldProp(item, 'weapon'), item.id).toBe(heldProp(itemById.get(base)!, 'weapon'))
    for (const grip of weaponGrips(item)) {
      const { sprite } = deriveCharacter({
        ...initialDecisions,
        ancestry: 'human',
        heroClass: 'hunter',
        tracking: { inventory: [{ id: item.id, quantity: 1 }] },
        weapons: [{ item: item.id, copy: 1, grip, hand: 'right' }],
      })
      expect(sprite.right, item.id).toBe(heldProp(item, 'weapon'))
      expect(sprite.both, item.id).toBe(grip === '2h')
      expect(sprite.left).toBeUndefined()
      families.add(sprite.right)
    }
  }
  expect(families.size).toBe(15)
  for (const item of itemById.values()) {
    if (isMusicalInstrument(item)) expect(heldProp(item, 'instrument')).toBe('instrument')
    else if (item.focus && !item.weapon) expect(heldProp(item, 'focus')).toBe('focus')
  }
})
test('unlisted equipment uses its profile independently of translated names', () => {
  const item = itemById.get('pike')!
  const custom = { ...item, id: 'custom-weapon', name: 'Test' }
  expect(heldProp(custom, 'weapon', 2)).toBe('spear')
  expect(heldProp({ ...custom, weapon: { ...item.weapon!, ammo: 'bolts' } }, 'weapon', 2)).toBe('crossbow')
})
