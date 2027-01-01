import { projectMirages, mirageBlock } from '../apps/web/src/ruinous-league/spell-mirage'
import { planLeagueEnemyTurn } from '../apps/web/src/ruinous-league/enemy-turn'
import { projectDisguises, visibleDisguises } from '../apps/web/src/ruinous-league/spell-morph'
import { leagueSensesInvisible } from '../apps/web/src/ruinous-league/enemy-perception'
import { amplified, muted, relayVoices } from '../apps/web/src/ruinous-league/spell-speech'
import { checkBeastMorale, summonOptions, summonPlan, syncSummons } from '../apps/web/src/ruinous-league/spell-summon'
import { beingOptions } from '../apps/web/src/ruinous-league/summon-turn'
import { leagueEnemyActions } from '../apps/web/src/ruinous-league/enemy-procedures'
import { itemSpellOptions, planGearSpell } from '../apps/web/src/ruinous-league/spell-items'
import { coin } from '@vagabond/domain/choices'
import { shadeCells, shadeRisk, moonExposure, withGlow } from '../apps/web/src/ruinous-league/spell-radiance'
import { halfCovered, disperseGas, fogHindersCast, fieldFootprint, fieldOccupants, syncSpellFields } from '../apps/web/src/ruinous-league/spell-field'
import { enemyDoomed } from '../apps/web/src/ruinous-league/spell-doom'
import { polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { formAttacks, planEnemyForms } from '../apps/web/src/ruinous-league/spell-form'
import { planHitDice } from '../apps/web/src/ruinous-league/spell-hd'
import { syncHexes } from '../apps/web/src/ruinous-league/hero-hex'
import { endFearTurn } from '../apps/web/src/ruinous-league/spell-fear'
import { ageBonus, advanceAge, applyAge } from '../apps/web/src/ruinous-league/spell-leech'
import { breakCharms, charm } from '../apps/web/src/ruinous-league/spell-affliction'
import { leagueBlessed } from '../apps/web/src/ruinous-league/spell-bless'
import { acceptLeagueEnemySave, leagueEnemySave, leagueSaveRisk } from '../apps/web/src/ruinous-league/enemy-defense'
import { describe, expect, it } from 'vitest'
import { takeLeagueInk } from '../apps/web/src/ruinous-league/combat-ink'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmParticipantMovement, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmRecipientImmune, gmResolutionPreview, gmResolutionRecipients, newGmResolution } from '@vagabond/domain/gm-resolution'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { acceptLeagueSpellCheck, applyLeagueSpellCast, beginLeagueSpellCast, leagueSpellProfile,
  rollLeagueSpellCheck } from '../apps/web/src/ruinous-league/hero-spell'
import type { CastRequest, LeagueSpellCast } from '../apps/web/src/ruinous-league/hero-spell'
import { leagueSpellArea } from '../apps/web/src/ruinous-league/spell-area'
import { advanceLeagueBattle, beginLeagueBattle, leagueBattleHeroes, leagueBattleMoves, leagueBlinkPlan, leagueBattleWards } from '../apps/web/src/ruinous-league/combat-round'
import { leagueRecentDeaths, recordLeagueFalls } from '../apps/web/src/ruinous-league/life-window'
import { leagueWardOptions } from '../apps/web/src/ruinous-league/spell-ward'
import { leagueCastWardKey } from '../apps/web/src/ruinous-league/cast-ward'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { frostburn, syncFrostburn, igniteLeagueSpell, leagueBurns, recordLeagueBurn, startLeagueBurnTurn } from '../apps/web/src/ruinous-league/combat-conditions'
import { leagueDice } from '../apps/web/src/ruinous-league/league-dice'
import { leaguePushDestination } from '../apps/web/src/ruinous-league/spell-push'
import { leagueGround, leagueDifficultFooting, leagueCombatTerrain, leagueHeroInAntimagic, leagueParticipantMovement } from '../apps/web/src/ruinous-league/enemy-antimagic'
import { planLeagueWater } from '../apps/web/src/ruinous-league/spell-water'
import { leagueReferenceParty } from './fixtures/league-reference-party'
import { advancedPlayClass } from './fixtures/class-play'

function fixture(klass: 'wizard' | 'sorcerer' = 'wizard') {
  const hero = { id: 1, choices: { ...advancedPlayClass(klass, 1), name: 'Lia' } }
  const encounter = newEncounter(1)
  encounter.heroIds = [1]
  encounter.enemies = [4, 5].map((id) => ({ id, name: String(id), profileId: 'archer', hp: 18, maxHp: 18, armor: 1, morale: 6, attacks: '', conditions: [] }))
  encounter.tokens = [
    { id: 1, heroId: 1, name: 'Lia', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, enemyId: 4, name: '4', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    { id: 3, enemyId: 5, name: '5', x: 3, y: 2, kind: 'enemy', color: 'red', symbol: 'skull' },
  ]
  return { encounter, hero }
}

const request: CastRequest = { spell: 'burn', delivery: 'remote', targets: [4, 5], source: 0, damageSteps: 1, tap: 0 }

describe('conjuração direta da Liga Ruinosa', () => {
  it.each([1, 2, 3, 4])('reserves an untouched Move for Quickening at Sorcerer level %i', level => {
    const { hero, encounter } = fixture('sorcerer')
    hero.choices = { ...advancedPlayClass('sorcerer', level), name: 'Lia' }
    const battle = beginLeagueBattle(encounter, [hero], 14800)!
    const touch = { ...request, delivery: 'touch' as const, targets: [4], damageSteps: 0 }
    const quick = { kind: 'cast', hero: hero.id, request: { ...touch, quickening: true } } as const
    const action = { kind: 'cast', hero: hero.id, request: touch } as const
    const start = advanceLeagueBattle(battle, quick)
    if (level === 1) {
      expect(start).toBeUndefined()
      return
    }
    expect(start?.pending?.kind).toBe('cast')
    expect(advanceLeagueBattle(start!, { kind: 'cast-cancel' })).toEqual(battle)
    expect(advanceLeagueBattle(battle, { ...quick, request: { ...quick.request, damageSteps: 1 } })).toBeUndefined()
    expect(advanceLeagueBattle({ ...battle, skippedMoves: [1] }, quick)).toBeUndefined()
    const old = { ...battle, encounter: { ...battle.encounter, acted: { heroIds: [1], enemyIds: [] } } }
    expect(advanceLeagueBattle(old, action)).toBeUndefined()
    for (const before of [battle, old]) {
      const prepared = advanceLeagueBattle(before, quick)!
      const rolled = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
      expect(advanceLeagueBattle(rolled, { kind: 'cast-cancel' })).toBeUndefined()
      const restored = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => hero)!
      expect(restored?.pending).toEqual(rolled.pending)
      expect(readLeagueBattle({ ...rolled, skippedMoves: [1] }, rolled.heroes, () => hero)).toBeUndefined()
      const accepted = advanceLeagueBattle(restored, { kind: 'cast-accept' })!
      const finished = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
      expect(finished.skippedMoves).toEqual([1])
      expect(finished.lastCast).toMatchObject({ quickening: true, mana: 0, hp: 0 })
      expect(takeLeagueInk(finished.lastCast)?.[0].cues).toContain('sorcerer-quickening')
      expect(advanceLeagueBattle(finished, quick)).toBeUndefined()
      expect(!!advanceLeagueBattle(finished, action)).toBe(before === battle)
      expect(readLeagueBattle(JSON.parse(JSON.stringify(finished)), finished.heroes, () => hero)?.skippedMoves).toEqual([1])
    }
  })

  it.each([1, 2, 3, 4])('checks the natural 19 Cast boundary at Sorcerer level %i', level => {
    const { hero, encounter } = fixture('sorcerer')
    hero.choices = { ...advancedPlayClass('sorcerer', level), name: 'Lia' }
    const selected = beginLeagueSpellCast(encounter, hero, { ...request, delivery: 'touch', targets: [4], damageSteps: 0 }, 15260)!
    const rolled = rollLeagueSpellCheck(selected, 'roll')!
    expect(rolled.check?.groups[0].dice[0][0]).toBe(19)
    if (level < 4) {
      expect(acceptLeagueSpellCheck(rolled, 'damage')).toBeUndefined()
      expect(acceptLeagueSpellCheck(rolled)?.outcome).toBe('pass')
      return
    }
    expect(acceptLeagueSpellCheck(rolled)).toBeUndefined()
    expect(acceptLeagueSpellCheck(rolled, 'luck')?.hero.choices.tracking?.luck).toBe(5)
    expect(acceptLeagueSpellCheck(rolled, 'damage')?.damage?.groups[0].sides).toBe(8)
    const normal = rollLeagueSpellCheck({ ...selected, random: 14800 }, 'roll')!
    expect(normal.check?.groups[0].dice[0][0]).toBe(18)
    expect(acceptLeagueSpellCheck(normal, 'luck')).toBeUndefined()
    expect(acceptLeagueSpellCheck(normal)?.outcome).toBe('pass')
  })

  it('applies Focus to the same invisible beings during preview, roll and reload', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].conditions.push('invisible')
    const normal = leagueSpellProfile(encounter, hero, request)!
    const benefit = leagueSpellProfile(encounter, hero, request, undefined, [], undefined, [], undefined, 'ability-witchsight')!
    expect(benefit.edgeBalance).toBe(normal.edgeBalance + 1)
    const cast = beginLeagueSpellCast(encounter, hero, request, 21, undefined, [], undefined, [], undefined, { sight: 'ability-witchsight' })!
    expect(rollLeagueSpellCheck(JSON.parse(JSON.stringify(cast)), 'roll')?.check?.groups[0].edge).toBeUndefined()
  })

  it('applies Displacement only to the directly targeted Warp Beast in a shared Cast', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'warp-beast'
    const difficulty = leagueSpellProfile(encounter, hero, request)!.source.difficulty!
    const direct = beginLeagueSpellCast(encounter, hero, request, 21)!
    const rolled = rollLeagueSpellCheck(direct, 'roll')!
    expect(rolled.displacement).toBeGreaterThan(0)
    const check = { capped: false, groups: [{ sides: 20 as const, dice: [[difficulty]] }] }
    const mixed = acceptLeagueSpellCheck({ ...rolled, check })!
    const result = applyLeagueSpellCast(mixed)!
    expect(result.encounter.enemies[0].hp).toBe(18)
    expect(result.receipt?.damage.some(entry => entry.target === 5)).toBe(true)
    const only = { ...rolled, check, request: { ...request, targets: [4] } }
    expect(acceptLeagueSpellCheck(only)?.outcome).toBe('fail')
    const sphere = { ...request, delivery: 'sphere' as const, aim: { x: 2, y: 1 }, targets: [] }
    const area = beginLeagueSpellCast(encounter, hero, sphere, 21, undefined, [hero])!
    expect(rollLeagueSpellCheck(area, 'roll')!.displacement).toBeUndefined()
  })

  it('distributes Missile dice by target, persists the roll and pays only once', () => {
    const { encounter, hero } = fixture()
    hero.choices = { ...advancedPlayClass('wizard', 6), name: 'Lia' }
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'missile' }
    const volley = { ...request, spell: 'missile', mode: 'both' as const, targets: [5, 4], bolts: [2, 1], damageSteps: 2 }
    expect(leagueSpellProfile(encounter, hero, { ...volley, mode: 'effect', bolts: undefined })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...volley, bolts: [1, 1] })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...volley, bolts: [3, 0] })).toBeUndefined()
    const direct = beginLeagueSpellCast(encounter, hero, { ...volley, mode: 'damage', bolts: undefined }, 71)!
    expect(direct.outcome).toBeUndefined()
    expect(rollLeagueSpellCheck(direct, 'roll')?.check).toBeDefined()
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: volley })!
    expect(prepared?.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    if (prepared.pending?.kind !== 'cast') throw new Error('cast')
    const { cast } = prepared.pending
    expect(cast.check).toBeUndefined()
    const group = cast.damage!.groups[0]
    expect(group.sides).toBe(4)
    expect(group.dice).toHaveLength(3)
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(prepared)), battle.heroes, () => hero)!
    expect(saved?.pending).toMatchObject({ cast: { damage: cast.damage } })
    const corrupted = JSON.parse(JSON.stringify(prepared))
    corrupted.pending.cast.request.bolts = [3, 1]
    expect(readLeagueBattle(corrupted, battle.heroes, () => hero)).toBeUndefined()
    const applied = advanceLeagueBattle(saved, { kind: 'cast-apply' })!
    const damage = (dice: number[][]) => Math.min(18, dice.flat().reduce((sum, n) => sum + n, -1))
    expect(applied.lastCast).toMatchObject({ mana: 3, damage: [
      { target: 4, hpLost: damage(group.dice.slice(0, 1)) }, { target: 5, hpLost: damage(group.dice.slice(1)) },
    ] })
    const summaries = [group.dice.slice(0, 1), group.dice.slice(1)].map(dice => ({
      rolled: dice.flat().reduce((sum, n) => sum + n, 0), armor: 1, dealt: damage(dice),
    }))
    expect(applied.lastCast?.damageSummary).toEqual(summaries)
    const serialized = JSON.parse(JSON.stringify(applied))
    expect(readLeagueBattle(serialized, applied.heroes, () => hero)?.lastCast?.damageSummary).toEqual(summaries)
    serialized.lastCast.damageSummary.pop()
    expect(readLeagueBattle(serialized, applied.heroes, () => hero)).toBeUndefined()
    delete serialized.lastCast.damageSummary
    expect(readLeagueBattle(serialized, applied.heroes, () => hero)?.lastCast?.damage).toEqual(applied.lastCast?.damage)
    expect(takeLeagueInk(applied.lastCast)).toMatchObject([{ bolts: 1 }, { bolts: 2 }])
    expect(advanceLeagueBattle(applied, { kind: 'cast-apply' })).toBeUndefined()

    // A Sphere defines eligible targets, not a second application to bystanders.
    const sphere: CastRequest = { ...volley, delivery: 'sphere', aim: { x: 2, y: 1 }, damageSteps: 1, targets: [4], bolts: [2] }
    const selected = beginLeagueSpellCast(encounter, hero, sphere, 17)!
    expect(selected.outcome).toBe('pass')
    expect(applyLeagueSpellCast(selected)!.receipt?.damage.map(hit => hit.target)).toEqual([4])
    expect(beginLeagueSpellCast(encounter, hero, { ...sphere, targets: [] }, 17)).toBeUndefined()
  })

  it.each([true, false])('hides the caster from archers and persists Fade with Focus %s', (focused) => {
    const { encounter, hero } = fixture('sorcerer')
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'fade' }
    encounter.enemies.forEach((enemy) => { enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'fade', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, ...(focused && { focus: true as const }),
    } })!
    expect(prepared?.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    const hidden = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(leagueBattleHeroes(hidden)[0].conditions).toContain('invisible')
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(hidden)), hidden.heroes, () => hidden.heroes[0])!
    expect(saved).toBeDefined()
    const next = advanceLeagueBattle(saved, { kind: 'end-turn' })!
    expect(next.phase).toBe('heroes')
    expect(next.encounter.time.round).toBe(2)
    expect(leagueBattleHeroes(next)[0].conditions.includes('invisible')).toBe(focused)
    if (focused) {
      const dropped = advanceLeagueBattle(next, { kind: 'drop-focus', hero: 1, spell: 'fade' })!
      expect(leagueBattleHeroes(dropped)[0].conditions).not.toContain('invisible')
    }
  })

  it('breaks Fade only for the Hero who commits an attack, including a miss', () => {
    const { encounter, hero } = fixture('sorcerer')
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'fade' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara',
      purchases: [{ id: 'longsword', quantity: 1 }], weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 2, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    encounter.enemies.forEach((enemy) => { enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'fade', delivery: 'remote', targets: [1, 2], source: 0, damageSteps: 0, tap: 0, focus: true,
    } })!
    const hidden = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    const swing = advanceLeagueBattle(hidden, { kind: 'weapon', hero: 2, request: {
      weapon: 'longsword-1', skill: 'melee', source: 'slash', target: 4,
    } })!
    const cancel = advanceLeagueBattle(swing, { kind: 'weapon-cancel' })!
    expect(leagueBattleHeroes(cancel).every(({ conditions }) => conditions.includes('invisible'))).toBe(true)
    const rolled = advanceLeagueBattle(swing, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    expect(accepted.pending).toMatchObject({ kind: 'weapon', attack: { outcome: 'fail' } })
    const revealed = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(leagueBattleHeroes(revealed).map(({ conditions }) => conditions.includes('invisible'))).toEqual([true, false])
    expect(revealed.focus?.[1]).toMatchObject([{ spell: 'fade', targets: [1] }])
  })

  it('advances suspended spell flames without damage and douses only active flames', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    encounter.enemies.forEach((enemy) => { enemy.morale = null })
    hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'burning', note: '' }] }
    const battle = beginLeagueBattle(encounter, [hero], 1, [], true)!
    battle.effects[hero.id] = [{ id: 1, name: '', condition: 'burning', timing: 'turn-start', die: 6, endsCondition: true, burnSource: 1, burnCaster: true }]
    expect(leagueBattleHeroes(battle)[0].conditions).not.toContain('burning')
    expect(advanceLeagueBattle(battle, { kind: 'douse', hero: hero.id })).toBeUndefined()
    const next = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    expect(next.lastBurn).toBeUndefined()
    expect(next.effects[hero.id]).toMatchObject([{ die: 4, lastRoll: 1 }])
    expect(next.heroes[0].choices.tracking?.hp).toBe(hero.choices.tracking.hp)
    const moved = advanceLeagueBattle(next, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 2, y: 0 } })!
    const active = leagueBattleHeroes(moved)[0]
    expect(active.conditions).toContain('burning')
    expect(startLeagueBurnTurn(active, leagueDice(1)).damage).toBe(1)
    const mixed = { ...battle, effects: { [hero.id]: [...battle.effects[hero.id],
      { id: 2, name: '', condition: 'burning' as const, timing: 'turn-start' as const, die: 4 as const, endsCondition: true, burnSource: 4 }] } }
    expect(leagueBattleHeroes(mixed)[0].conditions).toContain('burning')
    const doused = advanceLeagueBattle(mixed, { kind: 'douse', hero: hero.id })!
    expect(doused.effects[hero.id]).toEqual(battle.effects[hero.id])
    expect(leagueBattleHeroes(doused)[0].conditions).not.toContain('burning')
    expect(doused.heroes[0].choices.tracking?.conditions).toEqual(hero.choices.tracking.conditions)
  })

  it('only damages a burning enemy when the cone is off of its square', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    encounter.enemies[1] = igniteLeagueSpell(encounter.enemies[1], hero.id, 6)
    encounter.tokens[1].x = 4
    encounter.tokens[2].y = 1
    const covered = beginLeagueBattle(encounter, [hero], 1)!
    const pending = advanceLeagueBattle(covered, { kind: 'end-turn' })!
    expect(pending.lastEnemyBurn).toBeUndefined()
    expect(pending.encounter.enemies[1]).toMatchObject({ hp: 18, effects: [{ die: 4, lastRoll: 1 }] })
    const unshielded = { ...covered, encounter: { ...covered.encounter,
      tokens: covered.encounter.tokens.map((token) => token.enemyId === 4 ? { ...token, facing: 'east' as const } : token) } }
    const hit = advanceLeagueBattle(unshielded, { kind: 'end-turn' })!
    expect(hit.lastEnemyBurn).toMatchObject({ hits: [{ enemy: 5, damage: 1 }] })
    expect(hit.encounter.enemies[1].hp).toBe(17)
  })

  it('forces a natural 20 to fail inside antimagic without applying damage or a spell condition', () => {
    const { encounter, hero } = fixture()
    Object.assign(encounter.enemies[0], { profileId: 'floating-eye', morale: null })
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    expect(battle.encounter.tokens[1].facing).toBe('west')
    const castRequest: CastRequest = { ...request, mode: 'both' }
    const started = advanceLeagueBattle(battle, { kind: 'cast', hero: hero.id, request: castRequest })!
    expect(advanceLeagueBattle(started, { kind: 'cast-roll', choice: 'favor' })).toBeUndefined()
    const rolled = advanceLeagueBattle(started, { kind: 'cast-roll', choice: 'roll' })!
    expect(rolled.pending).toMatchObject({ kind: 'cast', cast: { check: { groups: [{ dice: [[20]] }] } } })
    expect(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'luck' })).toBeUndefined()
    const failed = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    expect(failed.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'fail' } })
    const saved = JSON.stringify(failed)
    expect(readLeagueBattle(JSON.parse(saved.replace('"outcome":"fail"', '"outcome":"pass"')), failed.heroes, () => hero)).toBeUndefined()
    const resumed = readLeagueBattle(JSON.parse(saved), failed.heroes, () => hero)!
    const applied = advanceLeagueBattle(resumed, { kind: 'cast-apply' })!
    expect(applied.lastCast).toMatchObject({ antimagic: true, mana: 3, mark: 'failed' })
    expect(applied.lastCast?.conditions).toBeUndefined()
    expect(applied.encounter.enemies.map(({ hp }) => hp)).toEqual([18, 18])
    expect(applied.encounter.acted?.heroIds).toEqual([hero.id])
    expect(applied.heroes[0].choices.tracking?.mana).toBe(1)
  })

  it('suspends Ward only while the recipient is inside the visible cone', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    const started = beginLeagueBattle(encounter, [hero], 1)!
    const battle = { ...started, wards: [{ caster: hero.id, source: 0, targets: [hero.id] }] }
    const armor = leagueBattleHeroes(started)[0].armor ?? 0
    expect(leagueHeroInAntimagic(battle.encounter, hero.id)).toBe(true)
    expect(leagueBattleHeroes(battle)[0].armor).toBe(armor)
    expect(leagueWardOptions(battle.wards, battle.heroes, hero.id, battle.encounter)).toEqual([])
    const moved = advanceLeagueBattle(battle, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 2, y: 0 } })!
    expect(leagueHeroInAntimagic(moved.encounter, hero.id)).toBe(false)
    expect(leagueBattleHeroes(moved)[0].armor).toBe(armor + 1)
    expect(leagueWardOptions(moved.wards, moved.heroes, hero.id, moved.encounter)).toHaveLength(1)
    const returned = advanceLeagueBattle(moved, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 1, y: 1 } })!
    expect(leagueBattleHeroes(returned)[0].armor).toBe(armor)
    expect(returned.wards).toEqual(battle.wards)
  })

  it('suspends magical slowdown and protection without removing saved effects', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const unmodified = leagueParticipantMovement(battle.encounter, battle.encounter.tokens[0], leagueBattleHeroes(battle)[0])
    battle.effects[hero.id] = [{ id: 1, name: 'freeze', timing: 'round', remaining: 1, speedPenalty: 10 },
      { id: 2, name: 'cure', timing: 'round', remaining: 1, immunities: ['sickened'] }]
    battle.focus = { [hero.id]: [{ spell: 'hymn', targets: [hero.id] }] }
    const suppressed = leagueBattleHeroes(battle)[0]
    expect(suppressed.combat?.immunities).not.toContain('sickened')
    expect(suppressed.combat?.immunities).not.toContain('frightened')
    expect(leagueParticipantMovement(battle.encounter, battle.encounter.tokens[0], suppressed).effective).toBe(unmodified.effective)
    const moved = advanceLeagueBattle(battle, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 2, y: 0 } })!
    const restored = leagueBattleHeroes(moved)[0]
    expect(restored.combat?.immunities).toEqual(expect.arrayContaining(['sickened', 'frightened']))
    expect(leagueParticipantMovement(moved.encounter, moved.encounter.tokens[0], restored).effective).toBe(unmodified.effective! - 10)
    expect(moved.effects).toEqual(battle.effects)
    expect(moved.focus).toEqual(battle.focus)
    const enemy = { ...encounter.enemies[1], effects: [battle.effects[hero.id][0]] }
    const token = { ...encounter.tokens[2], x: 0, y: 1 }
    expect(leagueParticipantMovement(battle.encounter, token, undefined, enemy).effective)
      .toBe(gmParticipantMovement(token, undefined, encounter.enemies[1]).effective)
  })

  it('lets the cone pass through magical ice and restores its geometry and HP after suppression', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    encounter.tokens[1] = { ...encounter.tokens[1], x: 4, facing: 'west' }
    encounter.tokens.push({ id: 8, name: 'Water', x: 2, y: 1, kind: 'object', terrain: 'water', color: 'blue', symbol: 'waves' },
      { id: 9, name: 'Ice', x: 2, y: 1, kind: 'object', terrain: 'wall', color: 'blue', symbol: 'snowflake', spellIce: { hp: 2, untilRound: 1 } })
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const terrain = leagueCombatTerrain(battle.encounter)
    expect(leagueHeroInAntimagic(battle.encounter, hero.id)).toBe(true)
    expect(gmSquareVisibility(battle.encounter)(encounter.tokens[0], encounter.tokens[1])).toBe(false)
    expect(gmSquareVisibility(terrain)(encounter.tokens[0], encounter.tokens[1])).toBe(true)
    expect(terrain.tokens.map(({ id }) => id)).toEqual([1, 2, 3, 8])
    expect(leagueSpellProfile(battle.encounter, hero,
      { ...request, targets: [], iceTargets: [9], damageSteps: 0 })).toBeUndefined()
    expect(planLeagueWater(battle.encounter, hero,
      { water: 'freeze', delivery: 'touch', aim: { x: 2, y: 1 } }, [hero])).toBeUndefined()
    const cell = leagueBattleMoves(battle, hero.id, 'walk').find(({ x, y }) => x === 2 && y === 1)
    expect(cell?.cost).toBe(10)
    const moved = advanceLeagueBattle(battle, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 2, y: 1 } })!
    expect(moved.encounter.tokens.at(-1)?.spellIce).toMatchObject({ hp: 2, untilRound: 1 })
    const turned = { ...moved.encounter, tokens: moved.encounter.tokens.map((token) => token.enemyId === 4 ? { ...token, facing: 'east' as const } : token) }
    expect(leagueCombatTerrain(turned)).toBe(turned)
    expect(leagueSpellProfile(turned, hero, { ...request, targets: [], iceTargets: [9], delivery: 'touch', damageSteps: 0 })).toBeDefined()
    expect(leagueBattleMoves({ ...moved, encounter: turned }, hero.id, 'walk').some(({ x, y }) => x === 1 && y === 1)).toBe(true)
    const walled = { ...battle.encounter, tokens: [...battle.encounter.tokens,
      { id: 10, name: 'Wall', x: 3, y: 1, kind: 'object' as const, terrain: 'wall' as const, color: 'ink' as const, symbol: 'wall' as const }] }
    expect(leagueCombatTerrain(walled)).toBe(walled)
  })

  it('suspends the ray during actions and restores it upon leaving its cone', () => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = 'floating-eye'
    hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'incapacitated', note: '' }] }
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    battle.effects[hero.id] = [{ id: 1, name: 'petrification', condition: 'incapacitated', timing: 'round', die: 4, endsCondition: true }]
    battle.focus = { [hero.id]: [{ spell: 'hymn', targets: [hero.id] }] }
    expect(leagueBattleHeroes(battle)[0].conditions).not.toContain('incapacitated')
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: hero.id, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const confirmed = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const applied = advanceLeagueBattle(confirmed, { kind: 'cast-apply' })!
    expect(applied.lastCast?.antimagic).toBe(true)
    expect(applied.heroes[0].choices.tracking?.conditions).toEqual(hero.choices.tracking.conditions)
    expect(applied.effects[hero.id]).toEqual(battle.effects[hero.id])
    const moved = advanceLeagueBattle(applied, { kind: 'move', hero: hero.id, mode: 'walk', point: { x: 2, y: 0 } })!
    expect(leagueBattleHeroes(moved)[0]).toMatchObject({ conditions: expect.arrayContaining(['incapacitated']), symbol: 'mountain' })
    expect(moved.focus).toBeUndefined()
    expect(leagueBattleMoves(moved, hero.id, 'walk')).toEqual([])
    const independent = { ...battle, effects: { [hero.id]: [{ ...battle.effects[hero.id][0], endsCondition: false }] } }
    expect(leagueBattleHeroes(independent)[0].conditions).toContain('incapacitated')
  })

  it.each([false, true])('Enflesh ends a petrification and preserves independent incapacity (%s)', (independent) => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'enflesh' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara',
      tracking: { hp: 3, conditions: [{ id: 'incapacitated' as const, note: '' }] } } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    battle.effects[2] = [{ id: 1, name: 'petrification', condition: 'incapacitated', timing: 'round', die: 4, endsCondition: !independent }]
    const request: CastRequest = { spell: 'enflesh', mode: 'effect', delivery: 'remote', targets: [2], source: 0, damageSteps: 0, tap: 0 }
    const cast = { kind: 'cast', hero: 1, request } as const
    expect(advanceLeagueBattle(battle, { ...cast, request: { ...request, targets: [1] } })).toBeUndefined()
    const pending = advanceLeagueBattle(battle, cast)!
    expect(pending.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass', petrified: [2] } })
    const saved = JSON.stringify(pending)
    const readHero = (value: unknown) => battle.heroes.find(({ id }) => id === (value as { id?: number })?.id)
    expect(readLeagueBattle(JSON.parse(saved.replace('"petrified":[2]', '"petrified":[1]')), battle.heroes, readHero)).toBeUndefined()
    const restored = readLeagueBattle(JSON.parse(saved), battle.heroes, readHero)!
    const applied = advanceLeagueBattle(restored, { kind: 'cast-apply' })!
    expect(applied.lastCast).toMatchObject({ mana: 0, damage: [], depetrified: [2] })
    expect(applied.effects[2]).toEqual([])
    expect(applied.heroes[1].choices.tracking).toMatchObject({ hp: 3, conditions: independent ? ally.choices.tracking.conditions : [] })
    expect(leagueBattleHeroes(applied)[1].symbol).not.toBe('mountain')
    expect(applied.encounter.acted?.heroIds).toEqual([1])
    expect(applied.random).toBe(battle.random)
    expect(advanceLeagueBattle(applied, { kind: 'cast-apply' })).toBeUndefined()
    expect(beginLeagueSpellCast(encounter, hero, { ...request, mode: 'damage', delivery: 'touch', targets: [4] }, 1)).toBeDefined()
  })

  it('splits an Ochre Jelly hit with Shock without removing HP through its Immunity', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    encounter.enemies[0] = { ...encounter.enemies[0], profileId: 'ochre-jelly', hp: 21, maxHp: 21 }
    const cast = (mode: 'damage' | 'effect', seed: number) => applyLeagueSpellCast(acceptLeagueSpellCheck(rollLeagueSpellCheck(
      beginLeagueSpellCast(encounter, hero, { ...request, spell: 'zap', mode, delivery: 'touch', targets: [4], damageSteps: 0 }, seed)!,
      'roll')!, seed === 15500 ? 'luck' : undefined)!)!
    const applied = cast('damage', 15500)
    expect(applied.receipt).toMatchObject({ damage: [{ target: 4, hpLost: 0 }], splits: [4] })
    expect(applied.encounter.enemies.filter(({ profileId }) => profileId === 'ochre-jelly').map(({ hp }) => hp)).toEqual([11, 11])
    expect(cast('damage', 21).receipt?.splits).toBeUndefined()
    expect(cast('effect', 15500).receipt?.splits).toBeUndefined()
  })

  it('records a fall during opposition, allows Life in the next Hero Turn, and closes the window afterward', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'life' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', tracking: { hp: 1 } } }
    encounter.heroIds.push(ally.id)
    encounter.enemies = [encounter.enemies[0]]
    encounter.enemies[0].morale = null
    encounter.tokens = [{ ...encounter.tokens[0], x: 0 }, encounter.tokens[1],
      { id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' }]
    const started = beginLeagueBattle(encounter, [hero, ally], 1080)!
    const attack = advanceLeagueBattle(started, { kind: 'end-turn' })!
    expect(attack.pending?.kind).toBe('defense')
    if (attack.pending?.kind !== 'defense') throw new Error('Expected Defense')
    const { key } = attack.pending.exchange.queue[0]
    expect(attack.pending.exchange.queue[0].target?.id).toBe(ally.id)
    const roll = advanceLeagueBattle(attack, { kind: 'save-roll', key, choice: 'roll' })!
    const failed = advanceLeagueBattle(roll, { kind: 'save-accept', key })!
    const fallen = advanceLeagueBattle(failed, { kind: 'save-apply', key })!
    expect(fallen).toMatchObject({ phase: 'heroes', fallAfterTurn: { 2: 1 }, encounter: { time: { round: 2 } } })
    expect(fallen.heroes[1].fallen).toBe(true)
    expect(leagueRecentDeaths(fallen, fallen.heroes)).toEqual([2])
    expect(leagueRecentDeaths({ ...fallen, phase: 'enemies' }, fallen.heroes)).toEqual([])
    const sameHeroTurn = { ...started, fallAfterTurn: recordLeagueFalls(started, started.heroes, fallen.heroes) }
    expect(leagueRecentDeaths(sameHeroTurn, fallen.heroes)).toEqual([2])
    expect(leagueRecentDeaths({ ...sameHeroTurn, phase: 'enemies' }, fallen.heroes)).toEqual([])
    const life: CastRequest = { spell: 'life', delivery: 'touch', targets: [2], source: 0, damageSteps: 0, healingSteps: 1, tap: 0 }
    const command = { kind: 'cast', hero: 1, request: life } as const
    const expired = { ...fallen, encounter: { ...fallen.encounter, time: { ...fallen.encounter.time, round: 3 } } }
    expect(advanceLeagueBattle(expired, command)).toBeUndefined()
    expect(advanceLeagueBattle({ ...fallen, fallAfterTurn: undefined }, command)).toBeUndefined()
    const ready = advanceLeagueBattle(fallen, command)!
    expect(ready.pending).toMatchObject({ kind: 'cast', cast: { deaths: [2], outcome: 'pass' } })
    const broughtBack = advanceLeagueBattle(JSON.parse(JSON.stringify(ready)), { kind: 'cast-apply' })!
    const recovered = broughtBack.lastCast?.restored?.[0].hp
    expect(broughtBack.lastCast).toMatchObject({ mana: 1, revived: [2] })
    expect(recovered).toBeGreaterThan(1)
    expect(broughtBack.heroes[1].choices.tracking).toMatchObject({ hp: recovered, fatigue: 1 })
    expect(broughtBack.heroes[1].fallen).toBeUndefined()
    expect(broughtBack.fallAfterTurn).toBeUndefined()
    expect(broughtBack.encounter.acted?.heroIds).toEqual([1])
  })

  it('Life leaves an already exhausted target ineligible and applies the new Fatigue before restoring HP', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'life' }
    const ally = { id: 2, fallen: true as const, choices: { ...advancedPlayClass('vanguard', 1),
      tracking: { hp: 0, fatigue: 4 } } }
    encounter.heroIds.push(2)
    encounter.tokens.push({ id: 8, heroId: 2, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const life: CastRequest = { spell: 'life', delivery: 'touch', targets: [2], source: 0, damageSteps: 0, healingSteps: 1, tap: 0 }
    const cast = beginLeagueSpellCast(encounter, hero, life, 1, undefined, [hero, ally], [2])!
    const applied = applyLeagueSpellCast(cast)!
    expect(applied.allies?.[0]).toMatchObject({ fallen: true, choices: { tracking: { hp: 0, fatigue: 5 } } })
    expect(applied.receipt?.revived).toEqual([])
    expect(beginLeagueSpellCast(encounter, hero, life, 1, undefined, [hero, applied.allies![0]], [2])).toBeUndefined()
  })

  it.each([
    { interruption: 'none', healed: 2 }, { interruption: 'drop', healed: 0 }, { interruption: 'hit', healed: 0 },
  ])(
    'resolves focused Life at the next Heroes’ Turn with interruption set to $interruption', ({ interruption, healed }) => {
      const interrupted = interruption !== 'none'
      const { encounter, hero } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': 'life' }
      const ally = { id: 2, fallen: true as const,
        choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', tracking: { hp: 0 } } }
      encounter.heroIds.push(ally.id)
      encounter.enemies = [encounter.enemies[0]]
      encounter.enemies[0].morale = null
      if (interruption !== 'hit') encounter.enemies[0].conditions = ['paralyzed']
      encounter.tokens = [...encounter.tokens.slice(0, 2),
        { id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' }]
      const battle = { ...beginLeagueBattle(encounter, [hero, ally], interruption === 'hit' ? 2 : 1)!, fallAfterTurn: { 2: 0 } }
      const pending = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: { spell: 'life', delivery: 'touch',
        targets: [2], source: 0, damageSteps: 0, healingSteps: 1, tap: 0, focus: true } })!
      const casting = advanceLeagueBattle(pending, { kind: 'cast-apply' })!
      expect(casting.lastCast).toMatchObject({ mana: 1, revived: [] })
      expect(casting.heroes[1].fallen).toBe(true)
      expect(casting.encounter.acted?.heroIds).toEqual([1])
      expect(casting.focus).toMatchObject({ 1: [{ spell: 'life', targets: [2], healing: { groups: [{ dice: [[1]] }] } }] })
      const resumed = JSON.parse(JSON.stringify(casting)) as typeof casting
      const beforeTurn = interruption === 'drop' ? advanceLeagueBattle(resumed, { kind: 'drop-focus', hero: 1, spell: 'life' })! : resumed
      let next = advanceLeagueBattle(beforeTurn, { kind: 'end-turn' })!
      if (interruption === 'hit') {
        if (next.pending?.kind !== 'defense') throw new Error('Expected Defense')
        const { key } = next.pending.exchange.queue[0]
        const rolled = advanceLeagueBattle(next, { kind: 'save-roll', key, choice: 'roll' })!
        const failed = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
        next = advanceLeagueBattle(failed, { kind: 'save-apply', key })!
        expect(next.lastDefense?.receipt).toMatchObject({ confirmedDamage: 1, difficulty: 8, roll: 1 })
        expect(next.heroes[0].fallen).toBeUndefined()
      }
      expect(next.encounter.time.round).toBe(2)
      expect(next.heroes[1].choices.tracking?.hp).toBe(healed)
      expect(next.heroes[1].choices.tracking?.fatigue ?? 0).toBe(Number(!interrupted))
      expect(next.heroes[1].fallen).toBe(interrupted ? true : undefined)
      expect(next.heroes[0].choices.tracking?.mana).toBe(casting.heroes[0].choices.tracking?.mana)
      expect(next.encounter.acted?.heroIds).toEqual([])
      expect(next.focus).toBeUndefined()
      expect(next.lastRevival).toEqual(interrupted ? undefined : [{ target: 2, hp: 2 }])
      expect(takeLeagueInk(structuredClone(next.lastRevival))).toEqual([])
      expect(takeLeagueInk(next.lastRevival)).toMatchObject(interrupted ? [] : [
        { visual: 'life', targets: [encounter.tokens.find(token => token.heroId === 2)!.id], result: 'contact' },
      ])
      expect(takeLeagueInk(next.lastRevival)).toEqual([])
      expect(next.fallAfterTurn).toEqual(interrupted ? { 2: 0 } : undefined)
      if (interruption !== 'hit') expect(next.random).toBe(casting.random)
      const following = advanceLeagueBattle(next, { kind: 'end-turn' })!
      expect(following.heroes[1].choices.tracking?.fatigue ?? 0).toBe(Number(!interrupted))
      expect(following.lastRevival).toBeUndefined()
    },
  )

  it('Cure treats a willing ally without a Check and protects them for the Round', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'cure' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara',
      tracking: { hp: 1, conditions: [{ id: 'sickened' as const, note: '' }, { id: 'blinded' as const, note: '' }] } } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    battle.effects[2] = [{ id: 1, name: '', condition: 'sickened', timing: 'round', die: 4, endsCondition: true,
      sicknessDamage: { interval: 1, untilRoll: 1 } }]
    const cure = { spell: 'cure', delivery: 'touch', targets: [ally.id], source: 0, damageSteps: 0, healingSteps: 0, tap: 0 } as const
    expect(advanceLeagueBattle(battle, { kind: 'cast', hero: hero.id, request: { ...cure, targets: [4] } })).toBeUndefined()
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: hero.id, request: { ...cure, targets: [ally.id] } })!
    expect(prepared.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    expect(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })).toBeUndefined()
    expect(advanceLeagueBattle(prepared, { kind: 'cast-cancel' })?.heroes).toEqual(battle.heroes)
    const cast = advanceLeagueBattle(JSON.parse(JSON.stringify(prepared)), { kind: 'cast-apply' })!
    expect(cast.lastCast).toMatchObject({ mana: 0, damage: [], restored: [{ target: 2, hp: 0 }] })
    expect(takeLeagueInk(structuredClone(cast.lastCast))).toEqual([])
    expect(takeLeagueInk(cast.lastCast)).toMatchObject([
      { visual: 'cure', delivery: 'touch', targets: [8], result: 'contact', gesture: 'cast' },
    ])
    expect(takeLeagueInk(cast.lastCast)).toEqual([])
    expect(cast.heroes[1].choices.tracking).toMatchObject({ hp: 1, conditions: [] })
    expect(cast.effects[2]).toMatchObject([{ name: 'cure', remaining: 1, immunities: ['blinded', 'sickened'] }])
    const restored = leagueBattleHeroes(cast)
    expect(restored[1].combat?.immunities).toEqual(expect.arrayContaining(['blinded', 'sickened']))
    const target = gmResolutionRecipients(encounter, restored, 4).find(({ type, id }) => type === 'hero' && id === 2)!
    const venom = { id: 'test-venom', names: ['Veneno', 'Venom'] as [string, string], kind: 'melee' as const,
      save: 'reflex' as const, procedure: '2 (d4) and Sickened (Cd4)' }
    const hit = { ...newGmResolution(venom, 'test'), outcome: 'fail' as const, rawDamage: 2 }
    expect(gmResolutionPreview(hit, venom, encounter.enemies[0], target).condition).toBeUndefined()
    const next = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    expect(next.effects[2]).toEqual([])
    expect(leagueBattleHeroes(next)[1].combat?.immunities).not.toContain('sickened')
  })

  it.each([
    { choice: 'reduce', seed: 157, damage: 0, mana: 1, focused: false },
    { choice: 'miss', seed: 92, damage: 2, mana: 1, focused: false },
    { choice: 'decline', seed: 29, damage: 2, mana: 0, focused: false },
    { choice: 'reduce', seed: 157, damage: 0, mana: 1, focused: true },
    { choice: 'decline', seed: 29, damage: 2, mana: 0, focused: true },
  ])('applies Ward Armor and the $choice reaction with Focus set to $focused', ({ choice, seed, damage, mana, focused }) => {
    const { encounter, hero } = fixture()
    encounter.enemies = [encounter.enemies[0]]
    encounter.enemies[0].morale = null
    encounter.tokens = encounter.tokens.slice(0, 2)
    const battle = beginLeagueBattle(encounter, [hero], seed)!
    const original = leagueBattleHeroes(battle)[0]
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'ward', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, ...(focused && { focus: true as const }),
    } })!
    expect(prepared.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    const warded = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(leagueBattleHeroes(warded)[0].armor).toBe(original.armor! + 1)
    const enemy = advanceLeagueBattle(warded, { kind: 'end-turn' })!
    if (enemy.pending?.kind !== 'defense') throw new Error('Expected Defense')
    const { key } = enemy.pending.exchange.queue[0]
    const check = advanceLeagueBattle(enemy, { kind: 'save-roll', key, choice: 'roll' })!
    const fail = advanceLeagueBattle(check, { kind: 'save-accept', key })!
    const reaction = advanceLeagueBattle(fail, { kind: 'save-apply', key })!
    expect(reaction.pending).toMatchObject({ kind: 'defense', exchange: { ward: true, queue: [{ rawDamage: 4 }] } })
    expect(advanceLeagueBattle(reaction, { kind: 'save-apply', key })).toBeUndefined()
    if (choice === 'reduce') {
      const studied = { ...reaction, heroes: reaction.heroes.map(member => ({ ...member, studied: [{ count: 1, expiresAt: 4 }],
        choices: { ...member.choices, tracking: { ...member.choices.tracking, counters: { study: 1 } } } })) }
      const paid = advanceLeagueBattle(studied, { kind: 'ward-roll', key, caster: 1, mana: 1, choice: 'study' })!
      expect(paid.heroes[0]).toMatchObject({ studied: [], choices: { tracking: { mana: original.mana! - 1, counters: { study: 0 } } } })
      const done = advanceLeagueBattle(JSON.parse(JSON.stringify(paid)), { kind: 'ward-confirm', key })!
      expect(done.heroes[0].studied).toEqual([])
    }
    const rolled = choice === 'decline' ? undefined
      : advanceLeagueBattle(reaction, { kind: 'ward-roll', key, caster: 1, mana: 1, choice: 'roll' })!
    if (rolled) {
      expect(rolled.pending).toMatchObject({ kind: 'defense', exchange: { ward: { caster: 1, mana: 1 } } })
      if (choice === 'reduce') {
        expect(leagueWardOptions(leagueBattleWards(rolled), rolled.heroes, 1)[0].difficulty).toBe(14)
        expect(rolled.pending).toMatchObject({ exchange: { ward: { check: { groups: [{ dice: [[16]] }] } } } })
      }
      expect(advanceLeagueBattle(rolled, { kind: 'ward-decline', key })).toBeUndefined()
    }
    const resolved = rolled ? advanceLeagueBattle(JSON.parse(JSON.stringify(rolled)), { kind: 'ward-confirm', key })!
      : advanceLeagueBattle(reaction, { kind: 'ward-decline', key })!
    if (choice === 'reduce') expect(resolved.lastDefense?.ward?.groups[0].dice).toEqual([[2]])
    expect(resolved.lastDefense?.receipt.confirmedDamage).toBe(damage)
    expect(resolved.heroes[0].choices.tracking?.mana).toBe(original.mana! - mana)
    expect(resolved.wards).toBeUndefined()
    expect(leagueBattleHeroes(resolved)[0].armor).toBe(original.armor)
    expect(resolved.pending?.kind).toBe(focused && !damage ? 'ward-focus' : undefined)
    expect(!!resolved.focus).toBe(focused && !damage)
  })

  it('keeps the first Ward target free and renews protection only after a start-of-turn decision', () => {
    const { encounter, hero } = fixture()
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const original = leagueBattleHeroes(battle)[0]
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'ward', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, focus: true,
    } })!
    const focused = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(focused.lastCast).toMatchObject({ mana: 0 })
    expect(focused.focus).toEqual({ 1: [{ spell: 'ward', source: 0, targets: [1], paidThrough: 1 }] })
    expect(leagueBattleHeroes(focused)[0].armor).toBe(original.armor! + 1)
    const pending = advanceLeagueBattle(focused, { kind: 'end-turn' })!
    expect(pending.pending?.kind).toBe('ward-focus')
    expect(leagueBattleHeroes(pending)[0].armor).toBe(original.armor)
    expect(advanceLeagueBattle(pending, { kind: 'end-turn' })).toBeUndefined()
    const renewed = advanceLeagueBattle(JSON.parse(JSON.stringify(pending)), { kind: 'ward-upkeep', caster: 1, maintain: true })!
    expect(renewed.focus?.[1][0]).toMatchObject({ paidThrough: 2 })
    expect(renewed.encounter.acted?.heroIds).toEqual([])
    expect(renewed.random).toBe(pending.random)
    expect(leagueBattleHeroes(renewed)[0]).toMatchObject({ armor: original.armor! + 1, mana: original.mana })
    expect(advanceLeagueBattle(renewed, { kind: 'ward-upkeep', caster: 1, maintain: true })).toBeUndefined()
    const next = advanceLeagueBattle(renewed, { kind: 'end-turn' })!
    const ended = advanceLeagueBattle(next, { kind: 'ward-upkeep', caster: 1, maintain: false })!
    expect(ended.focus).toBeUndefined()
    expect(leagueBattleHeroes(ended)[0]).toMatchObject({ armor: original.armor, mana: original.mana })
  })

  it('charges Ward Focus for each additional target and offers ending it when the group cannot afford upkeep', () => {
    const { encounter, hero } = fixture()
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara' } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    hero.choices.tracking = { ...hero.choices.tracking, mana: 2 }
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'ward', delivery: 'remote', targets: [1, 2], source: 0, damageSteps: 0, tap: 0, focus: true,
    } })!
    const focused = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(focused.lastCast).toMatchObject({ mana: 2, focusMana: 1 })
    expect(leagueBattleHeroes(focused)[1].armor).toBe(leagueBattleHeroes(battle)[1].armor! + 1)
    const pending = advanceLeagueBattle(focused, { kind: 'end-turn' })!
    expect(pending.heroes[0].choices.tracking?.mana).toBe(0)
    expect(advanceLeagueBattle(pending, { kind: 'ward-upkeep', caster: 1, maintain: true })).toBeUndefined()
    const ended = advanceLeagueBattle(pending, { kind: 'ward-upkeep', caster: 1, maintain: false })!
    expect(ended.pending).toBeUndefined()
    expect(ended.encounter.acted?.heroIds).toEqual([])
    expect(ended.heroes[0].choices.tracking?.mana).toBe(0)
  })

  it('resumes multiple Ward upkeep decisions after the first caster pays', () => {
    const { encounter, hero } = fixture()
    const ally = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    const castOnSelf = (state: typeof battle, caster: number) => {
      const prepared = advanceLeagueBattle(state, { kind: 'cast', hero: caster, request: {
        spell: 'ward', delivery: 'touch', targets: [caster], source: 0, damageSteps: 0, tap: 0, focus: true,
      } })!
      return advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    }
    const focused = castOnSelf(castOnSelf(battle, 1), 2)
    const pending = advanceLeagueBattle(focused, { kind: 'end-turn' })!
    expect(advanceLeagueBattle(pending, { kind: 'ward-upkeep', caster: 2, maintain: true })).toBeUndefined()
    const partial = advanceLeagueBattle(pending, { kind: 'ward-upkeep', caster: 1, maintain: true })!
    const resumed = JSON.parse(JSON.stringify(partial)) as typeof partial
    expect(resumed.pending?.kind).toBe('ward-focus')
    expect(advanceLeagueBattle(resumed, { kind: 'ward-upkeep', caster: 1, maintain: true })).toBeUndefined()
    const finished = advanceLeagueBattle(resumed, { kind: 'ward-upkeep', caster: 2, maintain: false })!
    expect(finished.pending).toBeUndefined()
    expect(leagueBattleHeroes(finished).map(({ mana }) => mana)).toEqual([4, 4])
    expect(leagueBattleHeroes(finished).map(({ armor }) => armor)).toEqual([2, 1])
  })

  it('Hymn calms Remote targets without healing or curing Sickened', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'hymn' }
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1, conditions: [{ id: 'frightened', note: '' }] }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara',
      tracking: { hp: 1, conditions: [{ id: 'sickened' as const, note: '' }, { id: 'berserk' as const, note: '' }] } } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const prepared = beginLeagueSpellCast(encounter, hero, { spell: 'hymn', delivery: 'remote', targets: [1, 2],
      source: 0, damageSteps: 0, healingSteps: 0, tap: 0 }, 1, undefined, [hero, ally])!
    expect(prepared.damage).toBeUndefined()
    const cast = applyLeagueSpellCast(prepared)!
    expect(cast.receipt?.restored).toEqual([{ target: 1, hp: 0 }, { target: 2, hp: 0 }])
    expect(cast.receipt?.mana).toBe(1)
    expect(cast.hero.choices.tracking?.conditions).toEqual([])
    expect(cast.allies?.[0].choices.tracking?.conditions).toEqual([{ id: 'sickened', note: '' }])

    const luminary = { ...hero, choices: { ...advancedPlayClass('luminary', 1), spells: { 'class-1': 'hymn', 'class-2': 'burn', 'class-3': 'ward' } } }
    const hymn = beginLeagueSpellCast(encounter, luminary, { ...prepared.request, delivery: 'touch', targets: [1] }, 13346)!
    expect(hymn.damage).toBeUndefined()
  })

  it('maintains Cure across rounds without spending Mana again and lets the caster drop it without an Action', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'cure' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const request = { spell: 'cure', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const cast = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(cast.encounter.acted?.heroIds).toEqual([1])
    const next = advanceLeagueBattle(JSON.parse(JSON.stringify(cast)), { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(next.focus).toEqual({ 1: [{ spell: 'cure', targets: [1] }] })
    expect(leagueBattleHeroes(next)[0].combat?.immunities).toEqual(expect.arrayContaining(['blinded', 'sickened']))
    expect(next.heroes[0].choices.tracking?.mana).toBe(cast.heroes[0].choices.tracking?.mana)
    const dropped = advanceLeagueBattle(next, { kind: 'drop-focus', hero: 1, spell: 'cure' })!
    expect(dropped.focus).toBeUndefined()
    expect(dropped.encounter.acted?.heroIds).toEqual([])
    expect(leagueBattleHeroes(dropped)[0].combat?.immunities).not.toContain('sickened')
  })

  it.each([
    { seed: 1, roll: 1, damage: 0, broken: false },
    { seed: 8, roll: 1, damage: 1, broken: true },
    { seed: 2456, roll: 4, damage: 1, broken: false },
  ])('checks Focus after a Save of $roll and $damage damage', ({ seed, roll, damage, broken }) => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'cure' }
    encounter.enemies = [encounter.enemies[0]]
    encounter.enemies[0].morale = null
    encounter.tokens = encounter.tokens.slice(0, 2)
    const battle = beginLeagueBattle(encounter, [hero], seed)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: { spell: 'cure', delivery: 'touch',
      targets: [1], source: 0, damageSteps: 0, tap: 0, focus: true } })!
    const cast = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    const attacked = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    if (attacked.pending?.kind !== 'defense') throw new Error('Expected Defense')
    const { key } = attacked.pending.exchange.queue[0]
    const dropped = advanceLeagueBattle(attacked, { kind: 'drop-focus', hero: 1, spell: 'cure' })!
    expect(dropped.pending).toMatchObject({ kind: 'defense', exchange: { queue: attacked.pending.exchange.queue } })
    expect(dropped.pending?.kind === 'defense' && dropped.pending.exchange.heroes[0].combat?.immunities).not.toContain('sickened')
    const rolled = advanceLeagueBattle(attacked, { kind: 'save-roll', key, choice: 'roll' })!
    const failed = advanceLeagueBattle(rolled, { kind: 'save-accept', key })!
    const hit = advanceLeagueBattle(failed, { kind: 'save-apply', key })!
    expect(hit.lastDefense?.receipt).toMatchObject({ confirmedDamage: damage, difficulty: 8, roll, confirmedOutcome: 'fail' })
    expect(hit.heroes[0].fallen).toBeUndefined()
    expect(hit.focus === undefined).toBe(broken)
  })

  it.each([{ level: 1, spells: ['hymn'] }, { level: 2, spells: ['cure', 'hymn'] }] as const)(
    'uses the existing spell Focus limit for a level $level Wizard', ({ level, spells }) => {
      const { encounter, hero } = fixture()
      hero.choices = { ...advancedPlayClass('wizard', level), name: 'Lia', spells: { 'class-1': 'cure', 'class-2': 'hymn' } }
      encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
      const battle = beginLeagueBattle(encounter, [hero], 1)!
      const cast = (state: typeof battle, spell: string) => {
        const prepared = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: {
          spell, delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, focus: true,
        } })!
        return advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
      }
      const next = advanceLeagueBattle(cast(battle, 'cure'), { kind: 'end-turn' })!
      expect(cast(next, 'hymn').focus?.[1].map(({ spell }) => spell)).toEqual(spells)
    },
  )

  it('uses the calculator price, one shared damage pool, and one Mana payment across a restored Cast', () => {
    const { encounter, hero } = fixture()
    const start = beginLeagueSpellCast(encounter, hero, request, 15500)!
    expect(leagueSpellProfile(encounter, hero, request)).toMatchObject({ cost: { mana: 2 }, damage: { count: 2, sides: 6 } })
    const check = rollLeagueSpellCheck(start, 'roll')!
    expect(check.check?.groups[0].dice).toEqual([[20]])
    expect(acceptLeagueSpellCheck(check)).toBeUndefined()
    const damage = acceptLeagueSpellCheck(check, 'damage')!
    expect(damage.damage?.groups).toHaveLength(1)
    expect(damage.damage?.groups[0].dice).toHaveLength(2)
    const resumed: LeagueSpellCast = JSON.parse(JSON.stringify(damage))
    const applied = applyLeagueSpellCast(resumed)!
    expect(applied.receipt).toMatchObject({ mana: 2, damage: [{ target: 4 }, { target: 5 }] })
    expect(applied.receipt?.damage[0].hpLost).toBe(applied.receipt?.damage[1].hpLost)
    const startingMana = currentResources(deriveCharacter(hero.choices), hero.choices.tracking).mana!
    expect(applied.hero.choices.tracking?.mana).toBe(startingMana - 2)
    expect(applyLeagueSpellCast(applied)).toBeUndefined()
    expect(applied.encounter.acted?.heroIds).toEqual([1])
  })

  it('charges a failed Cast without rolling or applying damage', () => {
    const { encounter, hero } = fixture()
    const check = rollLeagueSpellCheck(beginLeagueSpellCast(encounter, hero, request, 1)!, 'roll')!
    const failure = acceptLeagueSpellCheck(check)!
    const applied = applyLeagueSpellCast(failure)!
    expect(failure.outcome).toBe('fail')
    expect(failure.damage).toBeUndefined()
    expect(applied.receipt).toMatchObject({ mana: 2, damage: [{ hpLost: 0 }, { hpLost: 0 }] })
    expect(applied.encounter.enemies.map(({ hp }) => hp)).toEqual([18, 18])
  })

  it('enforces reach, line of sight, casting hands and the current Mana pool', () => {
    const { encounter, hero } = fixture()
    expect(beginLeagueSpellCast(encounter, hero, { ...request, delivery: 'touch' }, 1)).toBeUndefined()
    expect(beginLeagueSpellCast(encounter, hero, { ...request, delivery: 'touch', targets: [5] }, 1)).toBeUndefined()
    const armed = { ...hero, choices: { ...hero.choices, purchases: [{ id: 'longbow', quantity: 1 }],
      weapons: [{ item: 'longbow', copy: 1, grip: '2h' as const }] } }
    expect(beginLeagueSpellCast(encounter, armed, request, 1)).toBeUndefined()
    expect(beginLeagueSpellCast(encounter, { ...hero, choices: { ...hero.choices,
      tracking: { ...hero.choices.tracking, mana: 1 } } }, request, 1)).toBeUndefined()
    encounter.tokens[1].x = 4
    encounter.tokens.push({ id: 9, name: 'Wall', x: 2, y: 0, height: 4, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(beginLeagueSpellCast(encounter, hero, request, 1)).toBeUndefined()
  })

  it('uses Tap for a Sorcerer and leaves ordinary Mana untouched for that portion', () => {
    const { encounter, hero } = fixture('sorcerer')
    const selected = { ...request, targets: [4], tap: 1 }
    const rolled = rollLeagueSpellCheck(beginLeagueSpellCast(encounter, hero, selected, 15500)!, 'roll')!
    const cast = applyLeagueSpellCast(acceptLeagueSpellCheck(rolled, 'damage')!)!
    expect(cast.receipt).toMatchObject({ mana: 0, hp: 1 })
    expect(cast.hero.choices.tracking).toMatchObject({ hp: 3, castingHpSpent: 1 })
    expect(cast.hero.choices.tracking?.mana).toBe(hero.choices.tracking?.mana)
  })

  it('uses a visible Cube anchor and gives an Aura only the enemies selected inside it', () => {
    const { encounter, hero } = fixture()
    const cube = { ...request, damageSteps: 0, delivery: 'cube', aim: { x: 2, y: 1 }, targets: [] } as const
    const cast = { ...cube, targets: [] }
    expect(leagueSpellArea(encounter, hero.id, cast)?.cells).toEqual([{ x: 2, y: 1 }])
    expect(leagueSpellProfile(encounter, hero, cast)?.targets.map(({ id }) => id)).toEqual([4])
    expect(beginLeagueSpellCast(encounter, hero, { ...cast, aim: { x: -1, y: 1 } }, 1)).toBeUndefined()
    const aura: CastRequest = { ...cast, delivery: 'aura', aim: undefined, targets: [5] }
    expect(leagueSpellProfile(encounter, hero, aura)?.targets.map(({ id }) => id)).toEqual([5])
    encounter.tokens[2].x = 10
    expect(beginLeagueSpellCast(encounter, hero, aura, 1)).toBeUndefined()
  })

  it('clips a Cone and Line at a wall and prices wider and taller Lines using the shared calculator', () => {
    const { encounter, hero } = fixture()
    const direction = { x: 8, y: 1 }
    const cone: CastRequest = { ...request, delivery: 'cone', targets: [], aim: direction, damageSteps: 0 }
    const line: CastRequest = { ...cone, delivery: 'line', lineWidthSteps: 1, lineHeightSteps: 1 }
    expect(leagueSpellArea(encounter, hero.id, cone)?.cells).toContainEqual({ x: 2, y: 1 })
    expect(leagueSpellProfile(encounter, hero, line)).toMatchObject({ cost: { mana: 8 }, available: false })
    expect(leagueSpellArea(encounter, hero.id, line)?.cells).toContainEqual({ x: 3, y: 2 })
    encounter.tokens.push({ id: 8, name: 'Wall', x: 2, y: 0, height: 4, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(leagueSpellArea(encounter, hero.id, cone)?.cells.some(({ x }) => x > 2)).toBe(false)
    expect(leagueSpellArea(encounter, hero.id, line)?.cells.some(({ x }) => x > 2)).toBe(false)
    expect(beginLeagueSpellCast(encounter, hero, { ...cone, delivery: 'sphere', aim: { x: 5, y: 1 } }, 1)).toBeUndefined()
  })

  it('warns through the target profile and records friendly fire once when a Sphere overlaps the caster', () => {
    const { encounter, hero } = fixture()
    const sphere: CastRequest = { ...request, delivery: 'sphere', targets: [], aim: { x: 2, y: 1 }, damageSteps: 0 }
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    expect(leagueSpellProfile(state.encounter, hero, sphere)?.targets.some(({ kind, id }) => kind === 'hero' && id === hero.id)).toBe(true)
    const drafted = advanceLeagueBattle(state, { kind: 'cast', hero: hero.id, request: sphere })!
    const rolled = advanceLeagueBattle(drafted, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'damage' })!
    const result = advanceLeagueBattle(JSON.parse(JSON.stringify(accepted)), { kind: 'cast-apply' })!
    expect(result.lastCast?.damage).toContainEqual({ target: hero.id, kind: 'hero', hpLost: 4 })
    expect(result.lastCast?.damage.filter(({ kind }) => kind === 'hero')).toHaveLength(1)
    expect(result.heroes[0]).toMatchObject({ fallen: true, choices: { tracking: { hp: 0 } } })
    expect(result.phase).toBe('defeat')
    expect(advanceLeagueBattle(result, { kind: 'cast-apply' })).toBeUndefined()
  })

  it.each([{ startingHp: 4, finalHp: 3 }, { startingHp: 1, finalHp: 0 }])('resolves friendly Ward reactions at $startingHp HP', ({ startingHp, finalHp }) => {
    const { encounter, hero } = fixture()
    const guardian = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
    guardian.choices.tracking = { ...guardian.choices.tracking, hp: startingHp }
    const ally = { id: 3, choices: { ...advancedPlayClass('wizard', 1), name: 'Nina' } }
    encounter.heroIds.push(2, 3)
    encounter.enemies.forEach((enemy) => { enemy.morale = null })
    encounter.tokens[0].x = 0
    encounter.tokens.push(
      { id: 8, heroId: 2, name: 'Iara', x: 2, y: 0, kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 9, heroId: 3, name: 'Nina', x: 2, y: 2, kind: 'hero', color: 'green', symbol: 'initials' },
    )
    const battle = beginLeagueBattle(encounter, [hero, guardian, ally], 10492)!
    const ward = advanceLeagueBattle(battle, { kind: 'cast', hero: 2, request: {
      spell: 'ward', delivery: 'remote', targets: [2, 3], source: 0, damageSteps: 0, tap: 0,
    } })!
    const protectedParty = advanceLeagueBattle(ward, { kind: 'cast-apply' })!
    const draft = advanceLeagueBattle(protectedParty, { kind: 'cast', hero: 1, request: {
      spell: 'burn', delivery: 'sphere', aim: { x: 2, y: 1 }, targets: [], source: 0, damageSteps: 0, tap: 0,
    } })!
    const rolled = advanceLeagueBattle(draft, { kind: 'cast-roll', choice: 'roll' })!
    const cast = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const first = advanceLeagueBattle(cast, { kind: 'cast-apply' })!
    expect(first.pending).toMatchObject({ kind: 'cast', warding: { target: 2, ward: true } })
    expect(first.heroes[1].choices.tracking?.hp).toBe(startingHp)
    const firstKey = leagueCastWardKey(2)
    const reaction = advanceLeagueBattle(first, { kind: 'ward-roll', key: firstKey, caster: 2, mana: 1, choice: 'roll' })!
    expect(advanceLeagueBattle(reaction, { kind: 'cast-apply' })).toBeUndefined()
    const second = advanceLeagueBattle(JSON.parse(JSON.stringify(reaction)), { kind: 'ward-confirm', key: firstKey })!
    expect(second.pending).toMatchObject({ kind: 'cast', warding: { target: 3, ward: true,
      resolved: [{ target: 2, reduction: { groups: [{ dice: [[2]] }] } }] } })
    expect(second.heroes[1].choices.tracking).toMatchObject({ hp: startingHp, mana: 2 })
    const applied = advanceLeagueBattle(second, { kind: 'ward-decline', key: leagueCastWardKey(3) })!
    expect(applied.lastCast?.damage).toEqual(expect.arrayContaining([
      { target: 4, hpLost: 4 }, { target: 2, kind: 'hero', hpLost: 1 }, { target: 3, kind: 'hero', hpLost: 3 },
    ]))
    expect(applied.heroes.map(({ choices }) => choices.tracking?.hp)).toEqual([4, finalHp, 1])
    expect(!!applied.heroes[1].fallen).toBe(finalHp === 0)
    expect(applied.heroes[1].choices.tracking?.mana).toBe(2)
    expect(applied.encounter.acted?.heroIds).toEqual([2, 1])
  })

  it('does not let the attacking Hero spend Mana reserved for the original Cast', () => {
    const { encounter, hero } = fixture()
    hero.choices.tracking = { ...hero.choices.tracking, mana: 2 }
    const battle = { ...beginLeagueBattle(encounter, [hero], 10492)!, wards: [{ caster: 1, source: 0, targets: [1] }] }
    const drafted = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'burn', delivery: 'cube', aim: { x: 1, y: 1 }, targets: [], source: 0, damageSteps: 0, tap: 0,
    } })!
    const rolled = advanceLeagueBattle(drafted, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const offered = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    const key = leagueCastWardKey(1)
    expect(advanceLeagueBattle(offered, { kind: 'ward-roll', key, caster: 1, mana: 2, choice: 'roll' })).toBeUndefined()
    const check = advanceLeagueBattle(offered, { kind: 'ward-roll', key, caster: 1, mana: 1, choice: 'roll' })!
    const applied = advanceLeagueBattle(check, { kind: 'ward-confirm', key })!
    expect(applied.heroes[0].choices.tracking).toMatchObject({ hp: 3, mana: 0 })
    expect(applied.lastCast?.mana).toBe(1)
  })

  it.each([
    { mode: 'effect', seed: 10492, benefit: undefined, condition: 'dazed', cost: 0, rolledDamage: false },
    { mode: 'effect', seed: 15500, benefit: 'effect', condition: 'paralyzed', cost: 0, rolledDamage: false },
    { mode: 'both', seed: 15500, benefit: 'effect', condition: 'paralyzed', cost: 1, rolledDamage: true },
    { mode: 'damage', seed: 15500, benefit: 'damage', condition: undefined, cost: 0, rolledDamage: true },
  ] as const)('uses the selected Zap mode $mode with the critical benefit $benefit', ({ mode, seed, benefit, condition, cost, rolledDamage }) => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    encounter.enemies = [encounter.enemies[0]]
    encounter.enemies[0].morale = null
    encounter.tokens = encounter.tokens.slice(0, 2)
    const opening = beginLeagueBattle(encounter, [hero], seed)!
    const request = { spell: 'zap', mode, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const prepared = advanceLeagueBattle(opening, { kind: 'cast', hero: 1, request })!
    const check = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(check, { kind: 'cast-accept', benefit })!
    expect(accepted.pending?.kind === 'cast' && !!accepted.pending.cast.damage).toBe(rolledDamage)
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(accepted)), accepted.heroes, () => accepted.heroes[0])!
    const applied = advanceLeagueBattle(restored, { kind: 'cast-apply' })!
    expect(applied.lastCast?.mana).toBe(cost)
    expect(applied.lastCast?.conditions).toEqual(condition ? [{ target: 4, kind: 'enemy', condition }] : undefined)
    expect(applied.encounter.enemies[0].conditions).toEqual(condition ? [condition] : [])
    if (condition === 'paralyzed') {
      const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
      expect(next.pending).toBeUndefined()
      expect(next.encounter.time.round).toBe(2)
      expect(next.encounter.enemies[0].conditions).toEqual([])
    }
  })

  it.each([false, true])('modifies actual movement only while Tempo is active (faster %s)', faster => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'tempo' }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'tempo', willing: true, delivery: 'touch', targets: [1], source: 0,
      damageSteps: 0, effectSteps: 1, tap: 0, focus: true, ...(faster && { faster: true as const }) } satisfies CastRequest
    const speed = (state: typeof battle) => leagueParticipantMovement(state.encounter, state.encounter.tokens[0], leagueBattleHeroes(state)[0]).remaining!
    const restore = (state: typeof battle) => readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, () => hero)!
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const applied = advanceLeagueBattle(restore(ready), { kind: 'cast-apply' })!
    const feet = faster ? 10 : -10
    expect(applied.lastCast).toMatchObject({ mana: 1, tempo: { feet, recipients: [{ kind: 'hero', target: 1 }] } })
    expect(takeLeagueInk(applied.lastCast)[0]).toMatchObject({ visual: 'tempo', targets: [1] })
    expect(speed(restore(applied))).toBe(speed(battle) + feet)
    const next = advanceLeagueBattle(restore(applied), { kind: 'end-turn' })!
    expect(next.pending).toBeUndefined()
    expect(speed(restore(next))).toBe(speed(battle) + feet)
    expect(speed(advanceLeagueBattle(next, { kind: 'drop-focus', hero: 1, spell: 'tempo' })!)).toBe(speed(battle))
    const once = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: { ...request, focus: undefined } })!
    const changed = advanceLeagueBattle(once, { kind: 'cast-apply' })!
    expect(speed(changed)).toBe(speed(battle) + feet)
    expect(speed(advanceLeagueBattle(changed, { kind: 'end-turn' })!)).toBe(speed(battle))
  })

  it('maintains Tempo for two willing heroes after reload with no hostile roll', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'tempo' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara' } }
    encounter.heroIds.push(2)
    encounter.tokens.push({ ...encounter.tokens[0], id: 7, heroId: 2, x: 0, name: 'Iara' })
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero, ally], 10492)!
    const request = { spell: 'tempo', willing: true, faster: true, delivery: 'remote', targets: [1, 2],
      source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const applied = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    expect(applied.lastCast?.mana).toBe(2)
    const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(next)), next.heroes, () => hero)!
    expect(restored.pending?.kind).toBe('ward-focus')
    const paid = advanceLeagueBattle(restored, { kind: 'ward-upkeep', caster: 1, maintain: true })!
    expect(paid.pending).toBeUndefined()
    expect(paid.heroes[0].choices.tracking?.mana).toBe(1)
    for (const id of [1, 2]) expect(paid.effects[id]).toContainEqual(expect.objectContaining({ name: 'tempo-focus:1:5' }))
  })

  it.each(['gas', 'fog'] as const)('%s · removes the cloud after the round and leaves independent effects intact', spell => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed', 'vulnerable']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell, delivery: 'touch', targets: [4], mode: 'effect', source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept' })!
    const applied = restore(advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })!)
    expect(applied.lastCast?.mana).toBe(0)
    expect(applied.encounter.spellZones).toMatchObject([{ kind: spell, duration: 'round', cells: [{ x: 2, y: 1 }] }])
    const target = { kind: 'enemy', id: 4 }
    expect(fogHindersCast(applied.encounter, 1, [target])).toBe(spell === 'fog')
    expect(applied.encounter.enemies[0].conditions.includes('sickened')).toBe(spell === 'gas')
    expect(applied.encounter.enemies[1].conditions).toEqual(['paralyzed', 'vulnerable'])
    const next = restore(advanceLeagueBattle(applied, { kind: 'end-turn' })!)
    expect(next.encounter.spellZones).toEqual([])
    expect(next.encounter.enemies[0].conditions).toEqual(['paralyzed', 'vulnerable'])
  })

  it.each(['gas', 'fog'] as const)('%s · keeps an empty cube free of upkeep until the first unwilling entrant', spell => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell, delivery: 'cube', aim: { x: 8, y: 5 }, targets: [], mode: 'effect', focus: true, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.pending).toBeUndefined()
    const defense = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(defense.pending?.kind).toBe('defense')
    if (defense.pending?.kind !== 'defense') return
    const enemy = defense.pending.exchange.enemyId
    const position = defense.encounter.tokens.find(t => t.enemyId === enemy)!
    const cloud = active.encounter.spellZones![0]
    cloud.cells = [{ x: position.x, y: position.y }]
    const entered = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(entered.pending?.kind).toBe('freeze-focus')
    const declined = restore(advanceLeagueBattle(entered, { kind: 'freeze-upkeep-decline', caster: 1 })!)
    expect(declined.encounter.spellZones).toEqual([])
    expect(declined.pending?.kind).toBe('defense')
    expect(declined.encounter.enemies.some(e => e.conditions.includes('sickened'))).toBe(false)
    const mana = entered.heroes[0].choices.tracking!.mana!
    const rolled = restore(advanceLeagueBattle({ ...entered, random: 10492 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    const paid = restore(advanceLeagueBattle(rolled, { kind: 'freeze-upkeep-accept', caster: 1 })!)
    expect(paid.pending?.kind).toBe('defense')
    expect(paid.heroes[0].choices.tracking?.mana).toBe(mana - 1)
    expect(paid.encounter.spellZones).toHaveLength(1)
    if (paid.pending?.kind === 'defense') expect(paid.pending.exchange.random).toBe(paid.random)
  })

  it.each(['effect', 'both'] as const)('Gas · critical upkeep replaces Focus with one hour (%s)', mode => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'gas' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell: 'gas', delivery: 'touch', targets: [4], mode, focus: true, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept' })!
    const apply = (battle: typeof state) => restore(advanceLeagueBattle(battle, { kind: 'cast-apply' })!)
    const active = apply(restore(accepted))
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    const upkeep = restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    const critical = restore(advanceLeagueBattle(upkeep, { kind: 'freeze-upkeep-accept', caster: 1, hour: true })!)
    const paid = mode === 'both' ? apply(critical) : critical
    expect(paid.encounter.spellZones).toMatchObject([{ kind: 'gas', duration: 'hour', scenes: 6 }])
    expect(paid.focus).toBeUndefined()
    expect(paid.encounter.enemies[0].conditions).toContain('sickened')
    expect(disperseGas(paid.encounter, [{ x: 2, y: 1 }]).spellZones).toEqual([])
  })

  it('Terraform · one free reshape on a later round, elevation and movement survive reload', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'terraform' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    encounter.tokens.push({ id: 8, name: 'Cascalho', x: 1, y: 2, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'difficult' },
      { id: 9, name: 'Parede', x: 4, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'terraform', delivery: 'touch', aim: { x: 1, y: 2 }, targets: [], source: 0, mode: 'effect',
      earth: { operation: 'clear' }, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.encounter.tokens.some(t => t.id === 8)).toBe(false)
    expect(active.encounter.acted?.heroIds).toContain(1)
    expect(active.random).toBe(state.random)
    const excavate = (x: number, y: number) => ({ kind: 'earth-focus', hero: 1, change: { operation: 'dig', to: { x, y } } } as const)
    expect(advanceLeagueBattle(active, excavate(3, 3))).toBeUndefined()
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    for (const [x, y] of [[4, 1], [1, 2], [1, 1], [2, 1], [11, 8], [-1, 0]]) expect(advanceLeagueBattle(next, excavate(x, y))).toBeUndefined()
    const moved = restore(advanceLeagueBattle(next, excavate(3, 3))!)
    expect(moved.encounter.relief).toMatchObject([{ x: 1, y: 2, level: -1 }, { x: 3, y: 3, level: 1 }])
    expect(moved.random).toBe(next.random)
    expect(moved.encounter.acted?.heroIds ?? []).not.toContain(1)
    expect(advanceLeagueBattle(moved, excavate(2, 3))).toBeUndefined()
    const lifted = restore(advanceLeagueBattle(moved, { kind: 'move', hero: 1, mode: 'walk', point: { x: 3, y: 3 } })!)
    expect(lifted.encounter.tokens[0]).toMatchObject({ x: 3, y: 3 })
    const released = restore(advanceLeagueBattle(lifted, { kind: 'drop-focus', hero: 1, spell: 'terraform' })!)
    expect(released.encounter.relief).toEqual(moved.encounter.relief)
    expect(released.focus).toBeUndefined()
  })

  it('Kinesis · a single paid launch hits the first obstacle, keeps both defenses and survives both reloads', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'kinesis' }
    encounter.enemies[0].profileId = 'goblin'
    encounter.enemies[1].armor = 0
    Object.assign(encounter.tokens[2], { x: 2, y: 4 })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const launch = { spell: 'kinesis', delivery: 'touch', targets: [4], mode: 'effect', source: 0, effectSteps: 1,
      damageSteps: 0, tap: 0, destination: { x: 2, y: 6 } } satisfies CastRequest
    const cast = (request: CastRequest) => advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })
    expect(cast({ ...launch, effectSteps: 0 })).toBeUndefined()
    expect(cast({ ...launch, destination: { x: 2, y: 1 } })).toBeUndefined()
    expect(cast({ ...launch, destination: { x: 2, y: 8 } })).toBeUndefined()
    expect(cast({ ...launch, destination: { x: 2, y: 1.5 } })).toBeUndefined()
    expect(cast({ ...launch, mode: 'damage' })).toBeUndefined()
    const ready = restore(cast(launch)!)
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.encounter.tokens[1]).toMatchObject({ x: 2, y: 3 })
    expect(active.encounter.tokens[2]).toMatchObject({ x: 2, y: 4 })
    expect(active.lastCast).toMatchObject({ mana: 1, launch: { target: 4, to: { x: 2, y: 3 }, struck: 3 } })
    const [one, two] = active.lastCast!.damage
    expect(one.hpLost + 1).toBe(two.hpLost)
    expect(active.encounter.enemies.map(e => e.hp)).toEqual([18 - one.hpLost, 18 - two.hpLost])
    expect(advanceLeagueBattle(active, { kind: 'cast-apply' })).toBeUndefined()
  })

  it('Kinesis · empty landings, Both, doors, the caster in the way, restraints and failed rolls', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'kinesis' }
    encounter.enemies[0].profileId = 'goblin'
    encounter.tokens[1].size = 'small'
    encounter.enemies[0].armor = 0
    const cast = (destination: { x: number; y: number }, mode: 'effect' | 'both' = 'effect', success = true) => {
      const request = { spell: 'kinesis', delivery: 'touch', targets: [4], mode, source: 0, damageSteps: 0, tap: 0, destination } satisfies CastRequest
      const ready = beginLeagueSpellCast(encounter, hero, request, 10492, undefined, [hero])
      if (!ready) return
      const rolled = rollLeagueSpellCheck(ready, 'roll')!
      const check = { capped: false, groups: [{ sides: 20 as const, dice: [[success ? 19 : 2]] }] }
      return applyLeagueSpellCast(acceptLeagueSpellCheck({ ...rolled, check })!)
    }
    const clear = { x: 2, y: 3 }
    const moved = cast(clear)!
    expect(moved.encounter.tokens[1]).toMatchObject(clear)
    expect(moved.damage).toBeUndefined()
    expect(moved.receipt).toMatchObject({ mana: 0, damage: [{ hpLost: 0 }] })
    const both = cast(clear, 'both')!
    expect(both.encounter.enemies[0].hp).toBeLessThan(18)
    expect(both.receipt?.mana).toBe(1)
    const friendly = cast({ x: 0, y: 1 })!
    expect(friendly.receipt!.damage[1]).toMatchObject({ kind: 'hero', target: 1 })
    expect(friendly.encounter.tokens[1]).toMatchObject({ x: 2, y: 1 })
    encounter.tokens.push({ id: 8, name: 'Door', x: 4, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall',
      door: 'closed', doorDurability: { hp: 1, armor: 0 } })
    const wall = { x: 5, y: 1 }
    const hit = cast(wall)!
    expect(hit.encounter.tokens[1]).toMatchObject({ x: 3, y: 1 })
    expect(hit.encounter.tokens[3].door).toBe('open')
    const miss = cast(wall, 'effect', false)!
    expect(miss.receipt?.launch).toBeUndefined()
    expect(miss.encounter.tokens).toEqual(encounter.tokens)
    expect(miss.encounter.enemies[0].hp).toBe(18)
    encounter.enemies[0].conditions.push('restrained')
    expect(cast(clear)).toBeUndefined()
  })

  it('Rust · each metal copy rolls once on Focus, skips enchanted and nonmetal items and ends when released', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'rust' }
    hero.choices.tracking = { inventory: [{ id: 'dagger', quantity: 2 }, { id: 'shield', quantity: 1 }, { id: 'rope', quantity: 1 }],
      localSpellEffects: { enchant: { target: { item: 'dagger', copy: 1 } } } }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'rust', delivery: 'touch', targets: [1], source: 0, mode: 'effect', damageSteps: 0, tap: 0,
      focus: true, willing: true } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const active = restore(advanceLeagueBattle(restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!), { kind: 'cast-apply' })!)
    expect(active.lastCast?.rust?.rolls).toMatchObject([{ item: 'dagger', copy: 2, face: 4 }, { item: 'shield', face: 5 }])
    const next = restore(advanceLeagueBattle({ ...active, random: 1 }, { kind: 'end-turn' })!)
    expect(next.lastCast?.rust?.rolls).toMatchObject([{ item: 'dagger', face: 1 }, { item: 'shield', face: 1 }])
    expect(next.encounter.tokens.filter(t => t.pieces)).toHaveLength(2)
    expect(next.focus).toBeUndefined()
    const released = advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'rust' })!
    expect(advanceLeagueBattle(released, { kind: 'end-turn' })?.encounter.tokens.some(t => t.pieces)).toBe(false)
  })

  it.each(['goblin', 'bugbear'])('Rust · breaks the actual %s weapon and switches to an unarmed strike', profileId => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'rust' }
    const request = { spell: 'rust', delivery: 'touch', targets: [4], source: 0, mode: 'effect', damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    expect(leagueSpellProfile(encounter, hero, request)).toBeUndefined()
    Object.assign(encounter.enemies[0], { profileId, ...(profileId === 'goblin' && { goblinRole: 'warrior' }) })
    encounter.enemies = encounter.enemies.slice(0, 1)
    encounter.tokens = encounter.tokens.slice(0, 2)
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const confirmed = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    if (confirmed.pending?.kind !== 'cast') throw Error('Expected cast')
    const normal = restore(advanceLeagueBattle(confirmed, { kind: 'cast-apply' })!)
    expect(normal.focus?.[1][0].spell).toBe('rust')
    expect(normal.lastCast?.rust?.rolls).toHaveLength(1)
    confirmed.pending.cast.random = 1
    const broken = restore(advanceLeagueBattle(confirmed, { kind: 'cast-apply' })!)
    expect(broken.lastCast?.rust?.rolls).toMatchObject([{ face: 1, enemy: 4 }])
    expect(broken.focus).toBeUndefined()
    expect(leagueEnemyActions(broken.encounter.enemies[0]).map(a => a.names[1])).toEqual(['Unarmed'])
    expect(restore(advanceLeagueBattle(broken, { kind: 'end-turn' })!).pending?.kind).toBe('defense')
    const both = leagueSpellProfile(encounter, hero, { ...request, mode: 'both' })
    expect(both?.cost.mana).toBe(1)
  })

  it.each(summonOptions(newEncounter(1), 'beast'))('Beast · $key uses the catalog profile, footprint, save and a real attack', beast => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'beast' }
    encounter.columns = encounter.rows = 20
    encounter.tokens[0].x = encounter.tokens[0].y = 7
    encounter.tokens[1].x = encounter.tokens[1].y = 12
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const plan = summonPlan(battle.encounter, 1, {
      spell: 'beast', source: 0, delivery: 'remote', targets: [], damageSteps: 0, tap: 0,
      aim: { x: 11, y: 11 }, summons: [beast.key], effectSteps: Math.max(0, beast.hd - 4),
    }, 4, 14)!
    const partner = plan.encounter.enemies.at(-1)!
    expect(partner).toMatchObject({ profileId: beast.profile, hp: beast.hp, variant: beast.variant, conjured: { difficulty: 14 } })
    const marker = plan.encounter.tokens.at(-1)!
    expect(plan.cells.length).toBe((marker.width ?? 1) * (marker.height ?? 1))
    // Bring a victim to the near edge of each actual footprint.
    encounter.tokens[1].x = marker.x - 1
    encounter.tokens[1].y = marker.y
    const state = { ...battle, encounter: plan.encounter }
    const restore = (b: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)!
    const paid = restore(advanceLeagueBattle(restore(state), { kind: 'command-beings', hero: 1, cost: 'action' })!)
    const orders = beingOptions(paid, leagueBattleHeroes(paid), paid.encounter.enemies.at(-1)!)!
    expect(orders.strikes.length).toBeGreaterThan(0)
    const result = advanceLeagueBattle(paid, { kind: 'strike-being', hero: 1, being: partner.id, target: 4, action: orders.strikes[0].action.id })!
    expect(restore(result).lastOrder).toMatchObject({ being: partner.id, target: 4, mana: 0 })
  })

  it('Beast · restores a Save against a goblin, then banishes an injured pack that fails Morale', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'beast' }
    encounter.enemies.pop()
    encounter.tokens.pop()
    Object.assign(encounter.enemies[0], { profileId: 'goblin', goblinRole: 'warrior', morale: null })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const active = advanceLeagueBattle(advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'beast', source: 0, delivery: 'touch', targets: [], damageSteps: 0, tap: 0, focus: true,
      aim: { x: 2, y: 0 }, summons: ['bee-giant'],
    } })!, { kind: 'cast-apply' })!
    active.encounter.tokens[0].x = 10
    const restore = (b: typeof active) => readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)!
    const enemy = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    if (enemy.pending?.kind !== 'defense') throw Error('missing response')
    const { exchange } = enemy.pending
    const { key, target } = exchange.queue[0]
    expect(target?.type).toBe('creature')
    expect(leagueEnemySave(exchange, key)?.difficulty).toBe(14)
    const save = restore(advanceLeagueBattle(enemy, { kind: 'save-roll', key, choice: 'roll' })!)
    expect(save.pending?.kind === 'defense' && save.pending.exchange.roll?.groups[0].dice[0][0]).toBe(14)
    const injured = active.encounter.enemies.at(-1)!
    injured.maxHp = 5
    injured.morale = 2
    const dismissed = restore(syncSummons(checkBeastMorale(active)))
    expect(dismissed.packCheck).toMatchObject({ caster: 1, passed: false })
    expect(dismissed.encounter.enemies).toHaveLength(1)
    expect(dismissed.focus).toBeUndefined()
  })

  it.each([[10492, true], [21, false]] as const)('interrupts a Cast before the first Save, seed %s', (seed, stopped) => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'dispel' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'goblin', goblinRole: 'mage', hp: 6, maxHp: 6, morale: null, armor: 0 }]
    encounter.tokens = encounter.tokens.filter(token => token.enemyId !== 5)
    const counter = { kind: 'counterspell', hero: 1, source: 0 } as const
    const attack = () => advanceLeagueBattle(beginLeagueBattle(encounter, [hero], seed)!, { kind: 'end-turn' })!
    expect(advanceLeagueBattle(attack(), counter)).toBeUndefined()
    hero.choices.perks = { initial: { id: 'counterspell' } }
    const defense = attack()
    const restore = (b: typeof defense) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const reaction = restore(advanceLeagueBattle(defense, counter)!)
    const cancelled = restore(advanceLeagueBattle(reaction, { kind: 'cast-cancel' })!)
    expect(cancelled.pending).toEqual(defense.pending)
    expect(cancelled.random).toBe(defense.random)
    const rolled = restore(advanceLeagueBattle(advanceLeagueBattle(cancelled, counter)!, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const applied = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(applied.lastCast?.counter).toEqual({ enemy: 4, stopped })
    expect(advanceLeagueBattle(applied, counter)).toBeUndefined()
    if (stopped) {
      expect(applied.encounter.enemies[0].dailyUses).toMatchObject([{ spent: 1 }])
      expect(applied.phase).toBe('heroes')
      expect(applied.countersUsed).toBeUndefined()
    } else {
      expect(applied.countersUsed).toEqual([1])
      if (applied.pending?.kind !== 'defense') throw Error('missing defense')
      const key = applied.pending.exchange.queue[0].key
      expect(leagueEnemySave(applied.pending.exchange, key)?.difficulty).toBe(14)
      expect(advanceLeagueBattle(applied, { kind: 'save-roll', key, choice: 'roll' })).toBeDefined()
    }
  })

  describe('Dispel', () => {
    function prepared() {
      const { hero, encounter } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': 'dispel' }
      const state = beginLeagueBattle(encounter, [hero], 10492)!
      const restore = (battle: typeof state) => {
        const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
        expect(loaded).toBeDefined()
        return loaded!
      }
      const cast = (request: CastRequest) => advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })
      const resolve = (request: CastRequest, choice: 'roll' | 'favor' = 'roll') => {
        const rolled = restore(advanceLeagueBattle(restore(cast(request)!), { kind: 'cast-roll', choice })!)
        const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
        const applied = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
        expect(advanceLeagueBattle(applied, { kind: 'cast-apply' })).toBeUndefined()
        return applied
      }
      return { state, cast, resolve }
    }
    const touch: CastRequest = { spell: 'dispel', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, magic: ['enemy:4:1'] }
    it('saves a named selection through the Check and leaves a second source of unconsciousness alone', () => {
      const { state, cast, resolve } = prepared()
      const enemy = state.encounter.enemies[0]
      expect(cast(touch)).toBeUndefined()
      enemy.conditions = ['unconscious']
      enemy.effects = [{ id: 1, name: 'sleep', condition: 'unconscious', timing: 'round', remaining: 5, endsCondition: true },
        { id: 2, name: 'injury', condition: 'unconscious', timing: 'manual', endsCondition: true }]
      expect(cast({ ...touch, magic: ['enemy:4:2'] })).toBeUndefined()
      const applied = resolve(touch)
      expect(applied.lastCast?.dispelled).toEqual(['sleep'])
      expect(applied.encounter.enemies[0].conditions).toEqual(['unconscious'])
      expect(applied.encounter.enemies[0].effects?.map(e => e.id)).toEqual([2])
    })
    it('requires an unwilling Check on magic targeting the party and spends the upcast once', () => {
      const { state, cast, resolve } = prepared()
      state.heroes[0].choices.tracking = { ...state.heroes[0].choices.tracking, conditions: [{ id: 'frightened', note: '' }] }
      state.effects[1] = [{ id: 7, name: 'fear', castHD: 2, condition: 'frightened', timing: 'round', die: 4, endsCondition: true }]
      const request: CastRequest = { ...touch, partyMagic: true, targets: [1], magic: ['hero:1:7'] }
      expect(cast(request)).toBeUndefined()
      const applied = resolve({ ...request, effectSteps: 1 })
      expect(applied.lastCast).toMatchObject({ mana: 1, dispelled: ['fear'] })
      expect(applied.heroes[0].choices.tracking?.conditions?.some(c => c.id === 'frightened')).toBeFalsy()
      expect(applied.effects[1]).toHaveLength(0)
    })
    it('breaks a field and its linked Focus together, leaving nonmagical water', () => {
      const { state, resolve } = prepared()
      const zone = { id: 8, caster: 1, cells: [{ x: 2, y: 1 }], kind: 'fog', duration: 'focus' } as const
      state.encounter.spellZones = [{ ...zone, cells: [...zone.cells] }, { id: 9, caster: 1, kind: 'water', duration: 'permanent', cells: [{ x: 2, y: 1 }] }]
      state.heroes[0].choices.spells = { ...state.heroes[0].choices.spells, 'class-2': 'fog' }
      state.focus = { 1: [{ spell: 'fog', source: 0, paidThrough: 1, targets: [], enemies: [4], zone: 8 }] }
      // Cancel Hinder for the fog obscuring the only recipient.
      const applied = resolve({ ...touch, magic: ['zone:8'] }, 'favor')
      expect(applied.lastCast?.dispelled).toEqual(['fog'])
      expect(applied.encounter.spellZones?.map(z => z.id)).toEqual([9])
      expect(applied.focus?.[1]).toBeUndefined()
    })
  })

  it.each([undefined, true] as const)('Truth · independent paid answers for a conscious speaker, Focus %s', focus => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'truth' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'goblin', goblinRole: 'mage', hp: 6, maxHp: 6, morale: 7, armor: 0 }]
    encounter.tokens = encounter.tokens.filter(token => token.enemyId !== 5)
    const request = { spell: 'truth', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, focus } satisfies CastRequest
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (b: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const ask = { kind: 'ask', hero: 1, enemy: 4, topic: 'attacks' } as const
    expect(advanceLeagueBattle(state, ask)).toBeUndefined()
    const prepared = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = restore(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.contact).toBeUndefined()
    expect(active.lastCast?.mana).toBe(0)
    const heard = restore(advanceLeagueBattle(active, ask)!)
    expect(heard.answers?.[0].attacks?.map(a => a[0])).toContain('Apoplexia')
    expect(heard.heroes[0].choices.tracking?.mana).toBe(3)
    expect(advanceLeagueBattle(heard, ask)).toBeUndefined()
    const both = restore(advanceLeagueBattle(heard, { ...ask, topic: 'defense' })!)
    expect(both.answers?.[0].defense).toEqual({ hp: 6, armor: 0, morale: 7 })
    expect(both.heroes[0].choices.tracking?.mana).toBe(2)
    if (focus) {
      const released = restore(advanceLeagueBattle(active, { kind: 'drop-focus', spell: 'truth', hero: 1 })!)
      expect(advanceLeagueBattle(released, ask)).toBeUndefined()
    }
    const empty = restore(active)
    empty.heroes[0].choices.tracking = { ...empty.heroes[0].choices.tracking, mana: 0 }
    expect(advanceLeagueBattle(empty, ask)).toBeUndefined()
    active.encounter.enemies[0].profileId = 'owl-bear'
    expect(advanceLeagueBattle(active, ask)).toBeUndefined()
  })

  for (const spell of ['amplify', 'babble', 'mute'] as const) {
    it.each(['round', 'focus', 'critical', 'upkeep'])(spell + ' · hostile voice and duration %s', mode => {
      const { hero, encounter } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
      encounter.tokens.length = 2
      encounter.enemies = [{ ...encounter.enemies[0], conditions: ['paralyzed'], morale: null }]
      const state = beginLeagueBattle(encounter, [hero], mode === 'critical' ? 15500 : 10492)!
      const restore = (b: typeof state) => {
        const loaded = readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)
        expect(loaded).toBeDefined()
        return loaded!
      }
      const request = { spell, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0,
        ...(mode !== 'round' && { focus: true as const }) } satisfies CastRequest
      const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
      const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
      const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: mode === 'critical' ? 'effect' : undefined })!)
      const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
      expect(active.lastCast).toMatchObject({ speakers: [4], voice: spell })
      function check(b: typeof state, on: boolean) {
        const enemy = b.encounter.enemies[0]
        expect(muted(b, enemy)).toBe(on && spell === 'mute')
        expect(leagueSensesInvisible({ ...enemy, profileId: 'bat' }, encounter.tokens[1], encounter.tokens[0])).toBe(!(on && spell === 'mute'))
        expect(amplified(b, enemy)).toBe(on && spell === 'amplify')
        expect(relayVoices(b, 1)).toHaveLength(Number(on && spell === 'babble'))
      }
      check(active, true)
      if (spell === 'babble' && mode === 'round') {
        const deal = restore(advanceLeagueBattle(active, { kind: 'relay', hero: 1 })!)
        expect(deal.contact).toMatchObject({ faces: [5, 5], relay: 4 })
        expect(advanceLeagueBattle(deal, { kind: 'relay', hero: 1 })).toBeUndefined()
        expect(advanceLeagueBattle(deal, { kind: 'passage' })?.contact?.passage).toBe(true)
        expect(restore(advanceLeagueBattle(deal, { kind: 'end-turn' })!).declinedPassage).toBe(true)
      }
      const next = restore(advanceLeagueBattle(active, mode === 'focus' ? { kind: 'drop-focus', hero: 1, spell } : { kind: 'end-turn' })!)
      if (mode === 'focus' || mode === 'round') return check(next, false)
      const paid = mode === 'upkeep' ? restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!) : next
      const timed = mode === 'upkeep' ? restore(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 1, continual: true })!) : next
      expect(timed.focus).toBeUndefined()
      check(timed, true)
      if (spell === 'amplify') expect(beginLeagueBattle(timed.encounter, [hero], 42, [1])?.phase).toBe('heroes')
      const ended = restore(advanceLeagueBattle(timed, { kind: 'dismiss-continual', name: 'continual:' + spell + ':1' })!)
      check(ended, false)
      if (spell === 'amplify') expect(beginLeagueBattle(ended.encounter, [hero], 42, [1])?.phase).toBe('surprise')
    })
  }

  it.each(['willing', 'round', 'focus', 'critical', 'upkeep'])('Morph · only the shared rendering changes (%s)', mode => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'morph' }
    encounter.tokens.length = 2
    encounter.enemies = [{ ...encounter.enemies[0], conditions: ['paralyzed'], morale: null }]
    const willing = mode === 'willing'
    const state = beginLeagueBattle(encounter, [hero], mode === 'critical' ? 15500 : 10492)!
    const restore = (b: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(b)), b.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'morph', delivery: 'touch', targets: [willing ? 1 : 4], source: 0, damageSteps: 0, tap: 0,
      guise: ['bear'], ...(willing && { willing: true as const }), ...(mode !== 'round' && { focus: true as const }) } satisfies CastRequest
    for (const guise of [[], ['bat'], ['bear', 'wolf'], ['dungeonheart']])
      expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, guise } })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = willing ? ready : restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = willing ? rolled : restore(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: mode === 'critical' ? 'effect' : undefined })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    const heroes = leagueBattleHeroes(active)
    const shown = projectDisguises(active.encounter, heroes)
    expect(visibleDisguises(active.encounter, heroes)).toEqual([{ target: willing ? 1 : 4, profile: 'bear', kind: willing ? 'hero' : 'enemy' }])
    expect(willing ? shown.druidForms?.[0].profileId : shown.enemies[0].profileId).toBe('bear')
    expect(active.encounter.druidForms).toBeUndefined()
    expect(active.encounter.enemies[0].profileId).toBe('archer')
    expect(active.encounter.tokens).toEqual(shown.tokens)
    expect(active.encounter.tokens[1].x).toBe(2)
    expect(heroes[0].mana).toBe(leagueBattleHeroes(state)[0].mana)
    const next = restore(advanceLeagueBattle(active, mode === 'focus' || willing ? { kind: 'drop-focus', hero: 1, spell: 'morph' } : { kind: 'end-turn' })!)
    if (willing || mode === 'focus' || mode === 'round') {
      expect(projectDisguises(next.encounter, leagueBattleHeroes(next))).toBe(next.encounter)
      return
    }
    const paid = mode === 'upkeep' ? restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!) : next
    const timed = mode === 'upkeep' ? restore(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 1, continual: true })!) : next
    expect(timed.focus).toBeUndefined()
    expect(projectDisguises(timed.encounter, leagueBattleHeroes(timed)).enemies[0].profileId).toBe('bear')
    const ended = restore(advanceLeagueBattle(timed, { kind: 'dismiss-continual', name: 'continual:morph:1:bear' })!)
    expect(projectDisguises(ended.encounter, leagueBattleHeroes(ended))).toBe(ended.encounter)
  })

  it('Speak · a granted voice enables a truce only while understood, remains spent through reload, and cannot bypass the finale', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'speak' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'owl-bear', morale: 10 }]
    const target = encounter.enemies[0].id
    encounter.tokens = encounter.tokens.filter(t => !t.enemyId || t.enemyId === target)
    const request = { spell: 'speak', delivery: 'touch', targets: [target], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    function cast(focus?: true) {
      const prepared = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, focus } })!
      const rolled = restore(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!)
      const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
      return restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    }
    const brief = cast()
    expect(advanceLeagueBattle(brief, { kind: 'passage' })?.contact?.passage).toBe(true)
    const active = cast(true)
    expect(active.contact?.faces).toEqual([5, 5])
    expect(active.lastCast).toMatchObject({ mana: 0, speakers: [target], concentrated: true })
    expect(active.encounter.enemies[0].grantedSpeech).toBe(true)
    const peace = restore(advanceLeagueBattle(active, { kind: 'passage' })!)
    expect(peace.contact?.passage).toBe(true)
    expect(peace.encounter.enemies[0].hp).toBe(encounter.enemies[0].hp)
    const released = restore(advanceLeagueBattle(active, { kind: 'drop-focus', spell: 'speak', hero: 1 })!)
    expect(advanceLeagueBattle(released, { kind: 'passage' })).toBeUndefined()
    expect(leagueSpellProfile({ ...released.encounter, acted: undefined }, hero, request)).toBeUndefined()
    expect(leagueSpellProfile({ ...encounter, enemies: [{ ...encounter.enemies[0], profileId: 'dungeonheart' }] }, hero, request)).toBeUndefined()
  })

  it('Animate · exclusively transfers two copies, returns survivors once and leaves pieces for a broken one', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'animate' }
    hero.choices.purchases = [{ id: 'dagger', quantity: 2 }]
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'animate', delivery: 'touch', targets: [1], source: 0, effectSteps: 1, damageSteps: 0, tap: 0,
      focus: true, gear: { owner: 1, items: ['dagger:1', 'dagger:2'] } } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const count = (battle: typeof state) => deriveCharacter(battle.heroes[0].choices).gear.lines.find(e => e.item.id === 'dagger')?.carried ?? 0
    expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, effectSteps: 0 } })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(count(active)).toBe(0)
    expect(active.lastCast).toMatchObject({ mana: 1, concentrated: true, gear: { copies: [2, 1] } })
    const [first, second] = active.lastCast!.summons!.ids
    expect(active.encounter.enemies.find(e => e.id === second)).toMatchObject({ hp: 1, armor: 3, conjured: { object: { copy: 1 } } })
    const release = { kind: 'drop-focus', spell: 'animate', hero: 1 } as const
    expect(count(restore(advanceLeagueBattle(active, release)!))).toBe(2)
    const broken = syncSummons({ ...active, encounter: { ...active.encounter,
      enemies: active.encounter.enemies.map(e => e.id === first ? { ...e, hp: 0 } : e) } })
    expect(broken.encounter.tokens.filter(t => t.pieces?.item === 'dagger')).toHaveLength(1)
    const released = restore(advanceLeagueBattle(restore(broken), release)!)
    expect(count(syncSummons(released))).toBe(1)
    expect(released.encounter.enemies.some(e => e.conjured)).toBe(false)
  })

  it('Hand · an area must hold the whole mount, costs mount and command separately, carries and releases the rider', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'hand' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'hand', mode: 'effect', delivery: 'sphere', targets: [], source: 0, effectSteps: 0, damageSteps: 0, tap: 0,
      focus: true, summons: ['large'], aim: { x: 1, y: 2 } } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    expect(leagueSpellProfile(encounter, hero, { ...request, delivery: 'cube', areaSteps: 1 })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...request, delivery: 'touch' })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    const being = active.lastCast!.summons!.ids[0]
    const mount = { kind: 'ride-being', hero: 1, being, cost: 'move' } as const
    expect(active.lastCast?.mana).toBe(2)
    expect(advanceLeagueBattle(active, { ...mount, cost: 'action' })).toBeUndefined()
    const riding = restore(advanceLeagueBattle(active, mount)!)
    expect(riding.encounter.enemies.at(-1)?.conjured?.rider).toBe(1)
    expect(advanceLeagueBattle(riding, { kind: 'command-beings', hero: 1, cost: 'move' })).toBeUndefined()
    const second = restore(advanceLeagueBattle(riding, { kind: 'end-turn' })!)
    const paid = restore(advanceLeagueBattle(second, { kind: 'command-beings', hero: 1, cost: 'action' })!)
    const fly = { kind: 'move-being', mode: 'fly', hero: 1, being, destination: { x: 2, y: 4 } } as const
    expect(advanceLeagueBattle(paid, { ...fly, destination: { x: 10, y: 3 } })).toBeUndefined()
    const moved = restore(advanceLeagueBattle(paid, fly)!)
    expect(moved.encounter.tokens.find(t => t.heroId === 1)).toMatchObject(fly.destination)
    expect(moved.encounter.tokens.find(t => t.enemyId === being)).toMatchObject(fly.destination)
    const released = restore(advanceLeagueBattle(moved, { kind: 'drop-focus', spell: 'hand', hero: 1 })!)
    expect(released.encounter.tokens.some(t => t.enemyId === being)).toBe(false)
    expect(released.encounter.tokens.find(t => t.heroId === 1)).toMatchObject(fly.destination)
  })

  it('Hand · Both restores its actual Check, applies damage and materializes two independent small hands once', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'hand' }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'hand', mode: 'both', delivery: 'touch', targets: [4], source: 0, effectSteps: 1, damageSteps: 0, tap: 0,
      summons: ['small', 'small'] } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    expect(advanceLeagueBattle(ready, { kind: 'cast-apply' })).toBeUndefined()
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.lastCast?.damage[0].target).toBe(4)
    expect(active.lastCast?.summons?.ids).toHaveLength(2)
    expect(active.lastCast?.mana).toBe(2)
    expect(advanceLeagueBattle(active, { kind: 'cast-apply' })).toBeUndefined()
    expect(advanceLeagueBattle(active, { kind: 'ride-being', hero: 1, being: active.lastCast!.summons!.ids[0], cost: 'move' })).toBeUndefined()
  })

  it('Beast · two bodies, one control cost, movement, Cast attacks, one Mana per extra Action, reload and release', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'beast' }
    encounter.enemies.forEach(e => { e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'beast', delivery: 'touch', targets: [], source: 0, effectSteps: 1, damageSteps: 0, tap: 0,
      focus: true, summons: ['bee-giant', 'bee-giant'], aim: { x: 2, y: 0 } } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    for (const bad of [{ effectSteps: 0 }, { aim: { x: 8, y: 4 } }, { summons: ['archer'] }, { summons: [null] }]) {
      expect(leagueSpellProfile(encounter, hero, { ...request, ...bad } as CastRequest)).toBeUndefined()
    }
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.lastCast).toMatchObject({ mana: 1, concentrated: true, summons: { spell: 'beast' } })
    const [first, second] = active.lastCast!.summons!.ids
    expect(active.encounter.tokens.filter(t => t.kind === 'npc' && t.side === 'party')).toHaveLength(2)
    const control = { kind: 'command-beings', hero: 1, cost: 'move' } as const
    const order = { kind: 'strike-being', hero: 1, being: first, action: 'creature-0', target: 4 } as const
    expect(advanceLeagueBattle(active, order)).toBeUndefined()
    expect(advanceLeagueBattle(active, { ...control, cost: 'action' })).toBeUndefined()
    const paid = restore(advanceLeagueBattle(active, control)!)
    expect(advanceLeagueBattle(paid, control)).toBeUndefined()
    const moved = restore(advanceLeagueBattle(paid, { kind: 'move-being', hero: 1, being: first, mode: 'fly', destination: { x: 3, y: 1 } })!)
    const struck = restore(advanceLeagueBattle(moved, order)!)
    expect(struck.lastOrder).toMatchObject({ mana: 0, face: 14, hit: true })
    expect(struck.encounter.enemies[0].hp).toBeLessThan(18)
    expect(advanceLeagueBattle(struck, order)).toBeUndefined()
    const extra = restore(advanceLeagueBattle(struck, { ...order, being: second })!)
    expect(extra.heroes[0].choices.tracking?.mana).toBe(2)
    expect(extra.lastOrder?.mana).toBe(1)
    const gone = restore(advanceLeagueBattle(extra, { kind: 'drop-focus', spell: 'beast', hero: 1 })!)
    expect(gone.encounter.enemies).toHaveLength(2)
    expect(gone.encounter.acted?.enemyIds).toEqual([])
    expect(gone.focus).toBeUndefined()
  })

  it('Raise · only eligible remains within delivery, returns the same body to the floor after release', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'raise' }
    Object.assign(encounter.enemies[0], { hp: 0, remains: 'natural', profileId: 'goblin', goblinRole: 'warrior' })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'raise', delivery: 'touch', targets: [], source: 0, effectSteps: 0, damageSteps: 0, tap: 0,
      focus: true, summons: ['4'] } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    for (const profileId of ['skeleton', 'golem-stone']) {
      const enemies = [{ ...encounter.enemies[0], profileId }, encounter.enemies[1]]
      expect(leagueSpellProfile({ ...encounter, enemies }, hero, request)).toBeUndefined()
    }
    expect(leagueSpellProfile(encounter, hero, { ...request, summons: ['4', '4'], effectSteps: 4 })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.encounter.enemies[0]).toMatchObject({ hp: 18, raisedBy: 1, undead: true, kind: 'npc' })
    expect(active.encounter.tokens[1]).toMatchObject({ kind: 'npc', side: 'party' })
    const gone = restore(advanceLeagueBattle(active, { kind: 'drop-focus', spell: 'raise', hero: 1 })!)
    expect(gone.encounter.enemies[0]).toMatchObject({ hp: 0, remains: 'natural' })
    expect(gone.encounter.tokens[1].kind).toBe('enemy')
  })

  it('Forge · equips exactly the new copy through reload, rejects scrapping it, expires with Focus', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'forge' }
    hero.choices.tracking = { inventory: [{ id: 'dagger', quantity: 1 }] }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'forge', delivery: 'touch', targets: [1], source: 0, effectSteps: 0, damageSteps: 0, tap: 0,
      focus: true, gear: { owner: 1, items: ['dagger'] } } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.heroes[0].choices.weapons).toMatchObject([{ item: 'dagger', copy: 2 }])
    expect(active.lastCast).toMatchObject({ mana: 0, concentrated: true, gear: { items: ['dagger'], copies: [2] } })
    expect(itemSpellOptions(active.encounter, active.heroes[0], 'junk').filter(o => o.key === 'dagger').map(o => o.copy)).toEqual([1])
    expect(restore({ ...active, focus: undefined })).toBeUndefined()
    const released = restore(advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'forge' })!)
    expect(released.heroes[0].choices.tracking?.inventory).toEqual(hero.choices.tracking.inventory)
    expect(released.heroes[0].choices.weapons).toEqual([])
  })

  it('Forge · exact price steps, solid items only, visible floor, pick up once, expire at round end', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'forge' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const cast = (id: string, effectSteps: number, x = 1, y = 2) => advanceLeagueBattle(state, { kind: 'cast', hero: 1,
      request: { spell: 'forge', delivery: 'touch', targets: [1], source: 0, effectSteps, damageSteps: 0, tap: 0,
        gear: { owner: 1, items: [id], floor: { x, y } } } })
    for (const id of ['hen', 'oil-flask', 'materials', 'heavy-armor', 'league-enchanted-dagger', 'rifle']) expect(cast(id, 0), id).toBeUndefined()
    expect(cast('rifle', 1, 2, 1)).toBeUndefined()
    expect(cast('rifle', 1, 1, 5)).toBeUndefined()
    expect(cast('rifle', 2)).toBeUndefined()
    const active = advanceLeagueBattle(cast('rifle', 1)!, { kind: 'cast-apply' })!
    expect(active.lastCast?.mana).toBe(1)
    const board = active.encounter
    const token = board.tokens.find(t => t.forged)!.id
    const take = { kind: 'collect-forge', token, hero: 1, cost: 'action' } as const
    expect(advanceLeagueBattle(active, take)).toBeUndefined()
    const other = { ...active, encounter: { ...board, acted: undefined, tokens: board.tokens.map(t => t.heroId ? { ...t, x: 1, y: 2 } : t) } }
    const collected = advanceLeagueBattle(other, take)!
    expect(collected.heroes[0].choices.tracking?.equipmentState).toMatchObject([{ item: 'rifle', forged: { caster: 1, round: 1 } }])
    expect(advanceLeagueBattle(collected, take)).toBeUndefined()
    for (const before of [active, collected]) {
      const restored = readLeagueBattle(JSON.parse(JSON.stringify(before)), before.heroes, () => hero)!
      const next = advanceLeagueBattle(restored, { kind: 'end-turn' })!
      expect(next.encounter.time.round).toBe(2)
      expect(next.encounter.tokens.some(t => t.forged)).toBe(false)
      expect(deriveCharacter(next.heroes[0].choices).gear.lines.some(l => l.key === 'rifle')).toBe(false)
    }
  })

  it('Enchant · only eligible powers fit the Mana budget. Focus survives reload and leaves permanent +1 on release', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'enchant' }
    const key = 'league-enchanted-dagger'
    hero.choices.tracking = { inventory: [{ id: key, quantity: 1 }, { id: 'dagger', quantity: 1 }] }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const piercing = { id: 'piercing', value: 1 }
    const request = { spell: 'enchant', delivery: 'touch', targets: [1], source: 0, effectSteps: 2, damageSteps: 0, tap: 0,
      focus: true, gear: { owner: 1, items: [key + ':1'], powers: [piercing] } } satisfies CastRequest
    const cast = (powers: typeof piercing[], effectSteps = 2) => advanceLeagueBattle(state, { kind: 'cast', hero: 1,
      request: { ...request, effectSteps, gear: { ...request.gear, powers } } })
    expect(cast([piercing], 1)).toBeUndefined()
    expect(cast([piercing, piercing], 3)).toBeUndefined()
    expect(cast([{ id: 'weapon-bonus', value: 1 }])).toBeUndefined()
    expect(cast([{ id: 'armor-bonus', value: 1 }])).toBeUndefined()
    expect(cast([piercing, { id: 'swiftness', value: 1 }], 3)).toBeUndefined()
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const ready = restore(cast([piercing])!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.focus?.[1]).toEqual([{ spell: 'enchant', targets: [1] }])
    expect(active.lastCast).toMatchObject({ mana: 2, concentrated: true, gear: { items: [key], powers: [piercing] } })
    const drawn = (battle: typeof state) => deriveCharacter({ ...battle.heroes[0].choices,
      weapons: [{ item: key, copy: 1, grip: '1h' }] }).gear.attacks.find(a => a.id === key + '-1')!
    expect(drawn(active).mechanics.damage).toMatchObject({ armorIgnored: 1, bonus: 1 })
    expect(restore({ ...active, focus: undefined })).toBeUndefined()
    const released = restore(advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'enchant' })!)
    expect(released.enchanted).toBeUndefined()
    expect(released.heroes[0].choices.tracking?.localSpellEffects?.enchant).toBeUndefined()
    expect(drawn(released).mechanics.damage.armorIgnored).toBeFalsy()
    expect(drawn(released).mechanics.damage.bonus).toBe(1)
    expect(released.heroes[0].choices.tracking?.mana).toBe(active.heroes[0].choices.tracking?.mana)
  })

  it('Enchant · nonrelic copy resists scrapping just for the round without changing its item id', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'enchant' }
    hero.choices.tracking = { inventory: [{ id: 'dagger', quantity: 2 }] }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'enchant', delivery: 'touch', targets: [1], source: 0, effectSteps: 0, damageSteps: 0, tap: 0,
      gear: { owner: 1, items: ['dagger:2'] } } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const active = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    const copies = (battle: typeof state) => itemSpellOptions(battle.encounter, battle.heroes[0], 'junk')
      .filter(o => o.key === 'dagger').map(o => o.copy)
    expect(active.lastCast?.mana).toBe(0)
    expect(copies(active)).toEqual([1])
    const next = advanceLeagueBattle(active, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(copies(next)).toEqual([1, 2])
    expect(next.heroes[0].choices.tracking?.inventory).toEqual(hero.choices.tracking.inventory)
  })

  it('Junk · quotes individual copies, spends Mana once, preserves the other rope and rejects repeats', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'junk' }
    hero.choices.purchases = [{ id: 'dagger', quantity: 1 }, { id: 'rope', quantity: 2 }]
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'junk', delivery: 'touch', targets: [1], source: 0, effectSteps: 1, damageSteps: 0, tap: 0,
      gear: { owner: 1, items: ['rope:2'] } } satisfies CastRequest
    const cast = (items: string[], effectSteps = 1) => advanceLeagueBattle(state, { kind: 'cast', hero: 1,
      request: { ...request, effectSteps, gear: { owner: 1, items } } })
    expect(cast(['rope:1', 'rope:1'])).toBeUndefined()
    expect(cast(['rope:3'])).toBeUndefined()
    expect(cast(['rope:1', 'rope:2'], 0)).toBeUndefined()
    const pair = advanceLeagueBattle(cast(['rope:1', 'rope:2'])!, { kind: 'cast-apply' })!
    expect(pair.lastCast?.gear).toMatchObject({ silver: 6, copies: [2, 1] })
    const ready = cast(['rope:2'])!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const after = restore(advanceLeagueBattle(restore(ready), { kind: 'cast-apply' })!)
    expect(after.lastCast).toMatchObject({ mana: 1, gear: { silver: 6, owner: 1, items: ['rope'], copies: [2] } })
    expect(after.random).toBe(state.random)
    expect(after.encounter.acted?.heroIds).toContain(1)
    const { choices } = after.heroes[0]
    const sheet = deriveCharacter(choices)
    expect(currentResources(sheet, choices.tracking).mana).toBe(currentResources(deriveCharacter(hero.choices), hero.choices.tracking).mana! - 1)
    expect(sheet.gear.lines.find(l => l.key === 'rope')?.carried).toBe(1)
    expect(sheet.gear.lines.find(l => l.item.id === 'materials')?.carriedMaterials).toBe(coin.silver * 6)
    expect(advanceLeagueBattle(after, { kind: 'cast-apply' })).toBeUndefined()
    expect(planGearSpell(encounter, after.heroes[0], after.heroes, request)).toBeUndefined()
    expect(deriveCharacter(hero.choices).gear.lines.find(l => l.key === 'rope')?.carried).toBe(2)
  })

  it('Mend · broken metal on the same square is restored once, invalid components cannot enter the pack', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'mend' }
    encounter.tokens.push({ id: 8, name: 'Fragmentos', x: 1, y: 1, kind: 'object', color: 'steel', symbol: 'sword', pieces: { item: 'dagger' } })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'mend', delivery: 'touch', targets: [1], source: 0, effectSteps: 0, damageSteps: 0, tap: 0,
      gear: { owner: 1, items: ['pieces:8'] } } satisfies CastRequest
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const ready = advanceLeagueBattle(restore(state), { kind: 'cast', hero: 1, request })!
    const active = restore(advanceLeagueBattle(restore(ready), { kind: 'cast-apply' })!)
    expect(active.encounter.tokens.some(t => t.id === 8)).toBe(false)
    expect(active.lastCast?.gear).toMatchObject({ items: ['dagger'], copies: [0] })
    expect(deriveCharacter(active.heroes[0].choices).gear.lines.find(l => l.key === 'dagger')?.carried).toBe(1)
    expect(planGearSpell(active.encounter, active.heroes[0], active.heroes, request)).toBeUndefined()
    const broken = structuredClone(state)
    const pieces = broken.encounter.tokens.find(t => t.id === 8)!
    pieces.x = 2
    expect(planGearSpell(broken.encounter, hero, [hero], request)).toBeUndefined()
    pieces.x = 1
    pieces.pieces = { item: 'materials' }
    expect(restore(broken)).toBeUndefined()
    expect(itemSpellOptions(broken.encounter, hero, 'mend')).toHaveLength(0)
  })

  it.each(['effect', 'both'] as const)('Disintegrate · %s targets a real weapon and saves its loss even without damage', mode => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'disintegrate' }
    const request: CastRequest = { spell: 'disintegrate', mode, ...(mode === 'effect' && { hostile: true }),
      delivery: 'touch', targets: [4], source: 0, effectSteps: 1, damageSteps: 0, tap: 0 }
    const enemy = encounter.enemies[0]
    enemy.profileId = 'bugbear'
    expect(leagueSpellProfile(encounter, hero, request)).toBeUndefined()
    enemy.profileId = 'ogre'
    expect(leagueSpellProfile(encounter, hero, { ...request, effectSteps: 0 })).toBeUndefined()
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const prepared = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const applied = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(applied.lastCast).toMatchObject({ mana: mode === 'effect' ? 1 : 2, ashes: [{ enemy: 4, item: 'greatclub' }] })
    const ogre = applied.encounter.enemies[0]
    expect(ogre.hp).toBe(mode === 'effect' ? enemy.hp : enemy.hp - 4)
    expect(leagueEnemyActions(ogre).map(a => a.names[1])).toEqual(['Unarmed'])
    expect(leagueSpellProfile({ ...applied.encounter, acted: undefined }, hero, request)).toBeUndefined()
  })

  it('Disintegrate · keeps metal safe, destroys only the chosen ally’s rope, never refunds the caster', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'disintegrate' }
    const ally = { ...fixture().hero, id: 2 }
    ally.choices.purchases = [{ id: 'dagger', quantity: 1 }, { id: 'rope', quantity: 1 }]
    encounter.heroIds.push(2)
    encounter.tokens.push({ ...encounter.tokens[0], heroId: 2, id: 7, y: 2 })
    const request = { spell: 'disintegrate', mode: 'effect', delivery: 'touch', targets: [2], source: 0, effectSteps: 1,
      damageSteps: 0, tap: 0, gear: { owner: 2, items: ['rope:1'] } } satisfies CastRequest
    const state = beginLeagueBattle(encounter, [hero, ally], 10492)!
    expect(planGearSpell(encounter, hero, [hero, ally], { ...request, gear: { owner: 2, items: ['dagger:1'] } })).toBeUndefined()
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const after = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    expect(after.lastCast?.gear).toMatchObject({ items: ['rope'], owner: 2 })
    const pack = deriveCharacter(after.heroes.find(h => h.id === 2)!.choices).gear
    expect(pack.lines.find(l => l.key === 'rope')?.carried ?? 0).toBe(0)
    expect(pack.lines.find(l => l.key === 'dagger')?.carried).toBe(1)
    expect(after.lastCast?.mana).toBe(1)
  })

  it('Terraform · Both applies blunt damage and creates actual difficult ground under the target', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'terraform' }
    encounter.enemies[0].armor = 0
    const request = { spell: 'terraform', delivery: 'touch', targets: [4], source: 0, mode: 'both',
      earth: { operation: 'rough' }, damageSteps: 0, tap: 0 } satisfies CastRequest
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const loaded = readLeagueBattle(JSON.parse(JSON.stringify(accepted)), accepted.heroes, () => hero)!
    const active = advanceLeagueBattle(loaded, { kind: 'cast-apply' })!
    expect(active.encounter.enemies[0].hp).toBeLessThan(18)
    expect(active.lastCast?.mana).toBe(1)
    expect(leagueDifficultFooting(active.encounter, active.encounter.tokens[1])).toBe(true)
    expect(active.encounter.enemies[0].conditions).toEqual([])
  })

  it.each(['focus', 'round', 'critical', 'upkeep'])('Shrink · full area required, %s and exact footprint recovery', mode => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'shrink' }
    encounter.tokens.length = 2
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'owl-bear', conditions: ['paralyzed'], morale: null }]
    Object.assign(encounter.tokens[1], { width: 2, height: 2, size: 'large' })
    const state = beginLeagueBattle(encounter, [hero], mode === 'critical' ? 15500 : 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'shrink', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0,
      ...(mode !== 'round' && { focus: true as const }) } satisfies CastRequest
    const cube = { ...request, delivery: 'cube' as const, targets: [], aim: { x: 2, y: 1 } }
    expect(leagueSpellProfile(encounter, hero, cube)).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...cube, areaSteps: 3 })?.targets).toMatchObject([{ id: 4 }])
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: mode === 'critical' ? 'effect' : undefined })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.lastCast?.conditions).toBeUndefined()
    expect(active.encounter.tokens[1]).toMatchObject({ width: 1, height: 1, size: 'medium' })
    const next = restore(advanceLeagueBattle(active, mode === 'focus' ? { kind: 'drop-focus', hero: 1, spell: 'shrink' } : { kind: 'end-turn' })!)
    if (mode === 'focus' || mode === 'round') {
      expect(next.encounter.tokens[1]).toMatchObject({ x: 2, y: 1, width: 2, height: 2, size: 'large' })
      expect(next.encounter.tokens[1].shrunk).toBeUndefined()
      return
    }
    const paid = mode === 'upkeep' ? restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!) : next
    const timed = mode === 'upkeep' ? restore(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 1, shrinkCrit: true })!) : next
    expect(timed.focus).toBeUndefined()
    expect(timed.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ name: 'shrink:1', die: expect.any(Number) }))
    expect(timed.encounter.tokens[1].size).toBe('medium')
    expect(leagueBattleHeroes(timed)[0].mana).toBe(leagueBattleHeroes(state)[0].mana! - Number(mode === 'upkeep'))
  })

  it('Levitate · walking above slime keeps its ordinary speed, dropping on it sticks without a fall', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'levitate' }
    encounter.spellZones = [{ id: 1, caster: 1, kind: 'adhere', duration: 'round', adhesiveLevel: 2, cells: [{ x: 1, y: 2 }, { x: 1, y: 3 }] }]
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'levitate', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, willing: true, focus: true } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const active = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    expect(active.encounter.tokens[0].levitating).toBe(1)
    expect(leagueBattleMoves(active, 1, 'walk')).toContainEqual(expect.objectContaining({ x: 1, y: 3, cost: 10 }))
    const moved = advanceLeagueBattle(active, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 3 } })!
    const loaded = readLeagueBattle(JSON.parse(JSON.stringify(moved)), moved.heroes, () => hero)!
    expect(leagueDifficultFooting(loaded.encounter, loaded.encounter.tokens[0], leagueBattleHeroes(loaded)[0])).toBe(false)
    const landed = advanceLeagueBattle(loaded, { kind: 'drop-focus', hero: 1, spell: 'levitate' })!
    expect(landed.encounter.tokens[0].levitating).toBeUndefined()
    expect(leagueBattleMoves(landed, 1, 'walk')).toEqual([])
    expect(landed.lastLanding).toBeUndefined()
    expect(landed.random).toBe(active.random)
  })

  it('Levitate · releasing the last hero high above the floor can end the fight', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'levitate' }
    hero.choices.tracking = { hp: 1 }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'levitate', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, effectSteps: 2, tap: 0, willing: true, focus: true } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const active = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    const dropped = advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'levitate' })!
    expect(dropped.phase).toBe('defeat')
    expect(dropped.heroes[0].fallen).toBeTruthy()
    expect(dropped.lastLanding).toMatchObject([{ target: 1, side: 'hero', damage: 1 }])
    const loaded = readLeagueBattle(JSON.parse(JSON.stringify(dropped)), dropped.heroes, () => hero)!
    expect(loaded.phase).toBe('defeat')
    expect(loaded.random).toBe(dropped.random)
  })

  it.each([1, 18])('Levitate · height changes Touch reach, dropping an enemy with %i HP ignores Armor once', hp => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'levitate' }
    encounter.enemies = [{ ...encounter.enemies[0], hp, armor: 9, morale: null }]
    encounter.tokens.length = 2
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'levitate', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, effectSteps: 2, tap: 0, focus: true } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.encounter.tokens[1].levitating).toBe(10)
    expect(leagueBattleHeroes(active)[0].mana).toBe(leagueBattleHeroes(state)[0].mana! - 2)
    expect(leagueSpellProfile(active.encounter, hero, request)).toBeUndefined()
    const landed = advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'levitate' })!
    expect(landed.phase).toBe(hp === 1 ? 'victory' : 'heroes')
    expect(landed.lastLanding).toEqual([{ target: 4, side: 'enemy', faces: [5], damage: Math.min(hp, 5) }])
    expect(landed.encounter.enemies[0]).toMatchObject({ hp: Math.max(0, hp - 5), conditions: expect.arrayContaining(['prone']) })
    expect(takeLeagueInk(landed.lastLanding)).toMatchObject([{ targets: [2], result: 'damage' }])
    const again = restore(landed)
    expect(again.random).toBe(landed.random)
    expect(takeLeagueInk(again.lastLanding)).toEqual([])
    expect(advanceLeagueBattle(again, { kind: 'drop-focus', hero: 1, spell: 'levitate' })).toBeUndefined()
  })

  it.each(['archer', 'goblin', 'skeleton'])('Shade · %s inside a mobile aura, extinguish once and restore sight on exit', profile => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'shade' }
    encounter.tokens[1].lights = [{ id: 'torch-basic', on: true }, { id: 'light', on: true }]
    encounter.enemies[0].profileId = profile
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'shade', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, willing: true, focus: true } satisfies CastRequest
    expect(shadeRisk(state, [{ id: 1 }])).toEqual(['Lia'])
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(shadeCells(active.encounter, leagueBattleHeroes(active)).size).toBe(9)
    expect(leagueBattleHeroes(active)[0].conditions).toContain('blinded')
    expect(active.encounter.enemies[0].conditions.includes('blinded')).toBe(profile === 'archer')
    expect(active.encounter.enemies[1].conditions).not.toContain('blinded')
    expect(active.encounter.tokens[1].lights?.map(light => light.on)).toEqual([false, true])
    const moved = restore(advanceLeagueBattle(active, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 3 } })!)
    expect(moved.encounter.enemies[0].conditions).not.toContain('blinded')
    expect(leagueBattleHeroes(moved)[0].conditions).toContain('blinded')
    const dropped = restore(advanceLeagueBattle(moved, { kind: 'drop-focus', hero: 1, spell: 'shade' })!)
    expect(leagueBattleHeroes(dropped)[0].conditions).not.toContain('blinded')
    expect(dropped.encounter.tokens[1].lights?.map(light => light.on)).toEqual([false, true])
  })

  it.each(['light', 'moon'] as const)('%s · willing light moves with a hero, expires and releases without losing a held light', spell => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    encounter.tokens[0].lights = [{ id: 'torch-basic', on: true }]
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'wererat', conditions: ['paralyzed'], morale: null }]
    encounter.tokens.length = 2
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell, mode: 'effect', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0, willing: true } satisfies CastRequest
    expect(leagueSpellProfile(encounter, hero, { ...request, mode: 'both' })).toBeUndefined()
    const sources = (state: NonNullable<ReturnType<typeof beginLeagueBattle>>) => withGlow(state.encounter, leagueBattleHeroes(state)).tokens[0].lights?.map(light => light.id)
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(sources(active)).toEqual(['torch-basic', spell])
    expect(moonExposure(active.encounter, leagueBattleHeroes(active)).size).toBe(Number(spell === 'moon'))
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(next.encounter.enemies[0].hp < 18).toBe(spell === 'moon')
    expect(sources(next)).toEqual(['torch-basic'])
    const held = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, focus: true } })!)
    const focused = restore(advanceLeagueBattle(held, { kind: 'cast-apply' })!)
    const moved = restore(advanceLeagueBattle(focused, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 3 } })!)
    const board = withGlow(moved.encounter, leagueBattleHeroes(moved))
    expect(board.tokens[0]).toMatchObject({ y: 3, lights: [{ id: 'torch-basic' }, { id: spell }] })
    board.tokens.push({ id: 8, name: 'Wall', x: 1, y: 2, width: 3, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(moonExposure(board, leagueBattleHeroes(moved)).size).toBe(0)
    const sustained = restore(advanceLeagueBattle(moved, { kind: 'end-turn' })!)
    expect(sustained.pending).toBeUndefined()
    expect(sources(sustained)).toEqual(['torch-basic', spell])
    const dropped = restore(advanceLeagueBattle(sustained, { kind: 'drop-focus', hero: 1, spell })!)
    expect(sources(dropped)).toEqual(['torch-basic'])
    expect(leagueBattleHeroes(dropped)[0].mana).toBe(leagueBattleHeroes(state)[0].mana)
  })

  it('Light · a critical Cast can blind without dealing damage, then sustain the source', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'light' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'light', mode: 'effect', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'effect' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.encounter.enemies[0]).toMatchObject({ hp: 18, conditions: expect.arrayContaining(['blinded']) })
    expect(active.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ condition: 'blinded', die: 4 }))
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(next.pending?.kind).toBe('freeze-focus')
    const paid = restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    const lit = restore(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 1, blind: true })!)
    expect(lit.encounter.enemies[0].conditions).toContain('blinded')
    expect(withGlow(lit.encounter, leagueBattleHeroes(lit)).tokens[1].lights?.[0]?.id).toBe('light')
    expect(leagueBattleHeroes(lit)[0].mana).toBe(leagueBattleHeroes(state)[0].mana! - 1)
  })

  it('Mirage · checks witnesses, preserves an intangible projection and still allows a shot', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'mirage' }
    const aim = { x: 7, y: 1 }
    Object.assign(encounter.tokens[1], { x: 6, y: 1 })
    Object.assign(encounter.tokens[2], { x: 8, y: 1, publication: { visible: false } })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const request = { spell: 'mirage', delivery: 'remote', mirage: { image: 'barrel', sound: 'silent' },
      targets: [], aim, source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    expect(mirageBlock(encounter, 1, { ...request, delivery: 'touch' })).toBe('range')
    expect(leagueSpellProfile(encounter, hero, { ...request, targets: [4] })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...request, aim: undefined })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    const board = active.encounter
    const party = leagueBattleHeroes(active)
    expect(board.spellZones?.[0]).toMatchObject({ kind: 'mirage', cells: [aim], mirage: { ...request.mirage, witnesses: [4] } })
    expect(projectMirages(board, 'Lure').tokens.at(-1)).toMatchObject({ ...aim, scenery: 'barrel' })
    expect(board.tokens).toHaveLength(3)
    const revealed = { ...board, tokens: board.tokens.map(t => ({ ...t, publication: undefined })) }
    expect(planLeagueEnemyTurn(revealed, board.enemies[1], party)).not.toMatchObject({ from: { lure: aim } })
    const exchange = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(exchange.encounter.tokens[1]).toMatchObject(aim)
    expect(exchange.investigations).toEqual([{ enemy: 4, point: aim }])
    expect(exchange.pending?.kind).toBe('defense')
    const dismissed = restore(advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'mirage' })!)
    expect(dismissed.encounter.spellZones).toEqual([])
    expect(projectMirages(dismissed.encounter, 'Lure')).toBe(dismissed.encounter)
  })

  it('Portal · links both openings, charges only the traveler and saves the unwilling Cast Check once', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'portal' }
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    const restore = (battle: typeof state) => {
      const loaded = readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)
      expect(loaded).toBeDefined()
      return loaded!
    }
    const first = { x: 1, y: 1 }, exit = { x: 6, y: 4 }
    const portal = { first, exit, side: 2 }
    const request = { spell: 'portal', delivery: 'touch', portal, targets: [], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    for (const invalid of [{ first: exit }, { side: 0 }, { exit: { x: 8, y: 1 } }, { exit: { x: 2, y: 2 } }]) {
      expect(leagueSpellProfile(encounter, hero, { ...request, portal: { ...portal, ...invalid } })).toBeUndefined()
    }
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    const mana = (battle: typeof state) => leagueBattleHeroes(battle)[0].mana!
    expect(active.encounter.spellZones?.[0]).toMatchObject({ kind: 'portal', side: 2, cells: [first, exit], duration: 'focus' })
    expect(mana(active)).toBe(mana(state))
    const trip = { kind: 'portal-cross', token: 1, zone: 1, point: exit } as const
    expect(advanceLeagueBattle(active, { ...trip, point: { x: 4, y: 1 } })).toBeUndefined()
    const hidden = { ...active, encounter: { ...active.encounter, tokens: [...active.encounter.tokens,
      { id: 8, name: 'Armadilha', kind: 'object' as const, color: 'amber' as const, symbol: 'zap' as const, ...exit, publication: { visible: false } }] } }
    const landed = restore(advanceLeagueBattle(hidden, trip)!)
    expect(landed.encounter.tokens.at(-1)?.publication?.visible).toBe(false)
    expect(advanceLeagueBattle(landed, { ...trip, point: { x: 1, y: 2 }, token: 8 })).toBeUndefined()
    const goods = { ...active, encounter: { ...active.encounter, tokens: [...active.encounter.tokens,
      { id: 9, name: 'Recipiente', kind: 'object' as const, symbol: 'box' as const, color: 'copper' as const, x: 2, y: 2 }] } }
    const delivered = restore(advanceLeagueBattle(goods, { ...trip, token: 9 })!)
    expect(mana(delivered)).toBe(mana(active))
    expect(delivered.encounter.tokens.at(-1)).toMatchObject(exit)
    expect(delivered.pending).toBeUndefined()
    expect(landed.encounter.tokens[0]).toMatchObject(exit)
    expect(landed.encounter.acted).toEqual(active.encounter.acted)
    expect(landed.encounter.tokens[0].movement).toEqual(active.encounter.tokens[0].movement)
    expect(mana(landed)).toBe(mana(state) - 1)
    expect(advanceLeagueBattle(landed, { ...trip, point: { x: 2, y: 1 } })).toBeUndefined()
    const back = restore(advanceLeagueBattle(landed, { ...trip, point: first })!)
    expect(back.encounter.tokens[0]).toMatchObject(first)
    expect(mana(back)).toBe(mana(state) - 2)
    const enemy = { ...trip, token: 2 }
    const roll = restore(advanceLeagueBattle(active, enemy)!)
    expect(roll.pending).toMatchObject({ kind: 'portal-check', token: 2, point: exit })
    expect(roll.encounter.tokens[1]).toMatchObject({ x: 2, y: 1 })
    expect(mana(roll)).toBe(mana(state) - 1)
    expect(advanceLeagueBattle(roll, enemy)).toBeUndefined()
    const again = restore(advanceLeagueBattle(roll, { kind: 'portal-reroll', choice: 'reroll-d20' })!)
    expect(mana(again)).toBe(mana(roll))
    for (const face of [1, 20]) {
      const pending = roll.pending!
      if (pending.kind !== 'portal-check') throw Error()
      const check = { capped: false, groups: [{ sides: 20 as const, dice: [[face]] }] }
      const accepted = restore(advanceLeagueBattle({ ...roll, pending: { ...pending, check } }, { kind: 'portal-accept' })!)
      expect(accepted.encounter.tokens[1]).toMatchObject(face === 20 ? exit : { x: 2, y: 1 })
      expect(mana(accepted)).toBe(mana(roll))
      expect(advanceLeagueBattle(accepted, { kind: 'portal-accept' })).toBeUndefined()
    }
  })

  it('Adhere · spend Mana once, double the effective level and force movement instead of an attack', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'adhere' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'skeleton', morale: null }]
    encounter.tokens = [encounter.tokens[0], { ...encounter.tokens[1], y: 5 }]
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell: 'adhere', delivery: 'remote', targets: [4], mode: 'effect', effectSteps: 1, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, mode: 'damage' } })).toBeUndefined()
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const rolled = restore(advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'effect' })!)
    const active = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(active.encounter.spellZones?.[0]).toMatchObject({ kind: 'adhere', critical: true, adhesiveLevel: 4 })
    expect(leagueBattleHeroes(active)[0].mana).toBe(leagueBattleHeroes(state)[0].mana! - 1)
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(next.encounter.tokens[1].y).toBeLessThan(5)
    expect(next.passedEnemies).toEqual([{ enemy: 4, reason: 'adhere' }])
    expect(next.encounter.spellZones).toHaveLength(0)
    expect(next.encounter.time.round).toBe(2)
    expect(next.pending).toBeUndefined()
  })

  it('Adhere · a hero pays one Action to move after contact and high HD or flight bypass the slime', () => {
    const { encounter, hero } = fixture()
    const state = beginLeagueBattle(encounter, [hero], 21)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const point = { x: 1, y: 2 }
    state.encounter.spellZones = [{ id: 1, kind: 'adhere', caster: 1, duration: 'round', adhesiveLevel: 1, cells: [point] }]
    expect(advanceLeagueBattle(state, { kind: 'unstick', hero: 1 })).toBeUndefined()
    const next = restore(advanceLeagueBattle(state, { kind: 'move', hero: 1, mode: 'walk', point })!)
    const token = next.encounter.tokens[0]
    const actor = leagueBattleHeroes(next)[0]
    expect(token.movement?.spent).toBe(10)
    expect(leagueGround(next.encounter, token, { ...actor, level: 2 }).stuck).toBe(false)
    expect(leagueGround(next.encounter, { ...token, movementMode: 'fly' }, actor).stuck).toBe(false)
    expect(leagueDifficultFooting(next.encounter, token, { ...actor, level: 2 })).toBe(false)
    expect(leagueDifficultFooting(next.encounter, token, actor)).toBe(true)
    expect(leagueBattleMoves(next, 1, 'walk')).toHaveLength(0)
    expect(advanceLeagueBattle(next, { kind: 'rush', hero: 1 })).toBeUndefined()
    const free = restore(advanceLeagueBattle(next, { kind: 'unstick', hero: 1 })!)
    expect(free.encounter.acted?.heroIds).toContain(1)
    expect(advanceLeagueBattle(free, { kind: 'unstick', hero: 1 })).toBeUndefined()
    expect(leagueBattleMoves(free, 1, 'walk')).toContainEqual({ x: 1, y: 1, cost: 5 })
  })

  it('Sprout · restrains at half coverage, permits a real escape and does not immediately recapture', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'sprout' }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const point = { x: 1, y: 2 }
    const request = { spell: 'sprout', delivery: 'cube', aim: point, targets: [], mode: 'effect', focus: true, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    const zone = active.encounter.spellZones![0]
    const marker = active.encounter.tokens.find(t => t.enemyId === 4)!
    const large = { ...marker, ...point, width: 2, height: 2 }
    expect(halfCovered(large, zone.cells)).toBe(false)
    const board = { ...active.encounter, tokens: [large] }
    expect(fieldOccupants(board, zone, new Set()).enemies).toEqual([])
    expect(fieldOccupants(board, zone, new Set(), true).enemies).toEqual([4])
    expect(halfCovered(large, [point, { x: 2, y: 2 }])).toBe(true)
    const next = restore(advanceLeagueBattle(active, { kind: 'move', hero: 1, mode: 'walk', point })!)
    expect(leagueBattleHeroes(next)[0].conditions).toContain('restrained')
    expect(leagueBattleMoves(next, 1, 'walk')).toHaveLength(0)
    expect(advanceLeagueBattle(next, { kind: 'escape-roll', hero: 1, save: 'reflex', choice: 'roll' })).toBeUndefined()
    const turn = restore(advanceLeagueBattle(next, { kind: 'end-turn' })!)
    const roll = restore(advanceLeagueBattle({ ...turn, random: 15500 }, { kind: 'escape-roll', hero: 1, save: 'reflex', choice: 'roll' })!)
    const free = restore(advanceLeagueBattle(roll, { kind: 'escape-accept', hero: 1 })!)
    expect(leagueBattleHeroes(free)[0].conditions).not.toContain('restrained')
    expect(free.encounter.acted?.heroIds).toContain(1)
    expect(free.encounter.spellZones![0].vines?.escaped).toEqual([1])
    const exit = restore(advanceLeagueBattle(free, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 1 } })!)
    expect(exit.encounter.spellZones![0].vines?.escaped).toEqual([])
  })

  it.each([true, false])('Sprout · an enemy spends an action for a contested Cast before upkeep, Focus %s', focus => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'sprout' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'skeleton', morale: null }]
    encounter.tokens = [encounter.tokens[0], { ...encounter.tokens[1], x: 5 }]
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell: 'sprout', delivery: 'remote', targets: [4], mode: 'effect', ...(focus && { focus: true }), source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept' })!
    const active = restore(advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })!)
    expect(active.encounter.enemies[0].conditions).toContain('restrained')
    const forced = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(forced.pending).toMatchObject({ kind: 'freeze-focus', struggle: 4 })
    const check = restore(advanceLeagueBattle({ ...forced, random: 10492 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    expect(leagueBattleHeroes(check)[0].mana).toBe(leagueBattleHeroes(active)[0].mana)
    const held = restore(advanceLeagueBattle(check, { kind: 'freeze-upkeep-accept', caster: 1 })!)
    expect(held.encounter.time.round).toBe(2)
    expect(held.encounter.enemies[0].conditions.includes('restrained')).toBe(focus)
    expect(held.pending?.kind).toBe(focus ? 'freeze-focus' : undefined)
    const released = restore(advanceLeagueBattle(forced, { kind: 'freeze-upkeep-decline', caster: 1 })!)
    expect(released.encounter.enemies[0].conditions).not.toContain('restrained')
    expect(released.encounter.tokens[1].x).toBeLessThan(5)
    expect(released.pending).toBeUndefined()
  })

  it('covers the full Erupt target but does not charge Focus on a flying or gliding occupant', () => {
    const { encounter, hero } = fixture()
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const token = state.encounter.tokens.find(t => t.enemyId === 4)!
    Object.assign(token, { width: 2, height: 2, x: 5, y: 1 })
    const cells = fieldFootprint(state.encounter, 1, {
      spell: 'erupt', delivery: 'touch', targets: [4], mode: 'effect', source: 0, damageSteps: 0, tap: 0,
    })
    expect(cells).toEqual([{ x: 5, y: 1 }, { x: 6, y: 1 }, { x: 5, y: 2 }, { x: 6, y: 2 }])
    const zone = { id: 1, kind: 'erupt' as const, caster: 1, duration: 'round' as const, cells: cells.slice(-1) }
    state.encounter.spellZones = [zone]
    const occupants = () => fieldOccupants(state.encounter, zone, new Set([1])).enemies
    expect(occupants()).toContain(4)
    expect(syncSpellFields(state).encounter.enemies[0].conditions).toContain('burning')
    for (const mode of ['fly', 'glide'] as const) {
      token.movementMode = mode
      expect(occupants()).not.toContain(4)
      expect(syncSpellFields(state).encounter.enemies[0].conditions).not.toContain('burning')
    }
  })

  it.each(['erupt', 'goop'] as const)('%s · critical ground contact lasts while occupied, with repeat damage before actions', spell => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null })
    const state = beginLeagueBattle(encounter, [hero], 15500)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell, delivery: 'touch', targets: [4], mode: 'effect', focus: true, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept', benefit: 'effect' })!
    const active = restore(advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })!)
    expect(active.encounter.spellZones).toMatchObject([{ kind: spell, critical: true, duration: 'focus' }])
    const target = active.encounter.enemies[0]
    expect(target.hp).toBe(18)
    expect(target.conditions).toContain('burning')
    expect(target.conditions.includes('restrained')).toBe(spell === 'goop')
    const die = spell === 'erupt' ? 8 : 6
    expect(target.effects?.find(e => e.condition === 'burning')?.fieldContact?.die).toBe(die)
    const damage = leagueDice(active.random).roll([{ sides: die, count: 1 }]).groups[0].dice[0][0]
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(next.encounter.enemies[0].hp).toBe(18 - damage)
    expect(next.encounter.enemies[1].hp).toBe(18)
    expect(next.pending?.kind).toBe('freeze-focus')
    const dropped = restore(advanceLeagueBattle(next, { kind: 'freeze-upkeep-decline', caster: 1 })!)
    expect(dropped.encounter.enemies[0].conditions).toEqual(['paralyzed'])
    expect(dropped.encounter.spellZones).toEqual([])
  })

  it.each(['erupt', 'goop'] as const)('%s · empty ground doubles movement cost, exiting releases Burning', spell => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const point = { x: 1, y: 2 }
    const cost = (battle: typeof state) => leagueBattleMoves(battle, 1, 'walk').find(p => p.x === point.x && p.y === point.y)?.cost
    const request = { spell, delivery: 'cube', aim: point, targets: [], mode: 'effect', source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(cost(active)).toBe(2 * cost(state)!)
    const stepped = restore(advanceLeagueBattle(active, { kind: 'move', hero: 1, mode: 'walk', point })!)
    expect(leagueBattleHeroes(stepped)[0].conditions).toContain('burning')
    const exited = restore(advanceLeagueBattle(stepped, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 1 } })!)
    expect(leagueBattleHeroes(exited)[0].conditions).not.toContain('burning')
    expect(exited.encounter.spellZones).toHaveLength(1)
  })

  it.each(['erupt', 'goop'] as const)('%s · upkeep critical upgrades the existing zone and resolves damage once', spell => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    encounter.enemies.forEach(e => { e.conditions = ['paralyzed']; e.morale = null; e.hp = e.maxHp = 60 })
    const state = beginLeagueBattle(encounter, [hero], 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell, delivery: 'touch', targets: [4], mode: 'both', focus: true, source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept' })!
    const active = restore(advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })!)
    expect(active.encounter.enemies[0].conditions).not.toContain('restrained')
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    const upkeep = restore(advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    const critical = restore(advanceLeagueBattle(upkeep, { kind: 'freeze-upkeep-accept', caster: 1, groundCrit: true })!)
    const paid = restore(advanceLeagueBattle(critical, { kind: 'cast-apply' })!)
    expect(paid.encounter.spellZones).toMatchObject([{ kind: spell, critical: true, duration: 'focus' }])
    expect(paid.encounter.enemies[0].conditions.includes('restrained')).toBe(spell === 'goop')
    expect(paid.heroes[0].choices.tracking?.mana).toBe(2)
    expect(advanceLeagueBattle(paid, { kind: 'cast-apply' })).toBeUndefined()
    const dropped = restore(advanceLeagueBattle(paid, { kind: 'drop-focus', spell, hero: 1 })!)
    expect(dropped.encounter.enemies[0].conditions).toEqual(['paralyzed'])
  })

  it.each(['round', 'focus', 'upgrade'] as const)('Doom · %s preserves the healing restriction separately from Vulnerable', duration => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'doom' }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const critical = duration !== 'upgrade'
    const state = beginLeagueBattle(encounter, [hero], critical ? 15500 : 10492)!
    const restore = (battle: typeof state) => readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => hero)!
    const request = { spell: 'doom', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0,
      ...(duration !== 'round' && { focus: true as const }) } satisfies CastRequest
    expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, damageSteps: 1 } })).toBeUndefined()
    const ready = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(rolled), { kind: 'cast-accept', ...(critical && { benefit: 'effect' }) })!
    const applied = advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })!
    expect(applied.lastCast?.mana).toBe(0)
    expect(takeLeagueInk(applied.lastCast)[0]).toMatchObject({ visual: 'doom' })
    const active = restore(applied)
    expect(enemyDoomed(active.encounter, 4)).toBe(true)
    expect(enemyDoomed(active.encounter, 5)).toBe(false)
    expect(active.encounter.enemies[0].conditions.includes('vulnerable')).toBe(critical)
    if (!critical) {
      const dropped = advanceLeagueBattle(active, { kind: 'drop-focus', hero: 1, spell: 'doom' })!
      expect(enemyDoomed(dropped.encounter, 4)).toBe(false)
    }
    const next = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    if (duration === 'round') {
      expect(enemyDoomed(next.encounter, 4)).toBe(false)
      expect(next.encounter.enemies[0].conditions).toEqual(['paralyzed'])
      return
    }
    const upkeep = advanceLeagueBattle({ ...next, random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const paid = restore(advanceLeagueBattle(restore(upkeep), { kind: 'freeze-upkeep-accept', caster: 1,
      ...(critical ? { takeLuck: true } : { vulnerable: true }) })!)
    expect(paid.heroes[0].choices.tracking?.mana).toBe(3)
    expect(enemyDoomed(paid.encounter, 4)).toBe(true)
    expect(paid.encounter.enemies[0].conditions).toContain('vulnerable')
    const dropped = advanceLeagueBattle(paid, { kind: 'drop-focus', hero: 1, spell: 'doom' })!
    expect(enemyDoomed(dropped.encounter, 4)).toBe(false)
    expect(dropped.encounter.enemies[0].conditions).toEqual(['paralyzed'])
  })

  it('charges Tempo per extra target initially and again with the hostile upkeep Check', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'tempo' }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'tempo', delivery: 'remote', targets: [4, 5], source: 0,
      damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const applied = advanceLeagueBattle(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!, { kind: 'cast-apply' })!
    // Remote costs zero for the first recipient. One for the second plus one for Focus.
    expect(applied.lastCast?.mana).toBe(2)
    const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('freeze-focus')
    const pay = { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' } as const
    const short = { ...next, heroes: [{ ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, mana: 1 } } }] }
    expect(advanceLeagueBattle(short, pay)).toBeUndefined()
    const upkeep = advanceLeagueBattle({ ...next, random: 10492 }, pay)!
    expect(upkeep.heroes[0].choices.tracking?.mana).toBe(0)
    const paid = advanceLeagueBattle(upkeep, { kind: 'freeze-upkeep-accept', caster: 1 })!
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(paid)), paid.heroes, () => hero)!
    for (const enemy of restored.encounter.enemies) {
      const token = encounter.tokens.find(token => token.enemyId === enemy.id)
      const normal = gmParticipantMovement(token, undefined, enemy)
      expect(leagueParticipantMovement(encounter, token, undefined, enemy).speeds.walk).toBe(normal.speeds.walk! - 5)
    }
  })

  it.each(['damage', 'effect', 'both'] as const)('resolves %s Leech once, preserving Focus and actual HP lost on reload', mode => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'leech' }
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1 }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    const request = { spell: 'leech', mode, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0,
      ...(mode !== 'damage' && { focus: true as const }) } satisfies CastRequest
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const tested = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const rolled = advanceLeagueBattle(tested, { kind: 'cast-accept', benefit: mode === 'effect' ? 'luck' : 'damage' })!
    const applied = advanceLeagueBattle(rolled, { kind: 'cast-apply' })!
    const restore = (state: typeof battle) => readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, () => hero)!
    const restored = restore(applied)
    expect(restored.lastCast?.mana).toBe(Number(mode === 'both'))
    expect(restored.heroes[0].choices.tracking?.hp).toBe(mode === 'both' ? 4 : 1)
    expect(restored.lastCast?.damage[0].hpLost).toBe(mode === 'effect' ? 0 : 7)
    expect(ageBonus(restored.encounter.enemies[0].effects)).toBe(mode === 'both' ? 11 : 0)
    expect(takeLeagueInk(applied.lastCast)[0].drain).toBe(mode === 'both' ? 'return' : undefined)
    expect(takeLeagueInk(restored.lastCast)).toEqual([])
    if (mode === 'damage') return
    const next = advanceLeagueBattle(restored, { kind: 'end-turn' })!
    const crit = advanceLeagueBattle({ ...restore(next), random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const accepted = advanceLeagueBattle(restore(crit), { kind: 'freeze-upkeep-accept', caster: 1, takeLuck: true })!
    const paid = mode === 'both' ? advanceLeagueBattle(restore(accepted), { kind: 'cast-apply' })! : accepted
    expect(restore(paid).focus?.[1][0]).toMatchObject({ spell: 'leech', paidThrough: 2 })
    expect(paid.heroes[0].choices.tracking?.mana).toBe(mode === 'both' ? 2 : 3)
    if (mode === 'both') expect(takeLeagueInk(paid.lastCast)[0]).toMatchObject({ drain: 'loss', mode: 'both' })
    const followup = advanceLeagueBattle({ ...paid, random: 15500 }, { kind: 'cast', hero: 1,
      request: { ...request, mode: 'damage', focus: undefined } })!
    const roll = advanceLeagueBattle(followup, { kind: 'cast-roll', choice: 'roll' })!
    const paidAgain = advanceLeagueBattle(advanceLeagueBattle(roll, { kind: 'cast-accept', benefit: 'damage' })!, { kind: 'cast-apply' })!
    expect(paidAgain.lastCast?.damage[0].drained).toBe(mode === 'both' ? 0 : 3)
    expect(paidAgain.heroes[0].choices.tracking?.hp).toBe(4)
  })

  it('age increments from different scenes expire independently and leave unrelated effects alone', () => {
    const { hero } = fixture()
    const older = advanceAge({ version: 1, elapsedShifts: 0, distanceFromTown: 8,
      heroes: [{ ...hero, ageing: applyAge(applyAge([], 4), 5) }] }, 35)
    expect(ageBonus(older.heroes[0].ageing)).toBe(9)
    const more = { ...older, heroes: [{ ...hero, ageing: applyAge(older.heroes[0].ageing, 7) }] }
    expect(ageBonus(advanceAge(more, 1).heroes[0].ageing)).toBe(7)
    expect(advanceAge(more).heroes[0].ageing).toBeUndefined()
  })

  it.each(['effect', 'both'] as const)('keeps %s Frostburn as fixed d4, offers stronger fire instead of the slow on a critical upkeep', mode => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'frostburn' }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'frostburn', mode, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    expect(leagueSpellProfile(encounter, hero, { ...request, mode: 'damage' })).toBeUndefined()
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const tested = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const applied = advanceLeagueBattle(advanceLeagueBattle(tested, { kind: 'cast-accept' })!, { kind: 'cast-apply' })!
    const restore = (state: typeof battle) => readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, () => hero)!
    expect(applied.lastCast?.conditions).toEqual([{ target: 4, kind: 'enemy', condition: 'burning', die: 4, frostburn: true }])
    const enemy = restore(applied).encounter.enemies[0]
    expect(enemy.effects).toMatchObject([{ frostburn: true, remaining: 1 }, { speedPenalty: 10 }])
    expect(leagueBurns(enemy.effects)).toHaveLength(0)
    const next = advanceLeagueBattle({ ...applied, random: 1 }, { kind: 'end-turn' })!
    expect(next.lastEnemyBurn?.hits).toEqual([{ enemy: 4, damage: 1 }])
    expect(next.encounter.enemies[0].hp).toBe(enemy.hp - 1)
    expect(next.pending?.kind).toBe('freeze-focus')
    const crit = advanceLeagueBattle({ ...restore(next), random: 15500 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const upgrade = { kind: 'freeze-upkeep-accept', caster: 1, intense: true } as const
    expect(advanceLeagueBattle(crit, { ...upgrade, takeLuck: true })).toBeUndefined()
    let intense = advanceLeagueBattle(restore(crit), upgrade)!
    if (mode === 'both') intense = advanceLeagueBattle(restore(intense), { kind: 'cast-apply' })!
    const stronger = restore(intense).encounter.enemies[0]
    expect(stronger.effects).toMatchObject([{ frostburn: true }])
    expect(startLeagueBurnTurn(stronger, leagueDice(15500)).damage).toBe(6)
    expect(startLeagueBurnTurn(stronger, leagueDice(15500), true).damage).toBe(0)
    const released = advanceLeagueBattle(intense, { kind: 'drop-focus', hero: 1, spell: 'frostburn' })!
    expect(released.encounter.enemies[0].conditions).toEqual(['paralyzed'])
    expect(released.encounter.enemies[0].effects).toEqual([])
  })

  it('only stacks Frostburn from distinct casters and releases their effects independently', () => {
    const enemy = fixture().encounter.enemies[0]
    const first = frostburn(enemy, 1, 4, true)
    const both = frostburn(frostburn(first, 1, 4, true), 2, 6, true)
    expect(startLeagueBurnTurn(both, leagueDice(1)).damage).toBeGreaterThan(1)
    const single = syncFrostburn(both, new Map([[2, 6]]))
    expect(single.conditions).toContain('burning')
    expect(single.effects).toMatchObject([{ frostburn: true }])
    expect(startLeagueBurnTurn(single, leagueDice(1)).damage).toBe(1)
    expect(syncFrostburn(single).conditions).toEqual([])
  })

  it.each(['effect', 'both'] as const)('maintains the %s mode of a critical Zap through a saved round', mode => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    encounter.enemies = [{ ...encounter.enemies[0], morale: null }]
    encounter.tokens = encounter.tokens.slice(0, 2)
    const opening = beginLeagueBattle(encounter, [hero], 15500)!
    const request = { spell: 'zap', mode, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, focus: true } satisfies CastRequest
    expect(leagueSpellProfile(encounter, hero, { ...request, mode: 'damage' })).toBeUndefined()
    const prepared = advanceLeagueBattle(opening, { kind: 'cast', hero: 1, request })!
    const check = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(check, { kind: 'cast-accept', benefit: 'effect' })!
    const applied = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    expect(applied.focus?.[1]).toMatchObject([{ spell: 'zap', paralysis: true }])
    const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('freeze-focus')
    const paid = advanceLeagueBattle({ ...next, random: 10492 }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const resume = (state: typeof paid) => readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, () => state.heroes[0])!
    // A later critical can upgrade a daze, even across the dice checkpoint.
    const dazed = { ...next, random: 15500, focus: { 1: [{ spell: 'zap' as const, source: 0, targets: [], enemies: [4],
      paidThrough: 1, ...(mode === 'both' && { damage: true as const }) }] } }
    const crit = advanceLeagueBattle(dazed, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const upgrade = { kind: 'freeze-upkeep-accept', caster: 1, paralyze: true } as const
    expect(advanceLeagueBattle(paid, upgrade)).toBeUndefined()
    expect(advanceLeagueBattle(crit, { ...upgrade, takeLuck: true })).toBeUndefined()
    expect(advanceLeagueBattle(crit, { ...upgrade, damageCrit: true })).toBeUndefined()
    let upgraded = advanceLeagueBattle(resume(crit), upgrade)!
    if (mode === 'both') upgraded = advanceLeagueBattle(resume(upgraded), { kind: 'cast-apply' })!
    expect(upgraded.encounter.enemies[0].conditions).toEqual(['paralyzed'])
    let maintained = advanceLeagueBattle(resume(paid), { kind: 'freeze-upkeep-accept', caster: 1 })!
    if (mode === 'both') {
      expect(maintained.pending).toMatchObject({ kind: 'cast', cast: { request: { spell: 'zap' }, maintenance: { enemies: [4] } } })
      maintained = advanceLeagueBattle(resume(maintained), { kind: 'cast-apply' })!
      expect(maintained.lastCast?.mana).toBe(1)
      expect(maintained.heroes[0].choices.tracking?.mana).toBe(2)
    } else expect(maintained.heroes[0].choices.tracking?.mana).toBe(3)
    expect(maintained.encounter.enemies[0].conditions).toEqual(['paralyzed'])
    const drop = advanceLeagueBattle(resume(maintained), { kind: 'drop-focus', hero: 1, spell: 'zap' })!
    expect(drop.encounter.enemies[0].conditions).toEqual([])
  })

  it.each([{ profileId: 'rimehorn', seed: 10492 }, { profileId: 'golem-flesh', seed: 15500 }, { profileId: 'golem-bone', seed: 10492 }])(
    'honors immunities and Magic Ward for $profileId', ({ profileId, seed }) => {
      const { encounter, hero } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
      encounter.enemies[0].profileId = profileId
      const request = { spell: 'zap', mode: 'effect', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
      const ready = beginLeagueSpellCast(encounter, hero, request, seed)!
      const rolled = rollLeagueSpellCheck(ready, 'roll')!
      const accepted = acceptLeagueSpellCheck(rolled, seed === 15500 ? 'luck' : undefined)!
      expect(accepted.outcome).not.toBe('fail')
      expect(applyLeagueSpellCast(accepted)?.receipt?.conditions).toBeUndefined()
    },
  )

  it.each([
    { mode: 'effect', profileId: undefined, slowed: true, cost: 0 },
    { mode: 'both', profileId: undefined, slowed: true, cost: 1 },
    { mode: 'damage', profileId: undefined, slowed: false, cost: 0 },
    { mode: 'effect', profileId: 'golem-flesh', slowed: false, cost: 0 },
  ] as const)('uses the selected Freeze mode $mode against $profileId', ({ mode, profileId, slowed, cost }) => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId, morale: null, armor: 9 }]
    encounter.tokens = [encounter.tokens[0], { ...encounter.tokens[1], speeds: { walk: 25, fly: 40 } }]
    const opening = beginLeagueBattle(encounter, [hero], 15500)!
    const request = { spell: 'freeze', mode, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const prepared = advanceLeagueBattle(opening, { kind: 'cast', hero: 1, request })!
    const check = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    expect(advanceLeagueBattle(check, { kind: 'cast-accept', benefit: 'effect' })).toBeUndefined()
    const accepted = advanceLeagueBattle(check, { kind: 'cast-accept', benefit: 'luck' })!
    const applied = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(applied)), applied.heroes, () => undefined)!
    expect(resumed.lastCast?.mana).toBe(cost)
    expect(resumed.lastCast?.conditions).toBeUndefined()
    expect(resumed.lastCast?.slowed).toEqual(slowed ? [{ target: 4, kind: 'enemy' }] : undefined)
    const [enemy] = resumed.encounter.enemies
    const token = { ...resumed.encounter.tokens[1], movementMode: 'fly' as const,
      movement: { enabled: true, origin: { x: 2, y: 1 }, traveled: 5, spent: 5, extra: 0 } }
    expect(gmParticipantMovement(token, undefined, enemy)).toMatchObject({
      speeds: { walk: slowed ? 15 : 25, fly: slowed ? 30 : 40 }, remaining: slowed ? 25 : 35,
    })
    if (slowed) {
      const next = advanceLeagueBattle(resumed, { kind: 'end-turn' })!
      expect(next.encounter.time.round).toBe(2)
      expect(gmParticipantMovement(token, undefined, next.encounter.enemies[0]).effective).toBe(40)
    }
  })

  it('Dazed breaks a friendly target’s Focus and ends after the Round', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    const ally = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
    encounter.heroIds.push(ally.id)
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const battle = beginLeagueBattle(encounter, [hero, ally], 10492)!
    const ward = advanceLeagueBattle(battle, { kind: 'cast', hero: 2, request: {
      spell: 'ward', delivery: 'touch', targets: [2], source: 0, damageSteps: 0, tap: 0, focus: true,
    } })!
    const prepared = advanceLeagueBattle(advanceLeagueBattle(ward, { kind: 'cast-apply' })!, { kind: 'cast', hero: 1, request: {
      spell: 'zap', mode: 'effect', delivery: 'cube', aim: { x: 1, y: 2 }, targets: [], source: 0, damageSteps: 0, tap: 0,
    } })!
    const rolled = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const applied = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    expect(applied.focus).toBeUndefined()
    expect(applied.lastCast?.conditions).toEqual([{ target: 2, kind: 'hero', condition: 'dazed' }])
    expect(leagueBattleHeroes(applied)[1].conditions).toContain('dazed')
    expect(leagueBattleHeroes(applied)[1].hp).toBe(4)
    const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
    expect(next.pending).toBeUndefined()
    expect(leagueBattleHeroes(next)[1].conditions).not.toContain('dazed')
  })

  it('lets a held critical Zap interrupt an enemy attack before the Save', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    encounter.enemies = [encounter.enemies[0]]
    encounter.enemies[0].morale = null
    encounter.tokens = encounter.tokens.slice(0, 2)
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    const held = advanceLeagueBattle(battle, { kind: 'hold', hero: 1, choice: 'action' })!
    const interrupted = advanceLeagueBattle(held, { kind: 'end-turn' })!
    expect(interrupted.pending).toMatchObject({ kind: 'defense', exchange: { reaction: 1, held: 'action' } })
    const request = { spell: 'zap', mode: 'effect', delivery: 'remote', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const cast = advanceLeagueBattle(interrupted, { kind: 'cast', hero: 1, request })!
    const rolled = advanceLeagueBattle(cast, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'effect' })!
    const resolved = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    expect(resolved.phase).toBe('heroes')
    expect(resolved.encounter.time.round).toBe(2)
    expect(resolved.pending).toBeUndefined()
    expect(resolved.lastDefense).toBeUndefined()
    expect(resolved.heroes[0].choices.tracking?.hp).toBe(4)
  })

  it.each([
    { seed: 10492, die: 4, hp: 12, after: 9, doused: false },
    { seed: 15500, die: 6, hp: 10, after: 5, doused: true },
    { seed: 15500, die: 6, hp: 4, after: 0, doused: false },
  ] as const)('ticks a Cd$die Burn before an enemy with $hp HP can act', ({ seed, die, hp, after, doused }) => {
    const { encounter, hero } = fixture()
    encounter.enemies = [{ ...encounter.enemies[0], hp, morale: null }]
    encounter.tokens = encounter.tokens.slice(0, 2)
    const battle = beginLeagueBattle(encounter, [hero], seed)!
    const casting = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'burn', mode: 'effect', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0,
    } })!
    const tested = advanceLeagueBattle(casting, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(tested, { kind: 'cast-accept', benefit: die === 6 ? 'effect' : undefined })!
    const burned = advanceLeagueBattle(JSON.parse(JSON.stringify(accepted)), { kind: 'cast-apply' })!
    expect(burned.lastCast?.conditions).toEqual([{ target: 4, kind: 'enemy', condition: 'burning', die }])
    expect(burned.encounter.enemies[0]).toMatchObject({ hp, effects: [{ timing: 'turn-start', die, burnCaster: true, burnSource: 1 }] })
    const turn = advanceLeagueBattle(burned, { kind: 'end-turn' })!
    expect(turn.encounter.enemies[0].hp).toBe(after)
    expect(turn.lastEnemyBurn).toMatchObject({ round: 1, hits: [{ enemy: 4, damage: hp - after }] })
    if (after === 0) {
      expect(turn.encounter.enemies[0].remains).toBe('fire')
      expect(turn.phase).toBe('victory')
      expect(turn.pending).toBeUndefined()
    } else if (doused) {
      expect(turn.lastEnemyBurn?.doused).toEqual([4])
      expect(turn.encounter.enemies[0].conditions).toEqual([])
      expect(turn.pending).toBeUndefined()
      expect(turn.encounter.time.round).toBe(2)
    } else {
      if (turn.pending?.kind !== 'defense') throw new Error('Expected Defense')
      const { key } = turn.pending.exchange.queue[0]
      const rolled = advanceLeagueBattle(JSON.parse(JSON.stringify(turn)), { kind: 'save-roll', key, choice: 'roll' })!
      expect(rolled.encounter.enemies[0].hp).toBe(after)
      expect(rolled.lastEnemyBurn?.hits).toEqual([{ enemy: 4, damage: hp - after }])
    }
  })

  it('keeps hero and enemy fire sources distinct and upgrades rather than stacking a repeated spell', () => {
    const { encounter, hero } = fixture()
    const actor = leagueBattleHeroes(beginLeagueBattle(encounter, [hero], 1)!)[0]
    const struck = recordLeagueBurn({ ...actor, conditions: ['burning'], effects: [
      { id: 1, name: '', condition: 'burning', die: 4, timing: 'round', endsCondition: true },
    ] }, [], 1, 4)
    const burning = igniteLeagueSpell(igniteLeagueSpell(struck, 1, 4), 1, 6)
    expect(leagueBurns(burning.effects)).toMatchObject([{ burnSource: 1, die: 4 }, { burnSource: 1, burnCaster: true, die: 6 }])
    const enemy = igniteLeagueSpell(encounter.enemies[0], hero.id, 6)
    const reduced = startLeagueBurnTurn(enemy, leagueDice(1))
    expect(reduced.damage).toBe(1)
    expect(leagueBurns(reduced.actor.effects)).toMatchObject([{ die: 4 }])
    const out = startLeagueBurnTurn(reduced.actor, leagueDice(1))
    expect(out.damage).toBe(1)
    expect(out.actor.conditions).not.toContain('burning')
    expect(leagueBurns(out.actor.effects)).toHaveLength(0)
  })

  it('can combine Burn damage and ignition, but Fire immunity prevents both', () => {
    const { encounter, hero } = fixture()
    const request = { spell: 'burn', mode: 'both', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    const castAgainst = (profileId: string) => {
      encounter.enemies[0] = { ...encounter.enemies[0], profileId, armor: 9 }
      const prepared = beginLeagueSpellCast(encounter, hero, request, 15500)!
      return applyLeagueSpellCast(acceptLeagueSpellCheck(rollLeagueSpellCheck(prepared, 'roll')!, 'effect')!)!
    }
    const ignited = castAgainst('archer')
    expect(ignited.receipt).toMatchObject({ mana: 1, damage: [{ target: 4, hpLost: 0 }],
      conditions: [{ target: 4, condition: 'burning', die: 6 }] })
    const immune = castAgainst('amphiptere')
    expect(immune.receipt?.damage).toEqual([{ target: 4, hpLost: 0, immune: true }])
    expect(immune.receipt?.conditions).toBeUndefined()
  })

  it('lets Gust clear just the intersected gas cloud without a creature, including a reload before committing', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'gust' }
    const aim = { x: 2, y: 3 }
    encounter.spellZones = [aim, { x: 5, y: 4 }].map((p, index) => ({ id: index + 1, kind: 'gas', duration: 'hour', scenes: 5, caster: 1, cells: [p] }))
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'gust', delivery: 'cube', aim, targets: [], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    expect(advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: { ...request, aim: { x: 1, y: 3 } } })).toBeUndefined()
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    expect(ready.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(ready)), ready.heroes, () => hero)!
    expect(advanceLeagueBattle(restored, { kind: 'cast-cancel' })?.encounter.spellZones).toHaveLength(2)
    const next = advanceLeagueBattle(restored, { kind: 'cast-apply' })!
    expect(next.encounter.spellZones).toEqual(encounter.spellZones?.slice(1))
    expect(next.lastCast).toMatchObject({ dispersed: true, pushed: [], damage: [] })
    expect(next.random).toBe(battle.random)
    expect(advanceLeagueBattle(next, { kind: 'cast-apply' })).toBeUndefined()
  })

  it.each(['aqua', 'gust'])('charges %s for the correct size and reach and stops at a wall', spell => {
    const mana = spell === 'gust' ? 1 : 2
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    encounter.tokens.push({ id: 8, name: 'Parede', x: 4, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    encounter.tokens[1].movement = { enabled: true, origin: { x: 2, y: 1 }, spent: 5, traveled: 5, extra: 0, displacement: 'tactical' }
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    battle.encounter.tokens[1].movement = encounter.tokens[1].movement
    const request = { spell, delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0 } satisfies CastRequest
    expect(advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })).toBeUndefined()
    const sized = { ...request, ...(spell === 'aqua' && { pushSizeSteps: 1 }), pushDistanceSteps: 1 }
    if (spell === 'gust') {
      expect(leagueSpellProfile(battle.encounter, hero, { ...sized, pushSizeSteps: 2 })).toBeUndefined()
      expect(leagueSpellProfile(battle.encounter, hero, { ...request, water: 'fill', targets: [], aim: { x: 1, y: 1 } })).toBeUndefined()
    }
    expect(leagueSpellProfile(battle.encounter, hero, sized)).toMatchObject({ push: 10, cost: { mana }, available: true })
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: sized })!
    const tested = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const cast = advanceLeagueBattle(tested, { kind: 'cast-accept' })!
    const applied = advanceLeagueBattle(JSON.parse(JSON.stringify(cast)), { kind: 'cast-apply' })!
    expect(applied.lastCast?.pushed).toEqual([{ target: 4, kind: 'enemy', to: { x: 3, y: 1 }, feet: 5 }])
    expect(applied.lastCast?.mana).toBe(mana)
    expect(applied.encounter.enemies[0].hp).toBe(18)
    expect(applied.encounter.tokens[1]).toMatchObject({ x: 3, y: 1, movement: { spent: 5, traveled: 5 } })
    expect(applied.encounter.acted?.heroIds).toEqual([1])
  })

  it('pushes a willing ally the chosen distance without a check', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
    const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara' } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const battle = beginLeagueBattle(encounter, [hero, ally], 1)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'aqua', delivery: 'touch', targets: [2], source: 0, damageSteps: 0, tap: 0,
      pushAllies: true, pushSizeSteps: 1, pushDistanceSteps: 1, pushLength: 1,
    } })!
    expect(prepared.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    expect(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })).toBeUndefined()
    const applied = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(applied.lastCast?.pushed).toEqual([{ target: 2, kind: 'hero', to: { x: 1, y: 3 }, feet: 5 }])
    expect(applied.lastCast?.mana).toBe(2)
    expect(applied.encounter.acted?.heroIds).toEqual([1])
    expect(applied.random).toBe(battle.random)
    expect(applied.heroes[1].choices.tracking?.hp).toBe(4)
  })

  it('does not push a large creature through a blocked footprint or another living creature', () => {
    const { encounter } = fixture()
    const [caster, target, blocker] = encounter.tokens
    caster.x = 0
    const large = { ...target, width: 2, height: 2 }
    blocker.x = 5
    blocker.y = 2
    expect(leaguePushDestination(encounter, caster, large, 15, new Set())).toEqual({ to: { x: 3, y: 1 }, feet: 5 })
    encounter.enemies[1].hp = 0
    const wall = { id: 8, name: 'Parede', x: 4, y: 2, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' }
    encounter.tokens.push(wall)
    expect(leaguePushDestination(encounter, caster, large, 15, new Set())).toBeUndefined()
  })

  it('replans a pending enemy attack after a held Aqua moves it out of reach', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
    encounter.enemies = [{ ...encounter.enemies[0], profileId: 'wolf', morale: null }]
    encounter.tokens = encounter.tokens.slice(0, 2)
    encounter.tokens[1].speeds = { walk: 5 }
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    battle.encounter.tokens[1].movement = { enabled: true, origin: { x: 2, y: 1 }, spent: 5, traveled: 5, extra: 0, displacement: 'tactical' }
    const held = advanceLeagueBattle(battle, { kind: 'hold', hero: 1, choice: 'action' })!
    const enemy = advanceLeagueBattle(held, { kind: 'end-turn' })!
    expect(enemy.pending).toMatchObject({ kind: 'defense', exchange: { reaction: 1, queue: [{ target: { id: 1 } }] } })
    const cast = advanceLeagueBattle(enemy, { kind: 'cast', hero: 1, request: {
      spell: 'aqua', delivery: 'touch', targets: [4], source: 0, damageSteps: 0, tap: 0, pushSizeSteps: 1,
    } })!
    const rolled = advanceLeagueBattle(cast, { kind: 'cast-roll', choice: 'roll' })!
    const ready = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const pushed = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    expect(pushed.lastCast?.pushed).toEqual([{ target: 4, kind: 'enemy', to: { x: 3, y: 1 }, feet: 5 }])
    expect(pushed.phase).toBe('heroes')
    expect(pushed.pending).toBeUndefined()
    expect(pushed.lastDefense).toBeUndefined()
    expect(pushed.heroes[0].choices.tracking?.hp).toBe(4)
  })

  it('fills an empty cell without a Cast Check and makes it difficult to walk through', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    encounter.tokens[0].speeds = { swim: 15 }
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const motionCost = (state: typeof battle) => leagueBattleMoves(state, 1, 'walk').find(({ x, y }) => x === 1 && y === 2)?.cost
    const request = { spell: 'aqua', water: 'fill', delivery: 'touch', aim: { x: 1, y: 2 }, source: 0, damageSteps: 0, targets: [], tap: 0 } satisfies CastRequest
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    expect(prepared.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    expect(advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })).toBeUndefined()
    const wet = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(motionCost(battle)).toBe(5)
    expect(motionCost(wet)).toBe(10)
    expect(leagueBattleMoves(wet, 1, 'swim').find(({ x, y }) => x === 1 && y === 2)?.cost).toBe(5)
    expect(wet.lastCast?.water).toEqual({ operation: 'fill', cells: 1 })
    expect(wet.random).toBe(battle.random)
    const next = advanceLeagueBattle(wet, { kind: 'end-turn' })!
    expect(motionCost(next)).toBe(10)
    expect(next.encounter.tokens).toContainEqual(expect.objectContaining({ terrain: 'water', x: 1, y: 2 }))
  })

  it.each([{ seed: 1, filled: false }, { seed: 10492, filled: true }])(
    'uses the Cast Check outcome before filling an occupied cell, success set to $filled', ({ seed, filled }) => {
      const { encounter, hero } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
      encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
      const battle = beginLeagueBattle(encounter, [hero], seed)!
      const request = { spell: 'aqua', water: 'fill', temporaryWater: true, delivery: 'touch', aim: { x: 2, y: 1 },
        source: 0, damageSteps: 0, targets: [], tap: 0 } satisfies CastRequest
      const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
      expect(advanceLeagueBattle(prepared, { kind: 'cast-apply' })).toBeUndefined()
      const tested = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
      const result = advanceLeagueBattle(tested, { kind: 'cast-accept' })!
      const applied = advanceLeagueBattle(JSON.parse(JSON.stringify(result)), { kind: 'cast-apply' })!
      const water = applied.encounter.tokens.find(({ terrain }) => terrain === 'water')
      expect(water?.waterUntilRound).toBe(filled ? 1 : undefined)
      expect(applied.lastCast?.water).toEqual(filled ? { operation: 'fill', cells: 1, temporary: true } : undefined)
      expect(applied.encounter.acted?.heroIds).toEqual([1])
      const next = advanceLeagueBattle(applied, { kind: 'end-turn' })!
      expect(next.encounter.time.round).toBe(2)
      expect(next.encounter.tokens.some(({ terrain }) => terrain === 'water')).toBe(false)
    },
  )

  it('drains only the selected cell of an existing body of water', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
    encounter.tokens.push({ id: 8, name: 'Lagoa', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', x: 1, y: 3, width: 3 })
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'aqua', water: 'drain', delivery: 'remote', aim: { x: 2, y: 3 }, targets: [], source: 0, damageSteps: 0, tap: 0,
    } })!
    const drained = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
    expect(drained.lastCast?.water).toEqual({ operation: 'drain', cells: 1 })
    expect(drained.encounter.tokens.filter(({ terrain }) => terrain === 'water').flatMap((token) => gmFootprintCells(token)))
      .toEqual([{ x: 1, y: 3 }, { x: 3, y: 3 }])
    expect(drained.encounter.tokens.find(({ id }) => id === 8)?.name).toBe('Lagoa')
  })

  it('creates ice only on unoccupied water, blocks movement until thaw and preserves the pool across reloads', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    encounter.tokens.push({ id: 8, name: 'Lagoa', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water',
      x: 1, y: 1, width: 3, height: 2 })
    const battle = beginLeagueBattle(encounter, [hero], 1)!
    const request = { spell: 'freeze', water: 'freeze', mode: 'effect', delivery: 'touch', aim: { x: 1, y: 2 },
      source: 0, damageSteps: 0, targets: [], tap: 0 } satisfies CastRequest
    for (const aim of [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }]) {
      expect(advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: { ...request, aim } })).toBeUndefined()
    }
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(prepared)), prepared.heroes, () => hero)!
    expect(resumed.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    const frozen = advanceLeagueBattle(resumed, { kind: 'cast-apply' })!
    expect(frozen.lastCast?.water).toEqual({ operation: 'freeze', cells: 1 })
    expect(frozen.random).toBe(battle.random)
    expect(frozen.encounter.tokens).toContainEqual(expect.objectContaining({ terrain: 'wall', symbol: 'snowflake',
      x: 1, y: 2, spellIce: { hp: 4, untilRound: 1 } }))
    const cost = (state: typeof battle) => leagueBattleMoves(state, 1, 'walk').find(({ x, y }) => x === 1 && y === 2)?.cost
    expect(cost(frozen)).toBeUndefined()
    expect(readLeagueBattle(JSON.parse(JSON.stringify(frozen)), frozen.heroes, () => hero)).toBeDefined()
    const thawed = advanceLeagueBattle(frozen, { kind: 'end-turn' })!
    expect(thawed.encounter.tokens).toEqual(battle.encounter.tokens)
    expect(cost(thawed)).toBe(10)
  })

  it('lets a line of Fire reach the ice face without reaching the creature behind it', () => {
    const { encounter, hero } = fixture()
    encounter.tokens[1].x = 3
    encounter.tokens[2].x = 4
    encounter.tokens.push({ id: 8, name: 'Gelo', x: 2, y: 1, kind: 'object', color: 'blue', symbol: 'snowflake',
      terrain: 'wall', spellIce: { hp: 4, untilRound: 1 } })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'burn', delivery: 'line', aim: { x: 4, y: 1 }, damageSteps: 0, targets: [],
      mode: 'damage', source: 0, tap: 0 } satisfies CastRequest
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    expect(prepared.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass', damage: { groups: [{ sides: 6 }, { sides: 6 }] } } })
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(prepared)), prepared.heroes, () => hero)!
    const cast = advanceLeagueBattle(resumed, { kind: 'cast-apply' })!
    expect(cast.lastCast).toMatchObject({ damage: [], iceDamage: [{ target: 8, hpLost: 4, broken: true }] })
    expect(cast.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(false)
    expect(cast.encounter.enemies.map(({ hp }) => hp)).toEqual([18, 18])
    expect(advanceLeagueBattle(cast, { kind: 'cast-apply' })).toBeUndefined()
  })

  it.each([10492, 1])('shares one Fire roll between selected ice and a creature after a Cast Check with seed %i', (seed) => {
    const { encounter, hero } = fixture()
    const ice = { id: 4, name: 'Gelo', x: 1, y: 2, kind: 'object', color: 'blue', symbol: 'snowflake',
      terrain: 'wall', spellIce: { hp: 4, untilRound: 1 } } as const
    encounter.tokens.push(ice)
    const battle = beginLeagueBattle(encounter, [hero], seed)!
    const request = { spell: 'burn', delivery: 'remote', damageSteps: 0, targets: [4], iceTargets: [4],
      mode: 'both', source: 0, tap: 0 } satisfies CastRequest
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    expect(prepared.pending?.kind === 'cast' && prepared.pending.cast.outcome).toBeUndefined()
    const rolled = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const cast = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    const passed = seed === 10492
    expect(cast.lastCast?.mana).toBe(2)
    expect(cast.lastCast?.damage).toEqual([{ target: 4, hpLost: passed ? 4 : 0 }])
    expect(cast.lastCast?.iceDamage).toEqual(passed ? [{ target: 4, hpLost: 4, broken: true }] : undefined)
    expect(cast.lastCast?.conditions).toEqual(passed ? [{ target: 4, kind: 'enemy', condition: 'burning', die: 4 }] : undefined)
    expect(cast.encounter.enemies[0].hp).toBe(passed ? 14 : 18)
    expect(cast.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(!passed)
  })

  it.each([{ delivery: 'line', seed: 10492 }, { delivery: 'remote', seed: 10492 }, { delivery: 'remote', seed: 1 }] as const)(
    'pairs the water effect and Cold damage in one $delivery Cast with seed $seed', ({ delivery, seed }) => {
      const { encounter, hero } = fixture()
      hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
      encounter.tokens[1].x = 3
      encounter.tokens.push({ id: 8, name: 'Lagoa', x: 2, y: 1, kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water' })
      const battle = beginLeagueBattle(encounter, [hero], seed)!
      const request = { spell: 'freeze', water: 'freeze', delivery, aim: { x: 2, y: 1 }, damageSteps: 0,
        targets: delivery === 'remote' ? [4] : [], mode: 'both', source: 0, tap: 0 } satisfies CastRequest
      const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
      const rolled = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
      const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
      const resumed = readLeagueBattle(JSON.parse(JSON.stringify(accepted)), accepted.heroes, () => hero)!
      const cast = advanceLeagueBattle(resumed, { kind: 'cast-apply' })!
      const passed = seed === 10492
      expect(cast.lastCast?.damage).toEqual([{ target: 4, hpLost: passed ? 4 : 0 }])
      expect(cast.lastCast?.water).toEqual(passed ? { operation: 'freeze', cells: 1 } : undefined)
      expect(cast.lastCast?.slowed).toBeUndefined()
      expect(cast.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(passed)
    },
  )

  it('keeps focused ice across Rounds without upkeep and restores the water when Focus ends', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    encounter.tokens.push({ id: 8, name: 'Lagoa', x: 1, y: 2, kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water' })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'freeze', water: 'freeze', focus: true, delivery: 'touch', aim: { x: 1, y: 2 },
      damageSteps: 0, targets: [], mode: 'effect', source: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const cast = advanceLeagueBattle(ready, { kind: 'cast-apply' })!
    const ice = cast.encounter.tokens.find(({ spellIce }) => spellIce)!
    expect(cast.focus?.[1]).toEqual([{ spell: 'freeze', source: 0, targets: [], enemies: [], ice: [ice.id], paidThrough: 1 }])
    const next = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(next)), next.heroes, () => hero)!
    expect(saved.pending).toBeUndefined()
    expect(saved.encounter.tokens.find(({ id }) => id === ice.id)?.spellIce).toMatchObject({ concentrated: true, untilRound: 2 })
    expect(saved.heroes[0].choices.tracking?.mana).toBe(4)
    const thawed = advanceLeagueBattle(saved, { kind: 'drop-focus', hero: 1, spell: 'freeze' })!
    expect(thawed.focus).toBeUndefined()
    expect(thawed.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(false)
    expect(thawed.encounter.tokens.find(({ id }) => id === 8)?.terrain).toBe('water')
    const ward = advanceLeagueBattle(saved, { kind: 'cast', hero: 1, request: {
      spell: 'ward', focus: true, delivery: 'touch', damageSteps: 0, targets: [1], source: 0, tap: 0,
    } })!
    const replaced = advanceLeagueBattle(ward, { kind: 'cast-apply' })!
    expect(replaced.focus?.[1]).toMatchObject([{ spell: 'ward' }])
    expect(replaced.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(false)
  })

  it.each([10492, 1])('charges focused Freeze upkeep once and applies the saved check outcome with seed %i', (seed) => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null; enemy.profileId = undefined })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'freeze', focus: true, delivery: 'touch', damageSteps: 0, targets: [4],
      mode: 'effect', source: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request })!
    const tested = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const cast = advanceLeagueBattle(advanceLeagueBattle(tested, { kind: 'cast-accept' })!, { kind: 'cast-apply' })!
    expect(cast.encounter.enemies[0].effects).toMatchObject([{ name: 'freeze-focus', speedPenalty: 10 }])
    const next = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('freeze-focus')
    expect(advanceLeagueBattle(next, { kind: 'end-turn' })).toBeUndefined()
    const rolled = advanceLeagueBattle({ ...next, random: seed }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => hero)!
    expect(saved.heroes[0].choices.tracking?.mana).toBe(3)
    expect(advanceLeagueBattle(saved, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })).toBeUndefined()
    const settled = advanceLeagueBattle(saved, { kind: 'freeze-upkeep-accept', caster: 1 })!
    expect(settled.heroes[0].choices.tracking?.mana).toBe(3)
    expect(settled.pending).toBeUndefined()
    if (seed === 10492) {
      expect(settled.focus?.[1]).toMatchObject([{ spell: 'freeze', paidThrough: 2 }])
      expect(settled.encounter.enemies[0].effects).toMatchObject([{ name: 'freeze-focus', speedPenalty: 10 }])
    } else {
      expect(settled.focus).toBeUndefined()
      expect(settled.encounter.enemies[0].effects).toEqual([])
      expect(settled.checkMarks).toContain('failed')
    }
  })

  it('resumes amplified Freeze damage after reloading and preserves the caster’s Action', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    encounter.enemies.forEach((enemy) => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    const opening = beginLeagueBattle(encounter, [hero], 10492)!
    const request = { spell: 'freeze', focus: true, mode: 'both', delivery: 'touch', damageSteps: 0,
      targets: [4], source: 0, tap: 0 } satisfies CastRequest
    const ready = advanceLeagueBattle(opening, { kind: 'cast', hero: 1, request })!
    const tested = advanceLeagueBattle(ready, { kind: 'cast-roll', choice: 'roll' })!
    const cast = advanceLeagueBattle(advanceLeagueBattle(tested, { kind: 'cast-accept' })!, { kind: 'cast-apply' })!
    expect(cast.encounter.enemies[0].hp).toBe(14)
    const next = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    expect(advanceLeagueBattle(next, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll', damageSteps: 3 })).toBeUndefined()
    const paid = advanceLeagueBattle(next, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll', damageSteps: 1 })!
    const checkpoint = (state: typeof paid) => readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, () => hero)!
    expect(checkpoint(paid).heroes[0].choices.tracking?.mana).toBe(1)
    expect(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'reroll-d20', damageSteps: 1 })).toBeUndefined()
    const accepted = advanceLeagueBattle(checkpoint(paid), { kind: 'freeze-upkeep-accept', caster: 1 })!
    expect(accepted.pending).toMatchObject({ kind: 'cast', cast: { damage: { groups: [{ sides: 6, dice: [[2], [6]] }] } } })
    const result = advanceLeagueBattle(checkpoint(accepted), { kind: 'cast-apply' })!
    expect(result.lastCast).toMatchObject({ mana: 2, damage: [{ target: 4, hpLost: 7 }] })
    expect(result.encounter.enemies[0].hp).toBe(7)
    expect(result.focus?.[1]).toMatchObject([{ spell: 'freeze', paidThrough: 2 }])
    expect(result.heroes[0].choices.tracking?.mana).toBe(1)
    expect(result.encounter.acted?.heroIds).toEqual([])
    expect(advanceLeagueBattle(result, { kind: 'cast-apply' })).toBeUndefined()
  })

  it('lets a warded ally react to maintained Cold damage after restoring the pending save', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'freeze' }
    const ally = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
    encounter.heroIds.push(ally.id)
    encounter.tokens.push({ id: 8, heroId: ally.id, x: 1, y: 2, name: 'Iara', kind: 'hero', color: 'green', symbol: 'initials' })
    const initial = beginLeagueBattle(encounter, [hero, ally], 10492)!
    const state = { ...initial, encounter: { ...initial.encounter, time: { ...initial.encounter.time, round: 2 } },
      focus: { 1: [{ spell: 'freeze' as const, source: 0, targets: [2], enemies: [4], ice: [], paidThrough: 1, damage: true as const }],
        2: [{ spell: 'ward' as const, source: 0, targets: [2], paidThrough: 2 }] },
      pending: { kind: 'freeze-focus' as const } }
    const rolled = advanceLeagueBattle(state, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'freeze-upkeep-accept', caster: 1 })!
    const offered = advanceLeagueBattle(accepted, { kind: 'cast-apply' })!
    expect(offered.pending).toMatchObject({ kind: 'cast', warding: { target: 2, ward: true } })
    const key = leagueCastWardKey(2)
    const reacted = advanceLeagueBattle(offered, { kind: 'ward-roll', key, caster: 2, mana: 1, choice: 'roll' })!
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(reacted)), reacted.heroes, (member) =>
      (member as typeof ally).id === 2 ? ally : hero)!
    const applied = advanceLeagueBattle(restored, { kind: 'ward-confirm', key })!
    expect(applied.lastCast?.damage).toEqual(expect.arrayContaining([{ target: 4, hpLost: 4 }, { target: 2, kind: 'hero', hpLost: 1 }]))
    expect(applied.heroes.map(({ choices }) => choices.tracking?.mana)).toEqual([3, 3])
    expect(applied.heroes[1].choices.tracking?.hp).toBe(3)
    expect(applied.encounter.acted?.heroIds).toEqual([])
  })
})

describe('Bless on willing heroes', () => {
  function grant(focus = false, pair = false) {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'bless' }
    const party = [hero]
    if (pair) {
      party.push({ id: 2, choices: { ...hero.choices, name: 'Iara' } })
      encounter.heroIds.push(2)
      encounter.tokens.push({ id: 7, name: 'Iara', heroId: 2, kind: 'hero', x: 1, y: 2, color: 'green', symbol: 'initials' })
      encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    }
    const start = beginLeagueBattle(encounter, party, 10492)!
    const pending = advanceLeagueBattle(start, { kind: 'cast', hero: 1, request: {
      spell: 'bless', delivery: pair ? 'remote' : 'touch', source: 0, targets: pair ? [1, 2] : [1], damageSteps: 0, tap: 0,
      ...(focus && { focus: true }),
    } })!
    const cast = advanceLeagueBattle(pending, { kind: 'cast-apply' })!
    expect(takeLeagueInk(cast.lastCast).map(event => event.targets)).toEqual(pair ? [[1], [7]] : [[1]])
    return readLeagueBattle(JSON.parse(JSON.stringify(cast)), cast.heroes, () => cast.heroes[0])!
  }

  it('charges only for additional targets on top of delivery and preserves the option to stop', () => {
    const cast = grant(true, true)
    expect(cast.lastCast).toMatchObject({ mana: 2, focusMana: 1, blessed: [1, 2] })
    const next = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('ward-focus')
    const paid = advanceLeagueBattle(next, { kind: 'ward-upkeep', caster: 1, maintain: true })!
    expect(paid.heroes[0].choices.tracking?.mana).toBe(1)
    expect(leagueBlessed(paid, 2)).toBe(true)
    const ended = advanceLeagueBattle(paid, { kind: 'drop-focus', spell: 'bless', hero: 1 })!
    expect(leagueBlessed(ended, 2)).toBe(false)
    expect(leagueBlessed(ended, 1)).toBe(false)
  })

  it('preserves separate dice and a d4 can change the confirmed outcome', () => {
    const cast = grant()
    expect(cast.lastCast).toMatchObject({ mana: 0, blessed: [1] })
    const defense = advanceLeagueBattle(cast, { kind: 'end-turn' })!
    if (defense.pending?.kind !== 'defense') throw new Error()
    const { exchange } = defense.pending
    const key = exchange.queue[0].key
    const difficulty = leagueEnemySave(exchange, key)!.difficulty
    const rolled = advanceLeagueBattle(defense, { kind: 'save-roll', key, choice: 'favor' })!
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => rolled.heroes[0])!
    if (saved.pending?.kind !== 'defense') throw new Error()
    expect(saved.pending.exchange).toMatchObject({ blessing: 4, roll: { groups: [{ dice: [[14]], edge: { faces: [5] } }] } })
    const rerolled = advanceLeagueBattle(saved, { kind: 'save-roll', key, choice: 'reroll-d4' })!
    if (rerolled.pending?.kind !== 'defense') throw new Error()
    expect(rerolled.pending.exchange.roll).toEqual(saved.pending.exchange.roll)
    expect(rerolled.pending.exchange.blessing).toBe(2)
    expect(rerolled.heroes[0].choices.tracking?.luck).toBe(2)
    const changed = { ...exchange, roll: { capped: false, groups: [{ sides: 20 as const, dice: [[difficulty - 1]] }] } }
    expect(acceptLeagueEnemySave(changed, key)?.queue[0].outcome).toBe('fail')
    expect(acceptLeagueEnemySave({ ...changed, blessing: 1 }, key)?.queue[0]).toMatchObject({ outcome: 'pass', modifier: 1 })
    expect(acceptLeagueEnemySave({ ...changed, blessing: 1 }, key)?.blessing).toBeUndefined()
    const invalid = structuredClone(rolled)
    if (invalid.pending?.kind !== 'defense') throw new Error()
    invalid.pending.exchange.blessing = 5
    expect(readLeagueBattle(invalid, invalid.heroes, () => invalid.heroes[0])).toBeUndefined()
  })
})

describe('Blink', () => {
  function grant(focus = false) {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'blink' }
    encounter.enemies.forEach(enemy => { enemy.conditions = ['paralyzed']; enemy.morale = null })
    encounter.tokens.push({ id: 7, name: 'Wall', x: 4, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    const start = beginLeagueBattle(encounter, [hero], 42)!
    const pending = advanceLeagueBattle(start, { kind: 'cast', hero: 1, request: {
      spell: 'blink', delivery: 'touch', source: 0, targets: [1], damageSteps: 0, tap: 0, ...(focus && { focus: true }),
    } })!
    const cast = advanceLeagueBattle(pending, { kind: 'cast-apply' })!
    return readLeagueBattle(JSON.parse(JSON.stringify(cast)), cast.heroes, () => cast.heroes[0])!
  }
  const trip = { kind: 'blink' as const, hero: 1, point: { x: 3, y: 1 } }
  it('uses the GM landing check for preview and commitment and never doubles a Move', () => {
    const cast = grant()
    expect(cast.lastCast).toMatchObject({ mana: 0, blink: [1] })
    cast.encounter.tokens.push({ id: 8, name: 'Armadilha', kind: 'object', color: 'amber', symbol: 'zap', ...trip.point, publication: { visible: false } })
    const plan = leagueBlinkPlan(cast, 1)!
    for (const point of [{ x: 2, y: 1 }, { x: 4, y: 1 }, { x: 5, y: 1 }, { x: 1, y: 8 }]) {
      expect(plan.accepts(point)).toBe(false)
      expect(advanceLeagueBattle(cast, { ...trip, point })).toBeUndefined()
    }
    const walked = advanceLeagueBattle(cast, { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 2 } })!
    expect(advanceLeagueBattle(walked, trip)).toBeUndefined()
    expect(plan.accepts(trip.point)).toBe(true)
    const moved = advanceLeagueBattle(cast, trip)!
    expect(moved.encounter.tokens[0]).toMatchObject({ ...trip.point, movement: { forfeited: true } })
    expect(moved.skippedMoves).toEqual([1])
    expect(moved.random).toBe(cast.random)
    expect(leagueBattleMoves(moved, 1, 'walk')).toEqual([])
    expect(advanceLeagueBattle(moved, { ...trip, point: { x: 1, y: 1 } })).toBeUndefined()
    expect(readLeagueBattle(JSON.parse(JSON.stringify(moved)), moved.heroes, () => moved.heroes[0])?.skippedMoves).toEqual([1])
    expect(leagueBlinkPlan(advanceLeagueBattle(moved, { kind: 'end-turn' })!, 1)).toBeUndefined()
  })

  it('maintains willing Blink without an upkeep roll and releases it on drop', () => {
    const moved = advanceLeagueBattle(grant(true), trip)!
    const next = advanceLeagueBattle(moved, { kind: 'end-turn' })!
    expect(next.pending).toBeUndefined()
    expect(leagueBlinkPlan(next, 1)?.accepts({ x: 1, y: 1 })).toBe(true)
    const dropped = advanceLeagueBattle(next, { kind: 'drop-focus', spell: 'blink', hero: 1 })!
    expect(leagueBlinkPlan(dropped, 1)).toBeUndefined()
  })
})

describe('Targeted spell conditions and Hit Dice limits', () => {
  const sleep: CastRequest = { ...request, spell: 'sleep', damageSteps: 0 }
  function cast(seed = 10492, spell = sleep, profileId = 'archer', armor = 0, benefit?: 'effect' | 'luck') {
    const { encounter, hero } = fixture()
    if (spell.spell !== 'sleep') hero.choices.spells = { ...hero.choices.spells, 'class-1': spell.spell }
    // Keep the encounter active even when one member is disabled.
    encounter.enemies = encounter.enemies.map(enemy => ({ ...enemy, morale: 12 }))
    encounter.enemies[0] = { ...encounter.enemies[0], profileId, armor }
    const battle = beginLeagueBattle(encounter, [hero], seed)!
    const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: spell })!
    const checked = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(checked, { kind: 'cast-accept', benefit })!
    const saved = readLeagueBattle(JSON.parse(JSON.stringify(accepted)), accepted.heroes, () => hero)!
    expect(saved?.pending).toMatchObject({ kind: 'cast', cast: { outcome: benefit ? 'critical' : 'pass' } })
    const applied = advanceLeagueBattle(saved, { kind: 'cast-apply' })!
    expect(advanceLeagueBattle(applied, { kind: 'cast-apply' })).toBeUndefined()
    const result = readLeagueBattle(JSON.parse(JSON.stringify(applied)), applied.heroes, () => applied.heroes[0])!
    expect(result?.lastCast).toEqual(applied.lastCast)
    return result
  }

  it('Fear checks perception per recipient at the end of its turn, including continual effects', () => {
    for (const continual of [false, true]) {
      const active = cast(continual ? 15500 : 10492, { ...sleep, spell: 'fear', fearOf: 1, focus: true },
        'archer', 0, continual ? 'effect' : undefined)
      expect(active.encounter.enemies.every(enemy => enemy.conditions.includes('frightened'))).toBe(true)
      expect(active.lastCast?.continual).toBe(continual ? true : undefined)
      expect(endFearTurn(active, 4)).toBe(active)
      const blinded = { ...active, encounter: { ...active.encounter, enemies: active.encounter.enemies.map(enemy =>
        ({ ...enemy, conditions: [...enemy.conditions, 'blinded' as const] })) } }
      const after = endFearTurn(blinded, 4)
      expect(after.encounter.enemies[0].conditions).toEqual(['blinded'])
      expect(after.encounter.enemies[1].conditions).toContain('frightened')
      if (!continual) expect(after.focus?.[1][0]).toMatchObject({ spell: 'fear', fearOf: 1, enemies: [5] })
      const last = endFearTurn(after, 5)
      expect(last.focus).toBeUndefined()
      expect(last.encounter.enemies.some(enemy => enemy.conditions.includes('frightened'))).toBe(false)
    }
  })

  it('penalizes every incoming damage die before Armor, including a weakness die, unless Berserk', () => {
    const active = cast(10492, { ...sleep, spell: 'fear', fearOf: 1 })
    const actor = active.encounter.enemies[0]
    const victim = active.encounter.enemies[1]
    const target = { type: 'creature' as const, id: victim.id, participant: victim, name: victim.name }
    const fire = { id: 'flames', names: ['Fogo', 'Fire'] as [string, string], kind: 'cast' as const,
      save: 'reflex' as const, procedure: '7 (2d6) Fire' }
    const draft = { ...newGmResolution(fire, 'fire'), outcome: 'fail' as const, rawDamage: 8 }
    expect(gmResolutionPreview(draft, fire, actor, target).damage).toBe(3)
    const weak = { ...target, participant: { ...victim, profileId: 'titio-quebra-nozes' } }
    expect(gmResolutionPreview({ ...draft, weakRoll: 5 }, fire, actor, weak).damage).toBe(7)
    actor.conditions.push('berserk')
    expect(gmRecipientImmune({ ...target, id: actor.id, participant: actor }, 'frightened')).toBe(true)
    expect(gmResolutionPreview(draft, fire, actor, target).damage).toBe(7)
  })

  it('only accepts an actual visible source of Fear and respects Berserk immunity', () => {
    const { hero, encounter } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'fear' }
    const fear = { ...sleep, spell: 'fear', targets: [4] }
    encounter.tokens[2].publication = { visible: false }
    expect(leagueSpellProfile(encounter, hero, fear)).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...fear, fearOf: 3 })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...fear, fearOf: 999 })).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...fear, fearOf: 1 })?.available).toBe(true)
    const active = cast(10492, { ...sleep, spell: 'fear', fearOf: 2, focus: true })
    active.encounter.enemies[0].conditions.push('berserk')
    const after = endFearTurn(active, 4)
    expect(after.encounter.enemies[0].conditions).toEqual(['berserk'])
    expect(after.encounter.enemies[1].conditions).toContain('frightened')
  })

  it('Charm protects the caster without ending combat and releases only the damaged target', () => {
    const focused = cast(10492, { ...sleep, spell: 'charm', focus: true })
    expect(focused.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ charmCaster: 1 }))
    const next = advanceLeagueBattle(focused, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('freeze-focus')
    const dropped = advanceLeagueBattle(next, { kind: 'freeze-upkeep-decline', caster: 1 })!
    expect(dropped.encounter.enemies.every(enemy => !enemy.conditions.includes('charmed'))).toBe(true)
    const burned = { ...focused, encounter: { ...focused.encounter, enemies: focused.encounter.enemies.map(enemy =>
      enemy.id === 4 ? igniteLeagueSpell(enemy, 1, 4) : enemy) } }
    const retaliation = advanceLeagueBattle(burned, { kind: 'end-turn' })!
    expect(retaliation.pending).toMatchObject({ kind: 'defense', exchange: { enemyId: 4 } })
    expect(retaliation.focus?.[1][0]).toMatchObject({ spell: 'charm', enemies: [5] })
    expect(retaliation.encounter.enemies[0].conditions).not.toContain('charmed')
    expect(readLeagueBattle(JSON.parse(JSON.stringify(retaliation)), retaliation.heroes, () => retaliation.heroes[0])).toBeDefined()
  })

  it('continual Charm survives other damage and breaks on damage by that caster, including an unarmed hit', () => {
    const active = cast(15500, { ...sleep, spell: 'charm' }, 'archer', 0, 'effect')
    const fresh = advanceLeagueBattle(active, { kind: 'end-turn' })!
    expect(fresh.pending).toBeUndefined()
    const first = fresh.encounter.enemies[0]
    expect(first.effects).toContainEqual(expect.objectContaining({ charmCaster: 1, continualCharm: true }))
    const stacked = { ...fresh, encounter: { ...fresh.encounter, enemies: [charm(first, 2, 'continual'), fresh.encounter.enemies[1]] } }
    const other = breakCharms(stacked, [{ target: 4, caster: 2 }])
    expect(other.encounter.enemies[0].conditions).toContain('charmed')
    const ready = advanceLeagueBattle({ ...other, random: 10492 }, { kind: 'weapon', hero: 1,
      request: { weapon: 'unarmed', skill: 'brawl', source: 'blunt', target: 4 } })!
    const rolled = advanceLeagueBattle(ready, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    const hit = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(hit.lastAttack?.hpLost).toBeGreaterThan(0)
    expect(hit.lastAttack?.brokeCharm).toBe(true)
    expect(readLeagueBattle(JSON.parse(JSON.stringify(hit)), hit.heroes, () => hit.heroes[0])?.lastAttack?.brokeCharm).toBe(true)
    expect(hit.encounter.enemies[0].conditions).not.toContain('charmed')
    expect(hit.encounter.enemies[1].conditions).toContain('charmed')
  })

  it.each([true, false])('attributes ally Apoplex damage per die only to the actual Ungarmax caster (%s)', perk => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'apoplex' }
    if (perk) hero.choices.perks = { initial: { id: 'ungarmax' } }
    const ally = { id: 2, choices: leagueReferenceParty()[1] }
    encounter.heroIds.push(2)
    encounter.enemies.pop()
    encounter.tokens[2] = { id: 5, heroId: 2, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' }
    const battle = beginLeagueBattle(encounter, [hero, ally], 10492)!
    const restore = (state: typeof battle) =>
      readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, data => data as typeof ally)!
    const spell = { ...request, spell: 'apoplex', delivery: 'touch', damageSteps: 0, targets: [2], willing: true, focus: true } as const
    const cast = { kind: 'cast' as const, hero: 1, request: { ...spell, targets: [2] } }
    expect(advanceLeagueBattle(battle, { ...cast, request: { ...spell, targets: [1] } })).toBeUndefined()
    expect(advanceLeagueBattle({ ...battle, focus: { 2: [{ spell: 'hymn', targets: [2] }] } }, cast)).toBeUndefined()
    const ready = restore(advanceLeagueBattle(battle, cast)!)
    expect(ready.pending).toMatchObject({ kind: 'cast', cast: { outcome: 'pass' } })
    const active = restore(advanceLeagueBattle(ready, { kind: 'cast-apply' })!)
    expect(active.random).toBe(battle.random)
    expect(active.lastCast).toMatchObject({ mana: 0, concentrated: true })
    expect(leagueBattleHeroes(active)[1].conditions).toContain('berserk')
    const ended = advanceLeagueBattle(active, { kind: 'drop-focus', spell: 'apoplex', hero: 1 })!
    expect(leagueBattleHeroes(ended)[1].conditions).not.toContain('berserk')
    const attack = { kind: 'weapon', hero: 2, request: { weapon: 'dagger-1', skill: 'finesse', source: 'pierce', target: 4 } } as const
    const rolled = advanceLeagueBattle(advanceLeagueBattle(active, attack)!, { kind: 'weapon-roll', choice: 'roll' })!
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!)
    if (accepted.pending?.kind !== 'weapon') throw Error('Missing dagger')
    expect(accepted.pending.attack.damage?.groups.map(group => group.damage?.perDie)).toEqual(perk ? [1, 1] : [0, 0])
    expect(advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!.lastAttack?.hpLost).toBe(perk ? 10 : 8)
  })

  it.each([['color', 'blinded'], ['confuse', 'confused'], ['apoplex', 'berserk']] as const)('applies %s on a hit, survives a reload and ends with Focus', (spell, condition) => {
    const result = cast(10492, { ...sleep, spell, focus: true })
    expect(result.lastCast).toMatchObject({ mana: 1, concentrated: true })
    expect(result.encounter.enemies.every(enemy => enemy.conditions.includes(condition))).toBe(true)
    const ended = advanceLeagueBattle(result, { kind: 'drop-focus', spell, hero: 1 })!
    expect(ended.encounter.enemies.every(enemy => !enemy.conditions.includes(condition))).toBe(true)
    const next = advanceLeagueBattle(result, { kind: 'end-turn' })!
    if (spell === 'color') {
      expect(next.pending?.kind).toBe('freeze-focus')
      const paid = advanceLeagueBattle(next, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'favor' })!
      const resumed = readLeagueBattle(JSON.parse(JSON.stringify(paid)), paid.heroes, () => paid.heroes[0])!
      const failed = advanceLeagueBattle(resumed, { kind: 'freeze-upkeep-accept', caster: 1 })!
      expect(failed.focus).toBeUndefined()
      expect(failed.encounter.enemies.every(enemy => !enemy.conditions.includes(condition))).toBe(true)
      expect(failed.heroes[0].choices.tracking?.mana).toBe(2)
      expect(failed.heroes[0].choices.tracking?.luck).toBe(3)
      // Independent successful and critical upkeep rolls, holding all costs constant.
      for (const [seed, continual] of [[10492, undefined], [15500, true]] as const) {
        const success = advanceLeagueBattle({ ...next, random: seed }, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!
        const active = advanceLeagueBattle(success, { kind: 'freeze-upkeep-accept', caster: 1, continual })!
        expect(active.heroes[0].choices.tracking?.mana).toBe(2)
        expect(active.encounter.enemies.every(enemy => enemy.conditions.includes(condition))).toBe(true)
        expect(!!active.focus).toBe(!continual)
      }
    } else {
      expect(next.pending?.kind).toBe('defense')
      if (next.pending?.kind !== 'defense') throw new Error()
      const exchange = next.pending.exchange
      const edge = leagueEnemySave(exchange, exchange.queue[0].key)?.edge
      if (spell === 'confuse') expect(edge).toBe('favor')
      else expect(edge).not.toBe('favor')
    }
  })

  it('restores sight after one round and retains a critical Color until released for free', () => {
    const ordinary = cast(10492, { ...sleep, spell: 'color' })
    const after = advanceLeagueBattle(ordinary, { kind: 'end-turn' })!
    expect(after.encounter.enemies.every(enemy => !enemy.conditions.includes('blinded'))).toBe(true)
    expect(advanceLeagueBattle(after, { kind: 'end-turn' })?.pending?.kind).toBe('defense')
    const result = cast(15500, { ...sleep, spell: 'color', focus: true }, 'archer', 0, 'effect')
    expect(result.lastCast?.continual).toBe(true)
    expect(result.focus).toBeUndefined()
    const next = advanceLeagueBattle(result, { kind: 'end-turn' })!
    expect(next.pending).toBeUndefined()
    expect(next.encounter.enemies.every(enemy => enemy.conditions.includes('blinded'))).toBe(true)
    expect(advanceLeagueBattle(next, { kind: 'dismiss-continual', name: 'continual:color:2' })).toBeUndefined()
    const ended = advanceLeagueBattle(next, { kind: 'dismiss-continual', name: 'continual:color:1' })!
    expect(ended.encounter.enemies.every(enemy => !enemy.conditions.includes('blinded'))).toBe(true)
    expect(ended.encounter.acted).toEqual(next.encounter.acted)
  })

  const hold = { ...sleep, spell: 'hold' }

  it('uses the ordinary HD limit for Hold and charges one Mana per additional HD', () => {
    const { encounter, hero } = fixture()
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'hold' }
    encounter.enemies[0].profileId = 'wolf'
    expect(leagueSpellProfile(encounter, hero, hold)).toBeUndefined()
    const area = { ...hold, delivery: 'cube' as const, aim: { x: 2, y: 1 } }
    expect(leagueSpellProfile(encounter, hero, { ...area, targets: [4] })?.available).toBe(true)
    expect(leagueSpellProfile(encounter, hero, { ...area, targets: [] })).toBeUndefined()
    const result = cast(10492, { ...hold, effectSteps: 1 }, 'wolf')
    expect(result.lastCast).toMatchObject({ mana: 2, conditions: [
      { target: 4, condition: 'paralyzed' }, { target: 5, condition: 'paralyzed' },
    ] })
    const next = advanceLeagueBattle(result, { kind: 'end-turn' })!
    expect(next.pending).toBeUndefined()
    expect(next.encounter.enemies.every(enemy => !enemy.conditions.includes('paralyzed'))).toBe(true)
    expect(advanceLeagueBattle(next, { kind: 'end-turn' })?.pending?.kind).toBe('defense')
  })

  it('resumes Hold upkeep, pays once and drops paralysis without spending the next Action', () => {
    const result = cast(10492, { ...hold, focus: true })
    expect(result.lastCast?.concentrated).toBe(true)
    const next = advanceLeagueBattle(result, { kind: 'end-turn' })!
    expect(next.pending?.kind).toBe('freeze-focus')
    const paid = advanceLeagueBattle(next, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'favor' })!
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(paid)), paid.heroes, () => paid.heroes[0])!
    expect(resumed?.pending).toEqual(paid.pending)
    const active = advanceLeagueBattle(resumed, { kind: 'freeze-upkeep-accept', caster: 1 })!
    expect(active.encounter.acted?.heroIds ?? []).toEqual([])
    expect(active.heroes[0].choices.tracking?.mana).toBe(2)
    expect(active.encounter.enemies.every(enemy => enemy.conditions.includes('paralyzed'))).toBe(true)
    const ended = advanceLeagueBattle(active, { kind: 'drop-focus', spell: 'hold', hero: 1 })!
    expect(ended.encounter.enemies.every(enemy => !enemy.conditions.includes('paralyzed'))).toBe(true)
    const declined = advanceLeagueBattle(next, { kind: 'freeze-upkeep-decline', caster: 1 })!
    expect(declined.focus).toBeUndefined()
    expect(declined.heroes[0].choices.tracking?.mana).toBe(3)
  })

  it.each(['skeleton', 'gelatinous-cube'])('excludes %s even with enough HD', profile => {
    const { encounter, hero } = fixture()
    encounter.enemies[0].profileId = profile
    expect(leagueSpellProfile(encounter, hero, { ...sleep, targets: [4], effectSteps: 2 })).toBeUndefined()
  })

  it('only affects selected eligible targets within the delivery and rejects excessive HD or costs', () => {
    const { encounter, hero } = fixture()
    const area = { ...sleep, delivery: 'cube' as const, aim: { x: 2, y: 1 } }
    expect(leagueSpellProfile(encounter, hero, area)).toBeUndefined()
    expect(leagueSpellProfile(encounter, hero, { ...area, targets: [4] })?.available).toBe(true)
    for (const extra of [{ effectSteps: -1 }, { focus: true as const }, { damageSteps: 1 }, { targets: [5, 5] }]) {
      expect(leagueSpellProfile(encounter, hero, { ...sleep, ...extra })).toBeUndefined()
    }
    encounter.enemies[0].profileId = 'bear'
    expect(leagueSpellProfile(encounter, hero, sleep)).toBeUndefined()
  })

  it('spends once for Remote, skips six enemy turns without Focus and wakes naturally', () => {
    let battle = cast()
    expect(battle.lastCast).toMatchObject({ mana: 1, asleep: [4, 5] })
    expect(battle.focus).toBeUndefined()
    for (let remaining = 6; remaining > 0; remaining--) {
      expect(battle.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ name: 'sleep', remaining }))
      expect(battle.encounter.enemies[1].conditions).toContain('unconscious')
      const next = advanceLeagueBattle(battle, { kind: 'end-turn' })!
      expect(next.pending).toBeUndefined()
      battle = next
    }
    expect(battle.encounter.enemies[0].conditions).not.toContain('unconscious')
    expect(advanceLeagueBattle(battle, { kind: 'end-turn' })?.pending?.kind).toBe('defense')
  })

  it('lets the caster prioritize targets and choose double effective level or Luck on a critical', () => {
    expect(cast(15500, sleep, 'wolf', 0, 'effect').lastCast?.asleep).toEqual([4, 5])
    expect(cast(15500, sleep, 'wolf', 0, 'luck').lastCast?.asleep).toEqual([4])
    expect(cast(10492, { ...sleep, targets: [5, 4] }, 'wolf').lastCast?.asleep).toEqual([5])
    expect(cast(10492, { ...sleep, effectSteps: 1 }, 'wolf').lastCast).toMatchObject({ mana: 2, asleep: [4, 5] })
    expect(cast(15500, { ...sleep, targets: [4], effectSteps: 1 }, 'bear', 0, 'effect').lastCast).toMatchObject({ mana: 1, asleep: [4] })
  })

  it('lets an adjacent ally spend its action waking a sleeper without giving the sleeper a second turn', () => {
    const state = cast(10492, { ...sleep, targets: [4] })
    const ally = state.encounter.enemies[1]
    ally.profileId = 'wolf'
    state.encounter.columns = 16
    state.encounter.tokens[0].x = 14
    state.encounter.tokens[0].y = 7
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.shakenAwake).toEqual([{ by: 5, target: 4 }])
    expect(next.encounter.enemies[0].conditions).not.toContain('unconscious')
    expect(next.encounter.time.round).toBe(2)
    expect(next.pending).toBeUndefined()
    expect(readLeagueBattle(JSON.parse(JSON.stringify(next)), next.heroes, () => next.heroes[0])?.shakenAwake).toEqual(next.shakenAwake)
  })

  it('keeps the path home open and expires Sleep when withdrawing', () => {
    const next = advanceLeagueBattle(cast(), { kind: 'end-turn' })!
    next.encounter.tokens.push({ id: 8, name: 'Exit', kind: 'object', symbol: 'flag', color: 'ink', mapRole: 'start', x: 1, y: 1 })
    const left = advanceLeagueBattle(next, { kind: 'withdraw' })!
    expect(left.phase).toBe('withdrawn')
    expect(left.encounter.enemies.every(enemy => !enemy.conditions.includes('unconscious'))).toBe(true)
  })

  it('spell damage wakes only the affected enemy and reports the change', () => {
    const next = advanceLeagueBattle(cast(), { kind: 'end-turn' })!
    const direct = beginLeagueSpellCast(next.encounter, next.heroes[0], { ...request, targets: [4] }, 10492)!
    const accepted = acceptLeagueSpellCheck(rollLeagueSpellCheck(direct, 'roll')!)!
    const result = applyLeagueSpellCast(accepted)!
    expect(result.receipt?.damage).toMatchObject([{ target: 4, woke: true }])
    expect(result.encounter.enemies[0].conditions).not.toContain('unconscious')
    expect(result.encounter.enemies[1].conditions).toContain('unconscious')
  })

  it('wakes on burning before choosing an attack', () => {
    const state = cast()
    const enemy = state.encounter.enemies[0]
    state.encounter.enemies[0] = igniteLeagueSpell(enemy, 1, 4)
    const next = advanceLeagueBattle(state, { kind: 'end-turn' })!
    expect(next.encounter.enemies[0].conditions).not.toContain('unconscious')
    expect(next.encounter.enemies[1].conditions).toContain('unconscious')
    expect(next.pending?.kind).toBe('defense')
  })

  it.each([0, 20])('auto-crits a sleeping target and wakes only on HP loss at armor %i', armor => {
    const state = advanceLeagueBattle(cast(10492, sleep, 'archer', armor), { kind: 'end-turn' })!
    const request = { weapon: 'unarmed', skill: 'brawl', source: 'blunt', target: 4 } as const
    const prepared = advanceLeagueBattle(state, { kind: 'weapon', hero: 1, request })!
    const rolled = advanceLeagueBattle(prepared, { kind: 'weapon-roll', choice: 'roll' })!
    expect(advanceLeagueBattle(rolled, { kind: 'weapon-accept' })).toBeUndefined()
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'damage' })!
    const result = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(!!result.lastAttack?.woke).toBe(!armor)
    expect(result.encounter.enemies[0].hp === 18).toBe(!!armor)
    expect(result.encounter.enemies[0].conditions.includes('unconscious')).toBe(!!armor)
    expect(result.encounter.enemies[1].conditions).toContain('unconscious')
  })
})

describe('Sopro do Dragão', () => {
  const prepare = { kind: 'prepare-breath', hero: 1 } as const
  const fire = { kind: 'breath', hero: 1, aim: { x: 2, y: 1 }, breath: { save: 'fortitude', cost: 'move' } } as const
  const action = { ...fire, breath: { save: 'will', cost: 'action' } } as const
  function ready(random = 15500) {
    const { encounter, hero } = fixture()
    for (const enemy of encounter.enemies) enemy.morale = null
    const first = beginLeagueBattle(encounter, [hero], random, [], true)!
    expect(advanceLeagueBattle(first, fire)).toBeUndefined()
    const prepared = advanceLeagueBattle(first, prepare)!
    expect(leagueBattleHeroes(prepared)[0].combat?.breathPrepared).toBe(true)
    expect(prepared.encounter.acted?.heroIds).toEqual([1])
    expect(advanceLeagueBattle(prepared, prepare)).toBeUndefined()
    expect(advanceLeagueBattle(prepared, fire)).toBeUndefined()
    expect(advanceLeagueBattle(prepared, action)).toBeUndefined()
    const next = advanceLeagueBattle(prepared, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    return next
  }

  it('only exhales once on a later turn and resumes both an unpaid and rolled cone', () => {
    const state = ready()
    const aim = advanceLeagueBattle(state, fire)!
    const restore = (value: unknown) => readLeagueBattle(JSON.parse(JSON.stringify(value)), state.heroes, () => state.heroes[0])
    expect(restore(aim)).toBeDefined()
    expect(restore({ ...aim, breathRounds: { 1: 2 } })).toBeUndefined()
    expect(restore({ ...aim, skippedMoves: [1] })).toBeUndefined()
    expect(advanceLeagueBattle(aim, { kind: 'cast-cancel' })).toEqual(state)
    expect(advanceLeagueBattle(state, { ...fire, aim: { x: 1, y: 0 } })).toBeUndefined()
    const rolled = advanceLeagueBattle(aim, { kind: 'cast-roll', choice: 'roll' })!
    expect(advanceLeagueBattle(rolled, { kind: 'cast-cancel' })).toBeUndefined()
    const hit = advanceLeagueBattle(rolled, { kind: 'cast-accept', benefit: 'damage' })!
    expect(hit.pending).toMatchObject({ cast: { outcome: 'critical', pool: [{ count: 2, sides: 6, explosion: { from: 6, to: 6 } }] } })
    const restored = restore(hit)!
    expect(restored).toEqual(hit)
    const result = advanceLeagueBattle(restored, { kind: 'cast-apply' })!
    expect(result.lastCast).toMatchObject({ mana: 0, hp: 0, breath: fire.breath })
    expect(result.lastCast!.damage.map(hit => hit.target)).toEqual([4, 5])
    expect(result.skippedMoves).toEqual([1])
    expect(result.encounter.acted?.heroIds).toEqual([])
    expect(result.breathRounds).toBeUndefined()
    expect(advanceLeagueBattle(result, action)).toBeUndefined()
    expect(advanceLeagueBattle(result, { kind: 'cast-apply' })).toBeUndefined()
    expect(takeLeagueInk(result.lastCast)[0]).toMatchObject({ gesture: 'breath', damageType: 'acid' })
    expect(takeLeagueInk(result.lastCast)).toEqual([])
    expect(takeLeagueInk(restore(result)!.lastCast)).toEqual([])
  })

  it('retains the Action option after spending Move and spends the preparation even on a miss', () => {
    const state = advanceLeagueBattle(ready(1), { kind: 'skip-move', hero: 1 })!
    expect(advanceLeagueBattle(state, fire)).toBeUndefined()
    const aim = advanceLeagueBattle(state, action)!
    const rolled = advanceLeagueBattle(aim, { kind: 'cast-roll', choice: 'roll' })!
    const miss = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
    const result = advanceLeagueBattle(miss, { kind: 'cast-apply' })!
    expect(result.encounter.acted?.heroIds).toEqual([1])
    expect(result.lastCast).toMatchObject({ breath: action.breath, mark: 'failed', mana: 0, hp: 0 })
    expect(result.breathRounds).toBeUndefined()
    expect(result.encounter.enemies).toEqual(state.encounter.enemies)
  })

  it('keeps Bless distinct from Favor and allows one d4 reroll for one Luck', () => {
    const state = ready()
    state.effects[1] = [{ id: 1, name: 'bless', timing: 'round', remaining: 1 }]
    const aim = advanceLeagueBattle(state, action)!
    const rolled = advanceLeagueBattle(aim, { kind: 'cast-roll', choice: 'favor' })!
    const retry = advanceLeagueBattle(rolled, { kind: 'cast-roll', choice: 'reroll-d4' })!
    if (rolled.pending?.kind !== 'cast' || retry.pending?.kind !== 'cast') throw Error('missing breath')
    const { cast } = retry.pending
    expect(cast.blessing).toBeGreaterThan(0)
    expect(cast.check).toEqual(rolled.pending.cast.check)
    expect(cast.hero.choices.tracking?.luck).toBe(rolled.pending.cast.hero.choices.tracking!.luck! - 1)
    expect(readLeagueBattle(JSON.parse(JSON.stringify(retry)), state.heroes, () => state.heroes[0])).toBeDefined()
  })
})

describe('Witch · Maldição', () => {
  function prepare(level = 1, spell = 'color') {
    const { hero, encounter } = fixture()
    hero.choices = { ...hero.choices, heroClass: 'witch', progress: advancedPlayClass('wizard', level).progress,
      perks: { ...hero.choices.perks, 'class-witch': { id: 'familiar' } },
      spells: { ...hero.choices.spells, 'class-1': spell, 'class-2': 'confuse' } }
    for (const enemy of encounter.enemies) enemy.morale = null
    encounter.tokens[2] = { ...encounter.tokens[2], x: 1, y: 2 }
    return beginLeagueBattle(encounter, [hero], 10492)!
  }
  type Battle = ReturnType<typeof prepare>
  function restore(state: Battle) {
    return readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, data => data as Battle['heroes'][number])!
  }
  function ready(state: Battle, spell = 'color', targets = [4, 5], overrides: Partial<CastRequest> = {}) {
    const aim = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: { ...request, damageSteps: 0,
      spell, targets, delivery: targets.length > 1 ? 'remote' : 'touch', ...overrides } })!
    const rolled = advanceLeagueBattle(aim, { kind: 'cast-roll', choice: 'roll' })!
    return advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
  }
  it.each(['light', 'moon'])('%s · a Witch can keep the source on the hexed target and release it', spell => {
    const pending = ready(prepare(1, spell), spell, [4], { mode: 'effect', focus: true })
    const applied = restore(advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 4 })!)
    expect(applied.focus?.[1]).toBeUndefined()
    expect(withGlow(applied.encounter, leagueBattleHeroes(applied)).tokens[1].lights?.[0]?.id).toBe(spell)
    const released = restore(advanceLeagueBattle(applied, { kind: 'end-hex', hero: 1 })!)
    expect(withGlow(released.encounter, leagueBattleHeroes(released)).tokens[1].lights).toBeUndefined()
  })

  it('lets the Witch decline, excludes the one hexed recipient from Focus, and plays one cue after accepting', () => {
    const pending = restore(ready(prepare(), 'color', [4, 5], { focus: true }))
    expect(advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 9 })).toBeUndefined()
    const declined = advanceLeagueBattle(pending, { kind: 'cast-apply' })!
    expect(declined.encounter.hexes).toBeUndefined()
    expect(declined.focus?.[1][0].enemies).toEqual([4, 5])
    const result = advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 4 })!
    expect(result.focus?.[1][0].enemies).toEqual([5])
    expect(result.lastCast).toMatchObject({ mana: 1, hex: 4 })
    expect(takeLeagueInk(result.lastCast).filter(event => event.cues?.includes('hex'))).toMatchObject([{ targets: [2] }])
    const saved = restore(result)
    expect(takeLeagueInk(saved.lastCast)).toEqual([])
    expect(advanceLeagueBattle(saved, { kind: 'cast-apply' })).toBeUndefined()
    const released = advanceLeagueBattle(saved, { kind: 'end-hex', hero: 1 })!
    expect(released.encounter.enemies.map(enemy => enemy.conditions)).toEqual([[], ['blinded']])
    expect(released.encounter.acted).toEqual(result.encounter.acted)
    expect(released.random).toBe(result.random)
    expect(advanceLeagueBattle(released, { kind: 'end-hex', hero: 1 })).toBeUndefined()
    const bad = structuredClone(saved)
    bad.encounter.enemies[0].effects![0].name = 'hex-color:1:1234'
    expect(restore(bad)).toBeUndefined()
  })
  it.each([1, 4])('level %i switches the Hex and carries old effects only with Grudge Bearer', level => {
    const marked = advanceLeagueBattle(ready(prepare(level)), { kind: 'cast-apply', hex: 4 })!
    const next = restore(advanceLeagueBattle(marked, { kind: 'end-turn' })!)
    expect(next.passedEnemies).toEqual([{ enemy: 4, reason: 'unseen' }, { enemy: 5, reason: 'unseen' }])
    expect(next.encounter.enemies.map(enemy => enemy.conditions)).toEqual([['blinded'], []])
    const pending = restore(ready(next, 'confuse', [5]))
    expect(advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 4 })).toBeUndefined()
    const moved = restore(advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 5 })!)
    expect(moved.encounter.enemies.map(enemy => enemy.conditions)).toEqual([[], level === 4 ? ['blinded', 'confused'] : ['confused']])
    expect(moved.encounter.hexes).toEqual([{ heroId: 1, enemyId: 5, spells: level === 4 ? ['color', 'confuse'] : ['confuse'] }])
    const partial = restore(advanceLeagueBattle(moved, { kind: 'end-hex', hero: 1, spell: 'confuse' })!)
    expect(partial.encounter.enemies[1].conditions).toEqual(level === 4 ? ['blinded'] : [])
    expect(syncHexes({ ...moved, heroes: [{ ...moved.heroes[0], fallen: true }] }).encounter.hexes).toBeUndefined()
  })
  it.each([1, 2])('Widdershins gives only the marked enemy the level %i benefit, no second fire', level => {
    const battle = prepare(level, 'burn')
    battle.encounter.enemies[0] = igniteLeagueSpell(battle.encounter.enemies[0], 1, 6)
    const pending = ready(battle, 'burn', [4], { mode: 'effect' })
    const marked = restore(advanceLeagueBattle(pending, { kind: 'cast-apply', hex: 4 })!)
    expect(marked.lastCast?.conditions).toMatchObject([{ target: 4, die: 6 }])
    expect(leagueBurns(marked.encounter.enemies[0].effects)).toMatchObject([{ die: 6, burnSource: 1 }])
    expect(planHitDice('hold', marked.encounter, [4], level, 1).limit).toBe(level === 2 ? 4 : 2)
    expect(planHitDice('hold', marked.encounter, [5], level, 1).limit).toBe(level + 1)
    const die = leagueDice(marked.random).roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0]
    const turn = advanceLeagueBattle(marked, { kind: 'end-turn' })!
    expect(turn.lastEnemyBurn?.hits).toEqual([{ enemy: 4, damage: die + Number(level === 2) }])
  })
})

describe('Polymorph and Feral Shift', () => {
  function prepare(level = 1, druid = true) {
    const { hero, encounter } = fixture()
    hero.choices = { ...advancedPlayClass(druid ? 'druid' : 'wizard', level), name: 'Lia' }
    if (!druid) hero.choices.spells = { ...hero.choices.spells, 'class-1': 'polymorph' }
    for (const enemy of encounter.enemies) enemy.morale = null
    return beginLeagueBattle(encounter, [hero], 10492, [], true)!
  }
  type Battle = ReturnType<typeof prepare>
  function restore(state: Battle) {
    return readLeagueBattle(JSON.parse(JSON.stringify(state)), state.heroes, data => data as Battle['heroes'][number])!
  }
  const bee: CastRequest = { spell: 'polymorph', source: 0, beast: 'bee-giant', delivery: 'touch',
    targets: [1], tap: 0, damageSteps: 0, focus: true }
  function transform(state: Battle, request = bee) {
    const prepared = advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!
    expect(restore(prepared)).toBeDefined()
    expect(advanceLeagueBattle(prepared, { kind: 'cast-cancel' })).toEqual(state)
    return advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
  }
  function solitary(level = 1) {
    const state = prepare(level)
    state.encounter.enemies.pop()
    state.encounter.tokens.pop()
    return beginLeagueBattle(state.encounter, state.heroes, state.random)!
  }
  function defend(state: Battle) {
    for (let i = 0; i < 24 && state.pending?.kind === 'defense'; ++i) {
      const exchange = state.pending.exchange
      const key = exchange.queue[0].key
      const save = leagueEnemySave(exchange, key)
      const next = advanceLeagueBattle(state, exchange.reaction ? { kind: 'decline-reaction', hero: exchange.reaction }
        : exchange.roll ? { kind: 'save-accept', key }
        : save && !save.unable ? { kind: 'save-roll', key, choice: 'roll' } : { kind: 'save-apply', key })
      expect(next).toBeDefined()
      state = restore(next!)
      expect(state).toBeDefined()
    }
    expect(state.pending?.kind).not.toBe('defense')
    return state
  }
  it.each(polymorphFormsAt(4, true, 3).map(form => form.id))('resolves the enemy turn as %s across saves and restores the original body', beast => {
    const state = solitary(4)
    const board = state.encounter
    board.rows = board.columns = 20
    Object.assign(board.tokens[0], { x: 6, y: 6 })
    const changed = [7, 8, 9, 10].map(x => planEnemyForms({ ...board, tokens: [board.tokens[0], { ...board.tokens[1], x, y: 6 }] }, [4], beast, 8)).find(Boolean)
    expect(changed).toBeDefined()
    const active = restore({ ...state, encounter: changed!, enemyFormRounds: { 4: board.time.round } })
    const incoming = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    expect(incoming.pending?.kind).toBe('defense')
    const after = defend(incoming)
    expect(after.encounter.enemies[0]).toMatchObject({ profileId: 'archer', armor: 1, hp: 18 })
    expect(after.enemyFormRounds).toBeUndefined()
  })
  it.each([1, 10492])('pulls before biting only if the tongue connects, then releases the hero (%i)', random => {
    const state = solitary(4)
    state.encounter.tokens[1].x = 6
    const encounter = planEnemyForms(state.encounter, [4], 'frog-toad-giant', 8)!
    const active = restore({ ...state, encounter, random, enemyFormRounds: { 4: encounter.time.round } })
    const incoming = restore(advanceLeagueBattle(active, { kind: 'end-turn' })!)
    if (incoming.pending?.kind !== 'defense') throw Error('missing Tongue')
    const { exchange } = incoming.pending
    const key = exchange.queue[0].key
    expect(exchange.queue).toHaveLength(2)
    expect(leagueSaveRisk(exchange, key)).toMatchObject({ condition: 'restrained', pulls: true })
    const rolled = restore(advanceLeagueBattle(incoming, { kind: 'save-roll', key, choice: 'roll' })!)
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'save-accept', key })!)
    const pulled = restore(advanceLeagueBattle(accepted, { kind: 'save-apply', key })!)
    if (random === 1) {
      expect(pulled.encounter.tokens[0].x).toBe(5)
      expect(pulled.effects[1]).toMatchObject([{ condition: 'restrained', restraintSource: { enemy: 4 } }])
      expect(pulled.pending?.kind).toBe('defense')
    } else {
      expect(pulled.encounter.tokens[0].x).toBe(1)
      expect(pulled.pending).toBeUndefined()
    }
    const after = defend(pulled)
    expect(leagueBattleHeroes(after)[0].conditions).not.toContain('restrained')
    expect(after.encounter.enemies[0].profileId).toBe('archer')
  })
  it('keeps a hostile form through its committed attack, then offers paid upkeep or reversion', () => {
    const state = solitary()
    const request = { ...bee, beast: 'rabbit', hostile: true as const, targets: [4] }
    const aiming = restore(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })!)
    expect(advanceLeagueBattle(aiming, { kind: 'cast-cancel' })).toEqual(state)
    const rolled = restore(advanceLeagueBattle(aiming, { kind: 'cast-roll', choice: 'roll' })!)
    const confirmed = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const cast = restore(advanceLeagueBattle(confirmed, { kind: 'cast-apply' })!)
    expect(cast.encounter.enemies[0]).toMatchObject({ profileId: 'rabbit', armor: 0, hp: 18 })
    expect(cast.lastCast).toMatchObject({ mana: 1, enemyBeast: 'rabbit', enemyForms: [4], concentrated: true })
    expect(restore({ ...cast, focus: undefined })).toBeUndefined()
    const incoming = restore(advanceLeagueBattle(cast, { kind: 'end-turn' })!)
    expect(incoming.pending?.kind).toBe('defense')
    expect(advanceLeagueBattle(incoming, { kind: 'drop-focus', spell: 'polymorph', hero: 1 })).toBeUndefined()
    const upkeep = defend(incoming)
    expect(upkeep.pending?.kind).toBe('freeze-focus')
    const dropped = restore(advanceLeagueBattle(upkeep, { kind: 'freeze-upkeep-decline', caster: 1 })!)
    expect(dropped.encounter.enemies[0]).toMatchObject({ profileId: 'archer', armor: 1, hp: 18 })
    expect(dropped.lastCast?.enemyBeast).toBe('rabbit')
    expect(leagueBattleHeroes(dropped)[0].mana).toBe(1)
    const paid = restore(advanceLeagueBattle(upkeep, { kind: 'freeze-upkeep-roll', caster: 1, choice: 'roll' })!)
    const kept = restore(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 1 })!)
    expect(leagueBattleHeroes(kept)[0].mana).toBe(0)
    expect(kept.encounter.enemies[0].profileId).toBe('rabbit')
  })
  it('uses the GM form, keeps HP and both Mana, and grants exactly one Beast Action', () => {
    const state = prepare()
    const changed = transform(state)
    expect(changed.lastCast).toMatchObject({ mana: 0, forms: [1], concentrated: true })
    expect(takeLeagueInk(changed.lastCast)).toMatchObject([{ visual: 'polymorph', targets: [1] }])
    const saved = restore(changed)
    expect(takeLeagueInk(saved.lastCast)).toHaveLength(0)
    expect(leagueBattleHeroes(saved)[0]).toMatchObject({ hp: 4, mana: 2, armor: 0 })
    expect(saved.encounter.tokens[0].movementMode).toBe('fly')
    expect(saved.encounter.druidForms).toMatchObject([{ heroId: 1, profileId: 'bee-giant' }])
    const attack = { kind: 'weapon' as const, hero: 1, request: {
      weapon: 'beast-bee-giant-creature-0', target: 4, skill: 'survival' as const, source: 'pierce' as const } }
    expect(advanceLeagueBattle(saved, { ...attack, request: { ...attack.request, weapon: 'unarmed', skill: 'brawl' } })).toBeUndefined()
    const pending = advanceLeagueBattle(saved, attack)!
    expect(advanceLeagueBattle(pending, { kind: 'weapon-cancel' })).toEqual(saved)
    const rolled = restore(advanceLeagueBattle(pending, { kind: 'weapon-roll', choice: 'roll' })!)
    const hit = restore(advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!)
    const applied = restore(advanceLeagueBattle(hit, { kind: 'weapon-apply' })!)
    expect(applied.lastAttack?.hpLost).toBe(6)
    expect(advanceLeagueBattle(applied, attack)).toBeUndefined()
    const next = restore(advanceLeagueBattle(applied, { kind: 'end-turn' })!)
    expect(next.pending).toBeUndefined()
    expect(leagueBattleHeroes(next)[0]).toMatchObject({ hp: 4, mana: 2, armor: 0 })
    expect(advanceLeagueBattle(next, attack)).toBeDefined()
    const reverted = restore(advanceLeagueBattle(next, { kind: 'drop-focus', spell: 'polymorph', hero: 1 })!)
    expect(reverted.encounter.druidForms).toBeUndefined()
    expect(reverted.encounter.tokens[0].movementMode).toBeUndefined()
    expect(leagueBattleHeroes(reverted)[0].armor).toBe(1)
    expect(advanceLeagueBattle(reverted, attack)).toBeUndefined()
  })
  it('returns to the original marker after the round without undoing paid upcasting', () => {
    const state = prepare()
    const wolf = { ...bee, beast: 'wolf', focus: undefined }
    expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request: wolf })).toBeUndefined()
    const result = restore(transform(state, { ...wolf, effectSteps: 1 }))
    expect(result.lastCast?.mana).toBe(1)
    expect(result.encounter.druidForms?.[0].profileId).toBe('wolf')
    const expired = restore(advanceLeagueBattle(result, { kind: 'end-turn' })!)
    expect(expired.encounter.druidForms).toBeUndefined()
    expect(expired.formRounds).toBeUndefined()
    expect(leagueBattleHeroes(expired)[0].mana).toBe(1)
    expect(expired.encounter.tokens[0]).toEqual(state.encounter.tokens[0])
  })
  it('retains the chosen dog variant and natural attack when restored in another language', () => {
    for (const variant of [0, 1]) {
      const result = restore(transform(prepare(), { ...bee, beast: 'dog', variant }))
      expect(result.encounter.druidForms?.[0].variant).toBe(variant)
      for (const english of [false, true]) {
        const [attack] = formAttacks(result.encounter, result.heroes[0], undefined, english)
        expect(attack).toMatchObject({ damage: variant ? 'd4' : '1', naturalSource: 'pierce', piercing: 0 })
      }
    }
    expect(advanceLeagueBattle(prepare(), { kind: 'cast', hero: 1, request: { ...bee, variant: 1 } })).toBeUndefined()
  })
  function aim(state: Battle, weapon: string, target = 4) {
    return advanceLeagueBattle(state, { kind: 'weapon', hero: 1, request: {
      weapon, target, skill: 'survival', source: 'slash' } })
  }
  function finishStrike(aimed: Battle, check?: number) {
    const rolled = restore(advanceLeagueBattle(restore(aimed), { kind: 'weapon-roll', choice: 'roll' })!)
    if (check && rolled.pending?.kind === 'weapon') rolled.pending.attack.check = { capped: false, groups: [{ sides: 20, dice: [[check]] }] }
    const hit = rolled.pending?.kind === 'weapon' && rolled.pending.attack.outcome ? rolled
      : restore(advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!)
    return restore(advanceLeagueBattle(hit, { kind: 'weapon-apply' })!)
  }
  function beastTurn(beast: string, distance: number, hd = 1) {
    const state = solitary(4)
    state.encounter.rows = state.encounter.columns = 14
    Object.assign(state.encounter.tokens[0], { x: 4, y: 4 })
    Object.assign(state.encounter.tokens[1], { x: 4 + distance, y: 4 })
    return restore(transform(state, { ...bee, beast, effectSteps: Math.max(0, hd - 5) }))
  }
  function finishArea(state: Battle, check: number, aim?: { x: number; y: number }) {
    const aimed = restore(advanceLeagueBattle(state, { kind: 'beast-area', hero: 1, aim })!)
    expect(advanceLeagueBattle(aimed, { kind: 'cast-cancel' })).toEqual(state)
    const rolled = restore(advanceLeagueBattle(aimed, { kind: 'cast-roll', choice: 'roll' })!)
    if (rolled.pending?.kind !== 'cast') throw Error('missing area check')
    rolled.pending.cast.check = { capped: false, groups: [{ sides: 20, dice: [[check]] }] }
    const accepted = restore(advanceLeagueBattle(rolled, { kind: 'cast-accept' })!)
    const invalid = structuredClone(accepted)
    if (invalid.pending?.kind === 'cast') invalid.pending.cast.request.spell = 'beast-missing'
    expect(restore(invalid)).toBeUndefined()
    const hit = restore(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
    expect(hit.secondWeapons).toBeUndefined()
    expect(hit.lastCast).toMatchObject({ mana: 0, hp: 0, damage: [{ target: 4 }] })
    expect(hit.encounter.acted?.heroIds).toEqual([1])
    expect(advanceLeagueBattle(hit, { kind: 'beast-area', hero: 1, aim })).toBeUndefined()
    return hit
  }
  it.each([2, 14])('uses a two-square beetle cone, applies half damage before armor and preserves recharge on %i', check => {
    const state = beastTurn('beetle-bombardier', 2)
    const aim = { x: 6, y: 4 }
    expect(advanceLeagueBattle(state, { kind: 'beast-area', hero: 1, aim: { x: 4, y: 1 } })).toBeUndefined()
    const hit = finishArea(state, check, aim)
    const damage = hit.lastCast?.damageSummary?.[0]
    expect(damage).toMatchObject({ rolled: 11, armor: 1, dealt: check < 8 ? 4 : 10 })
    expect(hit.effects[1]).toContainEqual(expect.objectContaining({ name: 'recharge:beast-beetle-bombardier-creature-0', die: 6 }))
    const next = defend(advanceLeagueBattle(hit, { kind: 'end-turn' })!)
    expect(advanceLeagueBattle(next, { kind: 'beast-area', hero: 1, aim })).toBeUndefined()
    expect(next.effects[1]?.some(e => e.name.startsWith('recharge:') && (e.die === 4 || e.die === 6))).toBe(true)
  })
  it.each([12, 13])('shocks adjacent beings and paralyzes on a margin of five (%i)', check => {
    const state = beastTurn('electric-eel', 1)
    expect(advanceLeagueBattle(state, { kind: 'beast-area', hero: 1, aim: { x: 5, y: 4 } })).toBeUndefined()
    const hit = finishArea(state, check)
    expect(hit.encounter.enemies[0].conditions.includes('paralyzed')).toBe(check === 13)
    if (check === 13) expect(hit.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ condition: 'paralyzed', die: 4 }))
    expect(hit.effects[1]?.some(e => e.name.startsWith('recharge:'))).toBeFalsy()
  })
  it('uses the entire large wolf footprint for its frost aura', () => {
    const state = beastTurn('wolf-winter', 1, 6)
    const hit = finishArea(state, 14)
    expect(hit.effects[1]).toContainEqual(expect.objectContaining({ name: 'recharge:beast-wolf-winter-creature-0', die: 4 }))
    expect(hit.lastCast?.damageSummary?.[0].rolled).toBeGreaterThanOrEqual(6)
  })
  it('leaves a 4 HP web on a distant target after dismissal and allows the bound enemy to attack it', () => {
    const state = beastTurn('spider-giant', 5, 6)
    const web = formAttacks(state.encounter, state.heroes[0]).find(s => s.move === 'web')!
    const hit = finishStrike(aim(state, web.id)!, 14)
    expect(hit.encounter.tokens.at(-1)?.spiderWeb).toEqual({ enemy: 4, hp: 4 })
    expect(hit.encounter.enemies[0].conditions).toContain('restrained')
    expect(hit.lastAttack?.hpLost).toBe(0)
    expect(hit.effects[1]).toContainEqual(expect.objectContaining({ name: 'recharge:' + web.id, die: 4 }))
    const free = restore(advanceLeagueBattle(hit, { kind: 'drop-focus', hero: 1, spell: 'polymorph' })!)
    expect(free.encounter.enemies[0].conditions).toContain('restrained')
    const broken = structuredClone(free)
    broken.encounter.tokens.pop()
    expect(restore(broken)).toBeUndefined()
    free.encounter.enemies[0].profileId = 'skeleton'
    const next = restore(advanceLeagueBattle(free, { kind: 'end-turn' })!)
    expect(next.webHits?.[0].enemy).toBe(4)
    expect(next.encounter.enemies[0].conditions.includes('restrained')).toBe(!!next.webHits?.[0].hp)
  })
  it('pulls a sentry in reach without dealing damage, retains the second attack and releases on dismissal', () => {
    const state = prepare(2)
    state.encounter.tokens[1].x = 6
    const shifted = transform(state, { ...bee, beast: 'frog-toad-giant' })
    const [combo, bite, tongue] = formAttacks(shifted.encounter, shifted.heroes[0])
    expect(combo.steps).toEqual([tongue.id, bite.id])
    expect(aim(shifted, bite.id)).toBeUndefined()
    const first = finishStrike(aim(shifted, combo.id)!, 14)
    expect(first.lastAttack).toMatchObject({ hpLost: 0, beast: { status: 'restrained', pulled: 20 } })
    expect(first.encounter.tokens[1].x).toBe(2)
    expect(first.encounter.enemies[0].conditions).toContain('restrained')
    const second = finishStrike(aim(first, bite.id)!, 14)
    expect(second.beastCombos).toBeUndefined()
    const free = restore(advanceLeagueBattle(second, { kind: 'drop-focus', hero: 1, spell: 'polymorph' })!)
    expect(free.encounter.enemies[0].conditions).not.toContain('restrained')
    expect(free.encounter.tokens[1].x).toBe(2)
    const single = finishStrike(aim(shifted, tongue.id)!, 1)
    expect(single.lastAttack?.beast).toBeUndefined()
    expect(single.encounter.tokens[1].x).toBe(6)
    expect(single.secondWeapons).toBeUndefined()
  })
  it('does not pull large enemies and stops forced movement before occupied squares', () => {
    const state = prepare(2)
    state.encounter.tokens[1].x = 6
    state.encounter.tokens[2].y = 1
    const shifted = transform(state, { ...bee, beast: 'frog-toad-giant' })
    const [combo] = formAttacks(shifted.encounter, shifted.heroes[0])
    const first = finishStrike(aim(shifted, combo.id)!, 14)
    expect(first.encounter.tokens[1].x).toBe(4)
    expect(first.lastAttack?.beast?.pulled).toBe(10)
    shifted.encounter.tokens[1].size = 'large'
    expect(aim(shifted, combo.id)).toBeUndefined()
  })
  it('offers the giant centipede bite and resolves its conditions without inventing a damage roll', () => {
    const shifted = transform(prepare(2), { ...bee, beast: 'centipede-giant' })
    const [bite] = formAttacks(shifted.encounter, shifted.heroes[0])
    expect(bite.move).toBe('paralysis')
    const first = finishStrike(aim(shifted, bite.id)!, 14)
    expect(first.lastAttack?.hpLost).toBe(0)
    expect(first.lastAttack?.dice?.damage).toBeUndefined()
    expect(first.encounter.enemies[0].conditions).toEqual(expect.arrayContaining(['sickened', 'paralyzed']))
    const next = restore(advanceLeagueBattle(first, { kind: 'end-turn' })!)
    const enemy = next.encounter.enemies[0]
    expect(enemy.conditions.includes('sickened')).toBe(enemy.conditions.includes('paralyzed'))
    expect(enemy.effects?.[0]?.lastRoll ?? 1).toBeGreaterThan(0)
  })
  it('requires restraint to Drain and heals only HP actually lost', () => {
    const state = prepare(1)
    state.heroes[0].choices.tracking = { ...state.heroes[0].choices.tracking, hp: 1 }
    state.encounter.enemies[0].armor = 0
    state.encounter.enemies[0].hp = 1
    const shifted = transform(state, { ...bee, beast: 'leech-giant' })
    const [drain] = formAttacks(shifted.encounter, shifted.heroes[0])
    expect(drain.move).toBe('leech')
    expect(aim(shifted, drain.id)).toBeUndefined()
    shifted.encounter.enemies[0].conditions.push('restrained')
    const hit = finishStrike(aim(shifted, drain.id)!, 14)
    expect(hit.lastAttack?.beast?.healed).toBe(1)
    expect(leagueBattleHeroes(hit)[0].hp).toBe(2)
  })
  it('can choose a single attack or both Claws, cancel, reload, and resume only the remaining strike', () => {
    const start = transform(prepare(), { ...bee, beast: 'badger' })
    const [combo, claw, bite] = formAttacks(start.encounter, start.heroes[0])
    expect(combo.steps).toEqual([claw.id, claw.id])
    const plain = finishStrike(aim(start, claw.id)!)
    expect(plain.beastCombos).toBeUndefined()
    expect(aim(plain, claw.id)).toBeUndefined()
    const first = finishStrike(aim(start, combo.id)!)
    expect(first.lastAttack?.hpLost).toBe(2)
    expect(first.beastCombos?.[1]).toEqual({ source: combo.id, index: 1, victim: 4 })
    expect(restore({ ...first, beastCombos: { 1: { source: combo.id, index: 2 } } })).toBeUndefined()
    expect(aim(first, combo.id)).toBeUndefined()
    expect(aim(first, bite.id)).toBeUndefined()
    const second = restore(aim(first, claw.id)!)
    expect(advanceLeagueBattle(second, { kind: 'weapon-cancel' })).toEqual(first)
    const done = finishStrike(second)
    expect(done.lastAttack).toMatchObject({ hpLost: 0, strike: { hit: true } })
    expect(done.beastCombos).toBeUndefined()
    expect(aim(done, claw.id)).toBeUndefined()
    const back = restore(advanceLeagueBattle(first, { kind: 'drop-focus', hero: 1, spell: 'polymorph' })!)
    expect(back.beastCombos).toBeUndefined()
    expect(back.secondWeapons).toBeUndefined()
  })
  it.each(['owl-bear', 'bear'])('resolves %s combo effects only against a common victim', beast => {
    const state = prepare(4)
    state.encounter.enemies[0].hp = state.encounter.enemies[0].maxHp = 100
    state.encounter.tokens[2].x = 1
    const shifted = transform(state, { ...bee, beast })
    const [combo] = formAttacks(shifted.encounter, shifted.heroes[0])
    const [, claw, last] = combo.steps!
    const first = finishStrike(aim(shifted, combo.id)!)
    const other = aim(first, claw, 5)!
    expect(other.pending?.kind === 'weapon' && other.pending.attack.comboBonus).toBeUndefined()
    const follow = aim(first, claw)!
    expect(follow.pending?.kind === 'weapon' && follow.pending.attack.comboBonus).toBe(beast === 'owl-bear' ? 'rend' : undefined)
    const missed = finishStrike(follow, 1)
    expect(missed.lastAttack?.strike?.hit).toBe(false)
    expect(missed.beastCombos?.[1].victim).toBeUndefined()
    const second = finishStrike(follow, 15)
    if (beast === 'owl-bear') expect(second.lastAttack?.dice?.damage?.groups.flatMap(g => g.dice)).toHaveLength(3)
    const lastAim = restore(aim(second, last)!)
    expect(lastAim.pending?.kind === 'weapon' && lastAim.pending.attack.comboBonus).toBe(beast === 'bear' ? 'bite' : undefined)
    const done = finishStrike(lastAim)
    expect(done.beastCombos).toBeUndefined()
    if (beast === 'bear') {
      expect(done.lastAttack?.strike?.hit).toBe(true)
      expect(done.lastAttack?.dice).toBeUndefined()
    }
  })
  it('charges other casters for Focus without granting the bonus action', () => {
    const wizard = restore(transform(prepare(1, false)))
    expect(wizard.lastCast).toMatchObject({ mana: 1, focusMana: 1 })
    expect(wizard.secondWeapons).toBeUndefined()
    const next = restore(advanceLeagueBattle(wizard, { kind: 'end-turn' })!)
    expect(next.pending?.kind).toBe('ward-focus')
    const maintained = restore(advanceLeagueBattle(next, { kind: 'ward-upkeep', caster: 1, maintain: true })!)
    expect(leagueBattleHeroes(maintained)[0].mana).toBe(2)
    expect(maintained.encounter.druidForms?.[0].profileId).toBe('bee-giant')
    const released = advanceLeagueBattle(next, { kind: 'ward-upkeep', caster: 1, maintain: false })!
    expect(released.encounter.druidForms).toBeUndefined()
    expect(leagueBattleHeroes(released)[0].mana).toBe(3)
  })
  it('requires space for a larger form and grants Savagery at fourth level', () => {
    const state = prepare(4)
    const request = { ...bee, beast: 'owl-bear' }
    state.encounter.tokens[1].x = 0
    expect(advanceLeagueBattle(state, { kind: 'cast', hero: 1, request })).toBeUndefined()
    state.encounter.tokens[1].x = 6
    state.encounter.tokens[2].x = 7
    const bear = restore(transform(state, request))
    expect(bear.encounter.druidForms?.[0].profileId).toBe('owl-bear')
    expect(formAttacks(bear.encounter, bear.heroes[0]).map(attack => attack.damage)).toEqual(['d8 + 1', 'd8 + 1', 'd8 + 1'])
  })
})
