import { describe, expect, it } from 'vitest'
import hazel from '../docs/example-hazel.json' with { type: 'json' }
import { activeMission, advance, available, borderCompleted, currentMissionGoal, dungeonPassages, dungeonRoll, epicCompleted, geographicRoute, initialState, locationFor, mainStage, prompt } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { newEncounter } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { borderPass, borderPatrol, chamberDefenders, dwarvenCapital, warTargets } from '../apps/web/src/solo/icemark-missions'
import { decodeCommand, decodeLibrary, encodeLibrary, replay } from '../apps/web/src/solo/library'
import { advanceIcemarkRoute, icemarkRoute, icemarkLegUnits, icemarkSites, isIcemarkRoute } from '../apps/web/src/solo/icemark-world'
import { icemarkCenter, icemarkControl, icemarkDistance, icemarkGridPath, icemarkHexAt, icemarkHexes, icemarkHexKilometers, icemarkHexLabel, icemarkInReview,
  icemarkHexOnRay, icemarkNeighbors, icemarkPolygon, icemarkPrintedRows, readIcemarkHex } from '../apps/web/src/solo/icemark-geometry'

describe('campaign journeys on Icemark', () => {
  const start: Command = { type: 'startIcemark', site: 'hex-32-27' }
  const link: Command = { type: 'link', hero: 'hazel' }
  const origin = 'hex-32-27'
  const destination = 'hex-36-30'

  it('uses the print scale and validates each recorded leg', () => {
    const route = icemarkRoute(origin, destination)
    expect(route).toHaveLength(icemarkDistance(readIcemarkHex('32:27')!, readIcemarkHex('36:30')!) + 1)
    expect(isIcemarkRoute(route, origin, destination)).toBe(true)
    expect(isIcemarkRoute([origin, destination], origin, destination)).toBe(false)
    expect(icemarkLegUnits).toBe(1.5)
    expect(advanceIcemarkRoute(route, 0, 4, (_from, to) => to === route[2])).toMatchObject({
      distance: 2.75, current: route[1], visited: [route[1]], arrived: false,
    })
  })

  it('replays a partial route and restores its previous position when the navigator gets lost', () => {
    const state = replay([start, link])
    expect(state.current).toBe(origin)
    expect(state.minute).toBe(360)
    expect(locationFor(state, destination)?.name[0]).toBe('Dwarven Mines of Anvulane')
    const route = geographicRoute(state, destination)
    const begin: Command = { type: 'begin', id: 'travel', speed: 10, pace: 'normal', navigator: 'hazel', target: destination, route }
    const check: Command = { type: 'begin', id: 'checkTravel' }
    const confirm: Command = { type: 'confirm' }
    expect(decodeCommand(begin)).toMatchObject(begin)
    expect(advance(state, { ...begin, route: [origin, destination] })).toBeUndefined()
    const first = [start, link, begin, confirm, check, { type: 'rollPool', faces: [2, 1] }, confirm] satisfies Command[]
    expect(replay(first)).toMatchObject({ current: route[1], travel: { distance: 2, route }, minute: 720 })
    const second = [...first, begin, confirm, check, { type: 'rollPool', faces: [1, 2] }, confirm,
      { type: 'begin', id: 'event' }, { type: 'review', resolution: { outcome: 'failure', note: '' } }, confirm] satisfies Command[]
    const after = replay(second)
    expect(after).toMatchObject({ current: route[1], travel: { distance: 2, route }, minute: 1080 })
    expect(locationFor(after, route[2])?.visited).toBe(false)
    expect(advance(after, start)).toBeUndefined()
    expect(advance(initialState(), { type: 'startIcemark', site: destination })).toBeUndefined()
  })
})

describe('placing a legacy campaign in Icemark', () => {
  const history: Command[] = [{ type: 'link', hero: 'hazel' },
    { type: 'begin', id: 'settle' }, { type: 'roll', face: 2 }, { type: 'confirm' },
    { type: 'begin', id: 'mission', guided: true }, { type: 'roll', face: 3 }, { type: 'confirm' }]
  const place: Extract<Command, { type: 'placeIcemark' }> = { type: 'placeIcemark', placements: [
    { location: 'home', hex: 'hex-35-33' }, { location: 'crossing', hex: 'hex-35-34' },
    { location: 'wayside-ruins', hex: 'hex-36-35' }, { location: 'site-1', hex: 'hex-35-35' },
  ] }

  it('requires explicit valid placements for the entire campaign at a safe stopping point', () => {
    const state = replay(history)
    expect(advance(state, { ...place, placements: place.placements.slice(1) })).toBeUndefined()
    expect(advance(state, { ...place, placements: [...place.placements.slice(0, -1), { location: 'site-1', hex: 'hex-35-34' }] })).toBeUndefined()
    expect(advance(state, { ...place, placements: [...place.placements.slice(0, -1), { location: 'site-1', hex: 'hex-64-43' }] })).toBeUndefined()
    expect(advance(state, { ...place, placements: [...place.placements.slice(0, -1), { location: 'site-1', hex: 'hex-63-81' }] })).toBeUndefined()
    expect(advance({ ...state, travel: { target: 'crossing', distance: 2 } }, place)).toBeUndefined()
    expect(advance(replay([...history, place]), place)).toBeUndefined()
  })

  it('keeps the active mission and earlier records, then saves an adjacent journey on the new geography', () => {
    expect(decodeCommand(place)).toEqual(place)
    const commands = [...history, place]
    const state = replay(commands)
    expect(state.current).toBe('hex-35-33')
    expect(locationFor(state, state.current)).toMatchObject({ placed: true, visited: true, name: replay(history).locations[0]!.name })
    expect(activeMission(state)).toMatchObject({ id: 'site-1', destination: 'hex-35-35' })
    expect(currentMissionGoal(state, activeMission(state))).toBe('hex-35-35')
    expect(state.journal.some(entry => entry.site === 'hex-35-33')).toBe(true)
    const target = 'hex-35-34'
    const route = geographicRoute(state, target)
    expect(route).toEqual(['hex-35-33', target])
    commands.push({ type: 'begin', id: 'travel', target, route, speed: 40, navigator: 'hazel', pace: 'normal' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' })
    const migrated = replay(commands)
    expect(migrated.current).toBe(target)
    expect(locationFor(migrated, target)?.visited).toBe(true)
    const library = encodeLibrary({ campaigns: [{ id: 'test', name: 'Icemark', archived: false, commands }],
      heroes: [{ id: 'hazel', content: JSON.stringify(hazel) }], active: 'test' })
    expect(replay(decodeLibrary(library)!.campaigns[0]!.commands)).toEqual(migrated)
  })
})

describe('Icemark special site chambers', () => {
  it('uses the mapped ruin tables and keeps the explored floor plan when inhabitants change', () => {
    const origin = 'hex-35-33'
    const site = 'hex-30-46'
    const commands: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'travel', target: site, navigator: 'hazel', route: icemarkRoute(origin, site), speed: 300, pace: 'normal' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' }]
    let state = replay(commands)
    const apply = (...events: Command[]) => {
      for (const command of events) {
        const next = advance(state, command)
        expect(next, JSON.stringify(command)).toBeDefined()
        state = next!
        commands.push(command)
      }
    }
    const roll = (face: number): Command => ({ type: 'roll', face })
    const confirm: Command = { type: 'confirm' }
    expect(state.current).toBe(site)
    expect(available(state)).toContain('enter')
    apply({ type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 })
    expect(dungeonRoll(state)).toMatchObject({ key: 'overview', count: 1, sides: 10 })
    apply(roll(8))
    expect(prompt(state)?.title[1]).toBe('Old manor')
    apply(roll(5))
    expect(prompt(state)?.title[1]).toBe('Hall of the collapsed roof')
    expect(dungeonRoll(state)).toMatchObject({ key: 'size', count: 6, sides: 6 })
    apply({ type: 'rollPool', faces: [1, 1, 2, 2, 2, 6] }, roll(3), roll(4), confirm)
    expect(dungeonPassages(state).map(passage => passage.kind)).toEqual(['open', 'open', 'stuck'])
    apply({ type: 'begin', id: 'explore', target: 'passage-0', companySize: 1 }, roll(10), roll(2), roll(3), roll(4), confirm)
    expect(available(state)).not.toContain('artifactBattle')
    expect(locationFor(state, site)?.dungeon?.special).toMatchObject({ final: 0, dice: 0, ruin: { overview: 8, inhabitants: 8 } })
    apply({ type: 'begin', id: 'leave', dungeonBacktrack: true }, { type: 'rollPool', faces: [2, 2] }, confirm,
      { type: 'begin', id: 'leave' }, confirm, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 },
      roll(1), { type: 'rollPool', faces: [10, 1] }, roll(1))
    expect(prompt(state)?.encounter?.roster).toEqual([{ name: ['Bandido', 'Bandit'], profile: 'bandit', count: 1 }])
    expect(locationFor(state, site)?.dungeon?.rooms[0]?.face).toBe(10)
    expect(replay(commands)).toEqual(state)
  })

  it('uses the mapped Palace tables and preserves its explored passages on return', () => {
    const origin = 'hex-35-33'
    const site = 'hex-33-35'
    const enter: Command = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 }
    const confirm: Command = { type: 'confirm' }
    const commands: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'travel', target: site, navigator: 'hazel', route: icemarkRoute(origin, site), speed: 40, pace: 'normal' },
      confirm, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, confirm]
    let state = replay(commands)
    const apply = (...events: Command[]) => {
      for (const command of events) {
        const next = advance(state, command)
        expect(next, JSON.stringify(command)).toBeDefined()
        state = next!
        commands.push(command)
      }
    }
    const roll = (face: number): Command => ({ type: 'roll', face })
    expect(available(state)).toContain('enter')
    apply(enter, roll(9))
    expect(state.pending?.survey).toMatchObject({ overview: 9, overviewTable: 'T32' })
    expect(prompt(state)?.title[1]).toBe('Ancient palace')
    apply(roll(9))
    expect(prompt(state)?.title[1]).toBe('Flooded storeroom')
    expect(dungeonRoll(state)).toEqual({ key: 'size', count: 5, sides: 6 })
    apply({ type: 'rollPool', faces: [1, 1, 2, 2, 5] }, roll(3), roll(4), confirm)
    expect(dungeonPassages(state).map(({ kind }) => kind)).toEqual(['open', 'open', 'open', 'unstable'])
    apply({ type: 'begin', id: 'explore', target: 'passage-0', companySize: 1 }, roll(10), roll(2), roll(3), roll(4), confirm)
    expect(available(state)).not.toContain('artifactBattle')
    expect(locationFor(state, site)?.dungeon?.special).toMatchObject({ final: 0, palace: { overview: 9, inhabitants: 9 } })
    apply({ type: 'begin', id: 'leave', dungeonBacktrack: true }, { type: 'rollPool', faces: [2, 2] }, confirm,
      { type: 'begin', id: 'leave' }, confirm, enter, roll(6), { type: 'rollPool', faces: [10, 1] }, roll(1))
    expect(prompt(state)?.encounter?.roster).toEqual([{ name: ['Bandido', 'Bandit'], profile: 'bandit', count: 1 }])
    expect(locationFor(state, site)?.dungeon?.rooms[0]?.face).toBe(10)
    expect(replay(commands)).toEqual(state)
  })

  it('keeps branching rooms, spends only remaining Size dice and reveals the chamber at exhaustion', () => {
    const site = 'hex-36-30'
    const origin = 'hex-35-33'
    const commands: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'travel', target: site, navigator: 'hazel', route: icemarkRoute(origin, site), speed: 100, pace: 'normal' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' }]
    let state = replay(commands)
    const apply = (...events: Command[]) => {
      for (const command of events) {
        const next = advance(state, command)
        expect(next, JSON.stringify(command)).toBeDefined()
        state = next!
        commands.push(command)
      }
    }
    const roll = (face: number): Command => ({ type: 'roll', face })
    const confirm: Command = { type: 'confirm' }
    apply({ type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 })
    expect(dungeonRoll(state)).toMatchObject({ sides: 10, count: 1, key: 'face' })
    apply(roll(5))
    expect(dungeonRoll(state)).toMatchObject({ sides: 6, count: 10, key: 'size' })
    apply({ type: 'rollPool', faces: [1, 1, 1, 1, 2, 2, 2, 2, 5, 6] }, roll(4), roll(3), confirm)
    expect(dungeonPassages(state).map(passage => passage.open)).toEqual([true, true])
    expect(available(state)).not.toContain('artifactBattle')
    apply({ type: 'begin', id: 'explore', target: 'passage-1', companySize: 1 }, roll(3))
    expect(dungeonRoll(state)).toMatchObject({ count: 2, key: 'size' })
    apply({ type: 'rollPool', faces: [1, 5] }, roll(4), roll(3), confirm)
    expect(state.room).toBe(0)
    expect(advance(state, { type: 'begin', id: 'explore', target: 'passage-1' })).toBeUndefined()
    apply({ type: 'openDungeonPassage', passage: 1, note: 'Desobstruímos os escombros.' })
    expect(dungeonPassages(state)[1]?.open).toBe(true)
    apply({ type: 'begin', id: 'leave', dungeonBacktrack: true })
    expect(dungeonRoll(state)).toMatchObject({ count: 2, sides: 10, key: 'danger' })
    apply({ type: 'rollPool', faces: [2, 2] }, confirm)
    expect(state.room).toBeUndefined()
    expect(dungeonPassages(state).map(passage => passage.room)).toEqual([undefined, 0])
    apply({ type: 'begin', id: 'explore', target: 'passage-0' }, roll(8), roll(1), confirm)
    expect(available(state)).toContain('artifactBattle')
    expect(locationFor(state, site)?.dungeon).toMatchObject({ special: { entrance: 5, dice: 0, final: 1 },
      rooms: [{ face: 3, path: { passage: 1, opened: [1] } }, { face: 8, path: { passage: 0 } }] })
    expect(replay(commands)).toEqual(state)
  })

  it('uses the five local d10 tables, preserves their limits and keeps the guardian fixed', () => {
    const examples = [
      ['hex-31-11', 'Vaelgor', [3, 6, 8, 9, 10], ['zombie', 'skeleton', 'ghoul', 'skeleton-giant', 'wight']],
      ['hex-11-22', 'Xerath', [1, 4, 6, 8, 10], ['cultist', 'acolyte', 'berserker', 'commander']],
      ['hex-36-30', 'Drogath Skullhammer', [10, 10, 1, 7, 9, 5], ['commander', 'orc', 'hobgoblin', 'acolyte']],
      ['hex-59-58', 'Vaelthir', [1, 5, 6, 8, 10], ['assassin', 'guard', 'mage-shock']],
      ['hex-01-63', 'Devourer of Thangrun', [10, 10, 2, 6, 9, 5], ['leech-giant', 'leech-giant', 'leech-giant', 'leech-giant']],
    ] as const
    for (const [site, guardian, rolls, profiles] of examples) {
      expect(chamberDefenders(site, rolls.slice(0, -1)).remaining).toBe(1)
      const chamber = chamberDefenders(site, rolls)
      expect(chamber.remaining).toBe(0)
      expect(chamber.roster.slice(0, -1).map(group => group.profile)).toEqual(profiles)
      expect(chamber.roster.at(-1)?.name[1]).toBe(guardian)
      expect(chamber.roster.reduce((count, group) => count + group.count, 0)).toBe(6)
    }
  })
})

describe('Icemark campaign reputation and border mission', () => {
  it('resolves the third-day interception once and forfeits an intercepted parcel', () => {
    const received = replay([
      { type: 'startIcemark', site: 'hex-35-33' }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'dispatch' }, { type: 'rollPool', faces: [1, 6] }, { type: 'confirm' },
    ])
    const state = { ...received, current: 'hex-36-35', minute: 2 * 1440 + 360, reputation: 5 }
    expect(available(state)).toEqual(['dispatchAmbush'])
    const pending = advance(state, { type: 'begin', id: 'dispatchAmbush' })!
    const watched = advance(advance(pending, { type: 'roll', face: 2 })!, { type: 'confirm' })!
    expect(activeMission(watched)).toMatchObject({ status: 'active', ambushChecked: true })
    expect(available(watched)).not.toContain('dispatchAmbush')
    const attack = advance(pending, { type: 'roll', face: 3 })!
    expect(prompt(attack)?.encounter?.roster).toEqual([{ profile: 'bandit', count: 1, name: ['Chefe dos bandidos', 'Bandit chief'] }])
    expect(advance(attack, { type: 'review', resolution: { outcome: 'success', note: '' } })).toBeUndefined()
    const handedOver = advance(attack, { type: 'review', resolution: { outcome: 'withdraw', note: '' } })!
    const result = advance(handedOver, { type: 'confirm' })!
    expect(result.reputation).toBe(1)
    expect(result.missions.at(-1)).toMatchObject({ status: 'failed', reputation: -4 })
  })

  it('earns reputation through contracts and completes the main missions and epic in order', () => {
    const commands: Command[] = [{ type: 'startIcemark', site: 'hex-35-33' }, { type: 'link', hero: 'hazel' }]
    let state = replay(commands)
    function apply(command: Command) {
      const next = advance(state, command)
      expect(next, JSON.stringify(command)).toBeDefined()
      state = next!
      commands.push(command)
    }
    const confirm = () => apply({ type: 'confirm' })
    function travel(target: string) {
      for (let shift = 0; state.current !== target && shift < 20; shift++) {
        apply({ type: 'begin', id: 'travel', target, route: geographicRoute(state, target), navigator: 'hazel', pace: 'fast', speed: 35 })
        confirm()
        apply({ type: 'begin', id: 'checkTravel' })
        apply({ type: 'rollPool', faces: [3, 2, 2] })
        confirm()
        if (state.travelShifts >= 2 && available(state).includes('rest')) {
          apply({ type: 'begin', id: 'rest' })
          confirm()
        }
      }
      expect(state.current).toBe(target)
    }
    for (let count = 0; state.reputation < 50 && count < 30; count++) {
      expect(available(state)).not.toContain('audience')
      apply({ type: 'begin', id: 'dispatch' })
      apply({ type: 'rollPool', faces: [1, 1] })
      confirm()
      const mission = activeMission(state)!
      expect(mission.kind).toBe('dispatch')
      if (mission.kind !== 'dispatch') throw new Error('Expected a delivery')
      expect(available(state)).not.toContain('success')
      travel(mission.destination)
      apply({ type: 'begin', id: 'success' })
      confirm()
    }
    expect(state.reputation).toBeGreaterThanOrEqual(50)
    expect(available(state)).toContain('audience')
    apply({ type: 'begin', id: 'audience' })
    confirm()
    const issuer = state.current!
    const reputation = state.reputation
    travel(borderPass)
    expect(available(state)).toEqual(['borderBattle', 'abandon'])
    apply({ type: 'begin', id: 'borderBattle' })
    expect(prompt(state)?.encounter?.count).toBe(6)

    const roster = borderPatrol.reduce((board, group) =>
      addProfileEnemies(board, group.profile, group.name[0], group.count),
    { ...newEncounter(1, 'Border patrol'), time: { round: 1, scene: 0, shift: 0 }, heroIds: [1] })
    expect(roster.enemies).toHaveLength(6)
    expect(advance(state, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })).toBeUndefined()
    apply({ type: 'tactical', board: roster })
    const afterEscape = replay([...commands, { type: 'review', resolution: { outcome: 'withdraw', ending: 'escape', note: '' } }, { type: 'confirm' }])
    expect(afterEscape.reputation).toBe(40)
    expect(afterEscape.missions.at(-1)?.status).toBe('failed')
    expect(borderCompleted(afterEscape)).toBe(false)
    apply({ type: 'tactical', board: { ...roster, enemies: roster.enemies.map(enemy => ({ ...enemy, hp: 0 })) } })
    apply({ type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })
    confirm()
    travel(issuer)
    apply({ type: 'begin', id: 'success' })
    const payment: Command = { type: 'rollPool', faces: [1, 1, 1, 1, 1, 1] }
    expect(decodeCommand(payment)).toEqual(payment)
    apply(payment)
    confirm()
    expect(borderCompleted(state)).toBe(true)
    expect(state.reputation).toBe(reputation + 6)
    expect(state.journal.at(-1)?.detail?.[0]).toContain('36 pratas')
    expect(available(state)).toContain('dispatch')
    expect(available(state)).toContain('audience')
    travel(dwarvenCapital)
    expect(available(state)).not.toContain('epicAudience')

    function fight(id: 'borderBattle' | 'artifactBattle', sourceWorld?: true) {
      apply({ type: 'begin', id, sourceWorld })
      if (sourceWorld && id === 'artifactBattle') apply({ type: 'rollPool', faces: [1, 4, 6, 8, 10] })
      const context = prompt(state)?.encounter
      expect(context?.roster).toBeDefined()
      const current = context!.roster!.reduce((board, group) =>
        addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1, 'Guardians'), time: { round: 1, scene: 0, shift: 0 }, heroIds: [1] })
      expect(current.enemies).toHaveLength(context!.count)
      apply({ type: 'tactical', board: current })
      const escape = { type: 'review', resolution: { outcome: 'withdraw', ending: 'escape', note: '' } } as const
      const aborted = replay([...commands, escape, { type: 'confirm' }])
      if (id === 'borderBattle') {
        expect(aborted.reputation).toBe(40)
        expect(mainStage(aborted)).toBe(0)
      } else {
        expect(aborted.inside).toBe(false)
        expect(aborted.artifactBattles?.[state.current!]?.tactical).toEqual(current)
        if (sourceWorld) expect(aborted.journal.at(-1)?.chamberRolls).toEqual([1, 4, 6, 8, 10])
        expect(aborted.artifacts ?? []).not.toContain(state.current)
      }
      apply({ type: 'tactical', board: { ...current, enemies: current.enemies.map(enemy => ({ ...enemy, hp: 0 })) } })
      apply({ type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })
      confirm()
    }

    apply({ type: 'begin', id: 'audience' })
    confirm()
    expect(activeMission(state)?.kind).toBe('reprisal')
    travel(warTargets.reprisal.iceguard[0]!)
    fight('borderBattle')
    expect(activeMission(state)).toMatchObject({ marks: { iceguard: 5, fey: 0 }, objectiveDone: false })
    travel(warTargets.reprisal.fey[0]!)
    fight('borderBattle')
    travel(dwarvenCapital)
    expect(available(state)).not.toContain('epicAudience')
    apply({ type: 'begin', id: 'success' })
    apply({ type: 'rollPool', faces: Array(10).fill(1) })
    confirm()
    expect(mainStage(state)).toBe(2)
    expect(available(state)).toContain('epicAudience')
    expect(state.journal.at(-1)?.detail?.[0]).toContain('50 pratas')

    apply({ type: 'begin', id: 'audience' })
    confirm()
    expect(activeMission(state)?.kind).toBe('strongholds')
    travel(warTargets.strongholds.fey[0]!)
    fight('borderBattle')
    const watch = activeMission(state)
    const lostLeaving = replay([...commands, {
      type: 'begin', id: 'travel', target: dwarvenCapital, route: geographicRoute(state, dwarvenCapital),
      navigator: 'hazel', pace: 'fast', speed: 35,
    }, { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2, 6] },
    { type: 'confirm' }, { type: 'begin', id: 'event' }, { type: 'review', resolution: { outcome: 'failure', note: '' } },
    { type: 'confirm' }])
    expect(lostLeaving.current).toBe(state.current)
    expect(activeMission(lostLeaving)).toEqual(watch)
    apply({ type: 'begin', id: 'free' })
    apply({ type: 'review', resolution: { scenes: 144, note: 'Still in the fortress' } })
    confirm()
    expect(available(state)).toEqual(['borderBattle', 'abandon'])
    fight('borderBattle')
    expect(activeMission(state)).toMatchObject({ marks: { iceguard: 0, fey: 1 }, emblems: 6 })
    travel(warTargets.strongholds.iceguard[0]!)
    fight('borderBattle')
    travel(dwarvenCapital)
    apply({ type: 'begin', id: 'success' })
    apply({ type: 'rollPool', faces: Array(12).fill(1) })
    confirm()
    expect(mainStage(state)).toBe(3)
    expect(available(state)).not.toContain('audience')

    function artifact(id: string, sourceWorld?: true) {
      travel(id)
      apply({ type: 'begin', id: 'enter' })
      apply({ type: 'roll', face: 1 })
      confirm()
      for (let room = 0; room < 3; room++) {
        apply({ type: 'begin', id: 'explore' })
        apply({ type: 'roll', face: 1 })
        apply({ type: 'review', resolution: { outcome: 'success', note: '' } })
        confirm()
      }
      fight('artifactBattle', sourceWorld)
      apply({ type: 'begin', id: 'leave' })
      confirm()
    }

    const [early, ...remaining] = icemarkSites
    artifact(early!)
    travel(dwarvenCapital)
    const meetings = state.patrons?.['glormane-the-dwarf']?.meetings ?? 0
    apply({ type: 'begin', id: 'epicAudience' })
    expect(state.patrons?.['glormane-the-dwarf']?.meetings ?? 0).toBe(meetings)
    confirm()
    expect(activeMission(state)).toMatchObject({ kind: 'epic', objectiveDone: false, patron: 'glormane-the-dwarf' })
    expect(state.patrons?.['glormane-the-dwarf']).toMatchObject({ site: dwarvenCapital, meetings: meetings + 1 })
    expect(state.artifacts).toEqual([early])
    for (const id of remaining) artifact(id, true)
    expect(activeMission(state)).toMatchObject({ kind: 'epic', objectiveDone: true })
    travel(dwarvenCapital)
    apply({ type: 'begin', id: 'success' })
    const percentile: Command = { type: 'rollPool', faces: [10, 4] }
    expect(decodeCommand(percentile)).toEqual(percentile)
    apply(percentile)
    confirm()
    expect(epicCompleted(state)).toBe(true)
    expect(state.journal.at(-1)).toMatchObject({ percentile: 4, patron: 'glormane-the-dwarf' })
    expect(state.patrons?.['glormane-the-dwarf']).toMatchObject({ meetings: meetings + 2,
      missions: expect.arrayContaining([state.missions.at(-1)!.id]),
    })
    expect(state.missions.at(-1)).toMatchObject({ paidSilver: 50 })
    expect(available(state)).toContain('dispatch')
    expect(available(state)).not.toContain('epicAudience')
    expect(replay(commands)).toEqual(state)
  })
})

describe('printed Icemark coordinates', () => {
  it('resolves printed edge and interior controls on the original page', () => {
    expect(icemarkControl.size).toBe(12)
    for (const [label, place] of icemarkControl) {
      const printed = readIcemarkHex(label)!
      const point = icemarkCenter(printed)
      const printedCenter = { x: place.centerPt[0]!, y: place.centerPt[1]! }
      expect(Math.hypot(point.x - printedCenter.x, point.y - printedCenter.y)).toBeLessThan(.6)
      expect(icemarkHexAt(printedCenter)).toEqual(printed)
      expect(icemarkHexAt(point)).toEqual(printed)
    }
    expect(readIcemarkHex('02.81')).toEqual({ column: 2, row: 81 })
    expect(readIcemarkHex(' 64 : 01 ')).toEqual({ column: 64, row: 1 })
    expect(readIcemarkHex('63:81')).toBeUndefined()
    expect(readIcemarkHex('00:01')).toBeUndefined()
    expect(readIcemarkHex('65:01')).toBeUndefined()
    expect(icemarkHexAt({ x: 0, y: 0 })).toBeUndefined()
    expect(icemarkInReview.get('64:24')?.name).toBe('Ushorthium')
    expect(icemarkControl.has('64:24')).toBe(false)
  })

  it('round-trips the 5,152 nominal cells and keeps neighbor distances symmetric at the boundary', () => {
    let count = 0
    let edges = 0
    for (let column = 1; column <= 64; column++) {
      for (let row = 1; row <= (column % 2 ? 80 : 81); row++) {
        const cell = { column, row }
        const label = icemarkHexLabel(cell)
        expect(icemarkHexAt(icemarkCenter(cell))).toEqual(cell)
        for (const neighbor of icemarkNeighbors(cell)) {
          expect(icemarkDistance(cell, neighbor)).toBe(1)
          expect(icemarkNeighbors(neighbor).map(icemarkHexLabel)).toContain(label)
          edges++
        }
        count++
      }
    }
    expect(count).toBe(5152)
    expect(edges / 2).toBe(15168)
    expect(icemarkHexKilometers).toBe(3)
  })

  it('draws every border exactly once and keeps the six edges of all 5,152 cells aligned with selection', () => {
    const edge = (a: string, b: string) => [a, b].sort().join(':')
    const rendered = [...icemarkGridPath.matchAll(/M([\d.,-]+)L([\d.,-]+)/g)].map(([, a, b]) => edge(a!, b!))
    expect(rendered).toHaveLength(15_744)
    const edges = new Set(rendered)
    expect(edges.size).toBe(rendered.length)
    expect(icemarkHexes).toHaveLength(5_152)
    for (const hex of icemarkHexes) {
      const points = icemarkPolygon(hex).split(' ')
      const { x, y } = icemarkCenter(hex)
      for (const [index, point] of points.entries()) {
        const next = points[(index + 1) % points.length]!
        if (!edges.has(edge(point, next))) throw Error(`Missing border for ${icemarkHexLabel(hex)}`)
        const [px, py] = point.split(',').map(Number)
        const [qx, qy] = next.split(',').map(Number)
        const midpoint = { x: (px! + qx!) / 2, y: (py! + qy!) / 2 }
        for (const sample of [{ x: (x + 4 * px!) / 5, y: (y + 4 * py!) / 5 },
          { x: midpoint.x * .995 + x * .005, y: midpoint.y * .995 + y * .005 }]) {
          const hit = icemarkHexAt(sample)
          if (sample.y < icemarkPrintedRows.top || sample.y > icemarkPrintedRows.bottom) {
            if (hit) throw Error(`The clipped margin selected ${icemarkHexLabel(hit)}`)
          } else if (hit?.column !== hex.column || hit?.row !== hex.row) throw Error(`Wrong hit area for ${icemarkHexLabel(hex)}`)
        }
      }
    }
  })

  it('uses the six printed directions and shares two vertices with each neighbor', () => {
    for (const hex of [{ column: 35, row: 33 }, { column: 36, row: 30 }, { column: 64, row: 81 }]) {
      const byDirection = Array.from({ length: 6 }, (_, index) => icemarkHexOnRay(hex, index + 1, 1)).filter(Boolean)
      expect(byDirection).toHaveLength(icemarkNeighbors(hex).length)
      expect(byDirection).toEqual(expect.arrayContaining(icemarkNeighbors(hex)))
      const vertices = new Set(icemarkPolygon(hex).split(' '))
      for (const neighbor of icemarkNeighbors(hex)) {
        expect(icemarkPolygon(neighbor).split(' ').filter(point => vertices.has(point))).toHaveLength(2)
      }
    }
  })
})
