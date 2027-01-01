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

import { planPartyTransfer, planSharedPurchase, wallet } from '../apps/web/src/ruinous-league/party-transfer'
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

test('shared purchases charge only the shortfall and require a living pair, available funds and room', () => {
  const town = team()
  const item = { id: 'potion-healing-i', quantity: 1 }
  const purses = (party: PartySave) => party.heroes.slice(0, 2).map(hero => wallet(hero.choices))
  const sale = planSharedPurchase(town, 1, 2, item)
  expect(sale?.shortfall).toBe(8500)
  expect(purses(sale!.party!)).toEqual([0, 12500])
  expect(sale?.sheet?.gear.lines.find(line => line.key === item.id)?.carried).toBe(1)
  expect(sale!.party!.heroes[0].choices.progress).toEqual(town.heroes[0].choices.progress)
  expect(planSharedPurchase(sale!.party!, 1, 2, item)).toBeUndefined()
  expect(planSharedPurchase(town, 1, 1, item)).toBeUndefined()
  expect(planSharedPurchase(town, 1, 2, { ...item, quantity: 2 })).toBeUndefined()
  expect(planSharedPurchase({ ...town, distanceFromTown: 1 }, 1, 2, item)).toBeUndefined()
  town.heroes[1].choices.tracking = { fatigue: 4 }
  expect(planSharedPurchase(town, 2, 1, item)?.error).toBe('capacity')
  town.heroes[1].fallen = true
  expect(planSharedPurchase(town, 1, 2, item)).toBeUndefined()
  expect(purses(town)).toEqual([16500, 21000])
})

import layouts from '../apps/web/src/ruinous-league/dungeon-layouts.json'
import { advanceExploration, enterExploration, explorationBoard, leagueExploreMoves, readDungeonLayouts } from '../apps/web/src/ruinous-league/exploration'
import { approachDoor, openAndReequip } from '../apps/web/src/ruinous-league/passage-actions'

test('approaching spends the normal Scene and opening with a two-handed bow requires every free step to be legal', () => {
  const party = enterExploration({ ...team(), distanceFromTown: 8, elapsedShifts: 2 }, readDungeonLayouts(layouts), 12800)!
  const room = party.exploration!
  const board = explorationBoard(room, party.heroes).encounter
  const hunter = party.heroes[2]
  const actor = board.tokens.find(token => token.heroId === hunter.id)!
  const gate = board.tokens.find(token => token.door && token.x === board.columns - 1)!
  expect(openAndReequip(party, hunter, gate.id)).toBeUndefined()
  const moves = leagueExploreMoves(room, party.heroes, hunter.id)
  const point = approachDoor(board, actor, gate, moves)!
  expect(point).toMatchObject({ x: 4, y: 3 })
  expect(approachDoor(board, actor, gate, [])).toBeUndefined()
  const moved = advanceExploration(party, { kind: 'explore-move', hero: hunter.id, point })!
  const opened = openAndReequip(moved, moved.heroes[2], gate.id)!.party
  expect(opened.exploration).toMatchObject({ scenes: 2, progress: 2, random: moved.exploration!.random })
  expect(opened.heroes).toEqual(moved.heroes)
  expect(openAndReequip(opened, moved.heroes[2], gate.id)).toBeUndefined()
  const locked = structuredClone(moved)
  locked.exploration!.rooms[0].tokens.find(token => token.id === gate.id)!.door = 'locked'
  expect(openAndReequip(locked, locked.heroes[2], gate.id)).toBeUndefined()
  expect(locked.heroes).toEqual(moved.heroes)
})

test('narrow entrances admit a fifth hero beyond the first three squares and allow the group to return', () => {
  const party = enterExploration({ ...team(), distanceFromTown: 8, elapsedShifts: 2 }, readDungeonLayouts(layouts), 12800)!
  const room = party.exploration!
  const board = explorationBoard(room, party.heroes).encounter
  const gate = board.tokens.find(token => token.door && token.x === board.columns - 1)!
  const hunter = party.heroes[2]
  const actor = board.tokens.find(token => token.heroId === hunter.id)!
  const point = approachDoor(board, actor, gate, leagueExploreMoves(room, party.heroes, hunter.id))!
  const moved = advanceExploration(party, { kind: 'explore-move', hero: hunter.id, point })!
  const opened = openAndReequip(moved, moved.heroes[2], gate.id)!.party
  for (const index of [138, 299, 584, 600, 755, 1117, 1455]) {
    const start = { ...opened, exploration: { ...opened.exploration!, generatedEncounters: undefined,
      generatedTrapEvents: undefined, tracks: 'found' as const, random: index * 65537 } }
    const arrived = advanceExploration(start, { kind: 'travel-room', hero: hunter.id, door: gate.id })!
    const area = arrived.exploration!
    expect(area).toMatchObject({ progress: 3, scenes: 3 })
    const room = area.rooms.find(r => r.id === area.current)!
    const heroes = room.tokens.filter(t => t.heroId !== undefined)
    expect(heroes.map(t => t.heroId)).toEqual([1, 2, 3, 4, 5])
    expect(new Set(heroes.map(t => t.x + ',' + t.y)).size).toBe(5)
    const door = area.passages.at(-1)![1].door
    const returned = advanceExploration(arrived, { kind: 'travel-room', hero: 1, door })
    expect(returned?.exploration).toMatchObject({ current: board.id, progress: 3, scenes: 4, random: area.random })
  }
})
