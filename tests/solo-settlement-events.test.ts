import { describe, expect, it } from 'vitest'
import sample from '../docs/example-hazel.json' with { type: 'json' }
import { readCharacterBackup } from '@vagabond/domain/backup'
import { coin } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { advance, available, awaitingSiegeReward, geographicRoute, initialState, locationFor, procedureDice, procedureDieSides, prompt } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { replay, decodeCommand } from '../apps/web/src/solo/library'
import { nearestMappedCity } from '../apps/web/src/solo/icemark-missions'
import { icemarkRoute } from '../apps/web/src/solo/icemark-world'
import { initialOpposition, resolveWallRetaliation, wallRetaliation } from '../apps/web/src/solo/opposition'
import { applySettlementEffect, settlementDefenders, planSettlementEvent, robbedSilver, settlementDayEnd, settlementEntryClosed, settlementEvent } from '../apps/web/src/solo/icemark-settlement-events'
import { innPrices } from '../apps/web/src/solo/journey'
import { applyRewardShares, automaticRewardShares } from '../apps/web/src/solo/rewards'
import { alchemistHere, applyMerchantPayment, merchantDice, merchantLot, merchantPayment, secondPaymentDay } from '../apps/web/src/solo/icemark-commerce'

const origin = 'hex-35-33'
const destination = 'hex-32-34'
const heroes = ['hazel', 'rowan']
const start: Command[] = [{ type: 'startIcemark', site: origin },
  { type: 'link', hero: heroes[0]! }, { type: 'link', hero: heroes[1]! }]
const check: Command[] = [{ type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' }]
const journey = (settlementEvents?: true, target = destination, speed = 200): Command[] => [
  { type: 'begin', id: 'travel', target, route: icemarkRoute(origin, target), pace: 'normal', navigator: heroes[0], speed, settlementEvents },
  { type: 'confirm' }, ...check,
]
const event = (faces: number[]): Command[] => [
  ...start, ...journey(true), { type: 'begin', id: 'settlementEvent' }, { type: 'rollPool', faces },
]

function play(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const updated = advance(next, command)
    if (!updated) throw Error('Rejected command ' + JSON.stringify(command))
    return updated
  }, state)
}

describe('Icemark city and fortress arrivals', () => {
  it('defends the wall with three allied warriors and rolls the reward only after victory', () => {
    const arrived = replay(event([9, 7]))
    const accept: Command = { type: 'settlementChoice', accept: true, key: 'wall-siege', hero: 'hazel', siegeAncestry: 'elf' }
    expect(decodeCommand(JSON.parse(JSON.stringify(accept)))).toEqual(expect.objectContaining(accept))
    const old = play(arrived, { type: 'settlementChoice', key: 'old-wall', note: 'Defendemos a muralha fora da Mesa.' })
    expect(old.pending).toBeUndefined()
    expect(old.journal.at(-1)?.note).toContain('fora da Mesa')
    expect(play(arrived, { type: 'settlementChoice' }).reputation).toBe(arrived.reputation)
    const first = play(arrived, accept)
    expect(procedureDice(first, first.pending!)).toBe(6)
    const confronting = play(first, { type: 'rollPool', faces: [1, 1, 1, 1, 1, 1] })
    const foe = prompt(confronting)?.encounter?.roster?.[0]
    expect(foe).toMatchObject({ profile: 'hobgoblin', count: 6 })
    const defenders = settlementDefenders(confronting.pending?.settlementSkirmish)
    expect(defenders).toHaveLength(3)
    expect(defenders[0]?.name[0]).toContain('Elfo')
    const enemies = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      foe!.profile, foe!.name[0], 6)
    expect(advance(confronting, { type: 'tactical', board: enemies })).toBeUndefined()
    const withDefenders = defenders.reduce((board, defender) => addProfileEnemies(board, defender.profileId, defender.name[0], 1, 0,
      { namedId: defender.namedId, morale: null }), enemies)
    const placed = placeParticipant(placeParticipant(withDefenders, { type: 'creature', id: 1 }, 4, 4), { type: 'creature', id: 7 }, 5, 4)
    const board = { ...placed, enemies: placed.enemies.map(enemy => enemy.id >= 7 ? { ...enemy, kind: 'npc' as const } : enemy) }
    const battle = play(confronting, { type: 'tactical', board })
    const turn = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const hostileTurn = play(battle, { type: 'tactical', board, opposition: turn })
    const attacked = hostileTurn.pending!.tactical!
    expect(attacked.enemies[0]!.hp).toBeLessThan(board.enemies[0]!.hp)
    expect(hostileTurn.pending?.opposition?.log[0]?.text[0]).toContain('atacou')
    const restored = replay([...event([9, 7]), accept, { type: 'rollPool', faces: [1, 1, 1, 1, 1, 1] },
      { type: 'tactical', board }, { type: 'tactical', board, opposition: turn }])
    expect(restored.pending?.tactical).toEqual(attacked)
    expect(restored.pending?.opposition?.log).toEqual(hostileTurn.pending?.opposition?.log)
    const resumed = play(hostileTurn, { type: 'tactical', board: attacked, opposition: hostileTurn.pending!.opposition })
    expect(resumed.pending?.tactical?.enemies).toEqual(attacked.enemies)
    const retaliate = wallRetaliation(attacked, attacked.enemies[0]!, defenders.map(defender => defender.namedId), false)
    expect(retaliate?.target.id).toBe(7)
    const retaliation = resolveWallRetaliation(attacked, hostileTurn.pending!.opposition!, attacked.enemies[0]!, retaliate!)
    expect(retaliation.board.enemies[6]!.hp).toBeLessThan(attacked.enemies[6]!.hp)
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(resumed, victory)).toBeUndefined()
    expect(advance(resumed, { type: 'roll', face: 7 })).toBeUndefined()
    const withdrew = play(resumed, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' })
    expect(withdrew.reputation).toBe(arrived.reputation)
    expect(withdrew.journal.at(-1)?.rewardSilver).toBeUndefined()
    const beaten = play(resumed, { type: 'tactical', board: { ...attacked, enemies: attacked.enemies.map(enemy => enemy.kind === 'npc' ? enemy : { ...enemy, hp: 0 }) } }, victory)
    expect(awaitingSiegeReward(beaten)).toBe(true)
    expect(advance(beaten, { type: 'confirm' })).toBeUndefined()
    const rewarded = play(beaten, { type: 'roll', face: 7 })
    expect(advance(rewarded, { type: 'roll', face: 9 })).toBeUndefined()
    const finished = play(rewarded, { type: 'confirm' })
    expect(finished.reputation).toBe(arrived.reputation + 2)
    expect(finished.journal.at(-1)).toMatchObject({ rewardSilver: { amount: 7, party: heroes }, rewardDie: 10, effectKey: 'wall-siege-victory' })
    expect(advance(finished, { type: 'confirm' })).toBeUndefined()

    const iceguard = play({ ...arrived, iceguards: ['hazel'] }, accept, { type: 'rollPool', faces: [1, 1, 1, 1, 1, 10] })
    expect(procedureDieSides(iceguard, iceguard.pending!)).toBe(6)
    const giants = play(iceguard, { type: 'roll', face: 1 })
    expect(prompt(giants)?.encounter?.roster).toEqual([
      { profile: 'giant', name: ['Guerreiro Gigante', 'Giant Warrior'], count: 5 },
      { profile: 'giant', name: ['Grondar Stonefist', 'Grondar Stonefist'], count: 1, namedId: 'giant-1' },
    ])
  })

  it('traces thieves from a fortress and keeps exact wallet restitution behind victory in the final sewer room', () => {
    const arrived = replay(event([7, 6]))
    const robbery: Command = { type: 'settlementChoice', accept: true, key: 'fortress-theft', stolen: [
      { hero: 'hazel', silver: 13 }, { hero: 'rowan', silver: 7 },
    ] }
    expect(decodeCommand(JSON.parse(JSON.stringify(robbery)))).toEqual(expect.objectContaining(robbery))
    const old = play(arrived, { type: 'settlementChoice', key: 'guided-theft', note: 'O desfecho foi registrado antes da atualização.' })
    expect(old.pending).toBeUndefined()
    expect(old.sewerRobberies).toBeUndefined()
    expect(advance(arrived, { ...robbery, stolen: [{ hero: 'missing', silver: 13 }] })).toBeUndefined()
    expect(play(arrived, { ...robbery, stolen: [] }).sewerRobberies).toBeUndefined()
    const tracking = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in tracking)) throw Error('Invalid character fixture')
    const original = { ...tracking.backup.state, tracking: { ...tracking.backup.state.tracking, hp: 0, currency: coin.gold + 13 * coin.silver + 9 } }
    expect(robbedSilver(original, 'fortress-theft')).toBe(13)
    const debit = planSettlementEvent(arrived, robbery)?.effects?.hazel
    expect(debit).toMatchObject({ silver: -13, involuntary: true })
    const debited = applySettlementEffect(original, debit!, 'fortress-theft-stolen-13')!
    expect(debited.tracking?.currency).toBe(coin.gold + 9)
    expect(robbedSilver(debited, 'fortress-theft')).toBe(13)
    expect(applySettlementEffect(debited, debit!, 'fortress-theft-stolen-13')).toBe(debited)

    const city = nearestMappedCity(destination)!
    const robbed = play(arrived, robbery)
    expect(robbed.sewerRobberies?.[city]).toEqual({ key: 'fortress-theft', size: 2, shares: robbery.stolen })
    const again = play({ ...robbed, pending: arrived.pending, settlementArrival: arrived.settlementArrival },
      { ...robbery, key: 'second-fortress-theft', stolen: [{ hero: 'hazel', silver: 2 }] })
    expect(again.sewerRobberies?.[city]).toEqual({ key: 'fortress-theft', size: 2, shares: [
      { hero: 'hazel', silver: 15 }, { hero: 'rowan', silver: 7 },
    ] })
    const route = geographicRoute(robbed, city)
    const hunt = play(robbed, { type: 'begin', id: 'travel', target: city, route, speed: 200, pace: 'normal', navigator: 'hazel' },
      { type: 'confirm' }, ...check)
    const enter: Command = { type: 'begin', id: 'enter', guided: true, sourceWorld: true, companySize: 2 }
    const found = play(hunt, enter, { type: 'roll', face: 1 }, { type: 'roll', face: 1 }, { type: 'rollPool', faces: [1, 1, 1, 1] })
    expect(procedureDice(found, found.pending!)).toBe(0)
    expect(prompt(found)?.encounter?.roster).toEqual([
      { profile: 'commander', name: ['Chefe Bandido', 'Bandit Chief'], count: 1 },
      { profile: 'bandit', name: ['Capanga Bandido', 'Bandit Thug'], count: 1 },
    ])
    const chief = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }, 'commander', 'Chefe Bandido', 1)
    const board = addProfileEnemies(chief, 'bandit', 'Capanga Bandido', 1)
    const fighting = play(found, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(fighting, victory)).toBeUndefined()
    const escaped = play(fighting, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' })
    expect(escaped.journal.at(-1)?.returnedSilver).toBeUndefined()
    const resumed = play(escaped, enter)
    expect(resumed.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual(board.enemies.map(enemy => enemy.hp))
    const won = play(resumed, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      victory, { type: 'confirm' })
    expect(won.sewerRobberies?.[city]).toBeUndefined()
    expect(won.journal.at(-1)?.returnedSilver?.shares).toEqual(robbery.stolen)
    const campaign = { id: 'recovery', name: 'Recover the silver', commands: [], archived: false }
    const shares = automaticRewardShares(campaign, won, new Set())
    expect(shares.map(({ hero, amount }) => [hero, amount])).toEqual([['hazel', 13], ['rowan', 7]])
    const restored = applyRewardShares(debited, deriveCharacter(debited), shares.filter(share => share.hero === 'hazel'))!
    expect(restored.tracking?.currency).toBe(original.tracking.currency)
    expect(applyRewardShares(restored, deriveCharacter(restored), shares.filter(share => share.hero === 'hazel'))).toBe(restored)
  })

  it('keeps the city cleanup on the sewer map and awards reputation only once after a living return', () => {
    const city = 'hex-30-43'
    const arrived = replay([...start, ...journey(true, city), { type: 'begin', id: 'settlementEvent' }, { type: 'rollPool', faces: [8, 8] }])
    const accept: Command = { type: 'settlementChoice', accept: true, key: 'city-cleanup' }
    const old = play(arrived, { type: 'settlementChoice', note: 'O grupo registrou a exploração em uma sessão anterior.', key: 'cleanup-old' })
    expect(old.pending).toBeUndefined()
    expect(old.journal.at(-1)?.note).toContain('sessão anterior')
    expect(old.settlementVisits?.[city]?.cleanup).toBeUndefined()
    const accepted = play(arrived, accept)
    expect(accepted.settlementVisits?.[city]?.cleanup).toEqual({ key: 'city-cleanup' })
    expect(available(accepted)).toContain('enter')
    const entrance: Command[] = [{ type: 'begin', id: 'enter', sourceWorld: true, companySize: 2, guided: true },
      { type: 'roll', face: 1 }, { type: 'roll', face: 2 }, { type: 'rollPool', faces: [3, 1, 1, 1] }, { type: 'roll', face: 1 }]
    const bands = play(accepted, ...entrance)
    expect(procedureDice(bands, bands.pending!)).toBe(2)
    expect(procedureDieSides(bands, bands.pending!)).toBe(10)
    const encounter = play(bands, { type: 'rollPool', faces: [2, 2] })
    const roster = prompt(encounter)?.encounter?.roster
    expect(roster).toEqual([{ profile: 'bandit', count: 2, name: ['Capanga Bandido', 'Bandit Thug'] }])
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      'bandit', roster![0]!.name[0], 2)
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const fighting = play(encounter, { type: 'tactical', board })
    expect(advance(fighting, victory)).toBeUndefined()
    const withdrew = play(fighting, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' })
    expect(withdrew.inside).toBe(false)
    const resumed = play(withdrew, entrance[0]!)
    expect(procedureDice(resumed, resumed.pending!)).toBe(0)
    expect(prompt(resumed)?.encounter?.roster).toEqual(roster)
    const inside = play(encounter, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      victory, { type: 'confirm' })
    const leave = (standing?: number): Command[] => [{ type: 'begin', id: 'leave', dungeonBacktrack: true, companySize: standing, guided: true }, { type: 'confirm' }]
    expect(play(inside, ...leave(2)).reputation).toBe(inside.reputation)
    const final = play(inside, { type: 'begin', id: 'explore', target: 'passage-0', dungeonBacktrack: true, companySize: 2, guided: true },
      { type: 'roll', face: 1 }, { type: 'roll', face: 2 }, { type: 'roll', face: 10 }, { type: 'roll', face: 3 }, { type: 'confirm' })
    expect(final.settlementVisits?.[city]?.cleanup?.reached).toBe(true)
    expect(final.reputation).toBe(inside.reputation)
    const back = play(final, { type: 'begin', id: 'leave', dungeonBacktrack: true, companySize: 2, guided: true },
      { type: 'rollPool', faces: [5, 5] }, { type: 'confirm' })
    expect(play(back, ...leave()).reputation).toBe(inside.reputation)
    const completed = play(back, ...leave(2))
    expect(completed.reputation).toBe(inside.reputation + 2)
    expect(completed.settlementVisits?.[city]?.cleanup?.completed).toBe(true)
    expect(completed.journal.at(-1)?.detail?.[0]).toContain('Limpeza concluída')
    expect(advance(completed, { type: 'confirm' })).toBeUndefined()
    expect(advance(replay(event([9, 3])), accept)).toBeUndefined()
  })

  it('selects all 22 printed rows and treats 00 as 100', () => {
    const expected = {
      14: 'quiet', 17: 'minstrels', 20: 'parade', 23: 'offering', 26: 'child', 29: 'tax', 32: 'friend',
      35: 'fire', 38: 'tavernGame', 41: 'blackMarket', 44: 'healer', 47: 'patrol', 50: 'arrest', 53: 'work',
      69: 'brawl', 75: 'crowd', 81: 'thieves', 87: 'alchemist', 93: 'cleanup', 96: 'storm', 99: 'siege', 100: 'outbreak',
    }
    let first = 1
    for (const [upper, id] of Object.entries(expected)) {
      for (let result = first; result <= Number(upper); result++) {
        expect(settlementEvent([Math.floor(result / 10) % 10 || 10, result % 10 || 10])?.id).toBe(id)
      }
      first = Number(upper) + 1
    }
  })

  it('queues the event only for a new completed entry and resumes the same roll on replay', () => {
    expect(available(replay(start))).not.toContain('settlementEvent')
    expect(available(replay([...start, ...journey()]))).not.toContain('settlementEvent')
    expect(available(replay([...start, ...journey(true, destination, 1)]))).not.toContain('settlementEvent')
    const newArrival = replay([...start, ...journey(true)])
    expect(newArrival.current).toBe(destination)
    expect(available(newArrival)).toEqual(['settlementEvent'])
    expect(advance(newArrival, { type: 'begin', id: 'surveySettlement' })).toBeUndefined()
    expect(advance(newArrival, { type: 'begin', id: 'event' })).toBeUndefined()
    const exported: unknown[] = JSON.parse(JSON.stringify(event([4, 9])))
    const decoded = exported.map(decodeCommand)
    expect(decoded.every(Boolean)).toBe(true)
    const resumed = replay(decoded.filter((command): command is Command => !!command))
    expect(resumed.pending?.faces).toEqual([4, 9])
    expect(advance(resumed, { type: 'rollPool', faces: [1, 1] })).toBeUndefined()
    expect(advance(resumed, { type: 'confirm' })).toBeUndefined()
  })

  it('holds a mistaken prisoner across days and rejoins exactly once after bail', () => {
    const caught = play(initialState(), ...event([4, 9]),
      { type: 'settlementChoice', accept: true, hero: heroes[0], key: 'arrested' })
    expect(caught.detentions?.hazel).toEqual({ site: destination, bail: true })
    expect(caught.party).toEqual(['rowan'])
    expect(caught.navigator).toBeUndefined()
    const waited = play({ ...caught, minute: caught.minute + 5 * 1440 }, { type: 'note', text: 'still detained' })
    expect(waited.detentions?.hazel).toEqual({ site: destination, bail: true })
    expect(available(waited)).toContain('settlementBail')
    expect(available(waited)).not.toContain('waitDetention')
    const pending = play(waited, { type: 'begin', id: 'settlementBail' })
    const bail: Command = { type: 'settlementBail', prisoner: 'hazel', payer: 'rowan', key: 'release' }
    const released = play(pending, bail)
    expect(released.party).toEqual(['rowan', 'hazel'])
    expect(released.detentions?.hazel).toBeUndefined()
    expect(advance(released, bail)).toBeUndefined()
  })

  it('charges only the patron of the minstrels and uses the same song rolls across reachable sheets', () => {
    const sampleBackup = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in sampleBackup)) throw Error('Invalid character fixture')
    const fixture = sampleBackup.backup.state
    const arrived = replay(event([1, 5]))
    const paid: Command = { type: 'settlementChoice', accept: true, hero: 'hazel', faces: [3, 5], key: 'song' }
    const plan = planSettlementEvent(arrived, paid)
    expect(plan?.effects).toEqual({ hazel: { silver: -5, hp: 3, fatigue: -5 }, rowan: { hp: 3, fatigue: -5 } })
    expect(planSettlementEvent(arrived, { ...paid, faces: [3, 7] })).toBeUndefined()
    const withDamage = { ...fixture, tracking: { ...fixture.tracking, hp: 1, currency: 8 * coin.silver, fatigue: 4 } }
    const effect = plan!.effects!.hazel!
    const changed = applySettlementEffect(withDamage, effect, 'song')!
    const sheet = deriveCharacter(changed)
    const after = currentResources(sheet, changed.tracking)
    expect(after).toMatchObject({ currency: 3 * coin.silver, hp: Math.min(after.maxHp!, 4), fatigue: 0 })
    expect(applySettlementEffect(changed, effect, 'song')).toBe(changed)
    expect(applySettlementEffect({ ...withDamage, tracking: { ...withDamage.tracking, currency: 0 } }, effect, 'song')).toBeUndefined()
  })

  it('enforces a tax refusal until midnight and an outbreak for 48 hours', () => {
    const entry = replay(event([2, 8]))
    const expelled = play({ ...entry, reputation: 4 }, { type: 'settlementChoice' })
    expect(expelled.current).toBe(entry.settlementArrival?.from)
    expect(expelled.reputation).toBe(2)
    expect(expelled.settlementArrival).toBeUndefined()
    expect(expelled.settlementVisits?.[destination]?.entryClosedUntil).toBe(settlementDayEnd(entry.minute))
    expect(settlementEntryClosed(expelled, destination)).toBe(true)
    expect(geographicRoute(expelled, destination)).toEqual([])
    expect(advance(expelled, { type: 'begin', id: 'travel', navigator: 'hazel', target: destination,
      route: icemarkRoute(expelled.current, destination), pace: 'normal', speed: 20 })).toBeUndefined()
    const afterMidnight = { ...expelled, minute: settlementDayEnd(entry.minute) }
    expect(available(afterMidnight)).toContain('travel')
    expect(geographicRoute(afterMidnight, destination)).toHaveLength(2)
    const plague = replay(event([10, 10]))
    const evacuated = play(plague, { type: 'settlementChoice', accept: true, key: 'plague' })
    expect(evacuated.settlementVisits?.[destination]?.entryClosedUntil).toBe(plague.minute + 2880)
    expect(evacuated.reputation).toBe(plague.reputation)
    expect(locationFor(evacuated, destination)?.visited).toBe(true)
  })

  it('offers free lodging for the remaining day and keeps shelter accessible during a storm', () => {
    const friendship = replay(event([3, 1]))
    const invited = play(friendship, { type: 'settlementChoice', accept: true, key: 'lodging' })
    expect(innPrices(invited)).toEqual({ meal: 0, room: 0 })
    expect(innPrices({ ...invited, minute: settlementDayEnd(invited.minute) })?.room).toBeGreaterThan(0)
    const willing = play(invited, { type: 'begin', id: 'rest', managedJourney: true }, {
      type: 'journeyReview', review: { key: 'rest', lodging: true, inn: { service: 'room', total: 0, payer: 'hazel' },
        effects: heroes.map(hero => ({ hero, result: 'recover', food: 'lodging', fatigue: 0 })) },
    }, { type: 'confirm' })
    expect(willing.journey?.hazel?.fedDay).toBe(0)
    const storm = play(replay(event([9, 4])), { type: 'settlementChoice', accept: true, key: 'storm' })
    expect(available(storm)).not.toContain('travel')
    expect(available(storm)).toContain('rest')
    expect(available({ ...storm, minute: settlementDayEnd(storm.minute) })).toContain('travel')
  })

  it('ignores a sewer-cleanup draw at a fortress', () => {
    const drawn = replay(event([9, 3]))
    expect(locationFor(drawn, drawn.current)?.settlementType).toBe('fortress')
    const left = play(drawn, { type: 'settlementChoice' })
    expect(available(left)).toContain('surveySettlement')
    expect(left.journal.at(-1)?.detail?.[1]).toContain('only applies in cities')
  })

  it('opens one invited Xry match and keeps a tied stake without advancing time', () => {
    const arrived = replay(event([3, 6]))
    const invited = play(arrived, { type: 'settlementChoice', accept: true, key: 'invited' })
    expect(invited.pending).toMatchObject({ id: 'xry', xryFree: true })
    const wager = play(invited, { type: 'xryBet', hero: 'hazel', silver: 5, key: 'stake' })
    const tied = play(wager, { type: 'rollPool', faces: [3, 2, 3, 2] }, { type: 'confirm' })
    expect(tied.pending?.xryWager?.key).toBe('stake')
    const completed = play(tied, { type: 'rollPool', faces: [2, 1, 6, 6] }, { type: 'confirm' })
    expect(completed.pending).toBeUndefined()
    expect(completed.minute).toBe(arrived.minute)
  })

  it('uses the child’s Detect roll, Luck and the persistent silver reward at nightfall', () => {
    const arrived = replay(event([2, 6]))
    const tested = play(arrived, { type: 'checkRoll', roll: { kind: 'settlementSearch', actor: 'rowan', d20: 2, difficulty: 10, adjustment: 0 } })
    const retried = play(tested, { type: 'luckRoll', face: 20, key: 'luck-child' }, { type: 'luckApply', key: 'luck-child' })
    const finish: Command = { type: 'settlementChoice', accept: true, key: 'found' }
    expect(planSettlementEvent(retried, finish)?.effects).toEqual({ rowan: { silver: 10, criticalLuck: true } })
    const completed = play(retried, finish)
    expect(completed.minute % 1440).toBe(1080)
    expect(completed.journal.at(-1)).toMatchObject({ percentile: 26, check: { d20: 20 }, actor: 'rowan', effectKey: 'found' })
    const shared = { ...finish, splitSilver: true } as const
    expect(planSettlementEvent(retried, shared)?.effects).toEqual({ rowan: { criticalLuck: true } })
    expect(play(retried, shared).journal.at(-1)?.rewardSilver).toEqual({ amount: 10, party: heroes })
  })

  it('splits the market fire and patrol payments without selecting a recipient', () => {
    const work = [
      { faces: [3, 5], payment: [3, 4], amounts: [3, 4] },
      { faces: [4, 7], payment: undefined, amounts: [5, 5] },
    ]
    for (const { faces, payment, amounts } of work) {
      const finish = { type: 'settlementChoice', accept: true, splitSilver: true, key: 'paid-work', faces: payment } as const
      expect(decodeCommand(finish)).toMatchObject({ splitSilver: true })
      const campaign = { id: 'camp', name: 'Camp', archived: false, commands: [...event(faces), finish] }
      const state = replay(campaign.commands)
      expect(automaticRewardShares(campaign, state, new Set()).map(share => share.amount).sort()).toEqual(amounts)
    }
  })

  it('lets the company ignore or win a street brawl, with a single award for victory', () => {
    const arrived = replay(event([5, 4]))
    const ignored = play(arrived, { type: 'settlementChoice' })
    expect(ignored.minute).toBe(arrived.minute)
    expect(ignored.pending).toBeUndefined()
    expect(ignored.journal.at(-1)?.rewardSilver).toBeUndefined()

    const open: Command = { type: 'settlementChoice', accept: true, companySize: 2, key: 'protect-shop' }
    expect(decodeCommand(JSON.parse(JSON.stringify(open)))).toEqual(expect.objectContaining(open))
    const facing = play(arrived, open)
    expect(prompt(facing)?.encounter?.roster).toEqual([{ profile: 'bandit', count: 2, name: ['Bandido', 'Bandit'] }])
    expect(advance(facing, { type: 'cancel' })).toBeUndefined()
    const initial = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }
    const board = addProfileEnemies(initial, 'bandit', 'Bandido', 2)
    const fighting = play(facing, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(fighting, victory)).toBeUndefined()
    const escaped = play(fighting, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' })
    expect(escaped.current).toBe(destination)
    expect(escaped.journal.at(-1)?.rewardSilver).toBeUndefined()
    const won = play(fighting, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      victory, { type: 'confirm' })
    expect(won.reputation).toBe(arrived.reputation)
    expect(won.journal.at(-1)).toMatchObject({ ending: 'victory', effectKey: 'protect-shop-victory', rewardSilver: { amount: 20, party: heroes } })
    const campaign = { id: 'brawl', name: 'Brawl', commands: [], archived: false }
    expect(automaticRewardShares(campaign, won, new Set()).map(share => share.amount)).toEqual([10, 10])
    expect(automaticRewardShares(campaign, won, new Set(['silver:protect-shop-victory']))).toEqual([])
  })

  it('applies the crowd’s Influence consequences, including Luck before the fumble becomes combat', () => {
    const arrived = replay(event([7, 3]))
    const resolve: Command = { type: 'settlementChoice', accept: true, key: 'crowd' }
    const influence = (d20: number, adjustment = 0): Command => ({
      type: 'checkRoll', roll: { kind: 'settlementInfluence', actor: 'rowan', d20, adjustment, difficulty: 6 },
    })
    expect(advance(arrived, resolve)).toBeUndefined()
    const failed = play(arrived, influence(3))
    expect(planSettlementEvent(failed, resolve)?.effects).toEqual({ hazel: { fatigue: 2 }, rowan: { fatigue: 2 } })
    const fatigue = play(failed, resolve)
    expect(fatigue.minute % 1440).toBe(1080)
    expect(fatigue.reputation).toBe(arrived.reputation)
    expect(fatigue.journal.at(-1)?.rewardSilver).toBeUndefined()

    const fumble = play(arrived, influence(1, 6))
    const savedByLuck = play(fumble, { type: 'luckRoll', face: 20, key: 'crowd-luck' }, { type: 'luckApply', key: 'crowd-luck' })
    const successful = { ...resolve, faces: [8] }
    expect(planSettlementEvent(savedByLuck, successful)?.effects).toEqual({ rowan: { criticalLuck: true } })
    const calmed = play(savedByLuck, successful)
    expect(calmed.reputation).toBe(arrived.reputation + 1)
    expect(calmed.journal.at(-1)?.rewardSilver).toEqual({ amount: 8, party: heroes })

    const facing = play(fumble, { ...resolve, companySize: 2 })
    expect(facing.minute % 1440).toBe(1080)
    expect(procedureDice(facing, facing.pending!)).toBe(2)
    expect(procedureDieSides(facing, facing.pending!)).toBe(10)
    const composed = play(facing, { type: 'rollPool', faces: [1, 10] })
    expect(procedureDieSides(composed, composed.pending!)).toBe(6)
    const named = play(composed, { type: 'roll', face: 1 })
    const roster = prompt(named)?.encounter?.roster ?? []
    expect(roster.map(enemy => enemy.name[0])).toEqual(['Capanga Bandido', 'Rask the Butcher'])
    const initial = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }
    const board = roster.reduce((board, entry) => addProfileEnemies(board, entry.profile, entry.name[0], entry.count, 0, entry), initial)
    const won = play(named, { type: 'tactical', board }, { type: 'tactical', board: {
      ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })),
    } }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(won.namedWarbands?.[roster[1]!.namedId!]?.defeatedAt).toBe(won.minute)
    expect(won.journal.at(-1)?.rewardSilver).toBeUndefined()
  })

  it('keeps the alchemist’s offer through a later visit and records one sale at the listed T26 price', () => {
    expect(Array.from({ length: 10 }, (_, index) => merchantLot({ kind: 'alchemist', face: index + 1 })?.silver))
      .toEqual([8, 10, 10, 8, 5, 15, 12, 10, 20, 5])
    const arrived = replay(event([8, 4]))
    const first = play(arrived, { type: 'settlementChoice', accept: true, key: 'alchemist' })
    expect(merchantDice(first.pending?.merchantStock)).toEqual({ count: 1, table: 'T26' })
    const drawn = play(first, { type: 'roll', face: 2 })
    const stopped = play(drawn, { type: 'merchantDeal', action: 'leave' })
    const resumed = play(stopped, { type: 'begin', id: 'settlementMerchant' })
    expect(merchantLot(resumed.pending?.merchantStock)).toMatchObject({ name: ['Poção de Cura Maior', 'Greater Potion of Healing'], silver: 10 })
    expect(advance(resumed, { type: 'roll', face: 7 })).toBeUndefined()
    const bought: Command = { type: 'merchantDeal', action: 'buy', hero: 'rowan', key: 'heal-potion' }
    expect(decodeCommand(JSON.parse(JSON.stringify(bought)))).toEqual(bought)
    const purchased = play(resumed, bought)
    expect(purchased.minute).toBe(arrived.minute)
    expect(alchemistHere(purchased)).toBeUndefined()
    expect(advance(purchased, bought)).toBeUndefined()
    expect(available({ ...stopped, minute: settlementDayEnd(stopped.minute) })).not.toContain('settlementMerchant')
  })

  it('sorts the published black-market and dust lists and delivers the advertised quantities', () => {
    expect([1, 11, 21, 31, 41, 51, 61, 76, 86, 91].map(face => merchantLot({ kind: 'blackMarket', face })?.silver))
      .toEqual([12, 5, 3, 4, 20, 24, 15, 6, 20, 20])
    const arrived = replay(event([3, 9]))
    const first = play(arrived, { type: 'settlementChoice', accept: true, key: 'market' })
    const dustOffer = play(first, { type: 'rollPool', faces: [6, 8] })
    expect(merchantDice(dustOffer.pending?.merchantStock)).toEqual({ count: 2, table: 'T28' })
    const ready = play(dustOffer, { type: 'rollPool', faces: [10, 10] })
    expect(merchantLot(ready.pending?.merchantStock)).toMatchObject({ name: ['Pó de Impulso', 'Dust of Momentum'], silver: 10 })
    const passed = play(ready, { type: 'merchantDeal', action: 'leave' })
    expect(available(passed)).not.toContain('settlementMerchant')
    const stock = play(first, { type: 'rollPool', faces: [2, 1] })
    const payment = merchantPayment(stock, { type: 'merchantDeal', action: 'buy' })!
    const fixture = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in fixture)) throw Error('Invalid character fixture')
    const base = { ...fixture.backup.state, tracking: { ...fixture.backup.state.tracking, currency: 8 * coin.silver } }
    const withPicks = applyMerchantPayment(base, payment, false)!
    const quantity = (choices: typeof base) => deriveCharacter(choices).gear.lines.find(({ key }) => key === 'lockpick')?.carried ?? 0
    expect(quantity(withPicks as typeof base)).toBe(quantity(base) + 5)
    expect(withPicks.tracking.currency).toBe(5 * coin.silver)
    expect(applyMerchantPayment({ ...base, tracking: { ...base.tracking, currency: 0 } }, payment, false)).toBeUndefined()
  })

  it('defaults exactly on the second Payment Day and replaces later offers until the debt is repaid', () => {
    const arrived = replay(event([4, 1]))
    const lender = play(arrived, { type: 'settlementChoice', accept: true, key: 'loan-offer' }, { type: 'rollPool', faces: [10, 10] })
    const borrowed = play(lender, { type: 'merchantDeal', action: 'borrow', hero: 'hazel', key: 'loan' })
    const due = secondPaymentDay(borrowed.minute)
    expect(borrowed.marketDebt).toEqual({ site: destination, due })
    expect(due / 1440).toBe(14)
    const offerAgain = play({ ...lender, marketDebt: borrowed.marketDebt }, { type: 'merchantDeal', action: 'leave' })
    expect(offerAgain.marketDebt).toEqual(borrowed.marketDebt)
    const repay = { type: 'merchantDeal', action: 'repay', hero: 'rowan', key: 'return-silver' } as const
    const before = play({ ...borrowed, minute: due - 1 }, { type: 'begin', id: 'repayMarketDebt' })
    expect(merchantPayment(before, repay)?.silver).toBe(-25)
    const onTime = play(before, repay)
    expect(onTime.marketLoanBarred).toBeUndefined()
    const overdue = play({ ...borrowed, minute: due }, { type: 'note', text: 'next day' })
    expect(overdue.marketLoanBarred).toBe(true)
    expect(overdue.marketDebt?.defaulted).toBe(true)
    expect(overdue.journal.filter(entry => entry.title[0] === 'Dívida do mercado vencida')).toHaveLength(1)
    const metCollectors = { ...arrived, marketDebt: overdue.marketDebt, marketLoanBarred: overdue.marketLoanBarred, minute: due }
    expect(advance(metCollectors, { type: 'settlementChoice' })).toBeUndefined()
    const fighting = play(metCollectors, { type: 'settlementChoice', accept: true, key: 'collectors', companySize: 2 })
    expect(fighting.pending?.settlementSkirmish?.cause).toBe('collectors')
    expect(procedureDice(fighting, fighting.pending!)).toBe(2)
    const late = play(overdue, { type: 'begin', id: 'repayMarketDebt' })
    expect(merchantPayment(late, repay)?.silver).toBe(-30)
    const settled = play(late, repay)
    expect(settled.marketDebt).toBeUndefined()
    expect(settled.marketLoanBarred).toBe(true)
    const regular = play({ ...arrived, marketLoanBarred: settled.marketLoanBarred },
      { type: 'settlementChoice', accept: true, key: 'after-debt' }, { type: 'rollPool', faces: [10, 10] })
    expect(advance(regular, { type: 'merchantDeal', action: 'borrow', hero: 'hazel', key: 'later-loan' })).toBeUndefined()
  })
})
