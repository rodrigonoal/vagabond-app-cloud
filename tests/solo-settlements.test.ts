import { describe, expect, it } from 'vitest'
import { advance, available, locationFor, occupiedByDragons, procedureDice } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { append, exportCampaign, importCampaign, replay } from '../apps/web/src/solo/library'
import type { CampaignRecord } from '../apps/web/src/solo/library'
import { settlementLayout } from '../apps/web/src/solo/icemark-settlements'

const origin = 'hex-35-33'
const neighbor = 'hex-35-32'

function campaignWith(commands: Command[]) {
  return commands.reduce((campaign, command) => {
    const next = append(campaign, command)
    expect(next, JSON.stringify(command)).toBeDefined()
    return next!
  }, { id: 'settlement-test', name: 'Icemark', commands: [], archived: false } as CampaignRecord)
}

function reimport(campaign: CampaignRecord) {
  const library = { campaigns: [campaign], heroes: [] }
  let id = 0
  const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'imported-' + ++id)!
  return imported.campaigns[0]!
}

const modernStart: Command = { type: 'startIcemark', site: origin, urbanSettlements: true }
const oldStart: Command = { type: 'startIcemark', site: origin }

describe('settlement discovery in Icemark', () => {
  it('keeps duplicates and later dice in the log while recording distinct establishments once', () => {
    const opened = replay([modernStart])
    const valid = [1, 4, 4, 5, 8, 10, 7]
    expect(advance(opened, { type: 'rollPool', faces: [...valid, 2] })).toBeUndefined()
    const automatic = advance(opened, { type: 'rollPool', faces: valid })!
    expect(automatic.pending?.settlementRolls).toEqual(valid)
    expect(procedureDice(automatic, automatic.pending!)).toBe(0)
    const first = campaignWith([modernStart, { type: 'rollPool', faces: [1, 4, 4, 5, 8, 10] }])
    const restored = replay(reimport(first).commands)
    expect(restored.minute).toBe(360)
    expect(restored.pending?.settlementRolls).toEqual([1, 4, 4, 5, 8, 10])
    expect(procedureDice(restored, restored.pending!)).toBe(1)
    expect(advance(restored, { type: 'cancel' })).toBeUndefined()
    expect(advance(restored, { type: 'confirm' })).toBeUndefined()
    const rerolled = append(first, { type: 'roll', face: 7 })!
    const ready = reimport(rerolled)
    expect(replay(ready.commands).pending?.settlementRolls?.at(-1)).toBe(7)
    const settled = replay(append(ready, { type: 'confirm' })!.commands)
    const layout = locationFor(settled, origin)?.settlement
    expect(layout).toEqual({ establishments: ['tavern', 'guardhouse', 'hall', 'sewers', 'academy', 'market', 'plaza', 'warehouses', 'temple'],
      rolls: [1, 4, 4, 5, 8, 10, 7], generatedAt: 360 })
    expect(settled.journal.at(-1)).toMatchObject({ settlementDice: 10, faces: layout?.rolls, elapsed: 0 })
    expect(settled.journal.at(-1)?.percentile).toBeUndefined()
    expect(advance(settled, { type: 'begin', id: 'surveySettlement' })).toBeUndefined()
  })

  it('retains the city after traveling out and returning, and leaves historical campaigns replayable', () => {
    const historical = replay([oldStart, { type: 'link', hero: 'hazel' }, { type: 'begin', id: 'dispatch' }])
    expect(historical.pending?.id).toBe('dispatch')
    expect(locationFor(historical, origin)?.settlement).toBeUndefined()
    const travel = (start: string, target: string): Command[] => [
      { type: 'begin', id: 'travel', target, route: [start, target], pace: 'normal', speed: 20, navigator: 'hazel' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [3, 2] }, { type: 'confirm' },
    ]
    const history: Command[] = [modernStart, { type: 'rollPool', faces: [1, 2, 4, 7, 8, 10] }, { type: 'confirm' }, { type: 'link', hero: 'hazel' }]
    const original = replay(history)
    const returned = replay([...history, ...travel(origin, neighbor), ...travel(neighbor, origin)])
    expect(returned.current).toBe(origin)
    expect(locationFor(returned, origin)?.settlement).toEqual(locationFor(original, origin)?.settlement)
    expect(available(returned)).not.toContain('surveySettlement')
    expect(available(returned)).toContain('dispatch')
  })

  it('keeps discovered establishments while SM50 closes the occupied city', () => {
    const starting = replay([modernStart, { type: 'rollPool', faces: [1, 2, 4, 7, 8, 10] }, { type: 'confirm' }, { type: 'link', hero: 'hazel' }])
    const offered = advance({ ...starting, reputation: 4 }, { type: 'begin', id: 'guardhouse' })!
    const rolled = advance(offered, { type: 'rollPool', faces: [10, 10] })!
    const accepted = advance(rolled, { type: 'confirm' })!
    const deadline = accepted.minute + 7 * 1440
    const waiting = advance({ ...accepted, minute: deadline - 10 }, { type: 'begin', id: 'free' })!
    const reviewed = advance(waiting, { type: 'review', resolution: { note: 'Terminamos de preparar as provisões.', scenes: 1 } })!
    const occupied = advance(reviewed, { type: 'confirm' })!
    expect(occupiedByDragons(occupied, origin)).toMatchObject({ occupiedAt: deadline, witnessedAt: deadline })
    expect(locationFor(occupied, origin)?.settlement).toEqual(locationFor(starting, origin)?.settlement)
    expect(available(occupied)).toEqual(['dragonBattle'])
  })

  it('uses the fortress table and only offers the four capital arenas or legal city rolls', () => {
    const fortress = { name: ['Hagildrorn', 'Hagildrorn'] as const, settlementType: 'fortress' as const }
    expect(settlementLayout(fortress, [1, 1, 3, 4])).toMatchObject({ remaining: 1,
      establishments: ['tavern', 'guardhouse', 'hall', 'armoury', 'temple', 'stables'] })
    const capital = { name: ['Glormane', 'Glormane'] as const, settlementType: 'city' as const }
    const fey = { name: ['Cidade feérica', 'Fey city'] as const, settlementType: 'city' as const, realm: 'fey' }
    expect(settlementLayout(capital, [1, 2, 3, 7, 9, 10])).toMatchObject({ remaining: 1 })
    expect(settlementLayout(capital, []).establishments).toContain('arena')
    expect(settlementLayout(fey, [1, 2, 3, 7, 9, 10]).establishments).not.toContain('arena')
    expect(settlementLayout(fey, [1, 2, 3, 7, 9, 10]).remaining).toBe(1)
  })
})
