import { leagueReferenceParty } from './fixtures/league-reference-party'
import { takeLeagueInk } from '../apps/web/src/ruinous-league/combat-ink'
import { leagueTravel } from '../apps/web/src/ruinous-league/league-travel'
import { describe, expect, it } from 'vitest'
import { initialGmTable } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { usePartyAntitoxin } from '../apps/web/src/ruinous-league/antitoxin'
import { drinkLeagueRecovery, usePartyRecovery } from '../apps/web/src/ruinous-league/recovery-potions'
import { advanceLeagueBattle, beginLeagueBattle, leagueBattleHeroes, leagueBattleMoves, leagueWithdrawal } from '../apps/web/src/ruinous-league/combat-round'
import type { LeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { finishLeagueSicknessRound, recordLeagueBurn, recordLeagueRoundCondition, recordLeagueSpiderVenom, startLeagueBurnTurn } from '../apps/web/src/ruinous-league/combat-conditions'
import { gmAddTimedCondition, gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { arriveFromExpedition, leaveEncounter } from '../apps/web/src/ruinous-league/expedition-xp'
import { leagueDice } from '../apps/web/src/ruinous-league/league-dice'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { rollLeagueReinforcement } from '../apps/web/src/ruinous-league/enemy-reinforcements'
import { advancedPlayClass } from './fixtures/class-play'
import { advanceExploration, enterExploration, readDungeonLayouts, readExploration, returnFromDungeonDefeat, saveExplorationBattle, settleExplorationBattle } from '../apps/web/src/ruinous-league/exploration'
import { advanceExplorationClock, encounterDangerDice, returnFromCollapse } from '../apps/web/src/ruinous-league/exploration-clock'
import { advanceTownTime } from '../apps/web/src/ruinous-league/town-time'
import { savedAcidTrapExploration, savedArrivalTrapExploration, savedContainerExploration, savedDailyExploration, savedExploration, savedFinaleExploration, savedFloorTrapExploration, savedFogExploration, savedFrontierExploration, savedGasTrapExploration, savedMerchantExploration, savedPatrolExploration, savedPitfallExploration, savedProceduralEncounterExploration, savedProceduralEventExploration, savedProceduralFinaleExploration, savedProceduralTrapExploration, savedSearchExploration, savedTrappedContainerExploration } from './fixtures/league-exploration'
import { rollLeagueRoomEncounter } from '../apps/web/src/ruinous-league/exploration-room-encounters'
import { savedMimicBattle, savedProceduralContainerExploration, savedProceduralWaresExploration } from './fixtures/league-exploration'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { leagueDoorCanReach } from '../apps/web/src/ruinous-league/doors'

function fixture(profileId = 'archer', seed = 15500) {
  const encounter = initialGmTable().sessions[0].encounters[0]
  const foe: GmEnemy = { id: 8, name: profileId, profileId, hp: 18, maxHp: 18, armor: 1, morale: null, attacks: '', conditions: [] }
  const actor: GmToken = { id: 1, heroId: 1, x: 1, y: 1, name: 'Iara', kind: 'hero', color: 'ink', symbol: 'initials' }
  const marker: GmToken = { id: 2, enemyId: foe.id, x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull', name: foe.name }
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Iara',
    purchases: [{ id: 'longsword', quantity: 1 }],
    weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const, hand: 'left' as const }] }
  Object.assign(encounter, { columns: 12, rows: 4, enemies: [foe], heroIds: [1], tokens: [actor, marker] })
  return beginLeagueBattle(encounter, [{ id: 1, choices }], seed)!
}

const sword = { weapon: 'longsword-1', skill: 'melee', target: 8, source: 'slash' } as const
const attack = { kind: 'weapon', hero: 1, request: sword } as const

function defenseKey(state: LeagueBattle) {
  if (state.pending?.kind !== 'defense' || !state.pending.exchange.queue.length) throw new Error('Expected a pending defense')
  return state.pending.exchange.queue[0].key
}

const exit: GmToken = { id: 3, name: 'Exit', kind: 'object', symbol: 'flag', color: 'ink', mapRole: 'start', x: 1, y: 1 }

describe('rodadas de combate da Liga Ruinosa', () => {
  it.each([false, true])('allows only the other equipped weapon after a miss, held Action %s', (held) => {
    const state = fixture('bat-giant', 1)
    if (held) state.encounter.tokens[1].x = 5
    state.heroes[0].choices.purchases.push({ id: 'dagger', quantity: 1 })
    state.heroes[0].choices.weapons.push({ item: 'dagger', copy: 1, grip: '1h', hand: 'right' })
    const start = held ? advanceLeagueBattle(advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'action' })!,
      { kind: 'end-turn' })! : state
    const ready = advanceLeagueBattle(start, attack)!
    const rolled = advanceLeagueBattle(ready, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    expect(accepted.pending).toMatchObject({ kind: 'weapon', attack: { outcome: 'fail' } })
    const first = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(first.secondWeapons).toEqual({ 1: 'dagger-1' })
    expect(advanceLeagueBattle(first, attack)).toBeUndefined()
    const dagger = { ...attack, request: { ...sword, weapon: 'dagger-1', skill: 'finesse' as const } }
    const prepared = advanceLeagueBattle(first, dagger)!
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(prepared)), prepared.heroes, () => prepared.heroes[0])!
    expect(saved).toBeDefined()
    const cancelled = advanceLeagueBattle(saved, { kind: 'weapon-cancel' })!
    expect(cancelled.secondWeapons).toEqual(first.secondWeapons)
    const secondRoll = advanceLeagueBattle(saved, { kind: 'weapon-roll', choice: 'roll' })!
    const second = advanceLeagueBattle(advanceLeagueBattle(secondRoll, { kind: 'weapon-accept' })!, { kind: 'weapon-apply' })!
    expect(second.secondWeapons).toBeUndefined()
    expect(advanceLeagueBattle(second, dagger)).toBeUndefined()
    if (held) {
      expect(advanceLeagueBattle(cancelled, { kind: 'decline-reaction', hero: 1 })?.secondWeapons).toBeUndefined()
      expect(second.pending).toMatchObject({ kind: 'defense', exchange: { reaction: undefined } })
    } else {
      expect(first.encounter.acted?.heroIds).toEqual([1])
      expect(second.encounter.acted?.heroIds).toEqual([1])
      expect(advanceLeagueBattle(first, { kind: 'end-turn' })!.secondWeapons).toBeUndefined()
      expect(advanceLeagueBattle(first, { kind: 'hand-change', hero: 1, hand: 'right', item: '', cost: 'move' })!.secondWeapons).toBeUndefined()
    }
  })

  it('lets a Rogue move and change targets between weapons without repeating Sneak Attack', () => {
    const { encounter } = fixture()
    encounter.enemies[0].conditions = ['vulnerable']
    encounter.enemies.push({ ...encounter.enemies[0], id: 9 })
    encounter.tokens.push({ ...encounter.tokens[1], id: 3, enemyId: 9, x: 2, y: 3 })
    const hero = { id: 1, choices: { ...advancedPlayClass('rogue', 1), purchases: [{ id: 'dagger', quantity: 2 }],
      weapons: [1, 2].map((copy) => ({ item: 'dagger', copy, grip: '1h' as const })) } }
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    const strike = (battle: LeagueBattle, copy: number, target: number) => {
      const prepared = advanceLeagueBattle({ ...battle, random: 15500 }, { kind: 'weapon', hero: 1,
        request: { weapon: `dagger-${copy}`, skill: 'finesse', source: 'pierce', target } })!
      const check = advanceLeagueBattle(prepared, { kind: 'weapon-roll', choice: 'roll' })!
      const accepted = advanceLeagueBattle(check, { kind: 'weapon-accept', benefit: 'luck' })!
      return advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    }
    const first = strike(state, 1, 8)
    expect(first.lastAttack?.sneak).toBe(1)
    const moved = advanceLeagueBattle(first, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 3 } })!
    const walker = moved.encounter.tokens.find(token => token.heroId === 1)!
    expect(leagueTravel(walker)?.at(-1)).toEqual({ x: 1, y: 3 })
    expect(leagueTravel(structuredClone(walker))).toBeUndefined()
    expect(moved.secondWeapons).toEqual({ 1: 'dagger-2' })
    const second = strike(moved, 2, 9)
    expect(second.lastAttack?.sneak).toBeUndefined()
    expect(second.encounter.enemies[1].hp).toBeLessThan(18)
    expect(second.secondWeapons).toBeUndefined()
  })

  it('lets a hero free a hand in combat in exchange for an Action or an unused Move', () => {
    const state = fixture()
    const change = { kind: 'hand-change', hero: 1, hand: 'left', item: '' } as const
    const moved = advanceLeagueBattle(state, { ...change, cost: 'move' })!
    expect(moved.heroes[0].choices.weapons).toEqual([])
    expect(moved.skippedMoves).toEqual([1])
    expect(moved.encounter.acted?.heroIds).toEqual([])
    expect(advanceLeagueBattle(moved, { ...change, item: 'weapon:longsword|1|1h', cost: 'move' })).toBeUndefined()
    const acted = advanceLeagueBattle(state, { ...change, cost: 'action' })!
    expect(acted.heroes[0].choices.weapons).toEqual([])
    expect(acted.encounter.acted?.heroIds).toEqual([1])
    expect(acted.skippedMoves).toEqual([])
  })

  it('clears combat countdown conditions at victory without changing an independently recorded condition', () => {
    const active = fixture('floating-eye', 55)
    const member = active.heroes[0]
    member.choices.tracking = { ...member.choices.tracking, conditions: [
      { id: 'confused', note: '' }, { id: 'berserk', note: '' },
    ] }
    active.effects = { 1: [
      { id: 1, condition: 'confused', name: '', timing: 'round', die: 4, endsCondition: true },
      { id: 2, condition: 'berserk', name: '', timing: 'round', die: 4, endsCondition: false },
    ] }
    active.encounter.enemies[0].hp = 0
    const ended = advanceLeagueBattle(active, { kind: 'end-turn' })!
    expect(ended.phase).toBe('victory')
    expect(ended.effects[1]).toEqual([])
    expect(leagueBattleHeroes(ended)[0].conditions).toEqual(['berserk'])
  })

  it('uses the Antenna on the exposed armor, permits a held reaction and falls back to Bite when no metal is exposed', () => {
    const { encounter, heroes } = fixture('rust-monster')
    const original = heroes[0].choices
    const choices = { ...original, armor: 'medium-armor',
      purchases: [...original.purchases ?? [], { id: 'medium-armor', quantity: 1 }] }
    const battle = beginLeagueBattle(encounter, [{ id: 1, choices }], 1)!
    const hold = advanceLeagueBattle(battle, { kind: 'hold', hero: 1, choice: 'action' })!
    const interruption = advanceLeagueBattle(hold, { kind: 'end-turn' })!
    expect(interruption.pending).toMatchObject({ kind: 'defense', exchange: { reaction: 1, held: 'action',
      rustContact: { item: 'medium-armor', copy: 1 } } })
    const contact = advanceLeagueBattle(interruption, { kind: 'decline-reaction', hero: 1 })!
    const key = defenseKey(contact)
    expect(contact.pending).toMatchObject({ kind: 'defense', exchange: { queue: [{ action: 'creature-0', outcome: 'fail' }] } })
    expect(advanceLeagueBattle(contact, { kind: 'save-roll', key, choice: 'roll' })).toBeUndefined()
    const resolved = advanceLeagueBattle(contact, { kind: 'save-apply', key })!
    expect(resolved.lastDefense).toMatchObject({ receipt: { confirmedDamage: 0 },
      corrosion: [{ item: 'medium-armor', face: 1, broken: true }] })
    expect(resolved.heroes[0].choices.armor).toBe('')
    expect(resolved.heroes[0].choices.weapons).toEqual(choices.weapons)
    const unarmed = beginLeagueBattle(encounter, [{ id: 1, choices: { ...original, purchases: [], weapons: [] } }], 1)!
    const bite = advanceLeagueBattle(unarmed, { kind: 'end-turn' })!
    expect(bite.pending).toMatchObject({ kind: 'defense', exchange: { queue: [{ action: 'creature-1' }] } })
  })

  it('charges only the defender for Study and preserves a pending Favored Save', () => {
    const { encounter, heroes } = fixture('grey-ooze')
    const choices = { ...heroes[0].choices, tracking: { ...heroes[0].choices.tracking, luck: 0, counters: { study: 1 } } }
    const battle = beginLeagueBattle(encounter, [{ id: 1, choices, studied: [{ count: 1, expiresAt: 4 }] }], 141)!
    const attack = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    const key = defenseKey(attack)
    const result = advanceLeagueBattle(attack, { kind: 'save-roll', key, choice: 'study' })!
    expect(result.heroes[0]).toMatchObject({ studied: [], choices: { tracking: { luck: 0, counters: { study: 0 } } } })
    expect(result.pending).toMatchObject({ exchange: { roll: { groups: [{ edge: { kind: 'favor' } }] } } })
    expect(advanceLeagueBattle(JSON.parse(JSON.stringify(result)), { kind: 'save-roll', key, choice: 'study' })).toBeUndefined()
    expect(attack.heroes[0].studied).toHaveLength(1)
  })

  it('applies Corroding after a Grey Ooze hits worn metal armor and leaves stowed copies intact', () => {
    const { encounter, heroes } = fixture('grey-ooze')
    const choices = { ...heroes[0].choices, armor: 'medium-armor',
      purchases: [...heroes[0].choices.purchases ?? [], { id: 'medium-armor', quantity: 2 }], stored: { 'medium-armor': 1 } }
    const battle = beginLeagueBattle(encounter, [{ id: 1, choices }], 141)!
    const attack = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    const key = defenseKey(attack)
    const result = advanceLeagueBattle(attack, { kind: 'save-roll', key, choice: 'roll' })!
    const accepted = advanceLeagueBattle(result, { kind: 'save-accept', key })!
    const applied = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(applied.lastDefense?.receipt).toMatchObject({ confirmedOutcome: 'fail', rawDamage: expect.any(Number) })
    expect(takeLeagueInk(structuredClone(applied.lastDefense))).toEqual([])
    expect(takeLeagueInk(applied.lastDefense)).toMatchObject([{ attacker: expect.any(Number), targets: [expect.any(Number)] }])
    expect(takeLeagueInk(applied.lastDefense)).toEqual([])
    expect(applied.lastDefense?.corrosion).toEqual([{ item: 'medium-armor', face: 1, broken: true }])
    expect(applied.heroes[0].choices.armor).toBe('')
    expect(applied.heroes[0].choices.stored['medium-armor']).toBe(1)
    expect(leagueBattleHeroes(applied)[0].armor).toBeLessThan(leagueBattleHeroes(battle)[0].armor ?? 0)
    expect(advanceLeagueBattle(applied, { kind: 'save-apply', key })).toBeUndefined()
  })

  it('corrodes a successful shield Guard without contacting the armor behind a fully blocked strike', () => {
    const { encounter, heroes } = fixture('grey-ooze')
    const original = heroes[0].choices
    const choices = { ...original, armor: 'medium-armor',
      purchases: [...original.purchases ?? [], { id: 'medium-armor', quantity: 1 }, { id: 'shield', quantity: 1 }],
      weapons: [...original.weapons, { item: 'shield', copy: 1, grip: '1h' as const, hand: 'right' as const }] }
    const battle = beginLeagueBattle(encounter, [{ id: 1, choices }], 11321)!
    const attack = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    const key = defenseKey(attack)
    const rolled = advanceLeagueBattle(attack, { kind: 'save-roll', key, choice: 'roll', weapon: 'shield-1' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    const blocked = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(blocked.lastDefense?.receipt).toMatchObject({ defense: 'guard', confirmedDamage: 0 })
    expect(blocked.lastDefense?.corrosion).toEqual([{ item: 'shield', face: 1, broken: true }])
    expect(blocked.heroes[0].choices.armor).toBe('medium-armor')
    expect(blocked.heroes[0].choices.weapons.map(({ item }) => item)).toEqual(['longsword'])
  })

  it('lets bitten smaller Heroes escape a live Mimic and releases them if it falls', () => {
    const bite = (size: 'small' | 'medium') => {
      const enemy = advanceLeagueBattle(savedMimicBattle(size).battle!, { kind: 'end-turn' })!
      const key = defenseKey(enemy)
      const rolled = advanceLeagueBattle(enemy, { kind: 'save-roll', key, choice: 'roll' })!
      const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
      return advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    }
    const restrained = bite('small')
    expect(leagueBattleHeroes(restrained)[0].conditions).toContain('restrained')
    expect(restrained.effects[1]).toContainEqual(expect.objectContaining({ restraintSource: { enemy: 8, reach: 5 } }))
    expect(leagueBattleMoves(restrained, 1, 'walk')).toEqual([])
    expect(leagueBattleHeroes(bite('medium'))[0].conditions).not.toContain('restrained')
    const rolling = advanceLeagueBattle(restrained, { kind: 'escape-roll', hero: 1, save: 'fortitude', choice: 'roll' })!
    expect(rolling.pending).toMatchObject({ kind: 'escape', check: { groups: [{ dice: [[20]], edge: { kind: 'hinder', faces: [2] } }] } })
    expect(advanceLeagueBattle(rolling, { kind: 'end-turn' })).toBeUndefined()
    const escaped = advanceLeagueBattle(rolling, { kind: 'escape-accept', hero: 1, takeLuck: true })!
    expect(escaped.lastEscape).toEqual({ hero: 1, passed: true })
    expect(escaped.encounter.acted?.heroIds).toEqual([1])
    expect(leagueBattleHeroes(escaped)[0].conditions).not.toContain('restrained')
    expect(leagueBattleHeroes(escaped)[0].combat?.luck).toBe(4)
    const token = escaped.encounter.tokens.find(({ heroId }) => heroId === 1)!
    const speed = gmParticipantMovement(token, leagueBattleHeroes(escaped)[0])
    expect(speed.remaining).toBe((speed.effective ?? 0) / 2)
    expect(leagueBattleMoves(escaped, 1, 'walk').length).toBeGreaterThan(0)
    expect(advanceLeagueBattle(escaped, { kind: 'escape-accept', hero: 1, takeLuck: true })).toBeUndefined()
    const dead = { ...restrained, encounter: { ...restrained.encounter,
      enemies: restrained.encounter.enemies.map((enemy) => ({ ...enemy, hp: 0 })) } }
    const ended = advanceLeagueBattle(dead, { kind: 'end-turn' })!
    expect(ended.phase).toBe('victory')
    expect(leagueBattleHeroes(ended)[0].conditions).not.toContain('restrained')
    const collapsed = advanceExplorationClock({ ...savedMimicBattle(), battle: restrained, heroes: restrained.heroes,
      exploration: { ...savedExploration().exploration!, progress: 35 } }, 1)
    expect(collapsed.battle).toBeUndefined()
    expect(collapsed.heroes[0].choices.tracking?.conditions?.map(({ id }) => id)).not.toContain('restrained')
  })

  it('saves an ongoing attempt to escape a Giant Spider web and tears it away on a pass', () => {
    const battle = fixture('spider-giant', 113)
    const attacking = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    const key = defenseKey(attacking)
    const rolled = advanceLeagueBattle(attacking, { kind: 'save-roll', key, choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    const trapped = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(leagueBattleMoves(trapped, 1, 'walk')).toEqual([])
    const pending = advanceLeagueBattle({ ...trapped, random: 15500 }, { kind: 'escape-roll', hero: 1, save: 'fortitude', choice: 'roll' })!
    const decoded = readLeagueBattle(JSON.parse(JSON.stringify(pending)), pending.heroes, (hero) => hero as LeagueBattle['heroes'][number])!
    const escaped = advanceLeagueBattle(decoded, { kind: 'escape-accept', hero: 1 })!
    expect(escaped.lastEscape).toEqual({ hero: 1, passed: true })
    expect(escaped.encounter.acted?.heroIds).toEqual([1])
    expect(escaped.encounter.tokens.some(({ spiderWeb }) => spiderWeb)).toBe(false)
    expect(leagueBattleHeroes(escaped)[0].conditions).not.toContain('restrained')
  })

  it('steps spider venom to expiry without periodic damage and preserves independent paralysis', () => {
    const [hero] = leagueBattleHeroes(fixture())
    for (const independent of [false, true]) {
      const base = { ...hero, conditions: independent ? ['paralyzed' as const] : [] }
      const sickened = gmAddTimedCondition(base, 'sickened', 8, 'round')
      let actor = recordLeagueSpiderVenom({ ...sickened, conditions: [...base.conditions, 'sickened'] }, [], true)
      expect(actor.conditions).toContain('paralyzed')
      for (const die of [6, 4, undefined]) {
        const tick = finishLeagueSicknessRound(actor, leagueDice(1))
        expect(tick.damage).toBe(0)
        expect(tick.actor.effects?.[0]?.die).toBe(die)
        actor = tick.actor
      }
      expect(actor.conditions).toEqual(independent ? ['paralyzed'] : [])
      expect(actor.hp).toBe(hero.hp)
    }
    const sickened = gmAddTimedCondition(hero, 'sickened', 8, 'round')
    const poisoned = recordLeagueSpiderVenom({ ...sickened, conditions: ['sickened'] }, [], true)
    const overlapping = recordLeagueRoundCondition(poisoned, 'paralyzed', 'zap')
    const afterVenom = gmFinishEffect(overlapping, overlapping.effects![0], undefined, true)
    expect(afterVenom.conditions).toEqual(['paralyzed'])
    expect(gmFinishEffect(afterVenom, afterVenom.effects![0], undefined, true).conditions).toEqual([])
  })

  it('resolves a quiet first visit into one respite or a distracted encounter', () => {
    const crossing = { kind: 'travel-room', hero: 1, door: 2 } as const
    const respite = advanceExploration(savedProceduralEventExploration(5376), crossing)!
    expect(respite.exploration).toMatchObject({ respiteRooms: [2], lastEncounterRoll: { faces: [5], result: 'quiet' } })
    expect(respite.battle).toBeUndefined()
    const encounter = advanceExploration(savedProceduralEventExploration(5651), crossing)!
    expect(encounter.exploration?.lastEncounterRoll).toEqual({ room: 2, faces: [4], result: 'encounter', distracted: true })
    expect(encounter.battle?.surprisedEnemies).toBe(true)
    expect(readExploration(JSON.parse(JSON.stringify(encounter.exploration)), encounter.heroes)).toBeDefined()
    expect(advanceLeagueBattle(encounter.battle!, { kind: 'end-turn' })).toMatchObject({
      phase: 'heroes', encounter: { time: { round: 2 } }, surprisedEnemies: undefined,
    })
  })

  it('rolls wares once for a sale or abandoned goods and preserves the result across revisits', () => {
    const crossing = { kind: 'travel-room', hero: 1, door: 2 } as const
    const humble = advanceExploration(savedProceduralWaresExploration(5377), crossing)!
    expect(humble.exploration?.merchants?.[0].stock).toEqual([{ id: 'rations', quantity: 1 }])
    const stocked = advanceExploration(savedProceduralWaresExploration(5440), crossing)!
    expect(stocked.exploration?.merchants?.[0].stock.map(({ id }) => id)).toEqual(['rations', 'potion-healing-i'])
    expect(stocked.battle).toBeUndefined()
    const loot = advanceExploration(savedProceduralWaresExploration(5441), crossing)!
    const snapshot = readExploration(JSON.parse(JSON.stringify(loot.exploration)), loot.heroes)!
    const [ground] = snapshot.containers!
    expect(ground).toMatchObject({ room: 2, opened: true, items: stocked.exploration?.merchants?.[0].stock })
    expect(snapshot.merchants).toBeUndefined()
    const exit = snapshot.passages[0][1].door
    const retreated = advanceExploration({ ...loot, exploration: snapshot }, { ...crossing, door: exit })!
    const returned = advanceExploration(retreated, crossing)!
    expect(returned.exploration?.containers).toEqual([ground])
    expect(returned.exploration?.generatedWares).toEqual(snapshot.generatedWares)
  })

  it('rolls a container lock and its contents independently and resolves an ambush on opening', () => {
    const crossing = { kind: 'travel-room', hero: 1, door: 2 } as const
    const locked = advanceExploration(savedProceduralContainerExploration(7590), crossing)!
    expect(locked.exploration?.containers?.[0]).toMatchObject({ locked: true, coins: 3 * coin.silver })
    const trapped = advanceExploration(savedProceduralContainerExploration(5407), crossing)!
    expect(trapped.exploration?.containers?.[0]).toMatchObject({ trap: { save: 'fortitude', gas: true } })
    expect(trapped.exploration?.trap).toBeUndefined()
    const reached = advanceExploration(savedProceduralContainerExploration(5597), crossing)!
    expect(reached.battle).toBeUndefined()
    const [container] = reached.exploration!.containers!
    const room = reached.exploration!.rooms.find(({ id }) => id === container.room)!
    const marker = room.tokens.find(({ id }) => id === container.token)!
    const open = { kind: 'container-open', hero: 1, token: marker.id } as const
    expect(advanceExploration(reached, open)).toBeUndefined()
    const near = advanceExploration(reached, { kind: 'explore-move', hero: 1, point: { x: marker.x - 1, y: marker.y } })!
    const revealed = advanceExploration(near, open)!
    expect(revealed.battle?.encounter.enemies).toEqual([expect.objectContaining({ profileId: 'mimic' })])
    expect(revealed.battle?.encounter.tokens).toContainEqual(expect.objectContaining({ door: 'open', mapRole: 'start' }))
    expect(revealed.exploration?.containers).toEqual([])
    expect(revealed.exploration?.scenes).toBe(near.exploration?.scenes)
    expect(advanceExploration(revealed, open)).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(revealed.exploration)), revealed.heroes)).toBeDefined()
  })

  it('creates a single final opponent and uses the ordinary roster if the finale was already placed', () => {
    const party = savedProceduralFinaleExploration()
    const reached = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const exploration = reached.exploration!
    const room = exploration.rooms.find(({ id }) => id === exploration.current)!
    expect(exploration.lastEncounterRoll).toMatchObject({ faces: [6, 1, 6, 5], result: 'encounter' })
    expect(room.enemies).toEqual([expect.objectContaining({ id: exploration.finale?.enemy, profileId: 'bat-giant', morale: null,
      reinforcementTable: Array<string>(6).fill('archer') })])
    expect(room.tokens).toContainEqual(expect.objectContaining({ leyline: true }))
    expect(readExploration(JSON.parse(JSON.stringify(exploration)), reached.heroes)).toBeDefined()
    const dice = leagueDice(73067)
    dice.roll([{ sides: 6, count: 2 }])
    const ordinary = rollLeagueRoomEncounter(party.exploration!.rooms[0], party.exploration!.rooms[0].tokens[1],
      exploration.generatedEncounters!, 18, dice, false)
    expect(ordinary.finale).toBeUndefined()
    expect(ordinary.encounter.enemies).toEqual([expect.objectContaining({ profileId: 'archer' })])
  })

  it('restores a finale-only roll both on arrival and after the roster is exhausted', () => {
    const party = savedProceduralFinaleExploration()
    party.exploration!.generatedEncounters!.at(-1)!.enemies = []
    const reached = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const exploration = reached.exploration!
    const roll = exploration.lastEncounterRoll!
    expect(roll).toMatchObject({ faces: [6, 1, 6, 5], result: 'encounter' })
    expect(readExploration(JSON.parse(JSON.stringify(exploration)), reached.heroes)).toBeDefined()

    const reserve = leagueDice(73067)
    reserve.roll([{ sides: 6, count: 2 }])
    const room = exploration.rooms.find(({ id }) => id === exploration.current)!
    const duplicate = rollLeagueRoomEncounter(room, room.tokens[0], exploration.generatedEncounters!, 18, reserve, false)
    expect(duplicate.result).toEqual({ ...roll, result: 'quiet' })
    const resumed = { ...exploration, lastEncounterRoll: duplicate.result }
    expect(readExploration(JSON.parse(JSON.stringify(resumed)), reached.heroes)).toBeDefined()
  })

  it('uses the post-arrival danger roll and its total before rolling the first room event', () => {
    const crossing = { kind: 'travel-room', hero: 1, door: 2 } as const
    const party = savedProceduralEncounterExploration(5427)
    party.exploration!.progress = 5
    const reached = advanceExploration(party, crossing)!
    expect(reached.exploration).toMatchObject({ progress: 6, proceduralRooms: { 2: 'ready' },
      lastEncounterRoll: { faces: [1, 4], room: 2, result: 'encounter' } })
    expect(reached.exploration?.floorTraps).toBeUndefined()
    expect(reached.battle?.encounter.enemies).toEqual([expect.objectContaining({ profileId: 'bat-giant' })])
    expect(readExploration(JSON.parse(JSON.stringify(reached.exploration)), reached.heroes)).toBeDefined()
    const quiet = advanceExploration(savedProceduralEncounterExploration(5380), crossing)!
    expect(quiet.exploration?.lastEncounterRoll).toMatchObject({ faces: [4], result: 'quiet' })
    expect(quiet.exploration?.floorTraps).toEqual([expect.objectContaining({ hazard: { pitfall: true } })])
    expect(quiet.battle).toBeUndefined()
  })

  it('creates exactly one hidden floor trap for each procedural trap result', () => {
    const crossing = { kind: 'travel-room', hero: 1, door: 2 } as const
    const choices = [
      [5386, { save: 'reflex', die: 6, damageType: 'acid', gearLoss: true }],
      [5383, { pitfall: true }],
      [5381, { save: 'reflex', die: 6, count: 2, damageType: 'fire' }],
      [5401, { save: 'fortitude', gas: true }],
    ] as const
    for (const [seed, hazard] of choices) {
      const party = savedProceduralTrapExploration(seed)
      const first = advanceExploration(party, crossing)!
      const stored = JSON.parse(JSON.stringify(first.exploration))
      const exploration = readExploration(stored, first.heroes)!
      const [trap] = exploration.floorTraps!
      expect(exploration.floorTraps).toHaveLength(1)
      expect(trap).toMatchObject({ room: 2, hazard })
      expect(exploration.rooms[1].tokens.find(({ id }) => id === trap.token)).toMatchObject({
        x: 6, y: 6, publication: { visible: false },
      })
      const [, back] = exploration.passages[0]
      const returned = advanceExploration({ ...first, exploration }, { ...crossing, door: back.door })!
      const resumed = advanceExploration(returned, crossing)!
      expect(resumed.exploration?.random).toBe(exploration.random)
      expect(resumed.exploration?.floorTraps).toEqual([trap])
    }
    const noTrap = advanceExploration(savedProceduralTrapExploration(5376), crossing)!
    expect(noTrap.exploration?.floorTraps).toBeUndefined()
  })

  it('creates reachable paired doorways for the Elements rolls and preserves the generated room on return', () => {
    const surfaces = new Set<string>()
    for (const seed of [43, 2720, 5377, 8235, 10784, 13315]) {
      const party = savedFrontierExploration(seed)
      const command = { kind: 'travel-room', hero: 1, door: 2 } as const
      const reached = advanceExploration(party, command)!
      const saved = readExploration(JSON.parse(JSON.stringify(reached.exploration)), reached.heroes)!
      const room = saved.rooms.find(({ id }) => id === saved.current)!
      const hero = room.tokens.find(({ heroId }) => heroId === 1)!
      expect(room.tokens.some(({ mapRole }) => mapRole === 'obstacle' || mapRole === 'barrier')).toBe(true)
      for (const { terrain } of room.tokens) if (terrain && terrain !== 'wall') surfaces.add(terrain)
      const [from, to] = saved.passages[0]
      expect(from).toEqual({ room: 1, door: 2 })
      expect(room.tokens.filter(({ door }) => !!door).map(({ door }) => door)).toEqual(['open', 'locked', 'closed'])
      expect(saved.frontier).toHaveLength(2)
      const reachable = gmMovementCells(room, hero, { ...gmParticipantMovement(hero), remaining: 150, movementMode: 'walk' }, [])
      for (const end of saved.frontier!) {
        const door = room.tokens.find(({ id }) => id === end.door)!
        expect(reachable.some(({ x, y }) => leagueDoorCanReach(room, { ...hero, x, y }, door))).toBe(true)
      }
      const left = advanceExploration({ ...reached, exploration: saved }, { ...command, door: to.door })!
      const reentered = advanceExploration(left, command)!
      expect(reentered.exploration?.random).toBe(saved.random)
      expect(reentered.exploration?.rooms).toHaveLength(2)
      expect(reentered.exploration?.progress).toBe(saved.progress)
      expect(reentered.exploration?.passages).toEqual(saved.passages)
      expect(reentered.exploration?.rooms[1].tokens.filter(({ heroId }) => heroId === undefined))
        .toEqual(room.tokens.filter(({ heroId }) => heroId === undefined))
    }
    expect(surfaces).toEqual(new Set(['difficult', 'water']))
    const doorRolls = [
      { seed: 5408, onward: [] }, { seed: 5409, onward: ['locked'] },
      { seed: 5424, onward: ['closed'] }, { seed: 5376, onward: ['closed'] },
      { seed: 5377, onward: ['locked', 'closed'] }, { seed: 5392, onward: ['closed', 'closed'] },
    ]
    for (const { seed, onward } of doorRolls) {
      const reached = advanceExploration(savedFrontierExploration(seed), { kind: 'travel-room', hero: 1, door: 2 })!
      const generated = reached.exploration!.rooms[1]
      expect(generated.tokens.flatMap(({ door }) => door ? [door] : [])).toEqual(['open', ...onward])
      expect(reached.exploration?.frontier).toHaveLength(onward.length)
    }
  })

  it('uses the higher reinforcement die at half HP and places it in the nearest open cell', () => {
    const { encounter } = fixture()
    const summoner = { ...encounter.enemies[0], hp: 9,
      reinforcementTable: ['bat-giant', 'bat-giant', 'bat-giant', 'bat-giant', 'archer', 'bat-giant'] }
    encounter.enemies = [summoner]
    encounter.tokens.push({ id: 8, name: 'Parede', kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', x: 1, y: 0, width: 2 })
    const triggered = rollLeagueReinforcement(encounter, summoner, leagueDice(10014))!
    const recruited = triggered.encounter.enemies.at(-1)!
    expect(triggered.roll).toEqual({ summoner: summoner.id, gate: 3, faces: [2, 5], spawned: recruited.id })
    expect(recruited).toMatchObject({ profileId: 'archer' })
    expect(triggered.encounter.tokens.at(-1)).toMatchObject({ x: 3, y: 0, enemyId: recruited.id })
    const noSummon = rollLeagueReinforcement(encounter, summoner, leagueDice(1))!
    expect(noSummon).toEqual({ encounter, roll: { summoner: summoner.id, gate: 1 } })
    const blocked = { ...encounter, tokens: [...encounter.tokens,
      { ...encounter.tokens.at(-1)!, id: 9, x: 0, y: 0, width: encounter.columns, height: encounter.rows }] }
    expect(rollLeagueReinforcement(blocked, summoner, leagueDice(10014))).toEqual({
      encounter: blocked, roll: { summoner: summoner.id, gate: 3, faces: [2, 5] },
    })
  })

  it('restores at most one Mana per Turn and only within the marked leyline', () => {
    const battle = fixture()
    const { encounter } = battle
    encounter.tokens.push({ id: 10, name: 'Veio arcano', kind: 'object', symbol: 'sparkles', color: 'cyan',
      x: 1, y: 1, width: 2, leyline: true },
    { id: 11, name: 'Veio arcano', kind: 'object', symbol: 'sparkles', color: 'cyan', x: 1, y: 1, leyline: true })
    const wizard = { ...battle.heroes[0], choices: advancedPlayClass('wizard', 1) }
    const ceiling = deriveCharacter(wizard.choices).mana!
    const empty = { ...wizard, choices: { ...wizard.choices, tracking: { ...wizard.choices.tracking, mana: 0 } } }
    const trackedMana = (hero: LeagueBattle['heroes'][number]) => currentResources(deriveCharacter(hero.choices), hero.choices.tracking).mana
    const within = beginLeagueBattle(encounter, [empty], 13860, [], true)!
    expect(trackedMana(within.heroes[0])).toBe(1)
    const capped = { ...empty, choices: { ...empty.choices, tracking: { ...empty.choices.tracking, mana: ceiling } } }
    expect(trackedMana(beginLeagueBattle(encounter, [capped], 13860)!.heroes[0])).toBe(ceiling)
    const moved = { ...within, encounter: { ...encounter, tokens: encounter.tokens.map((token) => token.heroId === 1 ? { ...token, y: 2 } : token) } }
    const next = advanceLeagueBattle(moved, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(trackedMana(next.heroes[0])).toBe(1)
  })

  it('keeps tracks through an arrival trap and applies surprise only in the first round', () => {
    const party = savedPatrolExploration(13860)
    const exploration = party.exploration!
    const room = exploration.rooms[1]
    const [patrol] = exploration.patrols!
    room.enemies = patrol.enemies
    room.tokens.push(...patrol.tokens, { id: 20, name: 'Placa', x: 1, y: 2, kind: 'object',
      color: 'ink', symbol: 'flag', publication: { visible: false } })
    exploration.floorTraps = [{ room: room.id, token: 20, hazard: { save: 'reflex', die: 4 } }]
    const started = advanceExploration(party, { kind: 'track-start', hero: 1 })!
    const roll = advanceExploration(started, { kind: 'track-roll', choice: 'roll' })!
    expect(advanceExploration(roll, { kind: 'track-cancel' })).toBeUndefined()
    const found = advanceExploration(roll, { kind: 'track-confirm' })!
    expect(found.exploration).toMatchObject({ tracks: 'found', progress: 1, scenes: 1 })
    const arrival = advanceExploration(found, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(arrival.exploration).toMatchObject({ tracks: 'arriving', arrivalDoor: 4, trap: { token: 20 }, progress: 2 })
    expect(arrival.battle).toBeUndefined()
    const resumed = readExploration(JSON.parse(JSON.stringify(arrival.exploration)), arrival.heroes)!
    const save = advanceExploration({ ...arrival, exploration: resumed }, { kind: 'trap-roll', choice: 'roll' })!
    const encountered = advanceExploration(save, { kind: 'trap-resolve' })!
    expect(encountered.exploration?.tracks).toBeUndefined()
    expect(encountered.battle?.surprisedEnemies).toBe(true)
    const initial = encountered.battle!
    const next = advanceLeagueBattle(initial, { kind: 'end-turn' })!
    expect(next).toMatchObject({ phase: 'heroes', encounter: { time: { round: 2 }, enemies: initial.encounter.enemies } })
    expect(next.surprisedEnemies).toBeUndefined()
    const second = advanceLeagueBattle(next, { kind: 'end-turn' })!
    expect(second.pending?.kind).toBe('defense')
  })

  it('spends a Scene for a failed tracking check and records it for expedition XP', () => {
    const party = { ...savedPatrolExploration(53), expedition: { startedAt: 0, marks: [] } } satisfies Parameters<typeof advanceExploration>[0]
    const started = advanceExploration(party, { kind: 'track-start', hero: 1 })!
    const rolled = advanceExploration(started, { kind: 'track-roll', choice: 'roll' })!
    const failed = advanceExploration(rolled, { kind: 'track-confirm' })!
    expect(failed.exploration).toMatchObject({ tracks: 'missed', progress: 1, scenes: 1 })
    expect(failed.expedition?.marks).toContain('failed')
    expect(advanceExploration(failed, { kind: 'track-confirm' })).toBeUndefined()
  })

  it('rolls twice on a backtrack with one filled clock and starts a persisted encounter on any 1', () => {
    const party = savedPatrolExploration()
    party.exploration!.visited.push(2)
    party.exploration!.progress = 6
    const tested = readExploration(JSON.parse(JSON.stringify(party.exploration)), party.heroes)!
    const reached = advanceExploration({ ...party, exploration: tested }, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(reached.exploration?.progress).toBe(6)
    expect(reached.exploration?.lastEncounterRoll).toMatchObject({ room: 2, faces: [1, 5], result: 'encounter' })
    expect(reached.battle?.encounter.enemies).toHaveLength(1)
    expect(reached.battle?.encounter.enemies[0].name).toBe('Vigia')
    expect(reached.battle?.random).toBe(reached.exploration?.random)
    expect(readExploration(JSON.parse(JSON.stringify(reached.exploration)), reached.heroes)).toBeDefined()
  })

  it('consumes the encounter roll on a quiet crossing and relocates a patrol whose cell is occupied', () => {
    const quiet = savedPatrolExploration(10492)
    const crossed = advanceExploration(quiet, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(crossed.exploration?.lastEncounterRoll).toEqual({ room: 2, faces: [4], result: 'quiet' })
    expect(crossed.exploration?.random).not.toBe(quiet.exploration?.random)
    expect(crossed.battle).toBeUndefined()
    const crowded = savedPatrolExploration()
    crowded.exploration!.patrols![0].tokens[0].x = 1
    const relocated = advanceExploration(crowded, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(relocated.battle?.encounter.tokens.find(({ enemyId }) => enemyId !== undefined)).not.toMatchObject({ x: 1, y: 2 })
    expect(relocated.exploration?.lastEncounterRoll?.result).toBe('encounter')
  })

  it('spends a ration for a Breather once per Shift and charges a normal clock segment', () => {
    const party = savedExploration()
    const [hero] = party.heroes
    hero.choices.purchases?.push({ id: 'rations', quantity: 2 })
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1 }
    party.exploration!.progress = 5
    const pause = { kind: 'breather' as const, heroes: [1] }
    expect(advanceExploration(party, { ...pause, heroes: [1, 1] })).toBeUndefined()
    const recovered = advanceExploration(party, pause)!
    const [rested] = recovered.heroes
    const sheet = deriveCharacter(rested.choices)
    expect(recovered.exploration).toMatchObject({ progress: 6, scenes: 1 })
    expect(rested).toMatchObject({ lastBreatherShift: 2, choices: { tracking: { hp: Math.min(sheet.hp!, 1 + sheet.attributes.might!) } } })
    expect(sheet.gear.lines.find(({ item }) => item.id === 'rations')?.carried).toBe(1)
    rested.choices.tracking!.hp = 1
    expect(advanceExploration(recovered, pause)).toBeUndefined()
    const nextShift = { ...recovered, elapsedShifts: 3, exploration: { ...recovered.exploration!, progress: 35 } }
    const collapsed = advanceExploration(nextShift, pause)!
    expect(collapsed.exploration).toMatchObject({ progress: 36, scenes: 2, collapse: { dawn: 4 } })
  })

  it('keeps revealed cells after line of sight changes and only reveals the room that was entered', () => {
    const entered = enterExploration(savedFogExploration())!
    const room = entered.exploration!.rooms[0]
    const behindDoor = room.columns + 4
    expect(entered.exploration?.fog?.[1]).toContain(room.columns + 2)
    expect(entered.exploration?.fog?.[1]).not.toContain(behindDoor)
    expect(entered.exploration?.fog?.[2]).toBeUndefined()
    expect(advanceExploration(entered, { kind: 'explore-move', hero: 1, point: { x: 4, y: 1 } })).toBeUndefined()
    const opened = advanceExploration(entered, { kind: 'door-open', hero: 1, door: 2 })!
    expect(opened.exploration?.fog?.[1]).toContain(behindDoor)
    const moved = advanceExploration(opened, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })!
    const walker = moved.exploration!.rooms[0].tokens.find(token => token.heroId === 1)!
    expect(leagueTravel(walker)?.at(-1)).toEqual({ x: 1, y: 3 })
    expect(moved.exploration?.fog?.[1]).toContain(behindDoor)
    expect(moved.exploration?.fog?.[2]).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(moved.exploration)), moved.heroes)).toBeDefined()
    expect(readExploration({ ...moved.exploration, fog: { 1: [room.columns * room.rows] } }, moved.heroes)).toBeUndefined()
  })

  it('moves loot into carried inventory and awards the treasure accomplishment once on return', () => {
    const entered = enterExploration(savedContainerExploration())!
    const coins = { kind: 'container-coins' as const, hero: 1, token: 11 }
    expect(advanceExploration(entered, coins)).toBeUndefined()
    const opened = advanceExploration(entered, { ...coins, kind: 'container-open' })!
    const paid = advanceExploration(opened, coins)!
    expect(paid.expedition).toMatchObject({ marks: [], treasureValue: 49 * coin.gold })
    expect(advanceExploration(paid, coins)).toBeUndefined()
    expect(advanceExploration(paid, { ...coins, kind: 'container-item', item: 'longsword', quantity: 12 })).toBeUndefined()
    const potion = { ...coins, kind: 'container-item' as const, item: 'potion-healing-i', quantity: 1 }
    const collected = advanceExploration(paid, potion)!
    const sheet = deriveCharacter(collected.heroes[0].choices)
    expect(sheet.gear.lines.find(({ item }) => item.id === 'potion-healing-i')?.carried).toBe(1)
    expect(collected.exploration?.containers?.[0].items[0]).toEqual({ id: 'potion-healing-i', quantity: 1 })
    expect(collected.expedition).toMatchObject({ marks: ['treasure'], treasureValue: 50 * coin.gold })
    expect(readExploration(JSON.parse(JSON.stringify(collected.exploration)), collected.heroes)).toBeDefined()
    const next = advanceExploration(collected, potion)!
    expect(next.expedition?.marks).toEqual(['treasure'])
    expect(next.expedition?.collectedValue).toBeGreaterThan(collected.expedition!.collectedValue!)
    expect(next.expedition?.treasureValue).toBe(50 * coin.gold)
    const returned = arriveFromExpedition({ ...next, elapsedShifts: next.elapsedShifts + 1 }, 0)
    expect(returned.lastExpedition?.marks).toEqual(['treasure'])
    expect(returned.heroes[0].choices.progress?.xp).toBe((entered.heroes[0].choices.progress?.xp ?? 0) + 1)
    expect(arriveFromExpedition(returned, 0).heroes).toEqual(returned.heroes)
  })

  it('keeps a failed container locked and spends its pick and Scene only once', () => {
    const party = savedContainerExploration(true)
    party.exploration!.random = 21
    const entered = enterExploration(party)!
    const pick = { kind: 'container-pick', hero: 1, token: 11 } as const
    expect(advanceExploration(entered, { ...pick, kind: 'container-open' })).toBeUndefined()
    const ready = advanceExploration(entered, pick)!
    expect(advanceExploration(ready, { kind: 'travel-room', hero: 1, door: 3 })).toBeUndefined()
    const rolled = advanceExploration(ready, { kind: 'door-roll', choice: 'roll' })!
    const restored = readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)!
    const failed = advanceExploration({ ...rolled, exploration: restored }, { kind: 'door-accept' })!
    expect(failed.exploration?.containers?.[0]).toMatchObject({ locked: true, lastLock: 'broken-pick', coins: 49 * coin.gold })
    expect(failed.exploration).toMatchObject({ progress: 2, scenes: 2 })
    expect(failed.expedition?.marks).toEqual(['failed'])
    expect(deriveCharacter(failed.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'lockpick')?.carried ?? 0).toBe(0)
    expect(advanceExploration(failed, pick)).toBeUndefined()
    expect(advanceExploration(failed, { kind: 'door-accept' })).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(failed.exploration)), failed.heroes)).toBeDefined()
  })

  it('takes separate scenes to doff and don carried armor, including the final segment', () => {
    const party = savedMerchantExploration()
    party.heroes[0].choices = { ...leagueReferenceParty()[0], tracking: { currency: 3 * coin.gold } }
    party.exploration!.merchants![0].stock.push({ id: 'heavy-armor', quantity: 1 })
    const entered = enterExploration(party)!
    const don = { kind: 'armor-change', hero: 1, armor: 'heavy-armor' } as const
    const doff = { ...don, armor: '' }
    expect(advanceExploration(entered, don)).toBeUndefined()
    const bought = advanceExploration(entered, { kind: 'merchant-buy', token: 11, hero: 1, item: 'heavy-armor' })!
    expect(advanceExploration(bought, don)).toBeUndefined()
    const bare = advanceExploration(bought, doff)!
    expect(advanceExploration(bare, doff)).toBeUndefined()
    expect(advanceExploration(bare, { ...don, armor: 'medium-armor' })).toBeUndefined()
    expect(bought.exploration).toMatchObject({ scenes: 1, progress: 1 })
    expect(bare.exploration).toMatchObject({ scenes: 2, progress: 2 })
    expect(deriveCharacter(bare.heroes[0].choices).gear.wornArmor).toBeUndefined()
    const full = advanceExploration(bare, don)!
    expect(full.exploration).toMatchObject({ scenes: 3, progress: 3 })
    expect(deriveCharacter(full.heroes[0].choices).gear).toMatchObject({ armorRating: 4, armorPenalty: 3, restrained: false })
    expect(readExploration(JSON.parse(JSON.stringify(full.exploration)), full.heroes)).toBeDefined()
    const collapse = advanceExploration(advanceExplorationClock(full, 32), doff)!
    expect(collapse.exploration?.collapse).toMatchObject({ cause: 'armor', from: 35 })
    expect(readExploration(JSON.parse(JSON.stringify(collapse.exploration)), collapse.heroes)).toBeDefined()
  })

  it('transfers stock and coin between a nearby merchant and the selected Hero', () => {
    const party = savedMerchantExploration()
    const buy = { kind: 'merchant-buy', token: 11, hero: 1, item: 'rations' } as const
    expect(advanceExploration(party, buy)).toBeUndefined()
    const entered = enterExploration(party)!
    const [buyer] = entered.heroes
    const balance = currentResources(deriveCharacter(buyer.choices), buyer.choices.tracking).currency
    expect(advanceExploration(entered, { ...buy, item: 'potion-healing-i' })).toBeUndefined()
    const bought = advanceExploration(entered, buy)!
    expect(bought.heroes[0].choices.tracking?.currency).toBe(balance - coin.silver)
    expect(bought.exploration?.merchants?.[0].stock).toEqual([{ id: 'potion-healing-i', quantity: 1 }])
    expect(advanceExploration(bought, buy)).toBeUndefined()
    const sell = { ...buy, kind: 'merchant-sell' as const }
    const sold = advanceExploration(bought, sell)!
    expect(sold.exploration?.merchants?.[0].stock).toContainEqual(expect.objectContaining({ id: 'rations', quantity: 1 }))
    expect(sold.heroes[0].choices.tracking?.currency).toBe(balance - coin.silver / 2)
    expect(sold.expedition?.marks).toEqual([])
    expect(sold.exploration?.scenes).toBe(entered.exploration?.scenes)
    expect(readExploration(JSON.parse(JSON.stringify(sold.exploration)), sold.heroes)).toBeDefined()
  })

  it.each([false, true])('remembers whether the Rogue knew the floor trap before stepping on it (%s)', known => {
    const party = savedFloorTrapExploration()
    party.heroes[0].choices.heroClass = 'rogue'
    const entered = enterExploration(party)!
    const before = known ? advanceExploration(entered, { kind: 'search-area', hero: 1, point: { x: 1, y: 1 } })! : entered
    const triggered = advanceExploration(before, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })!
    const resumed = { ...triggered, exploration: readExploration(JSON.parse(JSON.stringify(triggered.exploration)), triggered.heroes)! }
    const check = advanceExploration(resumed, { kind: 'trap-roll', choice: 'roll' })!
    expect(check.exploration?.trap?.check?.groups[0].edge?.kind).toBe(known ? 'favor' : undefined)
    expect(!!advanceExploration(resumed, { kind: 'trap-roll', choice: 'favor' })).toBe(!known)
    expect(check.heroes[0].choices.tracking?.luck).toBe(4)
    expect(check.exploration?.scenes).toBe(before.exploration!.scenes + 1)
  })

  function grantTrapFeature(hero: ReturnType<typeof savedTrappedContainerExploration>['heroes'][number], rule: string) {
    if (rule === 'rogue') hero.choices.heroClass = 'rogue'
    else if (rule === 'goblin') hero.choices.ancestry = 'goblin'
    else {
      if (rule === 'archaeologist') hero.choices.base = { ...hero.choices.base, reason: 4, might: 3 }
      hero.choices.trainings = { 0: rule === 'archaeologist' ? 'craft' : rule === 'master-breaker' ? 'finesse' : 'medicine', 1: 'survival' }
      hero.choices.perks = { initial: { id: rule } }
    }
  }

  it.each(['rogue', 'archaeologist', 'master-breaker'])('carries trap-specific Favor through disarm and the triggered Save for %s', rule => {
    const party = savedTrappedContainerExploration(true)
    const hero = party.heroes[0]
    grantTrapFeature(hero, rule)
    party.exploration!.containers![0].searched = true
    party.exploration!.random = 21
    const pending = advanceExploration(enterExploration(party)!, { kind: 'container-pick', token: 11, hero: 1, disarm: true })!
    const rolled = advanceExploration(pending, { kind: 'door-roll', choice: 'roll' })!
    expect(rolled.exploration?.check?.check?.groups[0].edge?.kind).toBe(rule === 'master-breaker' ? undefined : 'favor')
    const failed = advanceExploration(rolled, { kind: 'door-accept' })!
    expect(failed.exploration?.trap?.fromDisarm).toBe(true)
    expect(advanceExploration(failed, { kind: 'trap-roll', choice: 'favor' })).toBeUndefined()
    const saved = advanceExploration(failed, { kind: 'trap-roll', choice: 'roll' })!
    expect(saved.exploration?.trap?.check?.groups[0].edge?.kind).toBe('favor')
    expect(saved.heroes[0].choices.tracking?.luck).toBe(4)
    expect(saved.exploration?.scenes).toBe(2)
    expect(readExploration(JSON.parse(JSON.stringify(saved.exploration)), saved.heroes)?.trap).toEqual(saved.exploration?.trap)
  })

  it.each(['goblin', 'mithridatism', 'archaeologist'])('grants %s Favor against a concealed gas trap', rule => {
    const party = savedGasTrapExploration()
    const hero = party.heroes[0]
    grantTrapFeature(hero, rule)
    const triggered = advanceExploration(enterExploration(party)!, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })!
    const roll = advanceExploration(triggered, { kind: 'trap-roll', choice: 'roll' })!
    expect(roll.exploration?.trap?.check?.groups[0].edge?.kind).toBe('favor')
  })

  it('interrupts a longer movement on the floor trap and spends it after resolution', () => {
    const entered = enterExploration(savedFloorTrapExploration())!
    const move = { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } } as const
    const found = advanceExploration(entered, { kind: 'search-area', hero: 1, point: { x: 1, y: 1 } })!
    expect(found.exploration?.lastSearch?.traps).toBe(1)
    expect(found.exploration?.trap).toBeUndefined()
    const detour = { ...move, avoidKnownTraps: true }
    expect(advanceExploration(entered, detour)!.exploration?.trap?.token).toBe(11)
    const safe = advanceExploration(found, detour)!
    expect(safe.exploration?.trap).toBeUndefined()
    expect(safe.exploration!.rooms[0].tokens.find(({ heroId }) => heroId === 1)).toMatchObject({ x: 1, y: 3 })
    expect(safe.exploration?.floorTraps?.[0].spent).toBeUndefined()
    expect(advanceExploration(found, { ...detour, point: { x: 1, y: 2 } })).toBeUndefined()
    const triggered = advanceExploration(found, move)!
    expect(triggered.exploration).toMatchObject({ progress: 3, scenes: 3, trap: { token: 11, hero: 1, floor: true } })
    expect(triggered.exploration!.rooms[0].tokens.find(({ heroId }) => heroId === 1)).toMatchObject({ x: 1, y: 2 })
    expect(advanceExploration(triggered, move)).toBeUndefined()
    const rolled = advanceExploration(triggered, { kind: 'trap-roll', choice: 'roll' })!
    const restored = readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)!
    const avoided = advanceExploration({ ...rolled, exploration: restored }, { kind: 'trap-resolve' })!
    expect(avoided.exploration?.floorTraps?.[0].spent).toBe(true)
    expect(avoided.exploration?.lastTrap).toMatchObject({ floor: true, passed: true, lost: 0 })
    const later = advanceExploration(avoided, move)!
    expect(later.exploration?.trap).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(later.exploration)), later.heroes)).toBeDefined()
  })

  it('pauses arrival for its floor trap, then checks the patrol exactly once', () => {
    const party = savedArrivalTrapExploration()
    const arrived = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(arrived.exploration).toMatchObject({ current: 2, arrivalDoor: 4, scenes: 1, progress: 1,
      trap: { token: 11, hero: 1, floor: true }, random: party.exploration!.random })
    expect(arrived.battle).toBeUndefined()
    const rolled = advanceExploration(arrived, { kind: 'trap-roll', choice: 'roll' })!
    const restored = readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)!
    const resolved = advanceExploration({ ...rolled, exploration: restored }, { kind: 'trap-resolve' })!
    expect(resolved.exploration?.arrivalDoor).toBeUndefined()
    expect(resolved.exploration).toMatchObject({ scenes: 1, progress: 1, lastEncounterRoll: { faces: [1], result: 'encounter' },
      lastTrap: { token: 11, passed: true }, floorTraps: [{ spent: true }] })
    expect(resolved.battle?.encounter.enemies).toEqual([expect.objectContaining({ name: 'Vigia' })])
    expect(advanceExploration(resolved, { kind: 'trap-resolve' })).toBeUndefined()
  })

  it('allows the dawn return when the entrance trap defeats the party', () => {
    const party = savedFloorTrapExploration()
    party.exploration!.rooms[0].tokens.find(({ id }) => id === 11)!.y = 1
    party.exploration!.random = 53
    party.heroes[0].choices.tracking!.hp = 1
    const arrived = enterExploration(party)!
    expect(arrived.exploration?.arrivalDoor).toBe(3)
    const rolled = advanceExploration(arrived, { kind: 'trap-roll', choice: 'roll' })!
    const defeated = advanceExploration(rolled, { kind: 'trap-resolve' })!
    expect(defeated.exploration?.arrivalDoor).toBeUndefined()
    expect(defeated.heroes[0].fallen).toBe(true)
    expect(defeated.battle).toBeUndefined()
    expect(returnFromDungeonDefeat(defeated)).toMatchObject({ distanceFromTown: 0, elapsedShifts: 4 })
  })

  it('resolves traps under multiple arriving Heroes within the same Scene', () => {
    const party = savedArrivalTrapExploration()
    party.heroes.push({ ...party.heroes[0], id: 2, choices: { ...party.heroes[0].choices, name: 'Iara' } })
    const exploration = party.exploration!
    const room = exploration.rooms[1]
    room.tokens.push({ id: 12, name: 'Segunda armadilha', x: 1, y: 1, kind: 'object', color: 'amber', symbol: 'zap',
      publication: { visible: false } })
    exploration.floorTraps!.push({ room: room.id, token: 12, hazard: { save: 'reflex', die: 6 } })
    const arrived = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const roll = { kind: 'trap-roll' as const, choice: 'roll' as const }
    const resolve = { kind: 'trap-resolve' as const }
    const first = advanceExploration(advanceExploration(arrived, roll)!, resolve)!
    expect(first.exploration).toMatchObject({ trap: { hero: 2, token: 12 }, arrivalDoor: 4, scenes: 1, progress: 1 })
    expect(first.battle).toBeUndefined()
    const completed = advanceExploration(advanceExploration(first, roll)!, resolve)!
    expect(completed.exploration?.arrivalDoor).toBeUndefined()
    expect(completed.exploration?.scenes).toBe(1)
    expect(completed.exploration?.floorTraps?.every(({ spent }) => spent)).toBe(true)
  })

  it('reveals only searchable features and traps within the selected 2 by 2 area', () => {
    const party = savedSearchExploration()
    party.exploration!.rooms[0].tokens.push({ id: 15, name: 'Nota privada', x: 1, y: 1, kind: 'object',
      symbol: 'flag', color: 'ink', publication: { visible: false } })
    const entered = enterExploration(party)!
    const command = { kind: 'search-area', hero: 1, point: { x: 1, y: 1 } } as const
    expect(advanceExploration(entered, { ...command, point: { x: 8, y: 6 } })).toBeUndefined()
    const found = advanceExploration(entered, command)!
    expect(found.exploration).toMatchObject({ progress: 2, scenes: 2, random: entered.exploration!.random,
      lastSearch: { point: { x: 1, y: 1 }, traps: 1, discoveries: 1 }, containers: [{ searched: true }],
      searchables: [{ room: 2, token: 4 }] })
    expect(found.exploration!.rooms[0].tokens.find(({ id }) => id === 15)?.publication?.visible).toBe(false)
    expect(found.expedition?.marks).toEqual(['discovery'])
    const ser = readExploration(JSON.parse(JSON.stringify(found.exploration)), found.heroes)!
    const opened = advanceExploration({ ...found, exploration: ser }, { kind: 'door-open', hero: 1, door: 2 })!
    const crossed = advanceExploration(opened, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(crossed.exploration?.searchables).toEqual([])
    expect(crossed.exploration?.lastSearch).toBeUndefined()
    expect(crossed.exploration?.rooms[1].tokens.find(({ id }) => id === 4)?.publication?.visible).toBe(true)
    expect(readExploration(JSON.parse(JSON.stringify(crossed.exploration)), crossed.heroes)).toBeDefined()
  })

  it('searches a locked container for one Scene without triggering or collecting its trap', () => {
    const party = savedTrappedContainerExploration()
    party.exploration!.containers![0].locked = true
    const search = { kind: 'container-search', hero: 1, token: 11 } as const
    expect(advanceExploration(party, search)).toBeUndefined()
    const entered = enterExploration(party)!
    const found = advanceExploration(entered, search)!
    expect(found.exploration).toMatchObject({ progress: 2, scenes: 2, random: entered.exploration!.random,
      containers: [{ locked: true, searched: true, trap: { save: 'reflex', die: 6 }, coins: 49 * coin.gold }] })
    expect(found.exploration?.trap).toBeUndefined()
    expect(advanceExploration(found, search)).toBeUndefined()
    const nearCollapse = { ...entered, exploration: { ...entered.exploration!, progress: 35 } }
    expect(advanceExploration(nearCollapse, search)?.exploration?.collapse).toMatchObject({ dawn: 4 })
  })

  it('triggers an unsuccessful disarm without opening or unlocking the container', () => {
    const party = savedTrappedContainerExploration(true)
    party.exploration!.containers![0].locked = true
    party.exploration!.random = 53
    const entered = enterExploration(party)!
    const disarm = { kind: 'container-pick', token: 11, hero: 1, disarm: true } as const
    expect(advanceExploration(entered, disarm)).toBeUndefined()
    const searched = advanceExploration(entered, { kind: 'container-search', token: 11, hero: 1 })!
    const started = advanceExploration(searched, disarm)!
    const rolled = advanceExploration(started, { kind: 'door-roll', choice: 'roll' })!
    const failed = advanceExploration(rolled, { kind: 'door-accept' })!
    expect(failed.exploration).toMatchObject({ progress: 3, scenes: 3, trap: { token: 11, hero: 1, fromDisarm: true } })
    expect(failed.exploration?.check).toBeUndefined()
    expect(failed.exploration?.containers?.[0].locked).toBe(true)
    const reloaded = readExploration(JSON.parse(JSON.stringify(failed.exploration)), failed.heroes)!
    const check = advanceExploration({ ...failed, exploration: reloaded }, { kind: 'trap-roll', choice: 'roll' })!
    const finished = advanceExploration(check, { kind: 'trap-resolve' })!
    const container = finished.exploration!.containers![0]
    expect(container).toMatchObject({ locked: true, sprung: true, coins: 49 * coin.gold })
    expect(container.opened).toBeUndefined()
    expect(container.trap).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(finished.exploration)), finished.heroes)).toBeDefined()
  })

  it('can lose one equipped copy instead of rolling acid damage', () => {
    const entered = enterExploration(savedAcidTrapExploration())!
    const triggered = advanceExploration(entered, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })!
    const failed = advanceExploration(triggered, { kind: 'trap-roll', choice: 'roll' })!
    const sacrifice = { kind: 'trap-resolve', loseGear: 'longsword' } as const
    expect(advanceExploration(failed, { ...sacrifice, loseGear: 'no-such-item' })).toBeUndefined()
    const saved = advanceExploration(failed, sacrifice)!
    const hp = (hero: typeof saved.heroes[number]) => currentResources(deriveCharacter(hero.choices), hero.choices.tracking).hp
    expect(hp(saved.heroes[0])).toBe(hp(failed.heroes[0]))
    expect(saved.heroes[0].choices.weapons).toHaveLength(0)
    expect(deriveCharacter(saved.heroes[0].choices).gear.lines.find(({ key }) => key === 'longsword')?.carried).toBe(1)
    expect(saved.exploration).toMatchObject({ random: failed.exploration?.random, lastTrap: {
      passed: false, lost: 0, gearLost: { id: 'longsword' }, damageType: 'acid',
    } })
    expect(advanceExploration(saved, sacrifice)).toBeUndefined()
    const tookDamage = advanceExploration(failed, { kind: 'trap-resolve' })!
    expect(tookDamage.exploration?.lastTrap?.lost).toBeGreaterThan(0)
    expect(tookDamage.heroes[0].choices.weapons).toEqual(failed.heroes[0].choices.weapons)
  })

  it('applies fall damage and charges the existing movement cost to stand in combat', () => {
    const party = savedPitfallExploration()
    party.heroes[0].choices.tracking = { ...party.heroes[0].choices.tracking, hp: 4 }
    const reached = enterExploration(party)!
    const stopped = advanceExploration(reached, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })!
    const rolled = advanceExploration(stopped, { kind: 'trap-roll', choice: 'roll' })!
    const resolved = advanceExploration(rolled, { kind: 'trap-resolve' })!
    expect(resolved.exploration?.lastTrap).toMatchObject({ depth: 4, lost: 3, passed: false })
    expect(resolved.heroes[0].choices.tracking?.conditions).toContainEqual({ id: 'prone', note: '' })
    const initial = fixture()
    const battle = beginLeagueBattle(initial.encounter, resolved.heroes, 1)!
    const standing = advanceLeagueBattle(battle, { kind: 'stand', hero: 1 })!
    expect(standing.encounter.tokens.find(({ heroId }) => heroId === 1)?.movement?.spent).toBe(10)
    expect(standing.heroes[0].choices.tracking?.conditions).not.toContainEqual({ id: 'prone', note: '' })
    expect(advanceLeagueBattle(standing, { kind: 'stand', hero: 1 })).toBeUndefined()
  })

  it('applies gas as a delayed poison and schedules dawn if its next Scene is fatal', () => {
    const party = savedGasTrapExploration(53)
    const hero = party.heroes[0]
    hero.choices.tracking = { ...hero.choices.tracking, hp: 2 }
    const reached = enterExploration(party)!
    const move = { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } } as const
    const stopped = advanceExploration(reached, move)!
    const rolled = advanceExploration(stopped, { kind: 'trap-roll', choice: 'roll' })!
    const exposed = advanceExploration(rolled, { kind: 'trap-resolve' })!
    expect(exposed.exploration?.lastTrap).toMatchObject({ lost: 0, passed: false, sickened: true })
    expect(exposed.heroes[0]).toMatchObject({ choices: { tracking: { hp: 2 } }, sickness: [
      { condition: 'sickened', die: 4, sicknessDamage: { interval: 1, poison: true } },
    ] })
    const treated = usePartyAntitoxin(exposed, 1)!
    expect(treated.heroes[0].sickness).toBeUndefined()
    expect(advanceExploration(treated, move)?.heroes[0].choices.tracking?.hp).toBe(2)
    const fell = advanceExploration(exposed, move)!
    expect(fell.heroes[0]).toMatchObject({ fallen: true, dungeonDeathDawn: 4, choices: { tracking: { hp: 0 } } })
    expect(fell.exploration?.trap).toBeUndefined()
    expect(returnFromDungeonDefeat(fell)).toMatchObject({ elapsedShifts: 4, distanceFromTown: 0 })
  })

  it('uses the same ancestry damage protection for typed traps as it does in combat', () => {
    for (const [ancestry, damageType, lost] of [['draken', 'acid', 2], ['golem', 'poison', 0]] as const) {
      const party = savedTrappedContainerExploration()
      party.heroes[0].choices.ancestry = ancestry
      party.exploration!.random = 53
      party.exploration!.containers![0].trap = { save: 'reflex', die: 6, damageType }
      const entered = enterExploration(party)!
      const triggered = advanceExploration(entered, { kind: 'container-open', hero: 1, token: 11 })!
      const rolled = advanceExploration(triggered, { kind: 'trap-roll', choice: 'roll' })!
      const resolved = advanceExploration(rolled, { kind: 'trap-resolve' })!
      expect(resolved.exploration?.lastTrap).toMatchObject({ damageType, passed: false, lost })
      if (ancestry === 'golem') {
        expect(resolved.exploration?.lastTrap?.immune).toBe(true)
        expect(resolved.exploration?.random).toBe(rolled.exploration?.random)
      }
      expect(readExploration(JSON.parse(JSON.stringify(resolved.exploration)), resolved.heroes)).toBeDefined()
    }
  })

  it('resolves a trap once and returns a defeated Hero to Llerirell at dawn', () => {
    const party = savedTrappedContainerExploration()
    party.exploration!.random = 53
    party.heroes[0].choices.tracking!.hp = 1
    const entered = enterExploration(party)!
    const triggered = advanceExploration(entered, { kind: 'container-open', hero: 1, token: 11 })!
    expect(advanceExploration(triggered, { kind: 'container-coins', hero: 1, token: 11 })).toBeUndefined()
    expect(advanceExploration(triggered, { kind: 'travel-room', hero: 1, door: 3 })).toBeUndefined()
    const rolled = advanceExploration(triggered, { kind: 'trap-roll', choice: 'roll' })!
    const restored = readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)!
    expect(restored.trap?.check?.groups[0].dice).toEqual([[1]])
    const resolved = advanceExploration({ ...rolled, exploration: restored }, { kind: 'trap-resolve' })!
    expect(resolved.exploration?.lastTrap).toEqual({ token: 11, hero: 1, passed: false, lost: 1 })
    expect(resolved.exploration?.containers?.[0]).toMatchObject({ opened: true, coins: 49 * coin.gold })
    expect(resolved.heroes[0]).toMatchObject({ fallen: true, dungeonDeathDawn: 4 })
    expect(advanceExploration(resolved, { kind: 'trap-resolve' })).toBeUndefined()
    const returned = returnFromDungeonDefeat(resolved)!
    expect(returned).toMatchObject({ elapsedShifts: 4, distanceFromTown: 0, lastExpedition: { marks: ['failed'] } })
    expect(returned.heroes[0].fallen).toBeUndefined()
  })

  it('starts a new dungeon only from the ruins exterior with a validated packaged entrance', () => {
    const { exploration, ...party } = savedDailyExploration()
    const data = exploration!.cycle!.layouts
    expect(readDungeonLayouts([{ ...data[0], entry: { room: 1, door: 999 } }])).toBeUndefined()
    const layouts = readDungeonLayouts(data)!
    const original = JSON.stringify(layouts)
    expect(enterExploration(party)).toBeUndefined()
    expect(enterExploration({ ...party, distanceFromTown: 7 }, layouts, 23)).toBeUndefined()
    const entered = enterExploration(party, layouts, 23)!
    expect(entered.exploration).toMatchObject({ visited: [1], cycle: { day: 1 }, random: 23 })
    expect(entered.expedition?.startedAt).toBe(party.elapsedShifts)
    expect(readExploration(JSON.parse(JSON.stringify(entered.exploration)), entered.heroes)).toEqual(entered.exploration)
    const left = advanceExploration(entered, { kind: 'travel-room', hero: 1, door: data[0].entry.door })!
    const again = enterExploration(left, layouts, 99)!
    expect(again.exploration).toMatchObject({ visited: [1], scenes: 3, random: 23 })
    expect(JSON.stringify(layouts)).toBe(original)
  })

  it('enters from the exterior and keeps the explored rooms when the party roster changes outside', () => {
    const party = savedExploration(true)
    expect(enterExploration({ ...party, distanceFromTown: 7 })).toBeUndefined()
    const entry = enterExploration(party)!
    expect(enterExploration(entry)).toBeUndefined()
    expect(entry.exploration).toMatchObject({ visited: [1], scenes: 1 })
    expect(entry.expedition?.startedAt).toBe(party.elapsedShifts)
    const pick = advanceExploration(entry, { kind: 'door-pick', hero: 1, door: 2 })!
    const rolled = advanceExploration(pick, { kind: 'door-roll', choice: 'roll' })!
    const opened = advanceExploration(rolled, { kind: 'door-accept' })!
    const left = advanceExploration(opened, { kind: 'travel-room', hero: 1, door: 3 })!
    expect(left.exploration).toMatchObject({ outside: true, scenes: 3 })
    expect(left.distanceFromTown).toBe(8)
    expect(advanceExploration(left, { kind: 'travel-room', hero: 1, door: 3 })).toBeUndefined()
    const heroes = [{ id: 2, choices: { ...left.heroes[0].choices, name: 'Iara' } }]
    const saved = readExploration(JSON.parse(JSON.stringify(left.exploration)), heroes)!
    const again = enterExploration({ ...left, heroes, exploration: saved })!
    const room = again.exploration?.rooms[0]
    expect(room?.heroIds).toEqual([2])
    expect(room?.tokens.filter(({ heroId }) => heroId)).toEqual([expect.objectContaining({ heroId: 2, x: 1, y: 1 })])
    expect(room?.tokens.find(({ id }) => id === 2)?.door).toBe('open')
    expect(again.exploration?.rooms[1].tokens.find(({ id }) => id === 4)?.door).toBe('open')
  })

  it('unlocks both sides of a passage and retains the room on a return visit', () => {
    const party = savedExploration()
    const outbound = { kind: 'travel-room', hero: 1, door: 2 } as const
    expect(advanceExploration(party, outbound)).toBeUndefined()
    const started = advanceExploration(party, { kind: 'door-pick', hero: 1, door: 2 })!
    const rolled = advanceExploration(started, { kind: 'door-roll', choice: 'roll' })!
    const loading = readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)!
    const open = advanceExploration({ ...rolled, exploration: loading }, { kind: 'door-accept' })!
    expect(open.exploration?.rooms.map(({ tokens }) => tokens.find(({ door }) => door)?.door)).toEqual(['open', 'open'])
    expect(open.exploration?.scenes).toBe(1)
    const reached = advanceExploration(open, outbound)!
    expect(reached.exploration).toMatchObject({ current: 2, visited: [1, 2], scenes: 2 })
    expect(reached.exploration?.rooms[1].tokens).toContainEqual(expect.objectContaining({ heroId: 1, x: 1, y: 2 }))
    const returned = advanceExploration(reached, { kind: 'travel-room', hero: 1, door: 4 })!
    expect(returned.exploration).toMatchObject({ current: 1, visited: [1, 2], scenes: 3 })
    expect(returned.exploration?.progress).toBe(2)
    expect(encounterDangerDice(5)).toBe(1)
    expect(encounterDangerDice(6)).toBe(2)
    expect(encounterDangerDice(35)).toBe(6)
    expect(returned.exploration?.rooms[1].tokens.find(({ id }) => id === 8)).toEqual(party.exploration?.rooms[1].tokens[1])
    expect(advanceExploration(returned, { ...outbound, door: 4 })).toBeUndefined()
    expect(readExploration(JSON.parse(JSON.stringify(returned.exploration)), returned.heroes)).toEqual(JSON.parse(JSON.stringify(returned.exploration)))
  })

  it('counts attempts to damage a door only once, including a blow absorbed by Armor', () => {
    const party = savedExploration()
    const state = fixture('archer', 1)
    const door: GmToken = { id: 8, name: 'Porta', kind: 'object', symbol: 'door', color: 'ink', terrain: 'wall',
      door: 'closed', doorDurability: { hp: 4, armor: 6 }, x: 1, y: 2 }
    state.encounter.tokens.push(door)
    const prepared = advanceLeagueBattle(state, { kind: 'weapon', hero: 1, request: { ...sword, door: true } })!
    const rolled = advanceLeagueBattle(prepared, { kind: 'weapon-roll', choice: 'roll' })!
    const input = { ...party, battle: rolled, heroes: rolled.heroes }
    const outcome = advanceLeagueBattle(rolled, { kind: 'weapon-apply' })!
    expect(outcome.lastAttack?.hpLost).toBe(0)
    expect(outcome.doorDamageAttempts).toBe(1)
    const saved = saveExplorationBattle(input, outcome)
    expect(saved.exploration?.progress).toBe(1)
    expect(saveExplorationBattle(saved, outcome).exploration?.progress).toBe(1)
    const fatal = saveExplorationBattle({ ...input, exploration: { ...party.exploration!, progress: 35 } }, outcome)
    expect(fatal.exploration?.collapse).toMatchObject({ from: 35, cause: 'force' })
  })

  it('Mute guards the door only, Knock opens both faces and the old one-sided save needs a matching receipt', () => {
    const party = savedExploration()
    const cora = leagueReferenceParty()[4]
    party.heroes[0].choices = { ...cora, spells: { ...cora.spells, 'class-2': 'mute' } }
    party.exploration!.random = 15408
    const cast = { kind: 'knock-start', hero: 1, door: 2, delivery: 'touch' } as const
    const roll = { kind: 'knock-roll', choice: 'roll' } as const
    const confirm = { kind: 'knock-confirm' } as const
    const start = advanceExploration(party, { ...cast, spell: 'mute' })!
    expect(advanceExploration(start, { kind: 'knock-cancel' })?.exploration?.scenes).toBe(0)
    const pending = advanceExploration(start, roll)!
    expect(advanceExploration(pending, { kind: 'knock-cancel' })).toBeUndefined()
    const collapse = advanceExploration({ ...pending, exploration: { ...pending.exploration!, progress: 35 } }, confirm)!
    expect(collapse.exploration?.collapse).toMatchObject({ cause: 'mute', from: 35 })
    const held = advanceExploration(pending, { ...confirm, takeLuck: true })!
    expect(held.exploration?.silences?.[0].continual).toBeUndefined()
    expect(advanceExploration(held, { kind: 'mute-end', door: 2 })?.exploration?.silences).toHaveLength(0)
    const muted = advanceExploration(pending, confirm)!
    expect(muted.exploration?.silences).toEqual([{ hero: 1, door: 2, room: 1, continual: true }])
    const normal = advanceExploration(advanceExploration(advanceExploration(party, cast)!, roll)!, confirm)!
    expect(normal.exploration?.lastDoor).toMatchObject({ noise: true, knock: true })
    expect(normal.exploration?.rooms.map(r => r.tokens.find(t => t.door)?.door)).toEqual(['open', 'open'])
    const check = advanceExploration(advanceExploration(muted, cast)!, roll)!
    const rerolled = advanceExploration(check, { ...roll, choice: 'reroll-d20' })!
    const opened = advanceExploration(rerolled, confirm)!
    expect(opened.exploration).toMatchObject({ scenes: 2, progress: 2, lastDoor: { knock: true, noise: false, result: 'opened', quiet: true } })
    expect(opened.exploration?.random).toBe(rerolled.exploration?.random)
    const read = (e: unknown) => readExploration(JSON.parse(JSON.stringify(e)), opened.heroes)
    const doors = (room = opened.exploration) => room?.rooms.map(r => r.tokens.find(t => t.door)?.door)
    expect(doors()).toEqual(['open', 'open'])
    expect(doors(read(opened.exploration)!)).toEqual(['open', 'open'])
    const legacy = { ...opened.exploration!, rooms: [opened.exploration!.rooms[0], party.exploration!.rooms[1]] }
    expect(doors(legacy)).toEqual(['open', 'locked'])
    expect(read(legacy)?.rooms[1].tokens.find(t => t.door)?.door).toBe('open')
    expect(read({ ...legacy, lastDoor: undefined })).toBeUndefined()
    expect(read({ ...legacy, lastDoor: { door: 2, result: 'failed', noise: false, knock: true, brokenPick: false } })).toBeUndefined()
  })

  it('a muted door still spends time on a broken pick and a blow that cannot beat Armor', () => {
    const party = savedExploration()
    const room = party.exploration!
    room.silences = [{ room: 1, hero: 1, door: 2, continual: true }]
    room.random = 3240
    for (const map of room.rooms) map.tokens.find(t => t.door)!.doorDurability = { hp: 8, armor: 95 }
    const { choices } = party.heroes[0]
    choices.purchases.push({ id: 'longsword', quantity: 1 })
    choices.weapons = [{ item: 'longsword', copy: 1, grip: '2h' }]
    const hit = advanceExploration(party, { kind: 'door-break', hero: 1, door: 2, weapon: 'longsword-1' })!
    expect(hit.exploration).toMatchObject({ scenes: 1, progress: 1, lastDoor: { quiet: true, noise: false, hpLost: 0 } })
    choices.weapons = []
    const pick = advanceExploration(party, { kind: 'door-pick', hero: 1, door: 2 })!
    const tried = advanceExploration(pick, { kind: 'door-roll', choice: 'roll' })!
    const failed = advanceExploration(tried, { kind: 'door-accept' })!
    expect(failed.exploration).toMatchObject({ scenes: 1, progress: 1, lastDoor: { brokenPick: true, quiet: true, noise: false } })
  })

  it('breaks a locked passage from exploration and synchronizes its far side', () => {
    const party = savedExploration()
    party.exploration!.random = 3240
    for (const room of party.exploration!.rooms) {
      room.tokens.find(({ door }) => door)!.doorDurability = { hp: 8, armor: 1 }
    }
    const { choices } = party.heroes[0]
    choices.purchases.push({ id: 'longsword', quantity: 1 })
    choices.weapons = [{ item: 'longsword', copy: 1, grip: '2h' }]
    const command = { kind: 'door-break', hero: 1, door: 2, weapon: 'longsword-1' } as const
    const damaged = advanceExploration(party, command)!
    expect(damaged.exploration?.rooms.map((room) => room.tokens.find(({ door }) => door)?.doorDurability?.hp)).toEqual([6, 6])
    expect(damaged.exploration?.lastDoor?.hpLost).toBe(2)
    const collapsed = advanceExploration({ ...damaged, exploration: { ...damaged.exploration!, progress: 35 } }, command)!
    expect(collapsed.exploration?.collapse).toMatchObject({ cause: 'force', from: 35 })
    const parsed = readExploration(JSON.parse(JSON.stringify(collapsed.exploration)), collapsed.heroes)!
    expect(parsed.collapse?.cause).toBe('force')
    expect(readExploration({ ...parsed, collapse: { ...parsed.collapse, cause: 'toString' } }, collapsed.heroes)).toBeUndefined()
    const broken = advanceExploration(damaged, command)!
    expect(broken.exploration?.rooms.map((room) => room.tokens.find(({ door }) => door)?.door)).toEqual(['open', 'open'])
    expect(broken.exploration).toMatchObject({ progress: 2, scenes: 2, lastDoor: { result: 'broken', noise: true } })
    expect(readExploration(JSON.parse(JSON.stringify(broken.exploration)), broken.heroes)).toBeDefined()
  })

  it('requires defeating the designated opponent rather than a victory through surrender', () => {
    const entered = enterExploration(savedFinaleExploration())!
    const party = advanceExploration(entered, { kind: 'travel-room', hero: 1, door: 2 })!
    const { battle } = party
    const spared = { ...battle!, phase: 'victory' as const, surrendered: [8] }
    const left = leaveEncounter({ ...party, battle: spared })!
    const settled = settleExplorationBattle(left, spared)!
    expect(settled.exploration?.conclusion).toBeUndefined()
    expect(settled.expedition?.marks).toEqual([])
    settled.exploration!.rooms[1].enemies[0].morale = 5
    expect(readExploration(settled.exploration, settled.heroes)).toBeUndefined()
  })

  it('stabilizes the dungeon at the killing blow while remaining opposition continues to act', () => {
    const party = savedProceduralFinaleExploration()
    party.exploration!.generatedEncounters!.at(-1)!.finale!.profile = 'dungeonheart'
    const reached = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const battle = reached.battle!
    const heart = battle.encounter.enemies[0]
    const reinforcement = { ...heart, id: heart.id + 1, profileId: 'rust-monster', name: 'Rust Monster', hp: 22, maxHp: 22 }
    const marker = battle.encounter.tokens.find(({ enemyId }) => enemyId === heart.id)!
    const afterBlow = { ...battle, encounter: { ...battle.encounter, enemies: [{ ...heart, hp: 0 }, reinforcement],
      tokens: [...battle.encounter.tokens, { ...marker, id: 100, enemyId: reinforcement.id, x: marker.x - 1 }] },
    }
    expect(heart).toMatchObject({ profileId: 'dungeonheart', hp: 45 })
    const stabilized = saveExplorationBattle(reached, afterBlow)
    expect(stabilized.battle?.encounter.enemies).toEqual([{ ...heart, hp: 0 }, reinforcement])
    expect(stabilized.exploration?.conclusion).toEqual({
      completedAt: reached.elapsedShifts, heroes: [{ name: 'Lia', fallen: false }],
    })
    expect(stabilized.expedition?.marks).toEqual(['boss', 'quest'])
    expect(advanceExplorationClock(stabilized, 36)).toBe(stabilized)
    expect(readExploration(JSON.parse(JSON.stringify(stabilized.exploration)), stabilized.heroes)).toBeDefined()
    expect(saveExplorationBattle(stabilized, afterBlow)).toEqual(stabilized)
  })

  it('resumes an older Dungeonheart turn without rolling its reinforcement again', () => {
    const party = savedProceduralFinaleExploration()
    party.exploration!.generatedEncounters!.at(-1)!.finale!.profile = 'dungeonheart'
    const reached = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const battle = reached.battle!
    const heart = battle.encounter.enemies[0]
    const saved: LeagueBattle = { ...battle, phase: 'enemies',
      pending: { kind: 'context', enemy: heart.id, action: 'creature-1' },
      lastReinforcements: { round: 1, rolls: [{ summoner: heart.id, gate: 1 }] },
    }
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(saved)), saved.heroes, (hero) => hero as (typeof saved.heroes)[number])!
    const ended = advanceLeagueBattle(restored, { kind: 'resume-enemy-turn' })!
    expect(ended).toMatchObject({ phase: 'heroes', encounter: { time: { round: 2 } }, random: saved.random })
    expect(ended.lastReinforcements).toEqual(saved.lastReinforcements)
  })

  it('opens a different layout after the dawn return from a collapse', () => {
    const party = enterExploration(savedDailyExploration())!
    party.exploration!.progress = 35
    const collapsed = advanceExploration(party, { kind: 'explore-move', hero: 1, point: { x: 1, y: 2 } })!
    expect(collapsed.exploration?.collapse).toMatchObject({ dawn: 4 })
    const after = returnFromCollapse(collapsed)!
    expect(after.elapsedShifts).toBe(4)
    const approached = { ...after, distanceFromTown: 8 }
    const first = enterExploration(approached)!
    expect(first.exploration).toMatchObject({ progress: 1, scenes: 1, visited: [1], cycle: { day: 2 } })
    expect(first.exploration?.collapse).toBeUndefined()
    expect(first.exploration?.rooms[0]).toMatchObject({ name: 'Galeria do poço', columns: 8 })
    expect(first.exploration?.random).not.toBe(collapsed.exploration?.random)
    expect(enterExploration(approached)).toEqual(first)
    expect(readExploration(JSON.parse(JSON.stringify(first.exploration)), first.heroes)).toEqual(
      JSON.parse(JSON.stringify(first.exploration)))
    first.exploration!.cycle!.layouts[1].passages = []
    expect(readExploration(first.exploration, first.heroes)).toBeUndefined()
  })

  it('resolves a collapse at 36 segments and restores the party once at the next dawn', () => {
    const party = savedExploration()
    party.exploration!.progress = 35
    party.heroes[0].choices.tracking!.fatigue = 2
    party.expedition = { startedAt: 1, marks: ['discovery'] }
    const collapse = advanceExploration(party, { kind: 'explore-move', hero: 1, point: { x: 1, y: 2 } })!
    expect(collapse.exploration).toMatchObject({ progress: 36, collapse: { dawn: 4 } })
    expect(collapse.heroes[0]).toMatchObject({ fallen: true, choices: { tracking: { hp: 0, fatigue: 2 } } })
    expect(collapse.elapsedShifts).toBe(2)
    expect(advanceExploration(collapse, { kind: 'explore-move', hero: 1, point: { x: 1, y: 3 } })).toBeUndefined()
    const next = returnFromCollapse(JSON.parse(JSON.stringify(collapse)))!
    expect(next).toMatchObject({ distanceFromTown: 0, elapsedShifts: 4,
      exploration: { outside: true, collapse: { dawn: 4, returned: true } }, lastExpedition: { returnedAt: 4, marks: ['discovery'] } })
    expect(next.heroes[0].fallen).toBeUndefined()
    const sheet = deriveCharacter(next.heroes[0].choices)
    expect(next.heroes[0].choices.tracking).toMatchObject({ hp: sheet.hp, fatigue: 2 })
    expect(returnFromCollapse(next)).toBeUndefined()
    expect(readExploration(next.exploration, next.heroes)).toBeDefined()
  })

  it('reunites a dungeon casualty at dawn in Llerirell without reviving a casualty from the road', () => {
    const party = savedPatrolExploration()
    const [hero] = party.heroes
    party.heroes.push({ ...hero, id: 2, choices: { ...hero.choices, name: 'Iara' } },
      { ...hero, id: 3, fallen: true, choices: { ...hero.choices, name: 'Raul', tracking: { hp: 0 } } })
    const entered = advanceExploration(party, { kind: 'travel-room', hero: 1, door: 2 })!
    const battle = entered.battle!
    const [first, ...others] = battle.heroes
    const fallen = { ...first, fallen: true as const, choices: { ...first.choices, tracking: { hp: 0, fatigue: 2 } } }
    const loss = saveExplorationBattle(entered, { ...battle, heroes: [fallen, ...others] })
    expect(loss.heroes.map(({ dungeonDeathDawn }) => dungeonDeathDawn)).toEqual([4, undefined, undefined])
    const onRoad = { ...loss, battle: undefined, distanceFromTown: 2, exploration: { ...loss.exploration!, outside: true as const } }
    const beforeDawn = arriveFromExpedition(onRoad, 0)
    expect(advanceTownTime(beforeDawn, 1)!.heroes[0].fallen).toBe(true)
    const atDawn = advanceTownTime(onRoad, 2)!
    expect(atDawn.heroes[0].fallen).toBe(true)
    const reunited = arriveFromExpedition(atDawn, 0)
    expect(reunited.heroes[0].fallen).toBeUndefined()
    expect(reunited.heroes[0].dungeonDeathDawn).toBeUndefined()
    expect(reunited.heroes[0].choices.tracking).toMatchObject({ hp: deriveCharacter(first.choices).hp, fatigue: 2 })
    expect(reunited.heroes[2].fallen).toBe(true)
    expect(reunited.lastDawn).toEqual({ shift: 4, healing: [{ hero: first.id, name: first.choices.name, restored: deriveCharacter(first.choices).hp }] })
    expect(advanceTownTime(reunited, 1)?.lastDawn).toBeUndefined()
    expect(advanceTownTime(beforeDawn, 2)!.heroes).toEqual(reunited.heroes)
    const travelingAtDawn = advanceTownTime(beforeDawn, 2, true)!
    expect(travelingAtDawn.heroes[0].fallen).toBe(true)
    expect(returnFromDungeonDefeat(loss)).toBeUndefined()
  })

  it('restores settled combat into the same room and does not reopen on a later visit', () => {
    const initial = savedExploration()
    const exploration = initial.exploration!
    for (const room of exploration.rooms) room.tokens = room.tokens.map((token) => token.door
      ? { ...token, door: 'open', terrain: undefined } : token)
    const room = exploration.rooms[1]
    room.enemies = [{ id: 8, name: 'Sentinela', profileId: 'archer', hp: 1, maxHp: 1, armor: 0, morale: null, attacks: '', conditions: ['paralyzed'] }]
    room.tokens.push({ id: 9, enemyId: 8, name: 'Sentinela', kind: 'enemy', color: 'red', symbol: 'skull', x: 2, y: 2 })
    const entered = advanceExploration(initial, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(entered.battle?.encounter.id).toBe(2)
    const retreat = advanceLeagueBattle(entered.battle!, { kind: 'withdraw' })!
    expect(retreat.phase).toBe('withdrawn')
    const escaped = settleExplorationBattle(leaveEncounter({ ...entered, battle: retreat })!, retreat)!
    expect(escaped.exploration?.current).toBe(1)
    expect(escaped.exploration?.rooms[1].enemies[0].hp).toBe(1)
    expect(advanceExploration(escaped, { kind: 'travel-room', hero: 1, door: 2 })?.battle?.encounter.id).toBe(2)
    const wounded = { ...entered.battle!, phase: 'victory' as const,
      encounter: { ...entered.battle!.encounter, enemies: [{ ...room.enemies[0], hp: 0 }] } }
    const archived = leaveEncounter({ ...entered, battle: wounded })!
    const settled = settleExplorationBattle(archived, wounded)!
    expect(settled.exploration?.rooms[1].enemies[0].hp).toBe(0)
    const returned = advanceExploration(settled, { kind: 'travel-room', hero: 1, door: 4 })!
    const revisited = advanceExploration(returned, { kind: 'travel-room', hero: 1, door: 2 })!
    expect(revisited.exploration?.current).toBe(2)
    expect(revisited.battle).toBeUndefined()
  })

  it('lets a nearby Hero open a closed door without spending an Action or rolling', () => {
    const state = fixture()
    const door: GmToken = { id: 5, name: 'Porta', kind: 'object', symbol: 'door', color: 'ink', terrain: 'wall', door: 'closed', x: 1, y: 2 }
    state.encounter.tokens.push(door)
    const command = { kind: 'door-open', hero: 1, door: 5 } as const
    const atDoor = (battle: LeagueBattle) => leagueBattleMoves(battle, 1, 'walk').some(({ x, y }) => x === 1 && y === 2)
    expect(atDoor(state)).toBe(false)
    const opened = advanceLeagueBattle(state, command)!
    expect(opened.encounter.acted?.heroIds).toEqual([])
    expect(opened.random).toBe(state.random)
    expect(atDoor(opened)).toBe(true)
    expect(advanceLeagueBattle(opened, command)).toBeUndefined()
    expect(advanceLeagueBattle({ ...state, encounter: { ...state.encounter, tokens: state.encounter.tokens.map((token) =>
      token === door ? { ...token, x: 6 } : token) } }, command)).toBeUndefined()
  })

  it.each([15500, 1])('persists a Finesse check on a locked door and consumes the pick only on failure with seed %i', (seed) => {
    const state = fixture('archer', seed)
    const hero = state.heroes[0]
    state.encounter.tokens.push({ id: 5, name: 'Porta', kind: 'object', symbol: 'door', color: 'ink', terrain: 'wall', door: 'locked', x: 1, y: 2 })
    const command = { kind: 'door-pick', hero: 1, door: 5 } as const
    expect(advanceLeagueBattle(state, command)).toBeUndefined()
    expect(advanceLeagueBattle(state, { ...command, kind: 'door-open' })).toBeUndefined()
    hero.choices.purchases?.push({ id: 'lockpick', quantity: 1 })
    const prepared = advanceLeagueBattle(state, command)!
    const rolled = advanceLeagueBattle(prepared, { kind: 'door-roll', choice: 'roll' })!
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => hero)!
    expect(advanceLeagueBattle(resumed, { kind: 'door-cancel' })).toBeUndefined()
    const success = seed === 15500
    const applied = advanceLeagueBattle(resumed, { kind: 'door-accept', ...(success && { takeLuck: true }) })!
    expect(applied.lastDoor).toEqual({ door: 5, result: success ? 'opened' : 'failed', noise: !success, brokenPick: !success })
    expect(applied.encounter.acted?.heroIds).toEqual([1])
    expect(applied.encounter.tokens.find(({ id }) => id === 5)).toMatchObject({ door: success ? 'open' : 'locked' })
    const pick = deriveCharacter(applied.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'lockpick')
    expect(pick?.carried ?? 0).toBe(Number(success))
    expect(advanceLeagueBattle(applied, { kind: 'door-accept' })).toBeUndefined()
  })

  it('uses object Armor on an automatic weapon hit and opens the passage after a saved damage roll', () => {
    const state = fixture('archer', 10492)
    state.encounter.tokens.push({ id: 8, name: 'Porta', kind: 'object', symbol: 'door', color: 'ink', terrain: 'wall',
      door: 'locked', doorDurability: { hp: 4, armor: 2 }, x: 1, y: 2 })
    const prepared = advanceLeagueBattle(state, { kind: 'weapon', hero: 1, request: { ...sword, door: true } })!
    const rolled = advanceLeagueBattle(prepared, { kind: 'weapon-roll', choice: 'roll' })!
    expect(rolled.pending?.kind === 'weapon' && rolled.pending.attack.check).toBeUndefined()
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => rolled.heroes[0])!
    const outcome = advanceLeagueBattle(resumed, { kind: 'weapon-apply' })!
    expect(outcome.lastAttack).toMatchObject({ hpLost: 4, defeated: true, door: true })
    expect(outcome.lastDoor).toEqual({ door: 8, result: 'broken', noise: true, brokenPick: false })
    expect(outcome.encounter.enemies[0].hp).toBe(18)
    expect(outcome.encounter.tokens.find(({ id }) => id === 8)?.door).toBe('open')
    expect(leagueBattleMoves(outcome, 1, 'walk')).toContainEqual(expect.objectContaining({ x: 1, y: 2 }))
  })

  it('Doom blocks immediate healing without wasting a dose and still steps the regeneration die', () => {
    const state = fixture('archer', 1)
    state.encounter.enemies[0].conditions = ['paralyzed']
    const hero = state.heroes[0]
    hero.choices.purchases = [...hero.choices.purchases ?? [], { id: 'potion-healing-i', quantity: 1 }]
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1, regenerationPotion: { id: 'potion-regeneration-ii', die: 6 } }
    state.effects[1] = [{ id: 1, name: 'doom', timing: 'round', remaining: 1 }]
    const drink = { kind: 'recovery', hero: 1, key: 'potion-healing-i' } as const
    expect(advanceLeagueBattle(state, drink)).toBeUndefined()
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.heroes[0].choices.tracking).toMatchObject({ hp: 1, regenerationPotion: { die: 4 } })
    expect(next.lastRegeneration?.[0].restored).toBe(0)
    expect(advanceLeagueBattle(next, drink)?.lastRecovery?.restored).toBeGreaterThan(0)
  })

  it('charges the Action and dose for a healing potion even when Sickened cancels all healing', () => {
    const state = fixture('archer', 1)
    const hero = state.heroes[0]
    hero.choices.purchases = [...hero.choices.purchases ?? [], { id: 'potion-healing-i', quantity: 2 }]
    hero.choices.tracking = { ...hero.choices.tracking, hp: 2, conditions: [{ id: 'sickened', note: '' }] }
    const command = { kind: 'recovery', hero: 1, key: 'potion-healing-i' } as const
    const used = advanceLeagueBattle(state, command)!
    expect(used.lastRecovery).toMatchObject({ resource: 'hp', restored: 0, penalty: 2, roll: { groups: [{ dice: [[1]] }] } })
    expect(used.heroes[0].choices.tracking?.hp).toBe(2)
    expect(used.encounter.acted?.heroIds).toEqual([1])
    expect(deriveCharacter(used.heroes[0].choices).gear.lines.find(({ item }) => item.id === command.key)?.carried).toBe(1)
    expect(advanceLeagueBattle(used, command)).toBeUndefined()
    expect(used.random).not.toBe(state.random)
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'action' })!
    const interrupted = advanceLeagueBattle(held, { kind: 'end-turn' })!
    const resumed = advanceLeagueBattle(interrupted, command)!
    expect(resumed.pending).toMatchObject({ kind: 'defense', exchange: { random: resumed.random, reaction: undefined } })
    expect(resumed.random).toBe(used.random)
  })

  it('uses the Alchemist potency dice and applies the Mana potion lock outside combat', () => {
    const alchemist = { id: 1, choices: { ...advancedPlayClass('alchemist', 4), purchases: [{ id: 'potion-healing-i', quantity: 1 }],
      tracking: { hp: 1, conditions: [{ id: 'sickened' as const, note: '' }] } } }
    const healed = drinkLeagueRecovery(alchemist, 'potion-healing-i', 13347)!
    expect(healed.receipt).toMatchObject({ penalty: 4, roll: { groups: [{ dice: [[6, 2]], damage: { fixed: 2 } }] } })
    expect(healed.hero.choices.tracking?.hp).toBe(1 + healed.receipt.restored)
    const wizard = { id: 2, choices: { ...advancedPlayClass('wizard', 4), purchases: [{ id: 'potion-mana-i', quantity: 2 }], tracking: { mana: 0 } } }
    const party = { version: 1 as const, heroes: [wizard], distanceFromTown: 2, elapsedShifts: 3 }
    const restored = usePartyRecovery(party, 2, 'potion-mana-i', 1)!
    expect(restored).toMatchObject({ elapsedShifts: 3, lastRecovery: { resource: 'mana', restored: 2, penalty: 0 },
      heroes: [{ choices: { tracking: { mana: 2, manaPotionLocked: true } } }] })
    expect(usePartyRecovery(restored, 2, 'potion-mana-i', 1)).toBeUndefined()
    expect(deriveCharacter(restored.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'potion-mana-i')?.carried).toBe(1)
  })

  it('uses an Action to start Regeneration and steps the same die that rolls healing after the round', () => {
    const state = fixture('archer', 1)
    state.encounter.enemies[0].conditions = ['paralyzed']
    const hero = state.heroes[0]
    hero.choices.purchases = [...hero.choices.purchases ?? [], { id: 'potion-regeneration-ii', quantity: 2 }]
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1, conditions: [{ id: 'sickened', note: '' }] }
    const drink = { kind: 'recovery', hero: 1, key: 'potion-regeneration-ii' } as const
    const active = advanceLeagueBattle(state, drink)!
    expect(active.heroes[0].choices.tracking).toMatchObject({ hp: 1, regenerationPotion: { id: drink.key, die: 6 } })
    expect(active.encounter.acted?.heroIds).toEqual([1])
    expect(active.random).toBe(state.random)
    const next = advanceLeagueBattle(JSON.parse(JSON.stringify(active)), { kind: 'end-turn' })!
    expect(next.heroes[0].choices.tracking).toMatchObject({ hp: 1, regenerationPotion: { die: 4 } })
    expect(next.lastRegeneration).toMatchObject([{ restored: 0, penalty: 2, roll: { groups: [{ sides: 6, dice: [[1]] }] } }])
    expect(advanceLeagueBattle(next, drink)).toBeUndefined()
    const fatal: LeagueBattle = { ...next, random: 1, effects: { 1: [{ id: 1, name: '', condition: 'sickened', timing: 'round', die: 4,
      endsCondition: true, sicknessDamage: { interval: 1, untilRoll: 1 } }] } }
    const fallen = advanceLeagueBattle(fatal, { kind: 'end-turn' })!
    expect(fallen.phase).toBe('defeat')
    expect(fallen.lastRegeneration).toBeUndefined()
    const done = advanceLeagueBattle(next, { kind: 'end-turn' })!
    expect(done.heroes[0].choices.tracking?.regenerationPotion).toBeUndefined()
    expect(done.lastRegeneration).toMatchObject([{ restored: 0, roll: { groups: [{ sides: 4, dice: [[1]] }] } }])
    expect(deriveCharacter(done.heroes[0].choices).gear.lines.find(({ item }) => item.id === drink.key)?.carried).toBe(1)
  })
  it('uses the Burning Countdown Die for damage at turn start and lets the Hero spend an Action to douse it', () => {
    const state = fixture('mage-fire', 16384)
    const incoming = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(incoming)
    expect(incoming.pending).toMatchObject({ exchange: { area: { geometry: { sizeFeet: 20 } } } })
    const rolled = advanceLeagueBattle(incoming, { kind: 'save-roll', key, choice: 'roll' })!
    const confirmed = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    const next = advanceLeagueBattle(confirmed, { kind: 'save-apply', key })!
    expect(next.phase).toBe('heroes')
    expect(next.lastBurn).toEqual({ round: 2, hits: [{ hero: 1, damage: 1 }] })
    expect(next.effects[1]).toMatchObject([{ condition: 'burning', burnSource: 8, timing: 'turn-start', die: 4, lastRoll: 1 }])
    expect(leagueBattleHeroes(next)[0].hp).toBe(leagueBattleHeroes(state)[0].hp! - next.lastDefense!.receipt.confirmedDamage - 1)
    const doused = advanceLeagueBattle(JSON.parse(JSON.stringify(next)), { kind: 'douse', hero: 1 })!
    expect(doused.effects[1]).toEqual([])
    expect(leagueBattleHeroes(doused)[0].conditions).not.toContain('burning')
    expect(doused.encounter.acted?.heroIds).toEqual([1])
    expect(advanceLeagueBattle(doused, attack)).toBeUndefined()
    expect(doused.random).toBe(next.random)
    const exited = leaveEncounter({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes: next.heroes,
      battle: { ...next, phase: 'victory' } })!
    expect(exited.heroes[0].choices.tracking?.conditions).toEqual([])
    expect(exited.heroes[0].choices.tracking?.hp).toBe(next.heroes[0].choices.tracking?.hp)
  })

  it('keeps one Burning die per source, stacks different sources and removes Burning after the last die ends', () => {
    const [hero] = leagueBattleHeroes(fixture())
    const first = { id: 1, condition: 'burning', name: '', timing: 'round', die: 4, endsCondition: true } as const
    const lit = recordLeagueBurn({ ...hero, hp: 30, conditions: ['burning'], effects: [first] }, [], 8, 4)
    const second = { ...first, id: 2, die: 6 as const }
    const refreshed = recordLeagueBurn({ ...lit, effects: [...lit.effects!, second] }, lit.effects!, 8, 6)
    expect(refreshed.effects).toMatchObject([{ die: 6, burnSource: 8 }])
    const stacked = recordLeagueBurn({ ...refreshed, effects: [...refreshed.effects!, { ...first, id: 2 }] }, refreshed.effects!, 9, 4)
    const dice = leagueDice(1)
    const tick = startLeagueBurnTurn(stacked, dice)
    expect(tick.damage).toBe(2)
    expect(tick.enemySources).toEqual([8, 9])
    expect(tick.actor.effects).toMatchObject([{ die: 4, burnSource: 8 }])
    const last = startLeagueBurnTurn(tick.actor, leagueDice(1))
    expect(last).toMatchObject({ damage: 1, actor: { hp: 27, effects: [], conditions: [] } })
  })

  it('rolls damaging sickness once per round and carries the Countdown Die into the next fight', () => {
    const state = fixture('triffid', 4)
    const incoming = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(incoming)
    const rolled = advanceLeagueBattle(incoming, { kind: 'save-roll', key, choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    const next = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(next.lastSickness).toEqual({ round: 2, hits: [{ hero: 1, damage: 2 }] })
    expect(next.lastDefense?.receipt.confirmedDamage).toBe(0)
    expect(next.effects[1]).toMatchObject([{ condition: 'sickened', die: 4, lastRoll: 2, sicknessDamage: { interval: 1, untilRoll: 1 } }])
    const exited = leaveEncounter({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes: next.heroes,
      battle: { ...next, phase: 'victory' } })!
    const heroes = JSON.parse(JSON.stringify(exited.heroes)) as typeof exited.heroes
    expect(heroes[0].sickness).toEqual(next.effects[1])
    const started = beginLeagueBattle(next.encounter, heroes, next.random)!
    expect(started.effects[1]).toEqual(next.effects[1])
    expect(started.heroes[0].sickness).toBeUndefined()
  })

  it('waits six completed rounds between minute-based sickness rolls after a failed secondary Save', () => {
    const state = fixture('snake-pit-viper', 141)
    const incoming = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(incoming)
    const primary = advanceLeagueBattle(incoming, { kind: 'save-roll', key, choice: 'roll' })!
    const bite = advanceLeagueBattle(primary, { kind: 'save-accept', key })!
    const secondary = advanceLeagueBattle(bite, { kind: 'save-roll', key, choice: 'roll' })!
    const poison = advanceLeagueBattle(secondary, { kind: 'save-accept', key })!
    const next = advanceLeagueBattle(poison, { kind: 'save-apply', key })!
    expect(next.lastSickness).toBeUndefined()
    expect(next.effects[1]).toMatchObject([{ condition: 'sickened', die: 6, sicknessDamage: { interval: 6, untilRoll: 5, poison: true } }])
    let [hero] = leagueBattleHeroes(next)
    const dice = leagueDice(1)
    for (let count = 4; count >= 1; count--) {
      const step = finishLeagueSicknessRound(hero, dice)
      expect(step.damage).toBe(0)
      expect(step.actor.effects?.[0].sicknessDamage?.untilRoll).toBe(count)
      hero = step.actor
    }
    expect(dice.state).toBe(1)
    expect(finishLeagueSicknessRound(hero, dice)).toMatchObject({ damage: 1, actor: {
      hp: hero.hp! - 1, effects: [{ die: 4, sicknessDamage: { interval: 6, untilRoll: 6 } }],
    } })
  })

  it('uses exactly one carried Antitoxin and preserves sickness from a different cause', () => {
    const state = fixture()
    const hero = state.heroes[0]
    hero.choices.purchases = [...hero.choices.purchases ?? [], { id: 'antitoxin', quantity: 2 }]
    hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'sickened', note: '' }] }
    const otherSickness = { id: 1, name: '', condition: 'sickened', timing: 'round', endsCondition: true, die: 4,
      sicknessDamage: { interval: 1, untilRoll: 1 } } as const
    const venom = { ...otherSickness, id: 2, die: 6, sicknessDamage: { interval: 6, untilRoll: 4, poison: true } } as const
    state.effects[1] = [otherSickness, venom]
    const [ailing] = leagueBattleHeroes(state)
    const ticked = finishLeagueSicknessRound({ ...ailing,
      effects: [otherSickness, { ...venom, sicknessDamage: { ...venom.sicknessDamage, untilRoll: 1 } }] }, leagueDice(1))
    expect(ticked).toMatchObject({ damage: 1, actor: { effects: [{ id: 2, die: 4, sicknessDamage: { untilRoll: 6 } }] } })
    const carried = (choices: typeof hero.choices) => deriveCharacter(choices).gear.lines.find(({ item }) => item.id === 'antitoxin')?.carried
    const treated = advanceLeagueBattle(state, { kind: 'antitoxin', hero: 1 })!
    expect(carried(treated.heroes[0].choices)).toBe(1)
    expect(treated.effects[1]).toEqual([otherSickness])
    expect(treated.encounter.acted?.heroIds).toEqual([1])
    expect(leagueBattleHeroes(treated)[0].conditions).toContain('sickened')
    expect(advanceLeagueBattle(treated, { kind: 'antitoxin', hero: 1 })).toBeUndefined()
    expect(advanceLeagueBattle({ ...state, effects: { 1: [otherSickness] } }, { kind: 'antitoxin', hero: 1 })).toBeUndefined()

    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'action' })!
    const interrupted = advanceLeagueBattle(held, { kind: 'end-turn' })!
    expect(interrupted.pending).toMatchObject({ exchange: { held: 'action', reaction: 1 } })
    const resumed = advanceLeagueBattle(interrupted, { kind: 'antitoxin', hero: 1 })!
    expect(resumed.pending).toMatchObject({ kind: 'defense', exchange: { reaction: undefined, held: undefined } })
    expect(resumed.holds).toEqual([])
    expect(carried(resumed.heroes[0].choices)).toBe(1)
    expect(resumed.effects[1]).toEqual([otherSickness])

    const outside = { version: 1, elapsedShifts: 0, distanceFromTown: 0, heroes: [{ ...hero, sickness: [venom] }] } as const
    const treatedOutside = usePartyAntitoxin({ ...outside, heroes: [...outside.heroes] }, 1)!
    expect(treatedOutside.elapsedShifts).toBe(0)
    expect(treatedOutside.heroes[0].sickness).toBeUndefined()
    expect(treatedOutside.heroes[0].choices.tracking?.conditions).toEqual([])
    expect(carried(treatedOutside.heroes[0].choices)).toBe(1)
  })

  it('resolves both groups and resumes the same defense before starting the next round', () => {
    const state = fixture()
    const windup = advanceLeagueBattle(state, attack)!
    expect(advanceLeagueBattle(windup, { kind: 'end-turn' })).toBeUndefined()
    const rolled = advanceLeagueBattle(windup, { kind: 'weapon-roll', choice: 'roll' })!
    const ready = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const landed = advanceLeagueBattle(ready, { kind: 'weapon-apply' })!
    expect(landed.encounter.enemies[0].hp).toBeLessThan(18)
    expect(advanceLeagueBattle(landed, attack)).toBeUndefined()
    const opposition = advanceLeagueBattle(landed, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const saved = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll' })!
    const restored: LeagueBattle = JSON.parse(JSON.stringify(saved))
    expect(restored).toEqual(saved)
    expect(advanceLeagueBattle(restored, { kind: 'save-roll', key, choice: 'roll' })).toBeUndefined()
    const confirmed = advanceLeagueBattle(restored, { kind: 'save-accept', key })!
    const next = advanceLeagueBattle(confirmed, { kind: 'save-apply', key })!
    expect(next.phase).toBe('heroes')
    expect(next.encounter.time.round).toBe(2)
    expect(next.encounter.acted).toEqual({ heroIds: [], enemyIds: [] })
    expect(next.encounter.enemies[0].hp).toBe(landed.encounter.enemies[0].hp)
    expect(advanceLeagueBattle(next, { kind: 'save-apply', key })).toBeUndefined()
  })

  it('spends a Move in portions, lets Rush consume the Action, and prevents moving after skipping it', () => {
    const state = fixture()
    const first = advanceLeagueBattle(state, { kind: 'move', hero: 1, point: { x: 1, y: 2 }, mode: 'walk' })!
    const second = advanceLeagueBattle(first, { kind: 'move', hero: 1, point: { x: 2, y: 2 }, mode: 'walk' })!
    expect(second.encounter.tokens[0]).toMatchObject({ x: 2, y: 2, movement: { spent: 10 } })
    expect(advanceLeagueBattle(second, { kind: 'skip-move', hero: 1 })).toBeUndefined()
    const rushed = advanceLeagueBattle(second, { kind: 'rush', hero: 1 })!
    expect(rushed.encounter.acted?.heroIds).toEqual([1])
    expect(rushed.encounter.tokens[0].movement?.extra).toBeGreaterThan(0)
    expect(advanceLeagueBattle(rushed, attack)).toBeUndefined()
    const skipped = advanceLeagueBattle(state, { kind: 'skip-move', hero: 1 })!
    expect(advanceLeagueBattle(skipped, { kind: 'move', hero: 1, point: { x: 1, y: 2 }, mode: 'walk' })).toBeUndefined()
    expect(advanceLeagueBattle(skipped, attack)).toBeDefined()
  })

  it('permits a weapon reaction from a critical Save even after that Hero spent their regular Action', () => {
    const state = fixture('bat-giant', 62)
    const rolled = advanceLeagueBattle(advanceLeagueBattle(state, attack)!, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    expect(accepted.checkMarks).toBeUndefined()
    const missed = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(missed.lastAttack?.hpLost).toBe(0)
    expect(missed.checkMarks).toEqual(['failed'])
    const opposition = advanceLeagueBattle(missed, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const check = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll' })!
    const critical = advanceLeagueBattle(check, { kind: 'save-accept', key, benefit: 'avoid' })!
    const reaction = advanceLeagueBattle(critical, { kind: 'save-apply', key })!
    expect(reaction).toMatchObject({ phase: 'enemies', pending: { kind: 'defense', exchange: { reaction: 1 } } })
    const windup = advanceLeagueBattle(reaction, attack)!
    const rolledReaction = advanceLeagueBattle(windup, { kind: 'weapon-roll', choice: 'roll' })!
    const beforeApply = advanceLeagueBattle(rolledReaction, { kind: 'weapon-accept' })!
    const next = advanceLeagueBattle(beforeApply, { kind: 'weapon-apply' })!
    expect(next.heroes[0].choices.tracking?.hp).toBe(4)
    expect(next.phase).toBe('heroes')
    expect(next.encounter.time.round).toBe(2)
    expect(advanceLeagueBattle(next, { kind: 'decline-reaction', hero: 1 })).toBeUndefined()
  })

  it('rolls every equipped Defense die, keeps the highest and applies the chosen critical reduction only once', () => {
    const state = fixture()
    const hero = state.heroes[0]
    hero.choices = { ...hero.choices,
      purchases: [{ id: 'shield', quantity: 1 }, { id: 'greatshield', quantity: 1 }, { id: 'spiked-shield', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }, { item: 'greatshield', copy: 1, grip: '1h', hand: 'right' }],
    }
    const opposition = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    expect(advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll', weapon: 'spiked-shield-1' })).toBeUndefined()
    const rolled = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll', weapon: 'greatshield-1' })!
    expect(rolled.pending).toMatchObject({ exchange: { guardWeapon: 'greatshield-1', roll: { groups: [{ dice: [[20]] }] } } })
    expect(advanceLeagueBattle(rolled, { kind: 'save-accept', key, benefit: 'avoid' })).toBeUndefined()
    const accepted = advanceLeagueBattle(JSON.parse(JSON.stringify(rolled)), { kind: 'save-accept', key, benefit: 'reduce' })!
    expect(accepted.pending).toMatchObject({ exchange: { queue: [{ defense: 'guard', outcome: 'critical' }] } })
    const result = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    const dice = result.lastDefense!.guard!.groups
    expect(dice.map(({ sides }) => sides)).toEqual([4, 6])
    const highest = Math.max(...dice.flatMap(({ dice: groups }) => groups.flat()))
    expect(result.lastDefense?.receipt.reduction).toBe(highest + 4)
    expect(result.phase).toBe('heroes')
    expect(advanceLeagueBattle(result, { kind: 'save-apply', key })).toBeUndefined()
  })

  it('retains the attack dice when damage gets past a shield and requires a secondary Save', () => {
    const state = fixture('bat-giant', 12048)
    const hero = state.heroes[0]
    hero.choices = { ...hero.choices, purchases: [{ id: 'shield', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }] }
    const opposition = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const rolled = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll', weapon: 'shield-1' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    expect(accepted.pending).toMatchObject({ exchange: { queue: [{ defense: 'guard', outcome: 'pass', reduction: 1 }] } })
    const exposed = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(exposed.pending).toMatchObject({ exchange: { queue: [{ rawDamage: expect.any(Number) }], incoming: { damage: { groups: expect.any(Array) } } } })
    expect(exposed.heroes[0].choices.tracking?.hp).toBe(4)
    expect(advanceLeagueBattle(exposed, { kind: 'save-apply', key })).toBeUndefined()
    const check = advanceLeagueBattle(JSON.parse(JSON.stringify(exposed)), { kind: 'save-roll', key, choice: 'roll' })!
    const confirmed = advanceLeagueBattle(check, { kind: 'save-accept', key })!
    expect(confirmed.checkMarks).toBeUndefined()
    const applied = advanceLeagueBattle(confirmed, { kind: 'save-apply', key })!
    expect(applied.lastDefense?.receipt).toMatchObject({ confirmedDamage: expect.any(Number), secondary: 'fail', confirmedCondition: 'sickened' })
    expect(applied.checkMarks).toEqual(['failed'])
    expect(applied.random).toBe(confirmed.random)
    expect(applied.heroes[0].choices.tracking?.hp).toBeLessThan(4)
  })

  it('settles a victory as soon as the last opponent falls', () => {
    const state = fixture()
    state.encounter.enemies[0].hp = 1
    const rolled = advanceLeagueBattle(advanceLeagueBattle(state, attack)!, { kind: 'weapon-roll', choice: 'roll' })!
    const chosen = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const victory = advanceLeagueBattle(chosen, { kind: 'weapon-apply' })!
    expect(victory.phase).toBe('victory')
    expect(victory.encounter.time.round).toBe(1)
    expect(advanceLeagueBattle(victory, { kind: 'end-turn' })).toBeUndefined()
  })

  it('keeps earlier casualties on the board without rolling Morale on an immune hit after reload', () => {
    const { encounter, heroes, random } = fixture('skeleton', 11000)
    const [foe] = encounter.enemies
    Object.assign(foe, { hp: 4, maxHp: 4, morale: 12 })
    encounter.enemies.push({ ...foe, id: 9, hp: 0, remains: 'natural' })
    encounter.tokens.push({ ...encounter.tokens[1], id: 3, enemyId: 9, x: 3 })
    const saved = JSON.parse(JSON.stringify(beginLeagueBattle(encounter, heroes, random)))
    const reload = (raw: unknown) => readLeagueBattle(raw, heroes, () => heroes[0])
    expect(reload({ ...saved, priorCasualties: [8] })).toBeUndefined()
    expect(reload({ ...saved, priorCasualties: [9, 9] })).toBeUndefined()
    const resumed = reload(saved)!
    expect(resumed.priorCasualties).toEqual([9])
    const rolled = advanceLeagueBattle(advanceLeagueBattle(resumed, attack)!, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    const settled = accepted.pending ? advanceLeagueBattle(accepted, { kind: 'weapon-apply' })! : accepted
    expect(settled.encounter.enemies.map(enemy => enemy.hp)).toEqual([4, 0])
    expect(settled.encounter.moraleRecords).toBeUndefined()
    const dice = leagueDice(random)
    dice.roll([{ sides: 20, count: 1 }])
    expect(settled.random).toBe(dice.state)
  })

  it('checks a group after its first loss and keeps surrendered creatures alive on the map', () => {
    const state = fixture()
    const [foe] = state.encounter.enemies
    Object.assign(foe, { hp: 1, group: 'watch', morale: 6 })
    state.encounter.enemies.push(
      { ...foe, id: 9, name: 'Sentry', hp: 18 },
      { ...foe, id: 10, name: 'Berserker', hp: 18, conditions: ['berserk'] },
      { ...foe, id: 11, name: 'Scout', hp: 18, group: 'scouts' },
      { ...foe, id: 12, name: 'Bystander', hp: 18, morale: 12, kind: 'npc' },
    )
    state.encounter.tokens.push(...[9, 10, 11, 12].map((id, index): GmToken => ({ id, enemyId: id,
      name: state.encounter.enemies[index + 1].name, kind: id === 12 ? 'npc' : 'enemy', x: 4 + index, y: 1, color: 'red', symbol: 'skull' })))
    const rolled = advanceLeagueBattle(advanceLeagueBattle(state, attack)!, { kind: 'weapon-roll', choice: 'roll' })!
    const critical = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const settled = advanceLeagueBattle(critical, { kind: 'weapon-apply' })!
    expect(settled.phase).toBe('heroes')
    expect(settled.encounter.moraleRecords).toEqual([{ group: 'watch', checked: ['first-fall'], passes: 0,
      last: { passed: false, roll: expect.any(Number), target: 6, round: 1 } }])
    expect(settled.surrendered).toEqual([9])
    expect(settled.encounter.enemies.find(({ id }) => id === 9)?.hp).toBe(18)
    expect(settled.encounter.tokens.find(({ enemyId }) => enemyId === 9)?.side).toBe('neutral')
    expect(settled.encounter.tokens.find(({ enemyId }) => enemyId === 10)?.side).toBeUndefined()
    const resumed: LeagueBattle = JSON.parse(JSON.stringify(settled))
    expect(advanceLeagueBattle(resumed, { kind: 'weapon', hero: 1, request: { ...sword, target: 9 } })).toBeUndefined()
  })

  it('counts damage dealt by the group, not fire damage suffered by an enemy', () => {
    const state = fixture('archer', 1)
    const [foe] = state.encounter.enemies
    foe.morale = 12
    foe.effects = [{ id: 1, name: 'Fire', condition: 'burning', die: 4, timing: 'turn-start', burnSource: 1, burnCaster: true }]
    state.surprisedEnemies = true
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.encounter.enemies[0].hp).toBeLessThan(foe.hp)
    expect(next.encounter.moraleRecords?.[0].checked).toContain('damage-free-1')
  })

  it('checks groups that dealt no damage and stops checking a group after three passes', () => {
    let state = fixture('archer', 1)
    const [foe] = state.encounter.enemies
    foe.morale = 12
    foe.conditions = ['unconscious']
    const ally = { ...foe, id: 9, name: 'Sentry', conditions: [] }
    state.encounter.enemies.push(ally)
    state.encounter.tokens.push({ id: 3, enemyId: 9, name: ally.name, x: 4, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' })
    state.encounter.tokens.push(...[0, 1, 2, 3].map((y): GmToken => ({ id: y + 4, name: 'Wall',
      x: 3, y, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', height: 3 })))
    for (let round = 1; round <= 3; round++) {
      state = advanceLeagueBattle(state, { kind: 'end-turn' })!
      expect(state.encounter.moraleRecords?.[0]).toMatchObject({ passes: round, last: { round, target: 12, passed: true } })
      expect(state.encounter.moraleRecords?.[0].checked).toContain(`damage-free-${round}`)
    }
    const random = state.random
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.encounter.moraleRecords).toEqual(state.encounter.moraleRecords)
    expect(next.random).toBe(random)
  })

  it('does not make the end-of-round Morale check when the group inflicted damage', () => {
    const state = fixture('archer', 21)
    state.encounter.enemies[0].morale = 6
    const opposition = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const failed = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll' })!
    const confirmed = advanceLeagueBattle(failed, { kind: 'save-accept', key })!
    const next = advanceLeagueBattle(JSON.parse(JSON.stringify(confirmed)), { kind: 'save-apply', key })!
    expect(next.phase).toBe('heroes')
    expect(next.lastDefense!.receipt.confirmedDamage).toBeGreaterThan(0)
    expect(next.encounter.moraleRecords).toBeUndefined()
    expect(next.damagedGroups).toEqual([])
  })

  it('spends the group Action and Move at the marked exit and ends the round without pursuit', () => {
    const state = fixture()
    expect(advanceLeagueBattle(state, { kind: 'withdraw' })).toBeUndefined()
    state.encounter.tokens[1].x = 5
    state.encounter.tokens.push(exit, ...[0, 1, 2, 3].map((y): GmToken => ({ id: y + 4, name: 'Wall',
      x: 3, y, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', height: 3 })))
    const skipped = advanceLeagueBattle(state, { kind: 'skip-move', hero: 1 })!
    expect(advanceLeagueBattle(skipped, { kind: 'withdraw' })).toBeUndefined()
    const rushed = advanceLeagueBattle(state, { kind: 'rush', hero: 1 })!
    expect(advanceLeagueBattle(rushed, { kind: 'withdraw' })).toBeUndefined()
    const gone = advanceLeagueBattle(state, { kind: 'withdraw' })!
    expect(gone).toMatchObject({ phase: 'withdrawn', withdrawal: { exit: 3, round: 1, pursued: false },
      encounter: { acted: { heroIds: [1], enemyIds: [8] }, time: { round: 1 } } })
    expect(gone.encounter.tokens[0].movement?.spent).toBeGreaterThan(0)
    expect(gone.encounter.enemies[0].hp).toBe(18)
    expect(gone.random).toBe(state.random)
    expect(advanceLeagueBattle(gone, { kind: 'end-turn' })).toBeUndefined()

    const hero = state.heroes[0]
    const sick: LeagueBattle = { ...state, random: 1, heroes: [{ ...hero, choices: { ...hero.choices,
      tracking: { ...hero.choices.tracking, hp: 1, conditions: [{ id: 'sickened', note: '' }] } } }],
    effects: { 1: [{ id: 1, name: '', condition: 'sickened', endsCondition: true, timing: 'round', die: 4,
      sicknessDamage: { interval: 1, untilRoll: 1 } }] } }
    expect(advanceLeagueBattle(sick, { kind: 'withdraw' })).toMatchObject({ phase: 'defeat',
      lastSickness: { round: 1, hits: [{ hero: 1, damage: 1 }] } })
  })

  it('lets five Heroes line up at a one-square entrance only when each can reach it', () => {
    const { encounter, heroes } = fixture()
    encounter.tokens[1].x = 10
    encounter.tokens.push({ ...exit, x: 0 })
    encounter.tokens[0].x = 0
    for (const [index, [x, y]] of [[2, 1], [1, 0], [1, 2], [1, 1]].entries()) {
      const id = index + 2
      encounter.tokens.push({ ...encounter.tokens[0], id: id + 2, heroId: id, x, y })
      encounter.heroIds.push(id)
      heroes.push({ ...heroes[0], id })
    }
    const group = beginLeagueBattle(encounter, heroes, 15500)!
    expect(advanceLeagueBattle(group, { kind: 'withdraw' })?.withdrawal?.exit).toBe(3)
    const stuck = structuredClone(group)
    stuck.encounter.spellZones = [{ id: 1, kind: 'adhere', adhesiveLevel: 4, duration: 'round', caster: 1, cells: [{ x: 2, y: 1 }] }]
    expect(leagueWithdrawal(stuck)).toMatchObject({ blocked: 'adhere', hero: { id: 2 } })
    expect(advanceLeagueBattle(stuck, { kind: 'withdraw' })).toBeUndefined()
    const spent = advanceLeagueBattle(group, { kind: 'skip-move', hero: 2 })!
    expect(advanceLeagueBattle(spent, { kind: 'withdraw' })).toBeUndefined()
    expect(leagueWithdrawal(spent)).toMatchObject({ blocked: 'move', hero: { id: 2 } })
    const raging = { ...group, heroes: group.heroes.map(hero => hero.id !== 2 ? hero : { ...hero, choices: { ...hero.choices,
      tracking: { ...hero.choices.tracking, conditions: [{ id: 'berserk' as const, note: 'rage' }] } } }) }
    expect(leagueWithdrawal(raging)).toMatchObject({ blocked: 'berserk', hero: { id: 2 } })
    expect(advanceLeagueBattle(raging, { kind: 'withdraw' })).toBeUndefined()
    const separated = advanceLeagueBattle(group, { kind: 'move', hero: 2, point: { x: 4, y: 1 }, mode: 'walk' })!
    expect(advanceLeagueBattle(separated, { kind: 'withdraw' })).toBeUndefined()
    expect(leagueWithdrawal(separated)).toMatchObject({ blocked: 'line', hero: { id: 2 } })
  })

  it('holds a group at the exit when opposition pursues and restores its choice after a pending Save', () => {
    const state = fixture()
    state.encounter.tokens.push(exit)
    const pursuit = advanceLeagueBattle(state, { kind: 'withdraw' })!
    expect(pursuit).toMatchObject({ phase: 'enemies', withdrawal: { exit: 3, round: 1, pursued: true } })
    const key = defenseKey(pursuit)
    const check = advanceLeagueBattle(JSON.parse(JSON.stringify(pursuit)), { kind: 'save-roll', key, choice: 'roll' })!
    const accepted = advanceLeagueBattle(check, { kind: 'save-accept', key, benefit: 'luck' })!
    const next = advanceLeagueBattle(accepted, { kind: 'save-apply', key })!
    expect(next).toMatchObject({ phase: 'heroes', withdrawal: { round: 1, pursued: true }, encounter: { time: { round: 2 } } })
    expect(next.encounter.tokens[0].movement).toBeUndefined()
    expect(advanceLeagueBattle(next, { kind: 'withdraw' })).toBeDefined()
  })

  it('allows an enemy that cannot attack yet to pursue through reachable cells', () => {
    const state = fixture('bear')
    state.encounter.tokens[1].x = 11
    state.encounter.tokens[1].speeds = { walk: 25 }
    state.encounter.tokens.push(exit)
    const next = advanceLeagueBattle(state, { kind: 'withdraw' })!
    expect(next).toMatchObject({ phase: 'heroes', withdrawal: { round: 1, pursued: true }, encounter: { time: { round: 2 } } })
    expect(next.encounter.tokens[1].x).toBeLessThan(11)
  })

  it.each(['action', 'move'] as const)('trades a held %s for Defense until the damage die is rolled', (choice) => {
    const state = fixture()
    expect(advanceLeagueBattle(state, { kind: 'hold-defense', hero: 1 })).toBeUndefined()
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice })!
    const pending = advanceLeagueBattle(held, { kind: 'end-turn' })!
    const armed = advanceLeagueBattle(pending, { kind: 'hold-defense', hero: 1 })!
    expect(armed.holds).toEqual([])
    expect(armed.heldDefense).toEqual({ 1: ['longsword-1'] })
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(armed)), armed.heroes, () => armed.heroes[0])!
    const key = defenseKey(restored)
    const rolled = advanceLeagueBattle(restored, { kind: 'save-roll', key, choice: 'roll', weapon: sword.weapon })!
    expect(rolled.heldDefense).toEqual(armed.heldDefense)
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key, benefit: 'reduce' })!
    expect(accepted.heldDefense).toBeUndefined()
    expect(accepted.pending).toMatchObject({ exchange: { incoming: { guard: { groups: [{ sides: 8 }] } } } })
  })

  it('keeps temporary Defense after a missed Guard and rejects a different weapon in the save', () => {
    const held = advanceLeagueBattle(fixture('archer', 1), { kind: 'hold', hero: 1, choice: 'action' })!
    const pending = advanceLeagueBattle(held, { kind: 'end-turn' })!
    const armed = advanceLeagueBattle(pending, { kind: 'hold-defense', hero: 1 })!
    const key = defenseKey(armed)
    const forged = { ...armed, heldDefense: { 1: ['unarmed'] } }
    expect(readLeagueBattle(forged, armed.heroes, () => armed.heroes[0])).toBeUndefined()
    const rolled = advanceLeagueBattle(armed, { kind: 'save-roll', key, choice: 'roll', weapon: sword.weapon })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    expect(accepted.pending).toMatchObject({ exchange: { queue: [{ defense: 'guard', outcome: 'fail' }] } })
    expect(accepted.heldDefense).toEqual(armed.heldDefense)
  })

  it('records the Shieldmaster bonus as a check modifier only once before mitigation', () => {
    const state = fixture()
    const hero = state.heroes[0]
    hero.choices = { ...hero.choices, ...advancedPlayClass('vanguard', 7), name: 'Iara',
      purchases: [{ id: 'shield', quantity: 1 }],
      weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }] }
    hero.choices.progress!.advances![5].choices.perk = { id: 'shieldmaster' }
    expect(deriveCharacter(hero.choices).countPerk('shieldmaster')).toBe(1)
    const opposition = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const rolled = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'favor', weapon: 'shield-1' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'save-accept', key, benefit: 'luck' })!
    if (accepted.pending?.kind !== 'defense') throw new Error('Expected Defense')
    const { incoming, queue } = accepted.pending.exchange
    expect(queue[0].modifier).toBeGreaterThan(0)
    expect(queue[0].reduction).toBe(incoming!.guard!.groups[0].dice[0][0])
  })

  it('does not leave an invalid Defense reference when a thrown dagger misses', () => {
    const state = fixture('archer', 1)
    const hero = state.heroes[0]
    hero.choices = { ...advancedPlayClass('rogue', 1), name: 'Iara', purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }] }
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'move' })!
    const armed = advanceLeagueBattle(held, { kind: 'hold-defense', hero: 1 })!
    const swing = advanceLeagueBattle(armed, { kind: 'weapon', hero: 1, request: {
      weapon: 'dagger-1', skill: 'finesse', target: 8, source: 'pierce', thrown: true,
    } })!
    const rolled = advanceLeagueBattle(swing, { kind: 'weapon-roll', choice: 'roll' })!
    const missed = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    expect(missed.heldDefense).toEqual({ 1: ['dagger-1'] })
    const thrown = advanceLeagueBattle(missed, { kind: 'weapon-apply' })!
    expect(thrown.heldDefense).toBeUndefined()
    expect(readLeagueBattle(JSON.parse(JSON.stringify(thrown)), thrown.heroes, () => thrown.heroes[0])).toBeDefined()
  })

  it('spends a held Move once and removes Defense on a weapon damage roll', () => {
    const held = advanceLeagueBattle(fixture(), { kind: 'hold', hero: 1, choice: 'move' })!
    const armed = advanceLeagueBattle(held, { kind: 'hold-defense', hero: 1 })!
    expect(armed.skippedMoves).toContain(1)
    expect(advanceLeagueBattle(armed, { kind: 'hold', hero: 1, choice: 'move' })).toBeUndefined()
    const swing = advanceLeagueBattle(armed, attack)!
    const rolled = advanceLeagueBattle(swing, { kind: 'weapon-roll', choice: 'roll' })!
    expect(rolled.heldDefense).toEqual(armed.heldDefense)
    const result = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    expect(result.heldDefense).toBeUndefined()
  })

  it('lets a held Action interrupt a moving enemy before its strike without granting an extra Action that turn', () => {
    const state = fixture('bat-giant')
    state.encounter.tokens[1].x = 5
    state.encounter.enemies[0].hp = 1
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'action' })!
    expect(advanceLeagueBattle(held, attack)).toBeUndefined()
    const approach = advanceLeagueBattle(held, { kind: 'end-turn' })!
    expect(approach.encounter.tokens[1].x).toBeLessThan(5)
    expect(approach.pending).toMatchObject({ exchange: { held: 'action', reaction: 1 } })
    const reaction = advanceLeagueBattle(JSON.parse(JSON.stringify(approach)), attack)!
    const rolled = advanceLeagueBattle(reaction, { kind: 'weapon-roll', choice: 'roll' })!
    const critical = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const result = advanceLeagueBattle(critical, { kind: 'weapon-apply' })!
    expect(result.phase).toBe('victory')
    expect(result.holds).toEqual([])
    expect(result.lastDefense).toBeUndefined()
  })

  it('lets a held Move be split and discards a strike that lost its target', () => {
    const state = fixture('bat-giant')
    state.encounter.tokens[1].speeds = { walk: 0, fly: 0 }
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'move' })!
    const step = { kind: 'move', hero: 1, point: { x: 1, y: 2 }, mode: 'walk' } as const
    expect(advanceLeagueBattle(held, step)).toBeUndefined()
    const threatened = advanceLeagueBattle(held, { kind: 'end-turn' })!
    expect(threatened.pending).toMatchObject({ exchange: { reaction: 1, held: 'move' } })
    expect(advanceLeagueBattle(threatened, attack)).toBeUndefined()
    const first = advanceLeagueBattle(threatened, step)!
    const second = advanceLeagueBattle(first, { ...step, point: { x: 1, y: 3 } })!
    expect(second.encounter.tokens[0]).toMatchObject({ x: 1, y: 3, movement: { spent: 10 } })
    const next = advanceLeagueBattle(JSON.parse(JSON.stringify(second)), { kind: 'decline-reaction', hero: 1 })!
    expect(next.phase).toBe('heroes')
    expect(next.encounter.time.round).toBe(2)
    expect(next.lastDefense).toBeUndefined()
    expect(next.holds).toEqual([])
  })

  it('retains a Vanguard Hold through the next Hero Turn without extending other Heroes’ Holds', () => {
    for (const klass of ['vanguard', 'wizard'] as const) {
      const state = fixture()
      state.heroes[0].choices = { ...advancedPlayClass(klass, 1), name: 'Iara' }
      state.encounter.enemies[0].conditions = ['unconscious']
      const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'move' })!
      expect(held.holds?.[0].expires).toBe(klass === 'vanguard' ? 2 : 1)
      const offered = advanceLeagueBattle(held, { kind: 'end-turn' })!
      const next = advanceLeagueBattle(offered, { kind: 'decline-reaction', hero: 1 })!
      expect(next.encounter.time.round).toBe(2)
      const extra = advanceLeagueBattle(next, { kind: 'use-held-move', hero: 1 })
      if (klass === 'wizard') {
        expect(extra).toBeUndefined()
      } else {
        expect(extra?.encounter.tokens[0].movement?.extra).toBeGreaterThan(0)
        expect(advanceLeagueBattle(extra!, { kind: 'use-held-move', hero: 1 })).toBeUndefined()
        const expired = advanceLeagueBattle(next, { kind: 'end-turn' })!
        expect(expired.encounter.time.round).toBe(3)
        expect(expired.holds).toEqual([])
      }
    }
  })

  it('lets a Vanguard use the carried Action after spending their regular Action on the next Turn', () => {
    const state = fixture()
    state.encounter.enemies[0].conditions = ['unconscious']
    const held = advanceLeagueBattle(state, { kind: 'hold', hero: 1, choice: 'action' })!
    const offered = advanceLeagueBattle(held, { kind: 'end-turn' })!
    const next = advanceLeagueBattle(offered, { kind: 'decline-reaction', hero: 1 })!
    const rushed = advanceLeagueBattle(next, { kind: 'rush', hero: 1 })!
    const attackReady = advanceLeagueBattle(rushed, attack)!
    expect(attackReady.pending).toMatchObject({ attack: { reaction: true } })
    const restored: LeagueBattle = JSON.parse(JSON.stringify(attackReady))
    const rolled = advanceLeagueBattle(restored, { kind: 'weapon-roll', choice: 'roll' })!
    const damage = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const used = advanceLeagueBattle(damage, { kind: 'weapon-apply' })!
    expect(used.holds).toEqual([])
    expect(used.encounter.acted?.heroIds).toEqual([1])
    expect(advanceLeagueBattle(used, attack)).toBeUndefined()
  })

  it('resolves Surprise per Hero and restores a Hero who missed the first Turn on Round two', () => {
    const state = fixture('archer', 62)
    const { encounter, heroes } = state
    const other = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Lia' } }
    encounter.heroIds.push(other.id)
    encounter.tokens.push({ id: 3, heroId: other.id, x: 1, y: 2, name: 'Lia', kind: 'hero', color: 'blue', symbol: 'initials' })
    const opening = beginLeagueBattle(encounter, [...heroes, other], 62, [1, 2])!
    expect(opening.phase).toBe('surprise')
    expect(advanceLeagueBattle(opening, attack)).toBeUndefined()
    expect(advanceLeagueBattle(opening, { kind: 'surprise-roll', hero: 2, choice: 'roll' })).toBeUndefined()
    const rolled = advanceLeagueBattle(opening, { kind: 'surprise-roll', hero: 1, choice: 'roll' })!
    expect(rolled.pending).toMatchObject({ check: { groups: [{ dice: [[1]] }] } })
    expect(advanceLeagueBattle(rolled, { kind: 'surprise-accept', hero: 1, takeLuck: true })).toBeUndefined()
    const first = advanceLeagueBattle(JSON.parse(JSON.stringify(rolled)), { kind: 'surprise-accept', hero: 1 })!
    expect(first.pending).toMatchObject({ kind: 'surprise', heroes: [2] })
    const second = advanceLeagueBattle(first, { kind: 'surprise-roll', hero: 2, choice: 'roll' })!
    expect(second.pending).toMatchObject({ check: { groups: [{ dice: [[20]] }] } })
    const ready = advanceLeagueBattle(second, { kind: 'surprise-accept', hero: 2, takeLuck: true })!
    expect(ready).toMatchObject({ phase: 'heroes', missedFirstTurn: [1], checkMarks: ['failed'], skippedMoves: [1] })
    expect(ready.heroes[1].choices.tracking?.luck).toBe(5)
    expect(advanceLeagueBattle(ready, attack)).toBeUndefined()
    expect(advanceLeagueBattle(ready, { kind: 'move', hero: 1, point: { x: 0, y: 1 }, mode: 'walk' })).toBeUndefined()
    expect(advanceLeagueBattle(ready, { kind: 'move', hero: 2, point: { x: 0, y: 2 }, mode: 'walk' })).toBeDefined()
    ready.encounter.enemies[0].conditions = ['unconscious']
    const next = advanceLeagueBattle(ready, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(advanceLeagueBattle(next, attack)).toBeDefined()
  })

  it('applies Situational Awareness and lets the player spend Luck to reroll a Surprise Check', () => {
    const state = fixture('archer', 1)
    const [hero] = state.heroes
    hero.choices = { ...hero.choices, array: 6, base: { ...hero.choices.base, awareness: 7, luck: 2 },
      perks: { initial: { id: 'situational-awareness' } }, tracking: { ...hero.choices.tracking, luck: 2 } }
    const opening = beginLeagueBattle(state.encounter, state.heroes, 1, [1])!
    expect(advanceLeagueBattle(opening, { kind: 'surprise-roll', hero: 1, choice: 'favor' })).toBeUndefined()
    const rolled = advanceLeagueBattle(opening, { kind: 'surprise-roll', hero: 1, choice: 'roll' })!
    expect(rolled.pending).toMatchObject({ check: { groups: [{ edge: { kind: 'favor', faces: [1] } }] } })
    expect(rolled.heroes[0].choices.tracking?.luck).toBe(2)
    const rerolled = advanceLeagueBattle(rolled, { kind: 'surprise-roll', hero: 1, choice: 'reroll-d20' })!
    expect(rerolled.pending).toMatchObject({ check: { groups: [{ edge: { kind: 'favor', faces: [1] } }] } })
    expect(rerolled.heroes[0].choices.tracking?.luck).toBe(1)
  })

  it('starts the enemy Turn when every Hero fails Detect and still allows their Saves', () => {
    const state = fixture('archer', 62)
    const opening = beginLeagueBattle(state.encounter, state.heroes, 62, [1])!
    const rolled = advanceLeagueBattle(opening, { kind: 'surprise-roll', hero: 1, choice: 'roll' })!
    const ambush = advanceLeagueBattle(rolled, { kind: 'surprise-accept', hero: 1 })!
    expect(ambush).toMatchObject({ phase: 'enemies', missedFirstTurn: [1], pending: { kind: 'defense' } })
    const defense = advanceLeagueBattle(ambush, { kind: 'save-roll', key: defenseKey(ambush), choice: 'roll' })!
    expect(defense.pending).toMatchObject({ exchange: { roll: { groups: [{ dice: [[20]] }] } } })
  })

  it('ticks each Round effect and Recharge without removing an unrelated condition or a day effect', () => {
    const state = fixture('archer', 1)
    state.heroes[0].choices.tracking!.conditions = [{ id: 'frightened', note: '' }, { id: 'sickened', note: 'Already ill' }]
    state.effects[1] = [{ id: 1, name: 'Fear', condition: 'frightened', die: 4, timing: 'round', endsCondition: true },
      { id: 2, name: 'Illness', condition: 'sickened', die: 6, timing: 'day' }]
    state.encounter.enemies[0].conditions = ['unconscious']
    state.encounter.enemies[0].recharges = [{ action: 'creature-0', die: 6 }]
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(next.effects[1]).toEqual([state.effects[1][1]])
    expect(next.heroes[0].choices.tracking?.conditions).toEqual([{ id: 'sickened', note: 'Already ill' }])
    expect(next.encounter.enemies[0].recharges).toEqual([{ action: 'creature-0', die: 4, lastRoll: 1 }])
  })

  it('settles a defeat once the final Hero falls and records their HP in the party snapshot', () => {
    const state = fixture('archer', 21)
    state.heroes[0].choices.tracking!.hp = 1
    const opposition = advanceLeagueBattle(state, { kind: 'end-turn' })!
    const key = defenseKey(opposition)
    const test = advanceLeagueBattle(opposition, { kind: 'save-roll', key, choice: 'roll' })!
    const result = advanceLeagueBattle(test, { kind: 'save-accept', key })!
    const defeat = advanceLeagueBattle(result, { kind: 'save-apply', key })!
    expect(defeat.phase).toBe('defeat')
    expect(defeat.heroes[0]).toMatchObject({ fallen: true, choices: { tracking: { hp: 0 } } })
    expect(advanceLeagueBattle(defeat, { kind: 'save-apply', key })).toBeUndefined()
  })
})
