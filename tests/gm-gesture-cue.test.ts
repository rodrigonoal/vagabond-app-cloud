import { expect, test } from 'vitest'
import { gestureCue } from '../apps/web/src/sheet/gm-gesture-cue'
import { battleFixture } from './fixtures/gm-battle'

test('a two-handed weapon uses its right-side illustration even when both slots match', () => {
  const combat = battleFixture().hero.combat!
  for (const [id, right, gesture] of [
    ['longsword', 'sword', 'two'], ['greatshield', 'shield', 'bash'], ['arbalest', 'crossbow', 'bolt'],
    ['shotgun', 'gun', 'bullet'], ['longbow', 'bow', 'bow'],
  ] as const) {
    const slot = `weapon:${id}|1|2h`
    combat.loadout = { left: slot, right: slot }
    combat.sprite = { ancestry: 'elf', right, both: true }
    const kind = gesture === 'two' || gesture === 'bash' ? 'melee' : 'ranged'
    expect(gestureCue({ kind, id: 'weapon-1', names: ['Aurora', 'Dawn'], weapon: `${id}-1` }, combat))
      .toEqual({ gesture, hand: 'right' })
  }
})

test('cardistry uses the occupied hand and still allows a separate dagger or spell', () => {
  for (const deck of ['left', 'right'] as const) {
    const knife = deck === 'left' ? 'right' : 'left'
    const combat = battleFixture().hero.combat!
    combat.sprite = { ancestry: 'spark-kindled', gender: 'feminine', [deck]: 'cards', [knife]: 'knife' }
    combat.loadout = { [deck]: 'weapon:tarot-cards|1|1h', [knife]: 'weapon:dagger|1|1h' }
    const attack = { kind: 'melee', id: 'throw-1', names: ['Tarô', 'Tarot'] } as const
    expect(gestureCue({ ...attack, names: [...attack.names], weapon: 'tarot-cards-1' }, combat)).toEqual({
      gesture: 'card',
      hand: deck,
    })
    expect(gestureCue({ ...attack, names: ['Adaga', 'Dagger'], weapon: 'dagger-1' }, combat)).toEqual({
      gesture: 'throw',
      hand: knife,
    })
    combat.loadout[deck] = 'focus:tarot-cards'
    expect(gestureCue({ ...attack, names: ['Baralho de tarô', 'Baralho de tarô'] }, combat)).toEqual({
      gesture: 'card',
      hand: deck,
    })
    expect(gestureCue({ kind: 'cast', id: 'spell', names: ['Míssil', 'Missile'] }, combat).gesture).toBe('missile')
  }
})

test('dual brawl equipment follows the selected copy', () => {
  const combat = battleFixture().hero.combat!
  combat.sprite = { ancestry: 'elf', gender: 'feminine', left: 'fist', right: 'fist' }
  combat.loadout = { left: 'weapon:caestus|1|1h', right: 'weapon:caestus|2|1h' }
  for (const [i, hand] of ['left', 'right'].entries()) {
    expect(
      gestureCue(
        { kind: 'melee', id: 'weapon-' + i, weapon: 'caestus-' + (i + 1), names: ['Cesto', 'Caestus'] },
        combat
      )
    ).toEqual({ gesture: 'fist', hand })
  }
})
