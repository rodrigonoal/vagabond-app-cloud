import { vi } from 'vitest'
import { advanceLeagueBattle, beginLeagueBattle, type LeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { readPartySave } from '../apps/web/src/ruinous-league/party-save'
import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialGmTable } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import { leagueReferenceParty } from './fixtures/league-reference-party'
import { leagueWeaponCheckCritical, acceptLeagueWeaponCheck, applyLeagueWeaponAttack, beginLeagueWeaponAttack, leagueThrowBand, leagueWeaponPreview, rerollLeagueWeaponDamage,
  rollLeagueWeaponCheck } from '../apps/web/src/ruinous-league/hero-attack'
import type { LeagueWeaponAttack } from '../apps/web/src/ruinous-league/hero-attack'
import { leagueEnemyActions } from '../apps/web/src/ruinous-league/enemy-procedures'
import { advancedPlayClass } from './fixtures/class-play'

function fixture(profileId = 'archer', weapon = 'longsword', arrows = false) {
  const encounter = initialGmTable().sessions[0].encounters[0]
  const foe: GmEnemy = { id: 8, name: profileId, profileId, hp: 12, maxHp: 12, armor: 2, morale: 6, attacks: '', conditions: [] }
  const actor: GmToken = { id: 1, heroId: 1, x: 1, y: 1, name: 'Iara', kind: 'hero', color: 'ink', symbol: 'initials' }
  const marker: GmToken = { id: 2, enemyId: foe.id, x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull', name: foe.name }
  const choices = { ...advancedPlayClass('vanguard', 1),
    purchases: [{ id: weapon, quantity: 1 }, ...arrows ? [{ id: 'arrow', quantity: 2 }] : []],
    weapons: [{ item: weapon, copy: 1, grip: weapon === 'longbow' ? '2h' as const : '1h' as const, hand: 'left' as const }] }
  Object.assign(encounter, { columns: 12, rows: 4, enemies: [foe], heroIds: [1], tokens: [actor, marker] })
  return { encounter, foe, actor, marker, hero: { id: 1, choices } }
}

const sword = { weapon: 'longsword-1', skill: 'melee', target: 8, source: 'slash' } as const
const bow = { weapon: 'longbow-1', skill: 'ranged', target: 8, source: 'pierce' } as const

describe('ataques de herói da Liga Ruinosa', () => {
  it('Shrink · the weapon preview and actual attack both lose one damage die step', () => {
    const { encounter, marker, actor } = fixture('archer')
    marker.x = 6
    const hero = { id: 1, choices: leagueReferenceParty()[2] }
    const shoot = () => beginLeagueWeaponAttack(encounter, hero, { ...bow, weapon: 'shortbow-1' }, 10492)!
    expect(leagueWeaponPreview(shoot())?.damage).toBe('d6')
    actor.shrunk = { dx: 0, dy: 0, size: 'medium' }
    actor.size = 'small'
    expect(leagueWeaponPreview(shoot())?.damage).toBe('d4')
    const hit = acceptLeagueWeaponCheck(rollLeagueWeaponCheck(shoot(), 'roll')!)
    expect(hit?.damage?.groups[0].sides).toBe(4)
  })

  it('quotes and rolls the same Difficult Terrain exposure on either side without stacking Vulnerable', () => {
    const { encounter, hero, actor, marker, foe } = fixture()
    const cells = [{ x: actor.x, y: actor.y }]
    encounter.spellZones = [{ id: 1, caster: 1, kind: 'water', duration: 'round', cells }]
    const attack = () => beginLeagueWeaponAttack(encounter, hero, sword, 10492)!
    expect(leagueWeaponPreview(attack())).toMatchObject({ edge: -1, actorTerrain: true, targetTerrain: false })
    expect(rollLeagueWeaponCheck(attack(), 'roll')?.check?.groups[0].edge?.kind).toBe('hinder')
    cells.push({ x: marker.x, y: marker.y })
    expect(leagueWeaponPreview(attack())?.edge).toBe(0)
    foe.conditions.push('vulnerable')
    expect(leagueWeaponPreview(attack())?.edge).toBe(0)
    foe.conditions = []
    cells.shift()
    expect(leagueWeaponPreview(attack())).toMatchObject({ edge: 1, actorTerrain: false, targetTerrain: true })
    expect(rollLeagueWeaponCheck(attack(), 'roll')?.check?.groups[0].edge?.kind).toBe('favor')
    cells.length = 0
    expect(leagueWeaponPreview(attack())?.edge).toBe(0)
  })

  it('applies Displacement after Favor and keeps each independent die on a reroll', () => {
    const { encounter, hero } = fixture('warp-beast')
    const attack = beginLeagueWeaponAttack(encounter, hero, sword, 21)!
    const rolled = rollLeagueWeaponCheck(attack, 'favor')!
    expect(rolled.displacement).toBe(1)
    const changed = rollLeagueWeaponCheck(rolled, 'reroll-d4')!
    expect(changed.check).toEqual(rolled.check)
    expect(rollLeagueWeaponCheck(changed, 'reroll-d20')?.displacement).toBe(changed.displacement)
    const difficulty = leagueWeaponPreview(attack)!.difficulty
    const exact = { ...rolled, check: { capped: false, groups: [{ sides: 20 as const, dice: [[difficulty]] }] } }
    expect(leagueWeaponPreview(exact)?.passed).toBe(false)
    expect(acceptLeagueWeaponCheck(exact)?.damage).toBeUndefined()
    const normal = fixture()
    expect(rollLeagueWeaponCheck(beginLeagueWeaponAttack(normal.encounter, normal.hero, sword, 21)!, 'reroll-d4')).toBeUndefined()
  })

  it('Forge · a thrown dagger lands as a temporary object and never enters expedition loot', () => {
    const { encounter, marker, hero } = fixture('archer', 'dagger')
    marker.x = 5
    hero.choices.tracking = { equipmentState: [{ item: 'dagger', copy: 1, forged: { caster: 1 } }] }
    const request = { ...sword, weapon: 'dagger-1', thrown: true, source: 'pierce' } as const
    const rolled = rollLeagueWeaponCheck(beginLeagueWeaponAttack(encounter, hero, request, 13000)!, 'roll')!
    const result = applyLeagueWeaponAttack(acceptLeagueWeaponCheck(rolled)!)!
    expect(result.receipt?.thrown).toBeUndefined()
    expect(result.encounter.tokens.find(t => t.forged)).toMatchObject({ x: 5, y: 1, forged: { item: 'dagger', caster: 1 } })
    expect(result.hero.choices.tracking?.equipmentState ?? []).toHaveLength(0)
  })

  it('previews the throw band and the rolled result with the same modifiers as resolution', () => {
    const { encounter, actor, marker, hero } = fixture('archer', 'dagger')
    marker.x = 7
    expect(leagueThrowBand(encounter, actor, marker, { notes: [] })).toBe('near')
    marker.x = 8
    expect(leagueThrowBand(encounter, actor, marker, { notes: [] })).toBe('hindered')
    expect(leagueThrowBand(encounter, actor, marker, { notes: [{ id: 'knife-juggler' }] })).toBe('far')
    const request = { ...sword, weapon: 'dagger-1', thrown: true, source: 'pierce' } as const
    const attack = beginLeagueWeaponAttack(encounter, hero, request, 13000)!
    expect(leagueWeaponPreview(attack)?.passed).toBeUndefined()
    const rolled = rollLeagueWeaponCheck(attack, 'roll')!
    expect(leagueWeaponPreview(rolled)?.passed).toEqual(!!acceptLeagueWeaponCheck(rolled)?.damage)
  })

  it('previews the same threshold for a marked Keen bow as the actual roll, before revealing immunity', () => {
    const { encounter, marker } = fixture('skeleton')
    marker.x = 6
    const hero = { id: 1, choices: leagueReferenceParty()[2] }
    const request = { ...bow, weapon: 'shortbow-1' }
    const attack = beginLeagueWeaponAttack(encounter, hero, request, 21)!
    const marked = { ...attack, marked: true as const }
    expect(leagueWeaponPreview(attack)).toMatchObject({ damage: 'd6', critical: 19, favorCounts: false, immune: false })
    expect(leagueWeaponPreview(marked)).toMatchObject({ damage: 'd6', critical: 19, favorCounts: true, immune: false })
    const check = { capped: false, groups: [{ sides: 20 as const, dice: [[18]], edge: { kind: 'favor' as const, faces: [1] } }] }
    expect(leagueWeaponCheckCritical({ ...marked, check })).toBe(true)
    expect(leagueWeaponCheckCritical({ ...attack, check })).toBe(false)
  })

  it('reveals piercing immunity on a hit before spending a critical and preserves its source', () => {
    const { encounter, marker, hero } = fixture('skeleton', 'longbow', true)
    marker.x = 5
    const attack = beginLeagueWeaponAttack(encounter, hero, bow, 15500)!
    expect(leagueWeaponPreview(attack)?.immune).toBe(false)
    const miss = rollLeagueWeaponCheck({ ...attack, random: 1 }, 'roll')!
    expect(leagueWeaponPreview(miss)).toMatchObject({ passed: false, immune: false })
    const hit = rollLeagueWeaponCheck(attack, 'roll')!
    expect(leagueWeaponPreview(hit)).toMatchObject({ passed: true, immune: true, stat: 0 })
    for (const benefit of ['damage', 'luck'] as const) {
      const confirmed = acceptLeagueWeaponCheck(hit, benefit)!
      expect(confirmed.damage).toBeUndefined()
      expect(applyLeagueWeaponAttack(confirmed)?.receipt).toMatchObject({ hpLost: 0, strike: { immune: true, source: 'pierce' } })
    }
  })

  it('draws a carried dagger to throw and applies Sneak Attack only while Favor remains available', () => {
    const { encounter, foe, marker } = fixture()
    const hero = { id: 1, choices: { ...advancedPlayClass('rogue', 1), purchases: [{ id: 'dagger', quantity: 2 }], weapons: [] } }
    const request = { weapon: 'dagger-1', skill: 'finesse', target: foe.id, source: 'pierce', thrown: true } as const
    foe.conditions.push('vulnerable')
    marker.x = 6
    const shoot = (used?: true) => {
      const attack = beginLeagueWeaponAttack(encounter, hero, request, 13000, undefined, used)!
      expect(leagueWeaponPreview(attack)?.possibleSneak).toBe(used ? undefined : 1)
      const check = rollLeagueWeaponCheck(attack, 'roll')!
      expect(leagueWeaponPreview(check)?.possibleSneak).toBeUndefined()
      const ready = acceptLeagueWeaponCheck(check)!
      return applyLeagueWeaponAttack(ready)!
    }
    const favored = shoot()
    expect(favored.receipt?.sneak).toBe(1)
    expect(favored.receipt?.hpLost).toBe(Math.max(0, contextualDamageTotal(favored.damage!)! - 1))
    expect(deriveCharacter(favored.hero.choices).gear.lines.find(({ key }) => key === 'dagger')?.carried).toBe(1)
    expect(shoot(true).receipt?.sneak).toBeUndefined()
    marker.x = 9
    const far = shoot()
    expect(far.check?.groups[0].edge).toBeUndefined()
    expect(far.receipt?.sneak).toBeUndefined()
  })

  it('labels the flanking unarmed hit as fixed when there were no damage dice', () => {
    const { encounter, hero } = fixture()
    const request = { ...sword, weapon: 'unarmed', skill: 'brawl', source: 'blunt' } as const
    const attack = beginLeagueWeaponAttack(encounter, { ...hero, choices: { ...hero.choices, weapons: [] } }, request,
      13000, undefined, undefined, { flanked: true })!
    const accepted = acceptLeagueWeaponCheck(rollLeagueWeaponCheck(attack, 'roll')!)!
    expect(applyLeagueWeaponAttack(accepted)?.receipt?.damageSummary).toMatchObject({ fixed: true, rolled: 3 })
  })

  it('can break only the equipped metal copy that landed a melee hit on a corrosive creature', () => {
    const { encounter, hero } = fixture('grey-ooze')
    hero.choices.purchases = [{ id: 'longsword', quantity: 2 }]
    hero.choices.weapons[0].copy = 2
    const request = { ...sword, weapon: 'longsword-2' }
    const attack = beginLeagueWeaponAttack(encounter, hero, request, 15362)!
    const ready = acceptLeagueWeaponCheck(rollLeagueWeaponCheck(attack, 'roll')!, 'luck')!
    const applied = applyLeagueWeaponAttack(ready)!
    expect(applied.receipt?.corrosion).toEqual([{ item: 'longsword', face: 1, broken: true }])
    const carrier = encounter.tokens.find(t => t.heroId === hero.id)!
    expect(applied.encounter.tokens.filter(t => t.pieces)).toMatchObject([{ x: carrier.x, y: carrier.y, pieces: { item: 'longsword' } }])
    expect(applied.hero.choices.weapons).toEqual([])
    expect(deriveCharacter(applied.hero.choices).gear.lines.find(({ key }) => key === 'longsword')?.carried).toBe(1)
    expect(applyLeagueWeaponAttack(applied)).toBeUndefined()
    const missed = rollLeagueWeaponCheck(beginLeagueWeaponAttack(encounter, hero, request, 21)!, 'roll')!
    expect(applyLeagueWeaponAttack(acceptLeagueWeaponCheck(missed)!)?.receipt?.corrosion).toBeUndefined()
  })

  it('divides a surviving Ochre Jelly after Slash and gives each piece the smaller Pseudopod', () => {
    const { encounter, foe, hero } = fixture('ochre-jelly')
    Object.assign(foe, { hp: 21, maxHp: 21, armor: 0 })
    const attack = (board = encounter, seed = 15500) =>
      applyLeagueWeaponAttack(acceptLeagueWeaponCheck(rollLeagueWeaponCheck(
        beginLeagueWeaponAttack(board, hero, sword, seed)!, 'roll')!, seed === 15500 ? 'luck' : undefined)!)!
    const hit = attack()
    const hp = Math.ceil((21 - hit.receipt!.hpLost) / 2)
    expect(hit.receipt).toMatchObject({ split: 8, defeated: false })
    expect(hit.encounter.enemies).toEqual([
      expect.objectContaining({ id: 8, hp, maxHp: hp, split: true }),
      expect.objectContaining({ id: expect.any(Number), hp, maxHp: hp, split: true }),
    ])
    expect(new Set(hit.encounter.enemies.map(({ id }) => id)).size).toBe(2)
    const markers = hit.encounter.tokens.filter(({ enemyId }) => enemyId !== undefined)
    expect(markers.map(({ size }) => size)).toEqual(['small', 'small'])
    expect(markers[0]).not.toMatchObject({ x: markers[1].x, y: markers[1].y })
    expect(leagueEnemyActions(hit.encounter.enemies[1]).find(({ names }) => names[1] === 'Pseudopod')?.procedure).toBe('3 (d6)')
    expect(attack({ ...hit.encounter, acted: undefined }).encounter.enemies).toHaveLength(2)
    expect(attack(encounter, 21).encounter.enemies).toHaveLength(1)
    foe.hp = 1
    const defeated = attack().receipt
    expect(defeated?.defeated).toBe(true)
    expect(defeated?.split).toBeUndefined()
  })

  it('uses the equipped weapon and chosen skill and refuses a blocked target or a spent Action', () => {
    const { encounter, hero, marker } = fixture()
    expect(beginLeagueWeaponAttack(encounter, hero, { ...sword, skill: 'ranged' }, 1)).toBeUndefined()
    expect(beginLeagueWeaponAttack(encounter, hero, { ...sword, weapon: 'dagger-1' }, 1)).toBeUndefined()
    expect(beginLeagueWeaponAttack({ ...encounter, acted: { heroIds: [1], enemyIds: [] } }, hero, sword, 1)).toBeUndefined()
    expect(beginLeagueWeaponAttack(encounter, hero, sword, 1)).toBeDefined()
    marker.x = 3
    expect(beginLeagueWeaponAttack(encounter, hero, sword, 1)).toBeUndefined()
    const ranged = fixture('archer', 'longbow', true)
    ranged.marker.x = 3
    const wall: GmToken = { id: 3, name: 'Wall', x: 2, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' }
    ranged.encounter.tokens.push(wall)
    expect(beginLeagueWeaponAttack(ranged.encounter, ranged.hero, bow, 1)).toBeUndefined()
  })

  it('keeps the critical and chosen damage roll across serialization before applying Armor once', () => {
    const { encounter, foe, hero } = fixture()
    const attack = beginLeagueWeaponAttack(encounter, hero, sword, 15500)!
    const check = rollLeagueWeaponCheck(attack, 'roll')!
    expect(check.check?.groups[0].dice).toEqual([[20]])
    expect(acceptLeagueWeaponCheck(check)).toBeUndefined()
    const damage = acceptLeagueWeaponCheck(check, 'damage')!
    const recover: LeagueWeaponAttack = JSON.parse(JSON.stringify(damage))
    expect(recover.hero.choices.tracking?.luck).toBe(4)
    expect(recover.damage?.groups).toEqual(damage.damage?.groups)
    const hit = applyLeagueWeaponAttack(recover)!
    expect(hit.receipt?.hpLost).toBe(Math.max(0, contextualDamageTotal(damage.damage!)! - foe.armor!))
    expect(hit.receipt?.damageSummary).toEqual({
      rolled: contextualDamageTotal(damage.damage!), armor: foe.armor, dealt: hit.receipt?.hpLost,
    })
    expect(hit.encounter.enemies[0].hp).toBe(foe.hp - hit.receipt!.hpLost)
    expect(hit.encounter.acted?.heroIds).toEqual([1])
    expect(applyLeagueWeaponAttack(hit)).toBeUndefined()
    expect(encounter.enemies[0].hp).toBe(12)
  })

  it('keeps shortbow shots ranged with Finesse and consumes the final arrow', () => {
    const { encounter, hero } = fixture('archer', 'longbow', true)
    hero.choices.weapons[0].item = 'shortbow'
    hero.choices.purchases = [{ id: 'shortbow', quantity: 1 }, { id: 'arrow', quantity: 1 }]
    const request = { ...bow, weapon: 'shortbow-1', skill: 'finesse' as const }
    const attack = beginLeagueWeaponAttack(encounter, hero, request, 1)!
    const check = rollLeagueWeaponCheck(attack, 'roll')!
    expect(check.check?.groups[0].edge?.kind).toBe('hinder')
    const result = applyLeagueWeaponAttack(acceptLeagueWeaponCheck(check)!)!
    expect(result).toBeDefined()
    expect(beginLeagueWeaponAttack(encounter, result.hero, request, 1)).toBeUndefined()
  })

  it('applies Close Hinder to ranged attacks and consumes loose ammunition on a miss', () => {
    const { encounter, hero } = fixture('archer', 'longbow', true)
    const attack = beginLeagueWeaponAttack(encounter, hero, bow, 1)!
    const check = rollLeagueWeaponCheck(attack, 'roll')!
    expect(check.check?.groups[0].edge?.kind).toBe('hinder')
    const favored = rollLeagueWeaponCheck(attack, 'favor')!
    expect(favored.check?.groups[0].edge).toBeUndefined()
    expect(favored.hero.choices.tracking?.luck).toBe(3)
    const missed = applyLeagueWeaponAttack(acceptLeagueWeaponCheck(check)!)!
    expect(missed.receipt?.hpLost).toBe(0)
    expect(deriveCharacter(missed.hero.choices).gear.lines.find(({ key }) => key === 'arrow')?.carried).toBe(1)
  })

  it('favors the attacker against a Vulnerable foe and can reroll only the selected damage die', () => {
    const { encounter, foe, hero } = fixture()
    foe.conditions.push('vulnerable')
    const check = rollLeagueWeaponCheck(beginLeagueWeaponAttack(encounter, hero, sword, 13000)!, 'roll')!
    expect(check.check?.groups[0].edge?.kind).toBe('favor')
    const hit = acceptLeagueWeaponCheck(check)!
    const rerolled = rerollLeagueWeaponDamage(hit, 0, 0, 0)!
    expect(rerolled.check).toBe(check.check)
    expect(rerolled.damage?.groups[0].dice).not.toEqual(hit.damage?.groups[0].dice)
    expect(rerolled.hero.choices.tracking?.luck).toBe(3)
    expect(rerollLeagueWeaponDamage(hit, 0, 0, 99)).toBeUndefined()
  })

  it('adds a Weakness die and ignores Armor and Immunity only for a matching damage source', () => {
    const { encounter, hero } = fixture('golem-bone')
    const attack = (source: 'blunt' | 'slash') => acceptLeagueWeaponCheck(rollLeagueWeaponCheck(
      beginLeagueWeaponAttack(encounter, hero, { ...sword, source }, 13000)!, 'roll')!)!
    const slashed = applyLeagueWeaponAttack(attack('slash'))!
    expect(slashed.receipt?.hpLost).toBe(0)
    const weak = attack('blunt')
    expect(weak.damage?.groups[0].dice).toHaveLength(2)
    expect(applyLeagueWeaponAttack(weak)?.receipt?.hpLost).toBe(contextualDamageTotal(weak.damage!)!)
  })

  it('uses automatic hits and ice Armor without damaging a foe with the same ID', () => {
    const { encounter, hero, marker } = fixture()
    marker.x = 3
    const ice = { id: 8, name: 'Gelo', x: 2, y: 1, kind: 'object', color: 'blue', symbol: 'snowflake', terrain: 'wall',
      spellIce: { hp: 4, untilRound: 1 } } as const
    encounter.tokens.push(ice)
    const target = { ...sword, ice: true } as const
    const damage = (board: typeof encounter, seed: number) => {
      const attack = beginLeagueWeaponAttack(board, hero, target, seed)!
      expect(rollLeagueWeaponCheck(attack, 'favor')).toBeUndefined()
      const rolled = rollLeagueWeaponCheck(attack, 'roll')!
      expect(rolled.outcome).toBe('pass')
      expect(rolled.check).toBeUndefined()
      return applyLeagueWeaponAttack(rolled)!
    }
    const scratched = damage(encounter, 4096)
    expect(scratched.receipt).toMatchObject({ hpLost: 2, defeated: false, ice: true })
    expect(scratched.encounter.tokens.at(-1)?.spellIce?.hp).toBe(2)
    const broken = damage({ ...scratched.encounter, acted: undefined }, 4096)
    expect(broken.receipt).toMatchObject({ hpLost: 2, defeated: true, ice: true })
    expect(broken.encounter.tokens.some(({ spellIce }) => spellIce)).toBe(false)
    expect(broken.encounter.enemies[0].hp).toBe(12)
  })
})

describe('Sharpshooter · skip Move and Focus', () => {
  function ready() {
    const { hero, encounter, marker } = fixture('archer', 'longbow', true)
    marker.x = 3
    hero.choices.name = 'Lia'
    Object.assign(hero.choices, {
      array: 6, base: { ...hero.choices.base, awareness: 7, luck: 2 },
      trainings: { ...hero.choices.trainings, 0: 'ranged' }, perks: { initial: { id: 'sharpshooter' } },
    })
    return beginLeagueBattle(encounter, [hero], 15260)!
  }
  const aim = { kind: 'sharpshooter', hero: 1 } as const
  const shot = { kind: 'weapon', hero: 1, request: bow } as const
  const walk = { kind: 'move', hero: 1, mode: 'walk', point: { x: 1, y: 2 } } as const
  function reload(battle: LeagueBattle) {
    const save = { version: 1, heroes: battle.heroes, elapsedShifts: 2, distanceFromTown: 8, battle }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(save) })
    try { return readPartySave().party?.battle } finally { vi.unstubAllGlobals() }
  }
  function crit(battle: LeagueBattle) {
    if (battle.pending?.kind !== 'weapon') throw new Error('Expected weapon')
    return leagueWeaponPreview(battle.pending.attack)?.critical
  }

  it('only uses the paid aim bonus, including while a shot is pending on reload', () => {
    const state = ready()
    const base = crit(advanceLeagueBattle(state, shot)!)!
    const aimed = advanceLeagueBattle(state, aim)!
    expect(aimed.skippedMoves).toEqual([1])
    expect(aimed.encounter.acted?.heroIds).toEqual([])
    expect(advanceLeagueBattle(aimed, walk)).toBeUndefined()
    expect(advanceLeagueBattle(aimed, aim)).toBeUndefined()
    const pending = advanceLeagueBattle(reload(aimed)!, shot)!
    expect(crit(reload(pending)!)).toBe(base - 1)
    if (pending.pending?.kind !== 'weapon') throw new Error()
    const { attack } = pending.pending
    const rolled = rollLeagueWeaponCheck(attack, 'roll')!
    const check = rolled.check!
    check.groups[0].dice[0][0] = base - 1
    expect(leagueWeaponCheckCritical(rolled)).toBe(true)
    expect(leagueWeaponCheckCritical({ ...rolled, steady: undefined })).toBe(false)
    expect(advanceLeagueBattle(pending, aim)).toBeUndefined()
    expect(aimed.heroes[0].choices.tracking?.concentration).toBeUndefined()
    delete pending.pending.attack.steady
    expect(reload(pending)).toBeUndefined()
  })

  it('preserves aim while stationary and ends it on movement or manual release', () => {
    const state = ready()
    const aimed = advanceLeagueBattle(state, aim)!
    const next = { ...aimed, skippedMoves: [], encounter: { ...aimed.encounter, time: { ...aimed.encounter.time, round: 2 } } }
    const moved = advanceLeagueBattle(next, walk)!
    expect(moved.focus).toBeUndefined()
    expect(advanceLeagueBattle(moved, aim)).toBeUndefined()
    const dropped = advanceLeagueBattle(aimed, { kind: 'drop-focus', hero: 1, spell: 'ability-sharpshooter' })!
    expect(dropped.focus).toBeUndefined()
    expect(dropped.skippedMoves).toEqual([1])
    expect(crit(advanceLeagueBattle(next, shot)!)).toBe(crit(advanceLeagueBattle(moved, shot)!)! - 1)
    expect(advanceLeagueBattle({ ...state, missedFirstTurn: [1] }, aim)).toBeUndefined()
    state.heroes[0].choices.perks = {}
    expect(advanceLeagueBattle(state, aim)).toBeUndefined()
  })
})
