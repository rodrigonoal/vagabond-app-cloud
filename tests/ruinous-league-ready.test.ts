import { expect, test } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { decodeDraftChoices } from '@vagabond/domain/decisions-codec'
import { readyParty } from '../apps/web/src/ruinous-league/ready-party'

test('all starter builds survive the creator codec with paid gear and no advancement', () => {
  const roster = readyParty()
  expect(roster.map(({ hero }) => hero.heroClass)).toEqual(['barbarian', 'rogue', 'hunter', 'luminary', 'sorcerer'])
  for (const { hero, sheet } of roster) {
    expect(hero.progress).toMatchObject({ method: 'normal', xp: 0 })
    expect(sheet.level).toBe(1)
    expect(sheet.gear.balance).toBeGreaterThanOrEqual(0)
    const decoded = decodeDraftChoices(JSON.parse(JSON.stringify(hero)), 2)!
    expect(deriveCharacter(decoded).issues).toEqual([])
    expect(decoded.purchases).toEqual(hero.purchases)
  }
})
