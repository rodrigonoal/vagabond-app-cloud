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

import { planPartyTransfer, wallet } from '../apps/web/src/ruinous-league/party-transfer'
import type { PartySave } from '../apps/web/src/ruinous-league/party-save'

function team(): PartySave {
  return { version: 1, elapsedShifts: 0, distanceFromTown: 0,
    heroes: readyParty().map(({ hero }, index) => ({ id: index + 1, choices: hero })) }
}

test('sharing transfers the spare knife, leaves the equipped one and never grants treasure XP', () => {
  const party = team()
  const after = planPartyTransfer(party, 2, 1, 'dagger', 1)?.party
  expect(after?.expedition).toBeUndefined()
  expect(after?.heroes[1].choices.weapons).toEqual(party.heroes[1].choices.weapons)
  expect(planPartyTransfer(after!, 2, 1, 'dagger', 1)).toBeUndefined()
  const quantities = (saved: PartySave) => saved.heroes.slice(0, 2).map(({ choices }) =>
    deriveCharacter(choices).gear.lines.find(({ key }) => key === 'dagger')?.carried ?? 0)
  expect(quantities(after!)).toEqual([1, 1])
  expect(quantities(party)).toEqual([0, 2])
})

test('partial stacks retain their counts and do not leave a fallen hero or overflow a pack', () => {
  const party = team()
  const result = planPartyTransfer(party, 1, 2, 'rations', 2)
  const amount = (gear?: ReturnType<typeof deriveCharacter>['gear']) => gear?.lines.find(({ key }) => key === 'rations')?.carried
  expect([amount(result?.from), amount(result?.to)]).toEqual([3, 7])
  expect(planPartyTransfer(party, 1, 2, 'rations', 6)).toBeUndefined()
  expect(planPartyTransfer(party, 1, 1, 'rations', 1)).toBeUndefined()
  party.heroes[1].choices.tracking = { fatigue: 4 }
  expect(planPartyTransfer(party, 1, 2, 'bedroll', 1)?.error).toBe('capacity')
  party.heroes[0].fallen = true
  expect(planPartyTransfer(party, 1, 2, 'rations', 1)).toBeUndefined()
})

test('Bento can give Lia enough silver for a potion without creating currency or treasure credit', () => {
  const party = team()
  const plan = planPartyTransfer(party, 1, 4, 'coin:silver', 35)
  expect(plan?.balances).toEqual([13000, 25000])
  const after = plan!.party!
  expect(wallet(after.heroes[0].choices)).toBe(13000)
  expect(wallet(after.heroes[3].choices)).toBe(25000)
  expect(wallet(party.heroes[0].choices)).toBe(16500)
  expect(after.expedition).toBeUndefined()
  expect(planPartyTransfer(after, 1, 4, 'coin:gold', 2)?.error).toBe('funds')
  expect(planPartyTransfer(after, 4, 1, 'coin:copper', -1)).toBeUndefined()
})
