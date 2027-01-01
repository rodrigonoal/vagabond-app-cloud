import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter } from '@vagabond/domain/gm-table'
import { advanceLeagueBattle, beginLeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { alchemyPlan, prepareAlchemy } from '../apps/web/src/ruinous-league/alchemy'
import { advancedPlayClass } from './fixtures/class-play'

function fixture() {
  const choices = advancedPlayClass('alchemist', 1)
  choices.name = 'Lia'
  choices.tracking = { ...choices.tracking, currency: 0, inventory: [
    { id: 'alchemy-tools', quantity: 1 }, { id: 'materials', materialValue: 500, quantity: 2 },
  ] }
  const hero = { id: 1, choices }
  const board = newEncounter(1)
  board.heroIds = [1]
  board.enemies = [{ id: 4, profileId: 'archer', name: 'Archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
  board.tokens = [
    { id: 1, heroId: 1, name: 'Lia', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, enemyId: 4, name: 'Archer', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
  ]
  return beginLeagueBattle(board, [hero], 10492)!
}
const restore = (battle: ReturnType<typeof fixture>) =>
  readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => battle.heroes[0])!
const craft = { kind: 'catalyze', hero: 1, item: 'acid-basic', mana: 0, cost: 'move' } as const

describe('Alchemist', () => {
  it('uses Deft Hands once, preserves the Action and does not manufacture another Move after reload', () => {
    const battle = fixture()
    expect(advanceLeagueBattle(battle, { ...craft, mana: 1 })).toBeUndefined()
    expect(advanceLeagueBattle(battle, { ...craft, item: 'dagger' })).toBeUndefined()
    const first = restore(advanceLeagueBattle(battle, craft)!)
    expect(first.skippedMoves).toEqual([1])
    expect(first.encounter.acted?.heroIds ?? []).toEqual([])
    expect(advanceLeagueBattle(first, craft)).toBeUndefined()
    const second = restore(advanceLeagueBattle(first, { ...craft, cost: 'action' })!)
    expect(second.encounter.acted?.heroIds).toEqual([1])
    const sheet = deriveCharacter(second.heroes[0].choices)
    expect(sheet.gear.lines.find(line => line.item.id === 'acid-basic')?.carried).toBe(2)
    expect(advanceLeagueBattle(second, { ...craft, cost: 'action' })).toBeUndefined()
    expect(alchemyPlan(second.heroes[0], craft.item, 0)?.error).toBe('materials')
    expect(second.random).toBe(battle.random)
  })

  it('spends carried stock without advancing a Shift, marking loot or charging cash', () => {
    const hero = fixture().heroes[0]
    const party = { version: 1 as const, heroes: [hero], elapsedShifts: 2, distanceFromTown: 0 }
    const made = prepareAlchemy(party, craft)!
    expect(made.elapsedShifts).toBe(2)
    expect(made.heroes[0].choices.progress).toEqual(hero.choices.progress)
    expect(made.heroes[0].choices.tracking?.currency).toBe(0)
    const candle = alchemyPlan(made.heroes[0], 'candle-basic', 0)!
    expect(candle).toMatchObject({ materials: 500, cost: 1, formula: false })
    expect(alchemyPlan(candle.hero!, craft.item, 0)).toMatchObject({ error: 'materials', materials: 499 })
    expect(alchemyPlan({ ...hero, choices: { ...hero.choices, stored: { 'alchemy-tools': 1 } } }, craft.item, 0)?.error).toBe('tools')
    expect(alchemyPlan({ ...hero, choices: advancedPlayClass('wizard', 1) }, craft.item, 0)).toBeUndefined()
  })
})
