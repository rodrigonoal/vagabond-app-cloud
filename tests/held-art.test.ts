import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions, Hand } from '@vagabond/domain/choices'
import { itemById } from '@vagabond/domain/gear'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { heldProp } from '@vagabond/domain/sprite'
import { battleFixture } from './fixtures/gm-battle'
import { buyer } from './fixtures/purchases'

function cartomancer(hand: Hand, focus: boolean): Decisions {
  const other = hand === 'left' ? 'right' : 'left'
  const deck = { item: 'tarot-cards', copy: 1, grip: '1h', hand } as const
  return {
    ...buyer, heroClass: 'wizard', ancestry: 'spark-kindled', gender: 'feminine',
    perks: { initial: { id: 'cardistry' } },
    purchases: [{ id: 'tarot-cards', quantity: 1 }, { id: 'dagger', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: other }, ...(focus ? [] : [deck])],
    ...(focus && { heldFocus: 'tarot-cards', focusHand: hand }),
  }
}

describe('illustrated held items', () => {
  for (const hand of ['left', 'right'] as const) {
    it.each([false, true])('shows tarot in the ' + hand + ' hand beside a real dagger (focus %s)', focus => {
      const state = cartomancer(hand, focus)
      const sheet = deriveCharacter(state)
      const expected = { [hand]: 'cards', [hand === 'left' ? 'right' : 'left']: 'knife' }
      expect(sheet.sprite).toMatchObject(expected)
      expect(sheet.gear.castingEquipment?.focus?.key).toBe('tarot-cards')
      expect(sheet.gear.attacks.find(a => a.id === 'tarot-cards-1')?.damage).toBe('d4')
      const { hero, table } = battleFixture()
      hero.combat = gmSharedSheetContext(sheet, state.tracking, state).combat
      expect(hero.combat.sprite).toMatchObject(expected)
      hero.combat.sprite = { ...sheet.sprite, [hand]: focus ? 'focus' : 'sword' }
      const restored = readGmBackup(gmBackup(table))?.heroes[0].combat
      expect(restored?.sprite).toMatchObject(expected)
      expect(restored?.loadout).toEqual(hero.combat.loadout)
    })
  }
  it('distinguishes wands, flasks, other decks and ordinary weapons', () => {
    for (const id of ['playing-cards', 'marked-cards', 'deck-of-many-things'])
      expect(heldProp(itemById.get(id)!, 'weapon')).toBe('cards')
    expect(heldProp({ ...itemById.get('trinket')!, deck: true }, 'focus')).toBe('cards')
    expect(heldProp(itemById.get('wand-of-fireballs')!, 'focus')).toBe('wand')
    expect(heldProp(itemById.get('trinket')!, 'focus')).toBe('focus')
    expect(heldProp(itemById.get('alchemists-fire')!, 'weapon')).toBe('bottle')
    expect(heldProp(itemById.get('longsword')!, 'weapon')).toBe('sword')
  })
})
