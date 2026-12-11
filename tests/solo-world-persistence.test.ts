import { describe, expect, it } from 'vitest'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { initialDecisions } from '@vagabond/domain/choices'
import { newEncounter } from '@vagabond/domain/gm-table'
import { ancestries } from '@vagabond/rulebook/people'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { activeMission, advance, available, locationFor, needsNamedIceguard, patrolNeedsTravel, preview, prompt, retreatDestinations } from '../apps/web/src/solo/engine'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { borderPass, warTargets } from '../apps/web/src/solo/icemark-missions'
import { icemarkAdjacent, icemarkRoute, icemarkPlace, icemarkSites } from '../apps/web/src/solo/icemark-world'
import { createRecruit, payJoiningFee, recruitFee } from '../apps/web/src/solo/recruits'

const start: Command = { type: 'startIcemark', site: 'hex-35-33' }
const link: Command = { type: 'link', hero: 'hazel' }
const draw = { id: 'hired-one', ancestry: 'dwarf', names: [49, 74, 67] as [number, number, number], profile: 7, quirk: 40 }

describe('persisted recruits', () => {
  it('charges only an accepted tavern recruit and preserves the whole Shift when declined', () => {
    const begun = replay([start, link, { type: 'begin', id: 'recruit' }])
    const searched = advance(begun, { type: 'recruitSearch', draw })!
    expect(searched.minute).toBe(begun.minute + 360)
    expect(searched.pending?.recruit).toEqual({ ...draw, silver: 15 })
    expect(advance(searched, { type: 'recruitSearch', draw })).toBeUndefined()
    expect(advance(searched, { type: 'cancel' })).toBeUndefined()
    expect(advance(searched, { type: 'recruitAccept', offer: 'wrong', hero: 'new-hero' })).toBeUndefined()
    const refused = advance(searched, { type: 'recruitDecline', offer: draw.id })!
    expect(refused.minute).toBe(searched.minute)
    expect(refused.party).toEqual(['hazel'])
    expect(refused.journal.at(-1)?.recruit).toEqual(searched.pending?.recruit)
    expect(available(refused)).toContain('recruit')
    const hired = advance(searched, { type: 'recruitAccept', offer: draw.id, hero: 'new-hero' })!
    expect(hired.party).toEqual(['hazel', 'new-hero'])
    expect(advance(hired, { type: 'recruitAccept', offer: draw.id, hero: 'other-hero' })).toBeUndefined()
    expect(available({ ...hired, party: ['a', 'b', 'c', 'd', 'e', 'f'] })).not.toContain('recruit')
    expect([20, 21, 40, 41, 60, 61].map(recruitFee)).toEqual([15, 13, 13, 12, 12, 10])
  })

  it('enables a genuinely willing contact and records the recipient only once', () => {
    const contacted = replay([start, link, { type: 'begin', id: 'contact', guided: true }])
    const reluctant = advance(contacted, { type: 'rollPool', faces: [6, 5] })!
    expect(advance(reluctant, { type: 'recruitSearch', draw })).toBeUndefined()
    const willing = advance(contacted, { type: 'rollPool', faces: [6, 6] })!
    const offer = advance(willing, { type: 'recruitSearch', draw })!
    expect(offer.minute).toBe(willing.minute)
    expect(offer.pending?.recruit?.silver).toBe(0)
    const accepted = advance(offer, { type: 'recruitAccept', offer: draw.id, hero: 'new-hero' })!
    expect(accepted.minute).toBe(willing.minute + 10)
    expect(accepted.party).toEqual(['hazel', 'new-hero'])
    expect(accepted.journal.at(-1)).toMatchObject({ faces: [6, 6], recruit: { silver: 0 } })
  })

  it('builds native level-one sheets with the weapon from T22 and no extra silver', () => {
    const gear = ['handaxe', 'shortbow', 'shortbow', 'shortsword', 'shortbow', 'shortsword', 'shortbow', 'dagger', 'club', 'shortbow']
    for (const ancestry of ancestries.filter(({ page }) => page > 0)) for (const [index, weapon] of gear.entries()) {
      const { choices, character } = createRecruit({ ...draw, ancestry: ancestry.id, profile: index + 1 })!
      expect(canBackUpCharacter(character, choices)).toBe(true)
      expect(character.level).toBe(1)
      const perks = Object.values(choices.perks).map(perk => perk.id)
      expect(new Set(perks).size).toBe(perks.length)
      expect(perks.every(id => character.countPerk(id) === 1)).toBe(true)
      expect(choices.ancestry).toBe(ancestry.id)
      expect(choices.weapons[0]?.item).toBe(weapon)
      expect(choices.tracking?.currency).toBe(0)
    }
    const offer = { ...draw, silver: 12 }
    expect(payJoiningFee(initialDecisions, 1199, offer)).toBeUndefined()
    const paid = payJoiningFee(initialDecisions, 1300, offer)!
    expect(paid.tracking).toEqual({ currency: 100, soloReceipts: ['hire:hired-one'] })
    expect(payJoiningFee(paid, 100, offer)).toBe(paid)
  })
})

const boardAt = (state: SoloState, fallen?: string) => {
  const encounter = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
  const board = prompt(state)!.encounter!.roster!.reduce((board, group) =>
    addProfileEnemies(board, group.profile, group.name[0], group.count), encounter)
  return { ...board, enemies: board.enemies.map(enemy => enemy.name === fallen ? { ...enemy, hp: 0 } : enemy) }
}

describe('source-backed persistent opposition', () => {
  it('marks the audited nearest hill candidates without assigning terrain to intervening hexes', () => {
    for (const [site, hill] of [['hex-35-33', 'hex-37-33'], ['hex-30-43', 'hex-31-41']]) {
      const route = icemarkRoute(site, hill)
      expect(route).toHaveLength(3)
      expect(icemarkPlace(hill)?.description[0]).toContain('Colina')
      expect(icemarkPlace(route[1])?.description[0]).not.toContain('Colina')
    }
  })
  it('keeps a living named enemy after flight and rejects future rolls of a defeated identity', () => {
    const base = replay([start, link])
    const scenario: SoloState = { ...base, reputation: 55, current: borderPass, missions: [{
      id: 'border-test', kind: 'border', issuer: 'hex-35-33', destination: borderPass, objectiveDone: false, status: 'active', reward: { silver: 30, reputation: 0 },
    }] }
    const begin: Command = { type: 'begin', id: 'borderBattle', sourceWorld: true }
    const opening = advance(scenario, begin)!
    expect(needsNamedIceguard(opening)).toBe(true)
    expect(prompt(opening)?.encounter).toBeUndefined()
    const sighted = advance(opening, { type: 'namedIceguard', face: 4 })!
    expect(prompt(sighted)?.encounter?.roster?.at(-1)).toMatchObject({ profile: 'archer', name: ['Ilyra Snowmark', 'Ilyra Snowmark'] })
    const escape = (state: SoloState, fallen?: string) => [
      { type: 'tactical', board: boardAt(state, fallen) },
      { type: 'review', resolution: { outcome: 'withdraw', ending: 'escape', note: '' } },
      { type: 'confirm' },
    ].reduce((snapshot, command) => advance(snapshot, command as Command)!, state)
    const withdrew = escape(sighted)
    expect(withdrew.namedIceguards?.['ilyra-snowmark']).toMatchObject({ site: borderPass, sightings: 1 })
    const repeat = advance({ ...scenario, namedIceguards: withdrew.namedIceguards, frontierGuard: withdrew.frontierGuard }, begin)!
    expect(repeat.pending?.named).toBe('ilyra-snowmark')
    expect(repeat.namedIceguards?.['ilyra-snowmark']?.sightings).toBe(2)
    const killed = escape(repeat, 'Ilyra Snowmark')
    const later = advance({ ...scenario, namedIceguards: killed.namedIceguards, frontierGuard: killed.frontierGuard }, begin)!
    const reroll = advance(later, { type: 'namedIceguard', face: 4 })!
    expect(needsNamedIceguard(reroll)).toBe(true)
    expect(reroll.journal.at(-1)?.title[0]).toBe('Inimigo nomeado já derrotado')
    expect(advance(reroll, { type: 'namedIceguard', face: 3 })?.pending?.named).toBe('dravik-coldbane')
  })

  it('confirms flight into one neighboring hex and brings only surviving patrol members back at full HP', () => {
    const base = replay([start, link])
    const origin = 'hex-45-36'
    const route = icemarkRoute(origin, borderPass)
    const scenario: SoloState = { ...base, reputation: 57, current: origin, missions: [{
      id: 'border-test', kind: 'border', issuer: 'hex-35-33', destination: borderPass, objectiveDone: false, status: 'active', reward: { silver: 30, reputation: 5 },
    }] }
    const traveling = advance(scenario, { type: 'begin', id: 'travel', target: borderPass, route, speed: 300, pace: 'normal', navigator: 'hazel' })!
    const arrived = advance(traveling, { type: 'confirm' })!
    expect(arrived).toMatchObject({ current: borderPass, previous: origin, enteredFrom: route.at(-2) })
    const check = advance(arrived, { type: 'begin', id: 'checkTravel' })!
    const roll = advance(check, { type: 'rollPool', faces: [6, 6] })!
    const ready = advance(roll, { type: 'confirm' })!
    const begin = decodeCommand({ type: 'begin', id: 'borderBattle', sourceWorld: true, geographicRetreat: true })!
    const opening = advance(ready, begin)!
    const sighted = advance(opening, { type: 'namedIceguard', face: 4 })!
    const board = boardAt(sighted, 'Ilyra Snowmark')
    board.enemies[0]!.hp = 0
    board.enemies[1]!.hp = 1
    const inBattle = advance(sighted, { type: 'tactical', board })!
    const retreatTo = retreatDestinations(inBattle, 'borderBattle')[0]!.id
    expect(retreatTo).toBe(route.at(-2))
    const resolution = { outcome: 'withdraw', ending: 'escape', note: '' } as const
    expect(advance(inBattle, { type: 'review', resolution })).toBeUndefined()
    expect(advance(inBattle, { type: 'review', resolution: { ...resolution, retreatTo: origin } })).toBeUndefined()
    const review = decodeCommand({ type: 'review', resolution: { ...resolution, retreatTo } })!
    const reviewed = advance(inBattle, review)!
    expect(reviewed).toMatchObject({ reputation: 57, current: borderPass })
    expect(preview(reviewed)?.state).toMatchObject({ reputation: 40, current: retreatTo })
    const fled = advance(reviewed, { type: 'confirm' })!
    expect(fled).toMatchObject({ current: retreatTo, enteredFrom: borderPass, previous: borderPass, reputation: 40,
      travel: undefined, travelCheck: undefined, eventDue: false })
    expect(locationFor(fled, retreatTo)?.visited).toBe(true)
    expect(fled.journal.at(-1)).toMatchObject({ ending: 'escape', elapsed: 10, place: locationFor(fled, borderPass)?.name })
    expect(fled.journal.at(-1)?.detail?.[0]).toContain(`para ${locationFor(fled, retreatTo)?.name[0]}`)
    expect(fled.namedIceguards?.['ilyra-snowmark']?.defeatedAt).toBe(fled.minute)
    const retry = advance({ ...scenario, current: borderPass, frontierSurvivors: fled.frontierSurvivors,
      namedIceguards: fled.namedIceguards }, begin)!
    expect(needsNamedIceguard(retry)).toBe(false)
    expect(prompt(retry)?.encounter?.count).toBe(4)
    const recovered = boardAt(retry)
    expect(recovered.enemies.map(enemy => enemy.name)).toEqual(board.enemies.filter(enemy => enemy.hp).map(enemy => enemy.name))
    expect(recovered.enemies.every(enemy => enemy.hp === enemy.maxHp && enemy.conditions.length === 0)).toBe(true)
    recovered.enemies[0]!.hp = 0
    const routed = advance(retry, { type: 'tactical', board: recovered,
      opposition: { checked: [], passes: 0, routed: true, log: [] } })!
    const won = advance(routed, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })!
    const completed = advance(won, { type: 'confirm' })!
    expect(activeMission(completed)).toMatchObject({ emblems: 1, objectiveDone: true })
    expect(completed.frontierSurvivors).toBeUndefined()
  })

  it('backs out of a guarded chamber through the known dungeon entrance before leaving the hex location', () => {
    const base = replay([start, link])
    const site = icemarkSites[0]!
    const location = icemarkPlace(site)!
    const room = { face: 1, outcome: 'success', cleared: true } as const
    const scenario: SoloState = { ...base, current: site, inside: true, room: 2,
      locations: [...base.locations.filter(place => place.id !== site), { ...location, visited: true, dungeon: { style: 0, rooms: [room, room, room] } }] }
    const opened = advance(scenario, decodeCommand({ type: 'begin', id: 'artifactBattle', dungeonBacktrack: true })!)!
    const board = boardAt(opened)
    const fighting = advance(opened, { type: 'tactical', board })!
    const reviewing = advance(fighting, { type: 'review', resolution: { outcome: 'withdraw', ending: 'escape', note: '' } })!
    const withdrew = advance(reviewing, { type: 'confirm' })!
    expect(withdrew).toMatchObject({ current: site, inside: true, room: 2 })
    expect(withdrew.artifactBattles?.[site]?.tactical).toEqual(board)
    const leave = decodeCommand({ type: 'begin', id: 'leave', dungeonBacktrack: true })!
    const returning = advance(withdrew, leave)!
    expect(prompt(returning)?.title[0]).toBe('Voltar à entrada')
    const entrance = advance(returning, { type: 'confirm' })!
    expect(entrance).toMatchObject({ current: site, inside: true, room: undefined })
    const exiting = advance(entrance, leave)!
    expect(prompt(exiting)?.title[0]).toBe('Sair do local')
    const left = advance(exiting, { type: 'confirm' })!
    expect(left).toMatchObject({ current: site, inside: false })
    expect(locationFor(left, site)?.dungeon?.rooms).toEqual([room, room, room])
    expect(available(left)).toContain('travel')
  })

  it('requires confirmed travel before finding a fresh patrol after an incomplete reprisal', () => {
    const site = warTargets.reprisal.fey[0]!
    const nearby = icemarkAdjacent(site)[0]!
    const scenario: SoloState = { ...replay([start, link]), current: site, reputation: 70, missions: [{
      id: 'reprisal-travel', kind: 'reprisal', issuer: 'hex-35-33', status: 'active', objectiveDone: false,
      marks: { iceguard: 5, fey: 0 }, emblems: 5, reward: { silver: 40, reputation: 5 },
    }] }
    function apply(state: SoloState, ...commands: Command[]) {
      return commands.reduce((next, command) => advance(next, command)!, state)
    }
    const begin = decodeCommand({ type: 'begin', id: 'borderBattle', sourceWorld: true, patrolMarch: true })!
    const opening = advance(scenario, begin)!
    const board = boardAt(opening)
    board.enemies.slice(0, 4).forEach(enemy => { enemy.hp = 0 })
    const won = apply(opening, { type: 'tactical', board, opposition: { checked: [], passes: 0, routed: true, log: [] } },
      { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } }, { type: 'confirm' })
    expect(activeMission(won)).toMatchObject({ marks: { iceguard: 5, fey: 4 }, patrolSite: site })
    expect(patrolNeedsTravel(won)).toBe(true)
    expect(advance(won, begin)).toBeUndefined()
    expect(available(won)).toContain('travel')
    const travel = (state: SoloState, target: string) => apply(state,
      { type: 'begin', id: 'travel', target, route: [state.current!, target], navigator: 'hazel', speed: 20, pace: 'normal' }, { type: 'confirm' })
    const untangle = (state: SoloState) => apply(state, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [3, 2] }, { type: 'confirm' })
    const outbound = travel(won, nearby)
    expect(activeMission(outbound)).toMatchObject({ patrolSite: site })
    const marched = untangle(outbound)
    expect(activeMission(marched)).toMatchObject({ patrolSite: undefined })
    const back = untangle(travel(marched, site))
    expect(advance(back, begin)?.pending?.id).toBe('borderBattle')
  })

  it('triggers the p.265 reinforcement on the next calendar day and consumes it once', () => {
    const base = replay([start, link])
    const current = warTargets.strongholds.iceguard[0]!
    const initial: SoloState = { ...base, current, reputation: 55, minute: 1430, missions: [{
      id: 'stronghold', kind: 'strongholds', marks: { iceguard: 1, fey: 0 }, watch: { site: current, day: 1 },
      emblems: 0, issuer: 'hex-35-33', objectiveDone: false, status: 'active', reward: { silver: 50, reputation: 5 },
    }] }
    expect(available(initial)).not.toContain('borderBattle')
    const day = { ...initial, minute: 1440 }
    const fight = advance(day, { type: 'begin', id: 'borderBattle', sourceWorld: true })!
    expect(prompt(fight)?.encounter?.count).toBe(6)
    const board = boardAt(fight)
    const played = advance(fight, { type: 'tactical', board })!
    const reviewed = advance(played, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })!
    const won = advance(reviewed, { type: 'confirm' })!
    expect(activeMission(won)).toMatchObject({ watch: undefined, emblems: 0 })
    expect(available({ ...won, minute: 12 * 1440 })).not.toContain('borderBattle')
  })
})
