import { describe, expect, it } from 'vitest'
import { initialDecisions } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { equipInHand, handChoices, handLoadout, startingPackLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'

const ready: Decisions = {
  ...initialDecisions,
  ancestry: 'dwarf', heroClass: 'rogue', array: 2,
  base: { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 },
}

describe('equipamentos do pacote e seletores das mãos', () => {
  it('acrescenta o pacote à carga e deixa o jogador equipar cada peça', () => {
    const state = { ...ready, pack: 'knight' }
    const before = deriveCharacter(state).gear
    expect(before.hands).toBe(0)
    expect(before.wornArmor).toBeUndefined()
    expect(before.wornBackpack).toBeUndefined()
    expect(before.lines.map(({ key }) => key)).toEqual(expect.arrayContaining(['heavy-armor', 'backpack']))
    const equipped = deriveCharacter({ ...state, armor: 'heavy-armor', backpack: 'backpack' }).gear
    expect(equipped).toMatchObject({ restrained: true, armorRating: 3, capacity: 14 })
  })

  it.each([
    ['knight', 'shield', 'longsword'],
    ['noble', 'shortsword', 'handgun'],
    ['monk', 'katar', 'staff'],
    ['charlatan', 'dagger', 'club'],
  ])('monta %s com %s na esquerda e %s na direita', (pack, left, right) => {
    const state = { ...ready, pack }
    const loadout = startingPackLoadout(deriveCharacter(state).gear, false)
    expect(loadout.weapons).toEqual([
      { item: left, copy: 1, grip: '1h', hand: 'left' },
      { item: right, copy: 1, grip: '1h', hand: 'right' },
    ])
    expect(deriveCharacter({ ...state, ...loadout }).issues).not.toContainEqual(expect.objectContaining({ field: 'wielding' }))
  })

  it.each([
    { pack: 'fortune-teller', focus: 'trinket', hands: 2, weapon: 'dagger' },
    { pack: 'fortune-teller', perk: 'cardistry', focus: 'tarot-cards', hands: 2, weapon: 'dagger' },
    { pack: 'musician', perk: 'harmonic-resonance', focus: 'lute', hands: 2 },
    { pack: 'occultist', perk: 'athame', focus: 'dagger', hands: 2, weapon: 'dagger' },
  ])('prioriza $focus como Foco válido no pacote $pack', ({ pack, perk, focus, hands, weapon }) => {
    const state: Decisions = {
      ...ready, heroClass: 'wizard', pack, spells: { 'class-1': 'ward' },
      trainings: { 0: 'performance' }, perks: perk ? { initial: { id: perk } } : {},
    }
    const sheet = deriveCharacter(state)
    const patch = startingPackLoadout(sheet.gear, sheet.countPerk('athame') > 0)
    const equipped = { ...state, ...patch }
    const { gear } = deriveCharacter(equipped)
    const loadout = handLoadout(equipped, gear)
    expect(gear.castingEquipment?.focus?.key).toBe(focus)
    expect(gear.castingEquipment?.ready).toBe(true)
    expect(gear.hands).toBe(hands)
    expect(loadout.left?.line.key).toBe(focus)
    if (weapon) expect(loadout.right?.line.key).toBe(weapon)
    else expect(loadout.right?.id).toBe(loadout.left?.id)
    if (perk === 'athame') {
      expect(patch.ritualDagger).toEqual({ item: 'dagger', copy: 1, bound: true })
      expect(gear.equipped.map(({ copy }) => copy)).toEqual([1, 2])
    }
  })

  it('contabiliza as duas mãos de uma arma e preserva o lado esquerdo ou direito ao liberar a outra', () => {
    const state = { ...ready, pack: 'nomad', weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'right' }] } satisfies Decisions
    const gear = deriveCharacter(state).gear
    const loadout = handLoadout(state, gear)
    const leftOptions = handChoices(gear, loadout, 'left')
    expect(leftOptions.map(({ id }) => id)).not.toContain('weapon:shortbow|1|2h')
    expect(leftOptions.map(({ id }) => id)).not.toContain('weapon:dagger|1|1h')
    const rightOptions = handChoices(gear, loadout, 'right')
    const bow = rightOptions.find(({ id }) => id === 'weapon:shortbow|1|2h')
    const withBow = { ...state, ...equipInHand(loadout, 'right', bow) }
    const bowGear = deriveCharacter(withBow).gear
    expect(bowGear.attacks.map(({ id }) => id)).toEqual(['shortbow-1'])
    const bowLoadout = handLoadout(withBow, bowGear)
    expect(bowLoadout.left?.id).toBe(bowLoadout.right?.id)
    expect(equipInHand(bowLoadout, 'left').weapons).toEqual([])
    expect(equipInHand(loadout, 'left').weapons).toEqual(state.weapons)
  })

  it('alterna uma arma versátil entre as empunhaduras com os controles das mãos', () => {
    const state = { ...ready, purchases: [{ id: 'battleaxe', quantity: 1 }, { id: 'dagger', quantity: 1 }] }
    const toggle = (choices: Decisions, hand: 'left' | 'right', item: string) => {
      const { gear } = deriveCharacter(choices)
      return { ...choices, ...toggleHandItem(gear, handLoadout(choices, gear), hand, item) }
    }
    const left = toggle(state, 'left', 'battleaxe')
    const mixed = toggle(left, 'right', 'dagger')
    expect(mixed.weapons).toEqual([
      { item: 'battleaxe', copy: 1, grip: '1h', hand: 'left' },
      { item: 'dagger', copy: 1, grip: '1h', hand: 'right' },
    ])
    const two = toggle(mixed, 'right', 'battleaxe')
    expect(two.weapons).toEqual([{ item: 'battleaxe', copy: 1, grip: '2h', hand: 'right' }])
    expect(toggle(two, 'left', 'battleaxe').weapons).toEqual([{ item: 'battleaxe', copy: 1, grip: '1h', hand: 'right' }])
  })
})
