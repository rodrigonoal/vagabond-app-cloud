import { expect, it } from 'vitest'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { advance, dayEncounterDice, dayNpc, dayNpcLots, dayNpcOutcome, huntingTerrain, prompt } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { icemarkAdjacent, icemarkRoute } from '../apps/web/src/solo/icemark-world'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { daytimeEncounter } from '../apps/web/src/solo/icemark-day-encounters'
import { t4Npc, t4StockLot } from '../apps/web/src/solo/icemark-npc-encounters'

const origin = 'hex-35-33'
const base: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' }]
const field = [...new Set(icemarkAdjacent(origin).flatMap(id => [id, ...icemarkAdjacent(id)]))]
  .find(id => huntingTerrain(replay(base), id) === 'hill')!
const travel: Command[] = [...base, { type: 'begin', id: 'travel', target: field, route: icemarkRoute(origin, field), navigator: 'hazel', pace: 'normal', speed: 100 },
  { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 1] }, { type: 'confirm' }]

function play(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const updated = advance(next, command)
    if (!updated) throw Error('Rejected command ' + JSON.stringify(command))
    return updated
  }, state)
}

const terrainRoll: Command[] = [{ type: 'begin', id: 'event', target: 'day', companySize: 1, guided: true, geographicRetreat: true },
  { type: 'roll', face: 2 }]
const influence = (d20: number): Command =>
  ({ type: 'checkRoll', roll: { kind: 'npcInfluence', actor: 'hazel', difficulty: 10, adjustment: 0, d20 } })

it('covers every daytime row and all 100 T4 percentile results', () => {
  const titles = new Set<string>()
  for (let i = 1; i <= 100; i++) {
    const tens = (Math.floor(i / 10) % 10) || 10
    const unit = i % 10 || 10
    const npc = t4Npc({ faces: [1, tens, unit, 10] }, 1)
    expect(npc.result).toBe(i)
    expect(npc.count).toBe(2)
    titles.add(npc.title[0])
  }
  expect(titles.size).toBe(50)
  for (const terrain of ['plains', 'mountain', 'forest', 'hill'] as const) {
    for (let face = 1; face <= 10; face++) {
      const entry = daytimeEncounter(terrain, 1, face)
      if (face === 2) expect(entry).toBeUndefined()
      else expect(gmCreatureById.has(entry!.roster[0]!.profile)).toBe(true)
    }
  }
  expect(daytimeEncounter('forest', 1, 9, true)?.roster[0]).toMatchObject({ name: ['Ente de Farorn', 'Farorn Treant'], count: 2 })
})

it('uses the three rolled T4 entries and moves a nonpaying hostile group to the tactical roster', () => {
  const drawn = replay([...travel, ...terrainRoll, { type: 'rollPool', faces: [2, 3, 10, 1] }, influence(1)])
  expect(dayNpc(drawn)).toMatchObject({ result: 30, key: 'P', count: 2, disposition: 'hostile' })
  expect(dayNpcOutcome(drawn)).toBe('toll')
  expect(dayEncounterDice(drawn)).toMatchObject({ step: 'toll', sides: 10 })
  const priced = play(drawn, { type: 'roll', face: 7 })
  expect(prompt(priced)?.encounter).toBeUndefined()
  expect(advance(priced, { type: 'npcResolve', action: 'leave' })).toBeUndefined()
  const paid = play(priced, { type: 'npcResolve', action: 'pay', key: 't4-payment', hero: 'hazel' })
  expect(paid.pending || paid.travelCheck || paid.eventDue).toBe(false)
  expect(paid.journal.at(-1)).toMatchObject({ npc: { faces: [2, 3, 10, 1], detail: 7 }, effectKey: 't4-payment' })
  const battle = play(priced, { type: 'npcResolve', action: 'fight' }, { type: 'rollPool', faces: [1, 1] })
  expect(prompt(battle)?.encounter).toMatchObject({ count: 2 })
  expect(advance(battle, { type: 'npcResolve', action: 'pay', key: 'other', hero: 'hazel' })).toBeUndefined()
})

it('only sells one of the source’s alternative supply bundles and journals the encounter', () => {
  const friendly = replay([...travel, ...terrainRoll, { type: 'rollPool', faces: [2, 10, 7, 10] }, influence(20)])
  expect(dayNpc(friendly)).toMatchObject({ key: 'D', family: 'dwarf', disposition: 'friendly' })
  expect(dayNpcLots(friendly)).toHaveLength(2)
  const command: Command = { type: 'npcTrade', hero: 'hazel', lot: 'rations', key: 't4-sale' }
  expect(decodeCommand(command)).toEqual(command)
  const traded = play(friendly, command)
  expect(dayNpcLots(traded)).toEqual([])
  expect(advance(traded, { ...command, key: 't4-purchase' })).toBeUndefined()
  expect(play(traded, { type: 'npcResolve', action: 'leave' }).journal.at(-1)?.npc?.trades).toEqual(['rations'])
})

it('draws the published stock for merchants and artisans, including the unassigned T11 result', () => {
  for (let result = 1; result <= 100; result++) {
    expect(t4StockLot('T19', result)).toBeDefined()
    expect(Boolean(t4StockLot('T11', result))).toBe(result !== 29)
  }
  const artisan = replay([...travel, ...terrainRoll, { type: 'rollPool', faces: [6, 2, 3, 10] }, influence(20)])
  expect(dayEncounterDice(artisan)).toMatchObject({ step: 'stock', table: 'T11', count: 2 })
  const remainder = play(artisan, { type: 'rollPool', faces: [2, 9] })
  expect(dayEncounterDice(remainder)).toMatchObject({ step: 'stock', table: 'T11' })
  const offer = play(remainder, { type: 'rollPool', faces: [5, 1] })
  expect(dayNpcLots(offer)).toMatchObject([{ key: 'T11-rations', silver: 2, items: [{ id: 'rations', quantity: 1 }] }])
})
