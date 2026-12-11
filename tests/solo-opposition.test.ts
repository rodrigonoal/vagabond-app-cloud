import { afterEach, describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmCreatureById, gmCreatures } from '@vagabond/rulebook/gm-creatures'
import { linkedToken, moveGmToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { gmSetHeroBeastForm } from '@vagabond/domain/gm-size'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { actEnemy, canParrySpell, defenseCircumstances, defenseMode, defenseResult, finishDefense, guardChoices, initialOpposition, nextMorale, oppositionTargets,
  planEnemy, compelledCreatureAttacks, resolveCompelledCreatureStrike, stageHeroDuel, rechargeWeb, compelledDragonBreath, dragonBreathAction, resolveMorale, resolveDragonBreath, resolveCarrionCalls, rollDefense, rollSpellParry, spellParryMargin, spellParryTargets, swiftTurnDue, webRecharge, isOpposition } from '../apps/web/src/solo/opposition'
import type { Opposition } from '../apps/web/src/solo/opposition'
import type { HeroLink } from '../apps/web/src/solo/PlayArea'
import type { WeaponOption } from '../apps/web/src/solo/hero-attack'
import { decodeCommand } from '../apps/web/src/solo/library'
import { advance, initialState } from '../apps/web/src/solo/engine'
import { heroMesmerAttackOptions, mesmerDestinations, resolveMesmerMovement } from '../apps/web/src/solo/mesmer'
import { combatWebHp, syncCombatWebs, webAttackOptions } from '../apps/web/src/solo/combat-web'
import { castResources } from '../apps/web/src/solo/spell-cast'
import type { WeaponImbue } from '../apps/web/src/solo/weapon-imbue'
import { advancedPlayClass } from './fixtures/class-play'
import { combatDestinationCost, combatStep, combatTerrain, movementAllowance, movementRules, reachableCombatCells, tokenMovementRules } from '../apps/web/src/solo/combat-movement'
import { applyCreatureGrip, syncCombatGrips } from '../apps/web/src/solo/combat-grip'
import type { CombatMovement } from '../apps/web/src/solo/combat-movement'

const hero: HeroLink = { id: 'hazel', name: 'Hazel', speed: 35, hp: 15, maxHp: 15, armor: 2, level: 3,
  luck: 3, fatigue: 0, mana: null, saves: { reflex: 9, fortitude: 12, will: 13 } }
const enemy = (id: number, profileId = 'hobgoblin'): GmEnemy => ({
  id, profileId, name: profileId + ' ' + id, hp: profileId === 'knight' ? 13 : 9, maxHp: profileId === 'knight' ? 13 : 9,
  armor: 2, morale: profileId === 'knight' ? 10 : 9, conditions: [], attacks: '',
})
const start: Opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
const initial = (enemies: GmEnemy[]): GmEncounter => ({ ...newEncounter(1), heroIds: [1], enemies, time: { round: 1, scene: 0, shift: 0 } })
const put = (board: GmEncounter, type: 'hero' | 'creature', id: number, x: number, y: number) => placeParticipant(board, { id, type }, x, y)

afterEach(() => vi.restoreAllMocks())

it.each(Array.from({ length: 10 }, (_, index) => index + 1))('reduces actual damage dice from fire at druid level %i', level => {
  const fireMage = enemy(1, 'mage-fire')
  const board = put(put(initial([fireMage]), 'creature', 1, 0, 0), 'hero', 1, 4, 0)
  const targets = oppositionTargets(board, [hero])
  const acted = actEnemy(board, start, fireMage, planEnemy(board, fireMage, targets)!, 'fire-tempest')
  const attack = acted.opposition.turn!.incoming!
  const druid = { ...hero, heroClass: 'druid', level }
  const faces = [.05, .75, .75]
  vi.spyOn(Math, 'random').mockImplementation(() => faces.shift() ?? .75)
  attack.roll = rollDefense(attack, druid, 'normal', false)
  const expected = 2 * Math.floor((level + 2) / 4)
  expect(defenseResult(attack)).toMatchObject({ damage: 8 - expected, tempest: expected })
  expect(isOpposition(JSON.parse(JSON.stringify(acted.opposition)), acted.board)).toBe(true)
})

it('keeps form immunity and weakness in the saved defense and recalculates for the current form', () => {
  const attacker = enemy(1, 'mage-fire')
  const board = put(put(initial([attacker]), 'creature', 1, 0, 0), 'hero', 1, 5, 3)
  const wolf = gmSetHeroBeastForm(board, 1, { profileId: 'wolf-winter', variant: 0, ownActions: false })
  const druid = { ...hero, heroClass: 'druid', level: 8, form: gmHeroForm(wolf, 1) }
  const targets = oppositionTargets(wolf, [druid])
  const acted = actEnemy(wolf, start, attacker, planEnemy(wolf, attacker, targets)!, 'fire-winter-wolf')
  const attack = acted.opposition.turn!.incoming!
  const faces = [.05, .75, .75, .75]
  vi.spyOn(Math, 'random').mockImplementation(() => faces.shift() ?? .75)
  attack.roll = rollDefense(attack, druid, 'normal', false)
  expect(attack.roll.damageDefense).toEqual({ weak: 5, perDie: 2 })
  expect(defenseResult(attack)).toMatchObject({ damage: 9, tempest: 6 })
  expect(isOpposition(acted.opposition, wolf)).toBe(true)
  expect(isOpposition(acted.opposition, board)).toBe(false)
  const cold = { ...attack, strike: { action: ['Frio', 'Cold'] as const, sides: 6 as const, count: 2, damageType: 'cold' as const, adjustment: 0 } }
  faces.push(.05)
  cold.roll = rollDefense(cold, druid, 'normal', false)
  expect(cold.roll.damageDefense).toEqual({ immune: true })
  expect(defenseResult(cold).damage).toBe(0)
  faces.push(.05)
  cold.roll = rollDefense(cold, { ...druid, form: undefined }, 'normal', false)
  expect(defenseResult(cold)).toMatchObject({ damage: 4, tempest: 4 })
})

it('applies the giant slug immunity to a greatclub and leaves ordinary piercing damage intact', () => {
  const ogre = { ...enemy(1, 'ogre'), weapon: 'greatclub' }
  const board = put(put(initial([ogre]), 'creature', 1, 0, 0), 'hero', 1, 5, 4)
  const shaped = gmSetHeroBeastForm(board, 1, { profileId: 'slug-giant', variant: 0, ownActions: false })
  const slug = { ...hero, armor: 1, level: 10, heroClass: 'druid', form: gmHeroForm(shaped, 1) }
  expect(slug.form).toBeDefined()
  const attack = { id: 'enemy-club', enemy: 1, hero: 1, circumstances: 0,
    strike: { action: ['Clava grande', 'Greatclub'] as const, sides: 8 as const, count: 1, adjustment: 0 } }
  vi.spyOn(Math, 'random').mockReturnValueOnce(.05).mockReturnValueOnce(.9).mockReturnValueOnce(.05).mockReturnValueOnce(.9)
  const blunt = { ...attack, roll: rollDefense(attack, slug, 'normal', false) }
  expect(defenseResult(blunt)).toMatchObject({ damage: 0, tempest: 0 })
  const pierced = { ...attack, strike: { ...attack.strike, damageType: 'pierce' as const } }
  expect(defenseResult({ ...pierced, roll: rollDefense(pierced, slug, 'normal', false) })).toMatchObject({ damage: 7, tempest: 0 })
})

it('uses crow flight to close distance, adds a wound on a frenzied peck, and queues Carrion Call', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.06)
  for (const profile of ['hunger-crow', 'gorecrow']) {
    const crow = { ...enemy(1, profile), armor: 0 }
    const board = put(put(initial([crow]), 'creature', 1, 0, 0), 'hero', 1, 4, 0)
    const targets = oppositionTargets(board, [hero])
    const plan = planEnemy(board, crow, targets)
    expect(plan).toMatchObject({ kind: 'strike', steps: 3 })
    const acted = actEnemy(board, start, crow, plan, 'crow-defense')
    const incoming = acted.opposition.turn!.incoming!
    incoming.roll = rollDefense(incoming, { ...hero, armor: 0 }, 'normal', false)
    const finished = finishDefense(acted.board, acted.opposition, hero, 'normal', targets)
    if (profile === 'hunger-crow') {
      expect(defenseResult(incoming)).toMatchObject({ damage: 2, bleeding: true, crowCall: false })
      expect(finished.effect.wound).toBe(true)
    } else {
      expect(finished.opposition.crowCalls).toEqual([{ source: 1, round: 2 }])
      expect(resolveCarrionCalls(finished.board, finished.opposition).board.enemies).toHaveLength(1)
      const next = { ...finished.board, time: { ...board.time, round: 2 } }
      const summoned = resolveCarrionCalls(next, finished.opposition)
      expect(summoned.board.enemies.map(item => item.profileId)).toEqual(['gorecrow', 'hunger-crow'])
      expect(summoned.arrived).toBe(1)
      expect(resolveCarrionCalls(summoned.board, summoned.opposition).board).toBe(summoned.board)
    }
  }
})

it('resolves an ordered attack against another hero with the defender’s save and inverts Keen for the attacker’s critical', () => {
  const local = { ...advancedPlayClass('magus', 6), name: 'Iria', pack: 'knight', clothing: '',
    weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
  const board = put(put({ ...initial([enemy(1)]), heroIds: [1, 2], acted: { heroIds: [1], enemyIds: [] } }, 'hero', 1, 1, 1), 'hero', 2, 2, 1)
  const [source, target] = board.tokens
  const plan = heroMesmerAttackOptions(board, source!, target!, local, hero).find(plan => plan.weapon === 'longsword-1')!
  expect(plan.crit).toBe(19)
  expect(heroMesmerAttackOptions(board, source!, source!, local, hero)).not.toHaveLength(0)
  const opposition = stageHeroDuel(board, initialOpposition, 'mesmer-hero-unit', plan)
  const incoming = opposition.turn!.incoming!
  vi.spyOn(Math, 'random').mockReturnValueOnce(.051).mockReturnValue(.74)
  incoming.roll = rollDefense(incoming, hero, 'normal', false)
  expect(incoming.roll.d20).toEqual([2])
  expect(incoming.roll.heroDamage?.benefit).toBe('damage')
  expect(defenseResult(incoming).damage).toBe(6 + plan.attribute - hero.armor!)
  expect(decodeCommand({ type: 'tactical', board, opposition })).toBeDefined()
  const finished = finishDefense(board, opposition, hero, 'normal')
  expect(finished.opposition.turn).toBeUndefined()
  expect(finished.board.acted).toEqual({ heroIds: [1], enemyIds: [] })
  expect(finished.effect.nextHp).toBe(Math.max(0, hero.hp! - (6 + plan.attribute - hero.armor!)))
})

it('chooses a different defender when a knight is Charmed by the nearest hero', () => {
  const knight: GmEnemy = { ...enemy(1, 'knight'), conditions: ['charmed'],
    effects: [{ id: 1, condition: 'charmed', name: 'Enfeitiçar', timing: 'round', endsCondition: true,
      spell: { key: 'cast-charm', round: 1, charmCaster: 1 } }] }
  const board = put(put(put({ ...initial([knight]), heroIds: [1, 2] }, 'hero', 1, 2, 1),
    'hero', 2, 4, 1), 'creature', 1, 1, 1)
  const ally = { ...hero, id: 'ally', name: 'Ally' }
  expect(planEnemy(board, knight, oppositionTargets(board, [hero, ally]))).toMatchObject({ kind: 'strike', target: { id: 2 } })
  expect(planEnemy(board, knight, oppositionTargets(board, [hero]))).toMatchObject({ kind: 'move', steps: 0 })
})

it('gives Favor to a Save against a confused foe but not to a weapon guard', () => {
  const confused: GmEnemy = { ...enemy(1, 'knight'), conditions: ['confused'] }
  const board = put(put(initial([confused]), 'hero', 1, 2, 1), 'creature', 1, 1, 1)
  const targets = oppositionTargets(board, [hero])
  const plan = planEnemy(board, confused, targets)
  const { opposition } = actEnemy(board, start, confused, plan, 'confused-attacker')
  const attack = opposition.turn!.incoming!
  expect(attack).toMatchObject({ baseCircumstances: 0, circumstances: 1 })
  expect(defenseCircumstances(attack, hero, confused, false)).toBe(1)
  expect(defenseCircumstances(attack, hero, confused, true)).toBe(0)
  const both = { ...hero, conditionIds: ['confused' as const] }
  expect(defenseCircumstances(attack, both, confused, false)).toBe(0)
  expect(defenseCircumstances(attack, both, confused, true)).toBe(-1)
})

it('allows a blinded creature to strike an adjacent target without taking a ranged attack', () => {
  const blinded: GmEnemy = { ...enemy(1, 'knight'), conditions: ['blinded'] }
  const scene = put(put(initial([blinded]), 'hero', 1, 2, 1), 'creature', 1, 1, 1)
  expect(planEnemy(scene, blinded, oppositionTargets(scene, [hero])).kind).toBe('strike')
  const mage: GmEnemy = { ...blinded, profileId: 'mage-fire' }
  const ranged = { ...scene, enemies: [mage] }
  expect(planEnemy(ranged, mage, oppositionTargets(ranged, [hero])).kind).not.toBe('strike')
})

it('uses the slowed Speed when the opposition selects a position for a melee attack', () => {
  const knight = enemy(1, 'knight')
  const board = put(put(initial([knight]), 'hero', 1, 7, 2), 'creature', 1, 1, 2)
  const targets = oppositionTargets(board, [hero])
  const marker = linkedToken(board, { id: 1, type: 'creature' })!
  expect(planEnemy(board, knight, targets).kind).toBe('strike')
  const slowed = planEnemy(board, knight, targets, undefined, false, false, undefined,
    [{ token: marker.id, spell: 'freeze', feet: -10, duration: { key: 'cast-freeze', round: 1 } }])
  expect(slowed).toMatchObject({ kind: 'move', steps: 3 })
})

describe('Spell Parry on the Solo battlemap', () => {
  const choices = { ...advancedPlayClass('magus', 6), pack: 'knight', clothing: '',
    weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
  const sheet = deriveCharacter(choices)
  const magus: HeroLink = { ...hero, heroClass: 'magus', level: 6, casting: { sheet, resources: castResources(sheet, choices) } }
  const imbue: WeaponImbue = { key: 'imbue-a', caster: hero.id, wielder: hero.id, weapon: 'longsword-1', spell: 'burn', round: 1, continual: true }
  const caster = enemy(1, 'mage-fire')
  const dragon = { ...enemy(2, 'dragon-hatchling'), name: 'Dragão vermelho', hp: 15, maxHp: 15 }
  const alcove = { ...enemy(3), conditions: ['invisible' as const] }
  const ally = { ...hero, id: 'ally', name: 'Ally', luck: 4 }
  const first = put(put(put(put(put({ ...initial([caster, dragon, alcove]), heroIds: [1, 2] }, 'hero', 1, 1, 1),
    'hero', 2, 1, 2), 'creature', 1, 3, 1), 'creature', 2, 4, 3), 'creature', 3, 2, 2)

  function firebolt(d20: number, bonus?: number) {
    const targets = oppositionTargets(first, [magus, ally])
    const attack = actEnemy(first, start, caster, planEnemy(first, caster, targets), 'mage')
    const incoming = attack.opposition.turn!.incoming!
    incoming.roll = { d20: [d20], bonus, harm: d20 >= 9 ? [] : [5, 6], difficulty: 9, armor: 2, hp: 15, maxHp: 15, luck: 3 }
    return { ...attack, incoming }
  }

  it('uses the level 2, 6, and 10 margins and requires an equipped imbued weapon and a successful enemy Cast save', () => {
    expect([1, 2, 5, 6, 9, 10].map(level => spellParryMargin('magus', level))).toEqual([undefined, 10, 10, 9, 9, 8])
    const { incoming } = firebolt(18)
    expect(incoming.strike.spell).toBe('firebolt')
    expect(canParrySpell(incoming, magus, [imbue])).toBe(true)
    expect(canParrySpell(incoming, { ...magus, level: 5 }, [imbue])).toBe(false)
    expect(canParrySpell(incoming, { ...magus, heroClass: 'wizard' }, [imbue])).toBe(false)
    expect(canParrySpell(incoming, magus, [{ ...imbue, weapon: 'dagger-1' }])).toBe(false)
    expect(canParrySpell(incoming, magus, [])).toBe(false)
    expect(canParrySpell({ ...incoming, strike: { ...incoming.strike, spell: undefined } }, magus, [imbue])).toBe(false)
    expect(canParrySpell({ ...incoming, roll: { ...incoming.roll!, harm: [5, 5] } }, magus, [imbue])).toBe(false)
    expect(canParrySpell(firebolt(8).incoming, magus, [imbue])).toBe(false)
  })

  it('lists only visible living targets and replays stored damage through fire immunity while keeping the critical reward', () => {
    const { board, opposition, incoming } = firebolt(20)
    const targets = spellParryTargets(board, incoming, [magus, ally])
    expect(targets.map(target => target.name)).toEqual([ally.name, caster.name, dragon.name])
    const charmer = linkedToken(board, { id: 2, type: 'hero' })!
    expect(spellParryTargets(board, incoming, [magus, ally], undefined,
      [{ actor: 1, token: linkedToken(board, { id: 1, type: 'hero' })!.id, condition: 'charmed',
        duration: { key: 'cast-charm', round: 1, charmCaster: 2 } }]).some(target => target.token === charmer.id)).toBe(false)
    const target = targets.find(target => target.name === dragon.name)!.token
    const state = { ...initialState(), party: [magus.id, ally.id], continualImbues: [imbue],
      pending: { id: 'event' as const, face: 1, target: 'encounter', tactical: board, opposition } }
    expect(decodeCommand({ type: 'spellParry', target, choice: 'luck', roll: { dice: [7, 5] } })).toBeUndefined()
    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'spellParry', target, choice: 'luck', roll: { dice: [4, 5] } })))!
    expect(advance({ ...state, continualImbues: [] }, command)).toBeUndefined()
    const staged = advance(state, command)!
    expect(advance(staged, command)).toBeUndefined()
    expect(decodeCommand({ type: 'tactical', board, opposition: staged.pending?.opposition })).toBeDefined()
    const next = finishDefense(board, staged.pending!.opposition!, magus, 'luck')
    expect(next.board.enemies[1]).toMatchObject({ hp: 15, conditions: [] })
    expect(next.effect).toMatchObject({ nextHp: 15, nextLuck: 4 })
    expect(next.opposition.log.at(-1)?.text[1]).toContain('Spell Parry')
  })

  it('snapshots an ally’s resources and applies the two rolled dice, Armor and Cd4', () => {
    const { board, opposition, incoming } = firebolt(18)
    const target = linkedToken(board, { id: 2, type: 'hero' })!.id
    vi.spyOn(Math, 'random').mockReturnValueOnce(.5).mockReturnValueOnce(.99)
    const roll = rollSpellParry(board, target, [magus, ally])
    expect(roll).toEqual({ dice: [4, 6], recipient: { hp: 15, luck: 4, armor: 2 } })
    incoming.parry = { target, choice: 'normal', roll }
    const next = finishDefense(board, opposition, magus, 'normal', [], ally)
    expect(next.redirectedEffect).toMatchObject({ hero: ally.id, hp: 15, nextHp: 7, nextLuck: 4, burning: 'Raio de fogo' })
    expect(next.board.enemies).toEqual(board.enemies)
  })

  it('resolves a redirected Firebolt against a winter wolf druid using their current form', () => {
    const { board, opposition, incoming } = firebolt(18)
    const moved = moveGmToken(board, linkedToken(board, { id: 2, type: 'hero' })!.id, 6, 3)
    const shaped = gmSetHeroBeastForm(moved, 2, { profileId: 'wolf-winter', variant: 0, ownActions: false })
    const target = linkedToken(shaped, { id: 2, type: 'hero' })!.id
    const recipient = { ...ally, heroClass: 'druid', level: 8, form: gmHeroForm(shaped, 2) }
    vi.spyOn(Math, 'random').mockReturnValue(.75)
    const roll = rollSpellParry(shaped, target, [magus, recipient])
    expect(roll).toMatchObject({ dice: [5, 5], recipient: { damageDefense: { weak: 5, perDie: 2 } } })
    incoming.parry = { target, choice: 'normal', roll }
    expect(isOpposition(JSON.parse(JSON.stringify(opposition)), shaped)).toBe(true)
    expect(finishDefense(shaped, opposition, magus, 'normal', [], recipient).redirectedEffect?.nextHp).toBe(6)
  })

  it.each([[1, 6], [8, 4]])('resolves a failed Firebolt save of %i with Burning', (face, size) => {
    const { board, opposition, incoming } = firebolt(face)
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const guard = { ...guardChoices(magus)[0]! }
    expect(rollDefense(incoming, magus, 'normal', false, guard).guard).toBeUndefined()
    expect(finishDefense(board, opposition, magus, 'normal').effect)
      .toMatchObject({ nextHp: 6, burning: caster.name, burningDie: size })
  })

  it('rounds damage down after Armor when the original or redirected target has fire resistance', () => {
    const failed = firebolt(8)
    const resistant = { ...magus, draconicElement: 'fire' as const }
    vi.spyOn(Math, 'random').mockReturnValueOnce(.35).mockReturnValueOnce(.75).mockReturnValueOnce(.95)
    failed.incoming.roll = rollDefense(failed.incoming, resistant, 'normal', false)
    expect(failed.incoming.roll).toMatchObject({ d20: [8], harm: [5, 6], fireResistant: true })
    expect(finishDefense(failed.board, failed.opposition, resistant, 'normal').effect.nextHp).toBe(11)
    const passed = firebolt(18)
    const recipient = { ...ally, draconicElement: 'fire' as const }
    const target = linkedToken(passed.board, { id: 2, type: 'hero' })!.id
    vi.mocked(Math.random).mockReturnValueOnce(.75).mockReturnValueOnce(.95)
    const roll = rollSpellParry(passed.board, target, [magus, recipient])
    expect(roll).toMatchObject({ dice: [5, 6], recipient: { fireResistant: true } })
    passed.incoming.parry = { target, choice: 'normal', roll }
    expect(finishDefense(passed.board, passed.opposition, magus, 'normal', [], recipient).redirectedEffect?.nextHp).toBe(11)
  })
})

describe('opposition turns on the Solo battlemap', () => {
  it('regenerates one HP as a Mistblood starts its own turn', () => {
    const mistblood = { ...enemy(1, 'mistblood'), hp: 7, maxHp: 10 }
    const board = put(put(initial([mistblood]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const attack = actEnemy(board, start, mistblood, planEnemy(board, mistblood, oppositionTargets(board, [hero])), 'mistblood')
    expect(attack.board.enemies[0]?.hp).toBe(8)
    expect(attack.opposition.log[0]?.text[0]).toContain('regenerou 1 PV')
    expect(attack.opposition.turn?.incoming?.strike.action[0]).toBe('Garras')
    expect(decodeCommand({ type: 'tactical', board: attack.board, opposition: attack.opposition })).toBeDefined()
  })

  it('lets a venom Mosqkrin pierce one Armor, heal from HP lost, and leave the defender Sickened', () => {
    const insect = { ...enemy(1, 'mosqkrin-venom'), hp: 1, maxHp: 6 }
    const board = put(put(initial([insect]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    const attack = actEnemy(board, start, insect, planEnemy(board, insect, targets), 'mosqkrin')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    expect(incoming.roll.armor).toBe(1)
    expect(decodeCommand({ type: 'tactical', board: attack.board, opposition: attack.opposition })).toBeDefined()
    const result = finishDefense(attack.board, attack.opposition, hero, 'normal')
    expect(result.effect).toMatchObject({ nextHp: 12, conditions: [{ id: 'sickened', note: 'Cd6 · ' + insect.name }] })
    expect(result.board.enemies[0]?.hp).toBe(4)
  })

  it.each([
    ['wolf-icemark', 5], ['wolf-icemark-leader', 5], ['wolf-icemark-dire', 4], ['wolfshadow', 5],
  ] as const)('gives %s a Swift turn and applies its bite only at the source failure margin', (profile, margin) => {
    const predator = enemy(1, profile)
    const board = put(put(initial([predator]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    expect(swiftTurnDue(board)).toBe(true)
    const effects = [margin - 1, margin].map(miss => {
      const attack = actEnemy(board, start, predator, planEnemy(board, predator, targets), profile)
      const incoming = attack.opposition.turn!.incoming!
      incoming.roll = { d20: [hero.saves!.reflex - miss], harm: [1], armor: 0, difficulty: hero.saves!.reflex,
        hp: 15, maxHp: 15, luck: 3 }
      return finishDefense(attack.board, attack.opposition, hero, 'normal').effect
    })
    expect(effects[0]?.wound).toBeUndefined()
    expect(effects[0]?.conditions).toBeUndefined()
    if (profile === 'wolfshadow') expect(effects[1]?.conditions?.[0]?.note).toContain('Mooncurse')
    else expect(effects[1]?.wound).toBe(true)
  })

  it('grants Favor when defending against an intoxicated Skulkrin', () => {
    const skulkrin = enemy(1, 'goblin')
    const board = put(put(initial([skulkrin]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    const plan = planEnemy(board, skulkrin, targets)
    const sober = actEnemy(board, start, skulkrin, plan, 'sober')
    const intoxicated = actEnemy(board, start, skulkrin, plan, 'intoxicated', undefined, true)
    expect(sober.opposition.turn?.incoming?.circumstances).toBe(0)
    expect(intoxicated.opposition.turn?.incoming).toMatchObject({ circumstances: 1 })
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    const attack = intoxicated.opposition.turn!.incoming!
    const mode = defenseMode(attack.circumstances, 'normal', false, false)
    const defense = rollDefense(attack, hero, mode, false)
    expect(defense.bonus).toBe(6)
  })

  it.each(['spider-giant', 'mage-fire'])('%s procura outra posição quando uma parede encobre o alvo', profile => {
    const attacker = enemy(1, profile)
    const board = put(put(initial([attacker]), 'hero', 1, 0, 0), 'creature', 1, 4, 0)
    const targets = oppositionTargets(board, [hero])
    let motion: CombatMovement | undefined
    for (let y = 0; y < board.rows; y++) motion = combatTerrain(board, motion, { x: 2, y }, 'wall')
    expect(planEnemy(board, attacker, targets).kind).toBe('strike')
    expect(planEnemy(board, attacker, targets, motion).kind).toBe('move')
  })

  it('resolves a frenzied bite and the last Bone Gnasher fleeing', () => {
    const gnasher = enemy(1, 'bone-gnasher')
    const leader = { ...enemy(2, 'bone-gnasher-leader'), hp: 0 }
    const board = put(put(initial([gnasher, leader]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    const attack = actEnemy(board, start, gnasher, planEnemy(board, gnasher, targets), 'gnasher')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.99)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    const result = finishDefense(attack.board, attack.opposition, hero, 'normal', targets)
    expect(result.effect).toMatchObject({ nextHp: 12, wound: true })
    const check = nextMorale(board, { ...start, passes: 3 }, board.enemies, false)!
    expect(resolveMorale(board, start, check)).toMatchObject({ routed: true })
  })

  it('restores a Frost Hound’s coordinated free bite without spending its Swift turn', () => {
    const leader = enemy(1, 'frost-hound-leader')
    const hound = enemy(2, 'frost-hound')
    const board = put(put(put(initial([leader, hound]), 'hero', 1, 0, 0), 'creature', 1, 1, 0), 'creature', 2, 1, 1)
    const targets = oppositionTargets(board, [hero])
    const swift: Opposition = { ...start, swiftRound: 1, turn: { round: 1, damage: 0, swift: true } }
    const attack = actEnemy(board, swift, leader, planEnemy(board, leader, targets), 'hound-leader')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValue(0)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    const coordinated = finishDefense(attack.board, attack.opposition, hero, 'normal', targets)
    expect(coordinated.board.acted?.enemyIds).toEqual([1])
    expect(coordinated.opposition.turn?.incoming).toMatchObject({ enemy: 2, hero: 1, free: true })
    expect(decodeCommand({ type: 'tactical', board: coordinated.board, opposition: coordinated.opposition })).toBeDefined()
    const bite = coordinated.opposition.turn!.incoming!
    bite.roll = rollDefense(bite, { ...hero, hp: coordinated.effect.nextHp }, 'normal', false)
    const finished = finishDefense(coordinated.board, coordinated.opposition, hero, 'normal')
    expect(finished.board.acted?.enemyIds).toEqual([1])
    expect(finished.effect.wound).toBe(true)
  })

  it('prioritizes the commander’s Maul in reach and Rally when the commander cannot attack', () => {
    const chief = enemy(1, 'commander')
    const gang = [chief, enemy(2, 'bandit')]
    const board = put(put(put(initial(gang), 'hero', 1, 0, 0), 'creature', 1, 11, 0), 'creature', 2, 1, 0)
    const plan = planEnemy(board, chief, oppositionTargets(board, [hero]))
    expect(plan.kind).toBe('rally')
    const rally = actEnemy(board, start, chief, plan, 'rally-chief')
    expect(rally.opposition.rallies?.[0]?.allies).toEqual([2])
    const melee = put(put(put(initial(gang), 'hero', 1, 0, 0), 'creature', 1, 1, 1), 'creature', 2, 1, 0)
    expect(planEnemy(melee, chief, oppositionTargets(melee, [hero]))).toMatchObject({ kind: 'strike', strike: { action: ['Malho', 'Maul'], sides: 10 } })
  })

  it('prepares, saves and recharges a red cone with one shared damage roll and individual results', () => {
    const dragon = enemy(1, 'dragon-hatchling')
    const ally = { ...hero, id: 'ally', name: 'Aliada' }
    const third = { ...hero, id: 'third', name: 'Distante' }
    const started = { ...initial([dragon]), heroIds: [1, 2, 3] }
    const board = put(put(put(put(started, 'creature', 1, 1, 3), 'hero', 1, 4, 3), 'hero', 2, 5, 4), 'hero', 3, 10, 3)
    const targets = oppositionTargets(board, [hero, ally, third])
    const plan = dragonBreathAction(board, start, dragon, targets)!
    expect(plan.kind).toBe('prepare')
    const prepared = resolveDragonBreath(board, start, dragon, plan, 'fire')
    expect(prepared.board.acted?.enemyIds).toEqual([1])
    expect(prepared.opposition.turn?.incoming).toBeUndefined()
    const nextBoard = { ...prepared.board, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = { ...prepared.opposition, turn: { round: 2, damage: 0 } }
    const cone = dragonBreathAction(nextBoard, ready, dragon, targets)!
    expect(cone).toMatchObject({ kind: 'release', targets: [1, 2] })
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.99).mockReturnValueOnce(.99).mockReturnValueOnce(0)
    const released = resolveDragonBreath(nextBoard, ready, dragon, cone, 'breath')
    const first = released.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    expect(decodeCommand({ type: 'tactical', ...released })).toMatchObject({ opposition: { turn: { incoming: { fire: [6, 6] } } } })
    const firstResult = finishDefense(released.board, released.opposition, hero, 'action')
    expect(firstResult.effect).toMatchObject({ key: 'breath-1', nextHp: 11 })
    expect(firstResult.effect.burning).toBeUndefined()
    expect(firstResult.opposition.turn).toMatchObject({ reaction: 1, incoming: { hero: 2, fire: [6, 6] } })
    expect(decodeCommand({ type: 'tactical', board: firstResult.board, opposition: firstResult.opposition })).toBeDefined()
    const second = firstResult.opposition.turn!.incoming!
    second.roll = rollDefense(second, ally, 'normal', false)
    const secondResult = finishDefense(firstResult.board, firstResult.opposition, ally, 'normal')
    expect(secondResult.effect).toMatchObject({ key: 'breath-2', nextHp: 5, burning: dragon.name })
    expect(secondResult.board.acted?.enemyIds).toEqual([1])
    expect(dragonBreathAction(nextBoard, secondResult.opposition, dragon, targets)).toBeUndefined()
    const roundThree = { ...nextBoard, time: { ...nextBoard.time, round: 3 } }
    const later = { ...secondResult.opposition, turn: { round: 3, damage: 0 } }
    const recharge = dragonBreathAction(roundThree, later, dragon, targets)!
    expect(recharge).toEqual({ kind: 'recharge', sides: 6 })
    random.mockReturnValueOnce(0)
    const checked = resolveDragonBreath(roundThree, later, dragon, recharge, 'recharge')
    expect(checked.opposition.breaths).toEqual([{ enemy: 1, cooldown: 4, lastCheck: 3 }])
    expect(dragonBreathAction(roundThree, checked.opposition, dragon, targets)).toBeUndefined()
  })

  it('telegraphs a fixed black line, shares one acid die and resumes Reflex saves after reload', () => {
    const dragon = enemy(1, 'dragon-hatchling')
    const allies = [hero, { ...hero, id: 'ally' }, { ...hero, id: 'scout' }]
    const started = { ...initial([dragon]), heroIds: [1, 2, 3] }
    const board = put(put(put(put(started, 'creature', 1, 1, 3), 'hero', 1, 4, 3), 'hero', 2, 6, 3), 'hero', 3, 5, 5)
    const targets = oppositionTargets(board, allies)
    const plan = dragonBreathAction(board, start, dragon, targets, undefined, 'black')!
    expect(plan).toMatchObject({ kind: 'prepare', area: { acid: true, end: { y: 3 } } })
    const prepared = resolveDragonBreath(board, start, dragon, plan, 'acid')
    const nextBoard = { ...prepared.board, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = { ...prepared.opposition, turn: { round: 2, damage: 0 } }
    const saved = decodeCommand({ type: 'tactical', board: nextBoard, opposition: ready })
    expect(saved).toMatchObject({ opposition: { breaths: [{ enemy: 1, aim: { y: 0 } }] } })
    const moved = moveGmToken(nextBoard, linkedToken(nextBoard, { type: 'hero', id: 2 })!.id, 6, 5)
    expect(dragonBreathAction(moved, ready, dragon, oppositionTargets(moved, allies), undefined, 'black'))
      .toMatchObject({ kind: 'release', area: plan.kind === 'prepare' && plan.area, targets: [1] })
    const line = dragonBreathAction(nextBoard, ready, dragon, targets, undefined, 'black')!
    expect(line).toMatchObject({ kind: 'release', targets: [1, 2] })
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.7).mockReturnValueOnce(0)
    const released = resolveDragonBreath(nextBoard, ready, dragon, line, 'acid')
    const first = released.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    expect(decodeCommand({ type: 'tactical', ...released })).toMatchObject({ opposition: { turn: { incoming: { acid: [6] } } } })
    expect(decodeCommand({ type: 'tactical', board: released.board, opposition: { ...released.opposition,
      turn: { ...released.opposition.turn, incoming: { ...first, acid: [6, 6] } } } })).toBeUndefined()
    const firstResult = finishDefense(released.board, released.opposition, hero, 'normal')
    expect(firstResult.effect).toMatchObject({ nextHp: 14 })
    expect(firstResult.effect.burning).toBeUndefined()
    const second = firstResult.opposition.turn!.incoming!
    expect(second.acid).toEqual([6])
    second.roll = rollDefense(second, allies[1]!, 'normal', false)
    const secondResult = finishDefense(firstResult.board, firstResult.opposition, allies[1]!, 'normal')
    expect(secondResult.effect).toMatchObject({ nextHp: 11, burning: dragon.name })
    expect(secondResult.board.acted?.enemyIds).toEqual([1])
    expect(secondResult.opposition.breaths).toEqual([{ enemy: 1, cooldown: 6, lastCheck: 2 }])

    const melee = moveGmToken(board, linkedToken(board, { type: 'hero', id: 1 })!.id, 2, 3)
    const combo = planEnemy(melee, dragon, oppositionTargets(melee, allies), undefined, true)
    expect(combo).toMatchObject({ kind: 'strike', strike: { sides: 4 }, followups: [{ sides: 4 }, { sides: 8 }] })
  })

  it('pierces Armor and applies the Matron’s cold venom only on a wide Reflex failure', () => {
    const rat = enemy(1, 'frost-rat-matron')
    const board = put(put(initial([rat]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const attack = actEnemy(board, start, rat, planEnemy(board, rat, oppositionTargets(board, [hero])), 'matron-bite')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    expect(incoming.roll.armor).toBe(1)
    expect(defenseResult(incoming)).toMatchObject({ frostPoison: true, freezingBite: true, damage: 5 })
    expect(finishDefense(attack.board, attack.opposition, hero, 'normal').effect.conditions).toMatchObject([{ id: 'sickened' }])
    expect(defenseResult({ ...incoming, roll: { ...incoming.roll, d20: [8] } })).toMatchObject({ frostPoison: false, freezingBite: false, damage: 4 })
  })

  it('charges when a viable approach covers two squares and sweeps toward another adjacent foe', () => {
    const rimehorn = { ...enemy(1, 'rimehorn'), morale: null }
    const victim = { ...hero, hp: 2, armor: 0, luck: 0 }
    const ally = { ...hero, id: 'ally', name: 'Ally' }
    let board = { ...initial([rimehorn]), heroIds: [1, 2] }
    board = put(put(put(board, 'hero', 1, 4, 1), 'hero', 2, 4, 2), 'creature', 1, 1, 1)
    const targets = oppositionTargets(board, [victim, ally])
    const charged = actEnemy(board, start, rimehorn, planEnemy(board, rimehorn, targets), 'glacial-charge')
    const incoming = charged.opposition.turn!.incoming!
    expect(incoming.strike).toMatchObject({ action: ['Investida glacial', 'Glacial charge'], fixedBonus: 4 })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    incoming.roll = rollDefense(incoming, victim, 'normal', false)
    const struck = finishDefense(charged.board, charged.opposition, victim, 'normal', targets)
    expect(struck.effect.nextHp).toBe(0)
    expect(struck.opposition.turn?.incoming).toMatchObject({ hero: 2, strike: { action: ['Chifrada ampla', 'Sweeping gore'], fixedBonus: 2 } })
    expect(decodeCommand({ type: 'tactical', board: struck.board, opposition: struck.opposition })).toBeDefined()
  })

  it('emerges in an unoccupied cell, resolves each adjacent Reflex save, and still bites', () => {
    const profile = gmCreatureById.get('ice-maw-ancient')
    expect(profile).toMatchObject({ hp: 16, armor: 3, morale: null, source: 'icemark' })
    expect(gmCreatures.some(entry => entry.id === profile?.id)).toBe(false)
    const maw = { ...enemy(1, 'ice-maw-ancient'), hp: 16, maxHp: 16, armor: 3, morale: null }
    const ally = { ...hero, id: 'ally', name: 'Ally' }
    let board = { ...initial([maw]), heroIds: [1, 2] }
    board = put(put(put(board, 'hero', 1, 1, 1), 'hero', 2, 3, 1), 'creature', 1, 9, 8)
    const motion = combatTerrain(board, undefined, { x: 2, y: 1 }, 'wall')
    const targets = oppositionTargets(board, [hero, ally])
    const plan = planEnemy(board, maw, targets, motion, false, false, start)
    expect(plan).toMatchObject({ kind: 'emerge', to: { x: 2, y: 2 }, targets: [1, 2] })
    const emerged = actEnemy(board, start, maw, plan, 'maw-emergence', motion)
    expect(decodeCommand({ type: 'tactical', ...emerged })).toBeDefined()
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const first = emerged.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    const prone = finishDefense(emerged.board, emerged.opposition, hero, 'normal')
    expect(prone.effect).toMatchObject({ nextHp: 15, conditions: [{ id: 'prone' }] })
    expect(prone.opposition.turn?.incoming?.hero).toBe(2)
    expect(decodeCommand({ type: 'tactical', ...prone })).toBeDefined()
    random.mockReturnValue(.65)
    const second = prone.opposition.turn!.incoming!
    second.roll = rollDefense(second, ally, 'normal', false)
    const steady = finishDefense(prone.board, prone.opposition, ally, 'normal')
    expect(steady.effect.conditions).toBeUndefined()
    expect(steady.board.acted?.enemyIds ?? []).toEqual([])
    expect(steady.opposition.turn?.positioned).toEqual([1])
    const bite = planEnemy(steady.board, maw, oppositionTargets(steady.board, [{ ...hero, conditionIds: ['prone'] }, ally]),
      motion, false, true, steady.opposition)
    expect(bite).toMatchObject({ kind: 'strike', strike: { action: ['Mordida', 'Bite'], sides: 6, fixedBonus: 2 } })
    expect(actEnemy(steady.board, steady.opposition, maw, bite, 'maw-bite').opposition.turn?.incoming?.circumstances).toBe(-1)
  })

  it('queues Giant Spider web and poison separately and persists their consequences', () => {
    const spider = enemy(1, 'spider-giant')
    const board = put(put(initial([spider]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const targets = oppositionTargets(board, [hero])
    const plan = planEnemy(board, spider, targets, undefined, false, false, start)
    const web = actEnemy(board, start, spider, plan, 'web-attempt')
    const shot = web.opposition.turn!.incoming!
    expect(shot.strike).toMatchObject({ special: 'web', count: 0 })
    shot.roll = rollDefense(shot, hero, 'normal', false)
    const caught = finishDefense(web.board, web.opposition, hero, 'normal')
    expect(caught.effect).toMatchObject({ nextHp: 15 })
    const marker = linkedToken(caught.board, { type: 'hero', id: 1 })!
    const webToken = caught.board.tokens.find(token => token.web?.target === marker.id)!
    expect(webToken).toMatchObject({ kind: 'object', web: { hp: combatWebHp, target: marker.id } })
    const bound = syncCombatWebs(caught.board)
    expect(bound.heroes).toMatchObject([{ actor: 1, condition: 'restrained', web: webToken.id }])
    const freed = syncCombatWebs({ ...caught.board, tokens: caught.board.tokens.filter(token => token !== webToken) }, bound.heroes)
    expect(freed.heroes ?? []).toHaveLength(0)
    const nextBoard = { ...caught.board, time: { ...caught.board.time, round: 2 }, acted: undefined }
    const nextTurn = { ...caught.opposition, turn: { round: 2, damage: 0 } }
    expect(webRecharge(nextBoard, nextTurn, spider)).toBe(true)
    random.mockReturnValueOnce(.99)
    const recharged = rechargeWeb(nextBoard, nextTurn, spider)
    expect(webRecharge(nextBoard, recharged, spider)).toBe(false)
    const bitePlan = planEnemy(nextBoard, spider, targets, undefined, false, false, recharged)
    const bite = actEnemy(nextBoard, recharged, spider, bitePlan, 'bite-attempt')
    const attack = bite.opposition.turn!.incoming!
    expect(attack.strike.special).toBe('spider-bite')
    random.mockReturnValueOnce(0).mockReturnValueOnce(.99)
    attack.roll = rollDefense(attack, hero, 'normal', false)
    const bitten = finishDefense(bite.board, bite.opposition, hero, 'normal')
    expect(bitten.effect.nextHp).toBe(9)
    const venom = bitten.opposition.turn!.incoming!
    expect(venom.strike.special).toBe('venom')
    venom.roll = rollDefense(venom, { ...hero, hp: 9, heroClass: 'dancer' }, 'normal', false)
    expect(venom.roll).toMatchObject({ difficulty: 12, d20: [1] })
    expect(decodeCommand({ type: 'tactical', board: bitten.board, opposition: bitten.opposition })).toBeDefined()
    const poisoned = finishDefense(bitten.board, bitten.opposition, hero, 'normal')
    expect(poisoned.effect.conditions).toEqual([
      { id: 'sickened', note: 'Cd8 · spider-giant 1' }, { id: 'paralyzed', note: 'Cd8 · spider-giant 1' },
    ])
    expect(poisoned.board.acted?.enemyIds).toEqual([1])
  })

  it('records an automatic Reflex failure when the target is paralyzed', () => {
    const boar = enemy(1, 'boar')
    const down = { ...hero, conditionIds: ['paralyzed' as const] }
    const board = put(put(initial([boar]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const plan = planEnemy(board, boar, oppositionTargets(board, [down], true))
    const combat = actEnemy(board, start, boar, plan, 'paralyzed')
    const incoming = combat.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    incoming.roll = rollDefense(incoming, down, 'favor', true)
    expect(incoming.roll).toMatchObject({ autoFail: true, d20: [], harm: [4, 4] })
    expect(incoming.roll.usedLuck).toBeUndefined()
    expect(defenseResult(incoming)).toMatchObject({ passed: false, critical: false, damage: 6 })
    expect(decodeCommand({ type: 'tactical', ...combat })).toBeDefined()
  })

  it('subtracts two damage per die independently for each Attack in a Frightened griffon’s Combo', () => {
    const griffon: GmEnemy = { ...enemy(1, 'griffon'), conditions: ['frightened'] }
    const board = put(put(initial([griffon]), 'hero', 1, 0, 0), 'creature', 1, 2, 0)
    const plan = planEnemy(board, griffon, oppositionTargets(board, [hero]))
    const combat = actEnemy(board, start, griffon, plan, 'fear-combo')
    const attack = combat.opposition.turn!.incoming!
    expect(attack.strike.adjustment).toBe(-2)
    expect(attack.followups?.map(strike => strike.adjustment)).toEqual([-2, -4])
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(.99)
    const roll = rollDefense(attack, hero, 'normal', false)
    expect(roll.harm).toEqual([4])
    expect(defenseResult({ ...attack, roll }).damage).toBe(0)
    expect(defenseResult({ ...attack, roll: { ...roll, harm: [8, 8] }, strike: attack.followups![1]! }).damage).toBe(10)
  })

  it('offers the published claw, beak, and full combo for a compelled griffon without moving it', () => {
    const griffon = enemy(1, 'griffon')
    const prey = enemy(2, 'goblin')
    const board = put(put(put(initial([griffon, prey]), 'hero', 1, 0, 0), 'creature', 1, 2, 0), 'creature', 2, 3, 0)
    const marker = linkedToken(board, { id: 2, type: 'creature' })!
    const choices = compelledCreatureAttacks(board, griffon, marker, start)
    expect(choices.map(choice => choice.id)).toEqual(['strike-beak', 'strike-claw', 'combo'])
    const combo = choices.find(choice => choice.id === 'combo')!.plan
    expect(combo).toMatchObject({ steps: 0, strike: { sides: 4, count: 1 },
      followups: [{ sides: 4, count: 1 }, { sides: 8, count: 2 }] })
    const attacked = resolveCompelledCreatureStrike(board, start, griffon, combo, 'mesmer-griffon')
    expect(attacked.board.enemies[1]?.hp).toBe(0)
    expect(attacked.board.acted?.enemyIds).toEqual([1])
    const distant = moveGmToken(board, marker.id, 6, 0)
    expect(compelledCreatureAttacks(distant, griffon, linkedToken(distant, { id: 2, type: 'creature' })!, start)).toEqual([])
  })

  it('records a compelled Web Shot as a destructible restraint and releases only the web’s own status', () => {
    const spider = enemy(1, 'spider-giant')
    const prey = enemy(2, 'goblin')
    const board = put(put(put(initial([spider, prey]), 'hero', 1, 2, 0), 'creature', 1, 4, 0), 'creature', 2, 3, 0)
    const marker = linkedToken(board, { id: 2, type: 'creature' })!
    const shot = compelledCreatureAttacks(board, spider, marker, start).find(choice => choice.id === 'web')!
    const result = resolveCompelledCreatureStrike(board, start, spider, shot.plan, 'mesmer-web')
    expect(result.opposition.webs).toEqual([{ enemy: 1, lastCheck: 1 }])
    const trapped = syncCombatWebs(result.board).tactical
    const web = trapped.tokens.find(token => token.web)!
    expect(web.web).toEqual({ target: marker.id, hp: 4 })
    expect(trapped.enemies[1]?.conditions).toEqual(['restrained'])
    expect(compelledCreatureAttacks(trapped, spider, marker, result.opposition).map(choice => choice.id)).toEqual(['strike-bite'])
    const base = { ...advancedPlayClass('magus', 6), name: 'Iria', pack: 'knight', clothing: '',
      weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
    const plan = webAttackOptions(trapped, undefined, web, 1, base).find(plan => plan.weapon === 'longsword-1')!
    const action = { type: 'webStrike' as const, key: 'attack-web-choice', plan, damage: { dice: [[3]], sneak: [] } }
    const state = { ...initialState(), party: ['iria'], pending: { id: 'event' as const, target: 'encounter', face: 2, tactical: trapped } }
    const decoded = decodeCommand(JSON.parse(JSON.stringify(action)))!
    const hit = advance(state, decoded)!
    expect(hit.pending?.tactical?.tokens.find(token => token.id === web.id)?.web?.hp).toBe(2)
    expect(hit.pending?.tactical?.enemies[1]?.conditions).toEqual(['restrained'])
    expect(advance(hit, decoded)).toBeUndefined()
    const paused = { ...hit.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const next = advance(hit, { type: 'tactical', board: paused })!
    const final = advance(next, { ...action, key: 'attack-web-break' })!
    expect(final.pending?.tactical?.tokens.some(token => token.id === web.id)).toBe(false)
    expect(final.pending?.tactical?.enemies[1]?.conditions).toEqual([])
    const independentlyRestrained = { ...result.board, enemies: [spider, { ...prey, conditions: ['restrained' as const] }] }
    const bound = syncCombatWebs(independentlyRestrained).tactical
    const cleared = syncCombatWebs({ ...bound, tokens: bound.tokens.filter(token => !token.web) }).tactical
    expect(cleared.enemies[1]?.conditions).toEqual(['restrained'])
  })

  it('prepares and releases a compelled dragon breath at the chosen target, then records damage and cooldown', () => {
    const dragon = enemy(1, 'dragon-hatchling')
    const creature = enemy(2, 'goblin')
    const board = put(put(put(initial([dragon, creature]), 'hero', 1, 4, 3), 'creature', 1, 1, 3), 'creature', 2, 5, 3)
    const heroMarker = linkedToken(board, { id: 1, type: 'hero' })!
    const creatureMarker = linkedToken(board, { id: 2, type: 'creature' })!
    const dragonMarker = linkedToken(board, { id: 1, type: 'creature' })!
    const order = { source: 'cast-dragon-mesmer', token: dragonMarker.id, round: 1 }
    const state = { ...initialState(), party: ['hazel'], pending: { id: 'redDragonBattle' as const, face: 1, tactical: board,
      opposition: start, mesmerOrders: [order] } }
    const send = (target: number, dice?: number[]) => ({ type: 'mesmerAction' as const, token: dragonMarker.id, source: order.source,
      decision: { kind: 'breath' as const, target, key: 'mesmer-dragon-breath', heroes: [1], dice } })
    expect(advance(state, send(dragonMarker.id))).toBeUndefined()
    const prepared = advance(state, decodeCommand(send(creatureMarker.id))!)!
    expect(prepared.pending?.opposition?.breaths).toEqual([{ enemy: 1, aim: { x: 4, y: 0 } }])
    expect(prepared.pending?.tactical?.acted?.enemyIds).toEqual([1])
    expect(prepared.pending?.mesmerOrders).toBeUndefined()
    const roundTwo = { ...prepared.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = { ...prepared, pending: { ...prepared.pending!, tactical: roundTwo, mesmerOrders: [{ ...order, round: 2 }],
      opposition: { ...prepared.pending!.opposition!, turn: { round: 2, damage: 0 } } } }
    expect(advance(ready, send(heroMarker.id, [6]))).toBeUndefined()
    const fired = advance(ready, decodeCommand(send(heroMarker.id, [6, 5]))!)!
    expect(fired.pending?.opposition?.turn?.incoming).toMatchObject({ hero: 1, fire: [6, 5] })
    expect(fired.pending?.opposition?.breaths).toEqual([{ enemy: 1, cooldown: 6, lastCheck: 2 }])
    expect(fired.pending?.tactical?.enemies[1]).toMatchObject({ hp: 4, conditions: ['burning'] })
    const moved = moveGmToken(roundTwo, heroMarker.id, 4, 6)
    expect(compelledDragonBreath(moved, ready.pending.opposition, dragon, moved.tokens.find(token => token.id === heroMarker.id)!,
      'black', new Set([1]))).toBeUndefined()
  })

  it.each(gmCreatures.map(creature => ({ profileId: creature.id })))(
    'preserves supported compelled attacks in saved combat for $profileId', ({ profileId }) => {
      const creature = enemy(1, profileId)
      const board = put(put(initial([creature]), 'hero', 1, 2, 1), 'creature', 1, 1, 1)
      const defender = linkedToken(board, { id: 1, type: 'hero' })!
      const choices = compelledCreatureAttacks(board, creature, defender, start, undefined, hero)
      expect(new Set(choices.map(option => option.id)).size).toBe(choices.length)
      for (const { id, plan } of choices) {
        expect(plan.target.token.id, id).toBe(defender.id)
        expect(plan.steps, id).toBe(0)
        expect(plan.strike.spell, id).toBeUndefined()
        const attacked = resolveCompelledCreatureStrike(board, start, creature, plan, 'mesmer-catalog')
        expect(decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', ...attacked }))), id).toBeDefined()
      }

      const farther = moveGmToken(board, defender.id, 4, 1)
      const farTarget = linkedToken(farther, { id: 1, type: 'hero' })!
      let wall: CombatMovement | undefined
      for (let y = 0; y < farther.rows; y++) wall = combatTerrain(farther, wall, { x: 2, y }, 'wall')
      expect(compelledCreatureAttacks(farther, creature, farTarget, start, wall, hero)).toEqual([])
      expect(compelledCreatureAttacks(farther, { ...creature, conditions: ['blinded'] }, farTarget, start, undefined, hero)).toEqual([])
    },
  )

  it('resolves a published melee Combo in order across saves and reloads', () => {
    const griffon = enemy(1, 'griffon')
    const board = put(put(initial([griffon]), 'hero', 1, 0, 0), 'creature', 1, 2, 0)
    const plan = planEnemy(board, griffon, oppositionTargets(board, [hero]))
    const combat = actEnemy(board, start, griffon, plan, 'combo-start')
    const first = combat.opposition.turn!.incoming!
    expect(first.strike.action[1]).toBe('Claw')
    expect(first.followups?.map(strike => strike.action[1])).toEqual(['Claw', 'Beak'])
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    first.roll = rollDefense(first, hero, 'normal', false)
    const following = finishDefense(combat.board, combat.opposition, hero, 'action')
    expect(following.opposition.turn).toMatchObject({ reaction: 1, incoming: { strike: { action: ['Garra', 'Claw'] } } })
    expect(decodeCommand({ type: 'tactical', ...following })).toBeDefined()
    expect(following.board.acted?.enemyIds).toBeUndefined()
  })

  it('moves a patrol without overlapping blocking tokens and saves against Tactics and flanking only once', () => {
    const attacker = enemy(1)
    const partner = enemy(2)
    const line = put(put(initial([attacker, partner]), 'hero', 1, 0, 0), 'creature', 2, 1, 0)
    const distant = put(line, 'creature', 1, 7, 0)
    expect(planEnemy(distant, attacker, oppositionTargets(distant, [hero]))).toMatchObject({ kind: 'move' })
    const board = put(line, 'creature', 1, 6, 0)
    const plan = planEnemy(board, attacker, oppositionTargets(board, [hero]))
    expect(plan).toMatchObject({ kind: 'strike', target: { id: 1 }, to: { x: 1, y: 1 } })
    const pending = actEnemy(board, start, attacker, plan, 'strike-one')
    const incoming = pending.opposition.turn!.incoming!
    expect(incoming).toMatchObject({ circumstances: -1, strike: { adjustment: 2, sides: 6 } })
    expect(pending.board.acted).toBeUndefined()
    expect(pending.board.tokens.map(({ x, y }) => [x, y])).toEqual([[0, 0], [1, 0], [1, 1]])
    expect(defenseMode(incoming.circumstances, 'normal', true, false)).toBe('normal')
    expect(defenseMode(incoming.circumstances, 'normal', false, true)).toBe('normal')
    vi.spyOn(Math, 'random').mockReturnValueOnce(.1).mockReturnValueOnce(.9)
    incoming.roll = rollDefense(incoming, hero, 'normal', true)
    expect(decodeCommand({ type: 'tactical', ...pending })).toMatchObject({ opposition: { turn: { incoming } } })
    const recorded = finishDefense(pending.board, pending.opposition, hero, 'normal')
    expect(recorded.effect).toMatchObject({ hp: 15, nextHp: 9, luck: 3, nextLuck: 2, loseFocus: true })
    expect(recorded.board.acted?.enemyIds).toEqual([1])
    expect(recorded.opposition.turn).toMatchObject({ damage: 6, incoming: undefined })
  })

  it('charges marked terrain to opponents and applies Vulnerable from the map to a save', () => {
    const foe = enemy(1)
    const board = put(put(initial([foe]), 'hero', 1, 0, 0), 'creature', 1, 7, 0)
    let motion: CombatMovement | undefined
    for (let x = 0; x < board.columns; x++) motion = combatTerrain(board, motion, { x, y: 1 }, 'wall')
    for (let x = 2; x <= 6; x++) motion = combatTerrain(board, motion, { x, y: 0 }, 'difficult')
    const targets = oppositionTargets(board, [hero])
    expect(planEnemy(board, foe, targets, motion)).toMatchObject({ kind: 'move', to: { x: 4, y: 0 } })
    const markedTarget = combatTerrain(board, undefined, { x: 0, y: 0 }, 'difficult')
    const attack = planEnemy(board, foe, targets, markedTarget)
    expect(actEnemy(board, start, foe, attack, 'difficult-save', markedTarget).opposition.turn?.incoming)
      .toMatchObject({ circumstances: -1 })
  })

  it('honors leadership, strict below-half thresholds and one group check for coinciding triggers', () => {
    const alive = [enemy(2), enemy(3, 'knight')]
    const half = { ...enemy(1), hp: 4, maxHp: 8 }
    const board = initial([half, ...alive])
    expect(nextMorale(board, start, board.enemies, false)).toBeUndefined()
    const below = [{ ...half, hp: 3 }, ...alive]
    const test = nextMorale(board, start, below, false)!
    expect(test).toMatchObject({ checks: ['below-1'], leader: { id: 3 } })
    const protectedGroup = resolveMorale(board, start, test)
    expect(protectedGroup.passes).toBe(0)
    const defeatedLeader = [...below.slice(0, 2), { ...alive[1]!, hp: 0 }]
    const later = { ...board, enemies: defeatedLeader }
    const loss = nextMorale(later, protectedGroup, defeatedLeader, false)!
    expect(loss).toMatchObject({ checks: ['first', 'leader'], morale: 9, leader: undefined })
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    expect(resolveMorale(later, protectedGroup, loss)).toMatchObject({ routed: true, checked: ['below-1', 'first', 'leader'] })
  })

  it('sticks to the captain’s viable priorities and grants a Rally damage die to allies', () => {
    const captain = enemy(1, 'knight')
    const patrol = enemy(2)
    const board = put(put(put(initial([captain, patrol]), 'hero', 1, 0, 0), 'creature', 1, 9, 0), 'creature', 2, 1, 1)
    const plan = planEnemy(board, captain, oppositionTargets(board, [hero]))
    expect(plan).toMatchObject({ kind: 'rally', to: { x: 4, y: 0 }, steps: 5 })
    const rallied = actEnemy(board, start, captain, plan, 'rally-one')
    expect(rallied.opposition.rallies).toEqual([{ allies: [2], enemy: 1, round: 1 }])
    const next = planEnemy(rallied.board, patrol, oppositionTargets(rallied.board, [hero]))
    const pending = actEnemy(rallied.board, rallied.opposition, patrol, next, 'strike-two')
    expect(pending.opposition.turn?.incoming?.strike.rally).toBe(true)
    const later = { ...rallied.opposition, turn: { round: 2, damage: 0 } }
    const defeatedCaptain = { ...rallied.board, enemies: [{ ...captain, hp: 0 }, patrol] }
    const laterStrike = actEnemy(defeatedCaptain, later, patrol, next, 'strike-next-round')
    expect(laterStrike.opposition.rallies).toEqual([])
    expect(laterStrike.opposition.turn?.incoming?.strike.rally).toBeUndefined()
    const sourceMoved = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 5, 0)
    expect(planEnemy(sourceMoved, captain, oppositionTargets(sourceMoved, [hero]))).toMatchObject({
      kind: 'strike', strike: { action: ['Espada grande', 'Greatsword'], sides: 10 },
    })
  })

  it('uses the highest equipped Defense die, applies armor once and reserves the critical bonus for one choice', () => {
    const weapon = (id: string, sides: number): WeaponOption => ({ id, alternate: false, name: [id, id], damage: 'd' + sides,
      range: 5, rangedWeapon: false, rangedHinder: false, roll: { base: sides, die: true },
      skills: [{ id: 'melee', difficulty: 10, attribute: 5, crit: 20, keen: false, defense: true, vicious: false, sneakEligible: false, range: 5 }],
    })
    const guarded = { ...hero, weapons: [weapon('Shield', 4), weapon('Great Shield', 6)] }
    const captain = enemy(1, 'knight')
    const board = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const pending = actEnemy(board, start, captain, planEnemy(board, captain, oppositionTargets(board, [guarded])), 'guard-test')
    const incoming = pending.opposition.turn!.incoming!
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.6).mockReturnValueOnce(.2).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, guarded, 'normal', false, guardChoices(guarded)[0])
    expect(incoming.roll).toMatchObject({ difficulty: 10, d20: [20], harm: [10], guard: { reductions: [{ dice: [3] }, { dice: [2] }] } })
    expect(defenseResult(incoming)).toMatchObject({ passed: true, damage: 5, reduction: 3 })
    expect(defenseResult(incoming, true).damage).toBe(0)
    expect(decodeCommand({ type: 'tactical', ...pending })).toBeDefined()
    expect(finishDefense(board, pending.opposition, guarded, 'guard').effect).toMatchObject({ nextHp: 15, nextLuck: 3 })
    expect(finishDefense(board, pending.opposition, guarded, 'luck').effect).toMatchObject({ nextHp: 10, nextLuck: 4 })
    random.mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, guarded, 'normal', false, guardChoices(guarded)[0])
    expect(defenseResult(incoming)).toMatchObject({ passed: false, damage: 8, reduction: 0 })
  })

  it('lets the hero choose Plot Armor or death and records a critical interruption instead of a second benefit', () => {
    const captain = enemy(1, 'knight')
    const fragile = { ...hero, hp: 4 }
    const board = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const pending = actEnemy(board, start, captain, planEnemy(board, captain, oppositionTargets(board, [fragile])), 'strike-three')
    const incoming = pending.opposition.turn!.incoming!
    expect(incoming.circumstances).toBe(0)
    expect(decodeCommand({ type: 'tactical', ...pending })).toBeDefined()
    const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, fragile, 'normal', false)
    expect(finishDefense(board, pending.opposition, fragile, 'normal').effect).toMatchObject({ nextHp: 0, nextLuck: 3 })
    expect(finishDefense(board, pending.opposition, fragile, 'survive').effect).toMatchObject({ nextHp: 2, nextLuck: 2 })
    random.mockReturnValue(.99)
    incoming.roll = rollDefense(incoming, fragile, 'normal', false)
    const extra = finishDefense(board, pending.opposition, fragile, 'action')
    expect(extra.opposition.turn).toMatchObject({ reaction: 1, incoming: undefined })
    expect(extra.effect.nextLuck).toBe(3)
    expect(finishDefense(board, pending.opposition, fragile, 'luck').effect.nextLuck).toBe(4)
  })
})

describe('creature grapples', () => {
  const confront = (profile: string, range = 1) => put(put(initial([enemy(1, profile)]), 'creature', 1, 1, 1), 'hero', 1, 1 + range, 1)
  const attack = (board: GmEncounter, key: string, movement?: CombatMovement) => {
    const foe = board.enemies[0]!
    const plan = planEnemy(board, foe, oppositionTargets(board, [hero]), movement, false, true)
    return actEnemy(board, start, foe, plan, key, movement)
  }
  const defend = (board: GmEncounter, opposition: Opposition, roll: number, movement?: CombatMovement) => {
    const incoming = opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValue(roll)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    expect(decodeCommand({ type: 'tactical', board, opposition })).toBeDefined()
    return finishDefense(board, opposition, hero, 'normal', [], undefined, undefined, movement)
  }

  it('pulls a Medium hero from Near, queues a legal bite and records restraint without damaging on the tongue hit', () => {
    const board = confront('frog-toad-giant', 5)
    const opening = attack(board, 'frog-tongue')
    const result = defend(opening.board, opening.opposition, .01)
    expect(result.effect.nextHp).toBe(hero.hp)
    expect(linkedToken(result.board, { type: 'hero', id: 1 })).toMatchObject({ x: 2, y: 1 })
    expect(result.opposition.turn?.incoming?.strike).toMatchObject({ action: ['Mordida', 'Bite'], sides: 6, count: 1 })
    const held = syncCombatGrips(result.board, undefined)
    expect(held.heroes).toMatchObject([{ actor: 1, condition: 'restrained' }])
    const finished = defend(held.tactical, result.opposition, .25)
    expect(finished.opposition.turn?.incoming).toBeUndefined()
    expect(finished.board.acted?.enemyIds).toEqual([1])
  })

  it('skips the subsequent bite when the tongue misses or a blocker prevents pulling into Close', () => {
    const board = confront('frog-toad-giant', 5)
    const opening = attack(board, 'frog-miss')
    const missed = defend(opening.board, opening.opposition, .96)
    expect(missed.opposition.turn?.incoming).toBeUndefined()
    expect(missed.board.tokens.every(token => !token.grip)).toBe(true)
    const walls = [[1, 0], [1, 2], [2, 0], [2, 2]].reduce((motion, [x, y]) =>
      combatTerrain(board, motion, { x: x!, y: y! }, 'wall'), undefined as CombatMovement | undefined)
    const blocked: GmEncounter = { ...board, tokens: [...board.tokens, { id: 9, name: 'Portão', kind: 'object',
      symbol: 'door', color: 'walnut', x: 2, y: 1 }] }
    const targeted = attack(blocked, 'frog-blocked', walls)
    const caught = defend(targeted.board, targeted.opposition, .01, walls)
    expect(linkedToken(caught.board, { type: 'hero', id: 1 })?.x).toBe(6)
    expect(caught.opposition.turn?.incoming).toBeUndefined()
    expect(syncCombatGrips(caught.board, walls).heroes).toMatchObject([{ actor: 1, condition: 'restrained' }])
    const adjacent = attack(confront('frog-toad-giant'), 'frog-adjacent')
    expect(defend(adjacent.board, adjacent.opposition, .96).opposition.turn?.incoming?.strike.count).toBe(1)
  })

  it('offers the controlled frog its tongue and combo against Medium prey and only Bite against larger prey', () => {
    const frog = enemy(1, 'frog-toad-giant')
    const prey = enemy(2, 'goblin')
    const board = put(put(initial([frog, prey]), 'creature', 1, 1, 1), 'creature', 2, 5, 1)
    const victim = linkedToken(board, { id: prey.id, type: 'creature' })!
    const choices = compelledCreatureAttacks(board, frog, victim, start)
    expect(choices.map(choice => choice.id)).toEqual(['strike-tongue', 'combo'])
    const combo = resolveCompelledCreatureStrike(board, start, frog, choices[1]!.plan, 'frog-combo')
    const after = syncCombatGrips(combo.board, undefined).tactical
    expect(linkedToken(after, { id: prey.id, type: 'creature' })).toMatchObject({ x: 2, y: 1 })
    expect(after.enemies[1]).toMatchObject({ hp: 7, conditions: ['restrained'] })
    const adjacent = moveGmToken(board, victim.id, 2, 1)
    expect(compelledCreatureAttacks(adjacent, frog, { ...victim, x: 2, size: 'large' }, start).map(choice => choice.id)).toEqual(['strike-bite'])
  })

  it.each([['alligator-crocodile', 1], ['alligator-crocodile-giant', 3]] as const)(
    'reads %s damage dice and automatically hits only the victim held by its own bite', (profile, count) => {
    const board = confront(profile)
    const first = attack(board, 'croc-first')
    const incoming = first.opposition.turn!.incoming!
    expect(incoming.strike).toMatchObject({ special: 'crocodile-bite', sides: 8, count })
    expect(incoming.automaticBite).toBeUndefined()
    const hit = defend(first.board, first.opposition, .01)
    const source = linkedToken(hit.board, { type: 'creature', id: 1 })!
    expect(source.grip?.kind).toBe('crocodile-bite')
    expect(syncCombatGrips(hit.board, undefined).heroes).toMatchObject([{ actor: 1, condition: 'restrained', grip: source.id }])
    const second = attack(hit.board, 'croc-next')
    expect(second.opposition.turn?.incoming?.automaticBite).toBe(true)
    const resolution = defend(second.board, second.opposition, .49)
    expect(resolution.effect.nextHp).toBe(hero.hp! - (count * 4 - hero.armor!))
    const alternate = put({ ...hit.board, heroIds: [1, 2] }, 'hero', 2, 1, 2)
    const otherMarker = linkedToken(alternate, { id: 2, type: 'hero' })!
    const other = compelledCreatureAttacks(alternate, alternate.enemies[0]!, otherMarker, start).find(choice => choice.id === 'strike-bite')!
    expect(actEnemy(alternate, start, alternate.enemies[0]!, other.plan, 'croc-other').opposition.turn?.incoming?.automaticBite).toBeUndefined()
  })

  it('rules out oversize prey, releases an incapacitated or separated source, and preserves independent restraint', () => {
    const board = confront('alligator-crocodile')
    const victim = linkedToken(board, { type: 'hero', id: 1 })!
    expect(applyCreatureGrip(board, undefined, 1, { ...victim, size: 'huge' }, 'crocodile-bite')).toBe(board)
    const caught = applyCreatureGrip(board, undefined, 1, victim, 'crocodile-bite')
    const independent = { actor: 1, token: victim.id, condition: 'restrained' as const,
      duration: { key: 'independent', round: 1, continual: true as const } }
    const held = syncCombatGrips(caught, undefined, [independent])
    expect(held.heroes).toHaveLength(2)
    const separated = moveGmToken(held.tactical, victim.id, 6, 6)
    expect(syncCombatGrips(separated, undefined, held.heroes).heroes).toEqual([independent])
    const incapacitated: GmEncounter = { ...held.tactical, enemies: [{ ...held.tactical.enemies[0]!, conditions: ['paralyzed'] }] }
    expect(syncCombatGrips(incapacitated, undefined, held.heroes).heroes).toEqual([independent])
    const killed = { ...held.tactical, enemies: [{ ...held.tactical.enemies[0]!, hp: 0 }] }
    expect(syncCombatGrips(killed, undefined, held.heroes).tactical.tokens.every(token => !token.grip)).toBe(true)
  })

  it.each([['medium', 20], ['large', 10]] as const)('drags a %s victim with the matching movement cost and preserves the grip after replay', (size, remaining) => {
    const original = confront('alligator-crocodile')
    const board = { ...original, tokens: original.tokens.map(token => token.heroId === 1 ? { ...token, size } : token) }
    const victim = linkedToken(board, { id: 1, type: 'hero' })!
    const caught = applyCreatureGrip(board, undefined, 1, victim, 'crocodile-bite')
    const source = linkedToken(caught, { id: 1, type: 'creature' })!
    const rules = tokenMovementRules(caught, source)!
    const state = { ...initialState(), party: [hero.id], pending: { id: 'event' as const, target: 'encounter', face: 2, tactical: caught } }
    const step = { actor: source.id, round: 1, token: true as const, dragGrip: true as const,
      from: { x: 1, y: 1 }, to: { x: 1, y: 3 }, mode: 'walk' as const, rules }
    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'combatMove', step })))!
    const moved = advance(state, command)!
    expect(moved.pending?.tactical?.tokens).toMatchObject([{ x: 1, y: 3 }, { x: 2, y: 3 }])
    expect(moved.pending?.spellHeroConditions).toMatchObject([{ actor: 1, condition: 'restrained' }])
    expect(movementAllowance(moved.pending!.tactical!, moved.pending!.movement, source.id, rules, true).remaining).toBe(remaining)
    expect(advance(moved, command)).toBeUndefined()
    const legacy = advance(state, { type: 'combatMove', step: { ...step, dragGrip: undefined } })!
    expect(linkedToken(legacy.pending!.tactical!, { id: 1, type: 'hero' })).toMatchObject({ x: 2, y: 1 })
  })

  it('checks the captive’s entire path and landing, including terrain the captor never touches', () => {
    const board = confront('alligator-crocodile')
    const victim = linkedToken(board, { id: 1, type: 'hero' })!
    const caught = applyCreatureGrip(board, undefined, 1, victim, 'crocodile-bite')
    const source = linkedToken(caught, { id: 1, type: 'creature' })!
    const rules = tokenMovementRules(caught, source)!
    const step = { actor: source.id, round: 1, token: true as const, dragGrip: true as const, rules,
      from: { x: 1, y: 1 }, to: { x: 1, y: 3 }, via: [{ x: 1, y: 2 }], mode: 'walk' as const }
    expect(combatDestinationCost(caught, undefined, step)).toBe(10)
    const wall = combatTerrain(caught, undefined, { x: 2, y: 2 }, 'wall')
    expect(combatStep(caught, wall, step)).toBeUndefined()
    const blocked = put({ ...caught, heroIds: [1, 2] }, 'hero', 2, 2, 2)
    expect(combatStep(blocked, undefined, step)).toBeUndefined()
    const stone = combatTerrain(caught, undefined, { x: 2, y: 2 }, 'difficult')
    expect(combatDestinationCost(caught, stone, step)).toBe(15)
    const edge = { x: caught.columns - 1, y: 1 }
    expect(reachableCombatCells(caught, undefined, source.id, { ...rules, speed: 500, speeds: { walk: 500 } },
      'walk', true, [], true)).not.toContainEqual(expect.objectContaining(edge))
  })

  it('charges ordinary movement for a Small hero carried by a Medium frog, even when the map marker has no size field', () => {
    const board = confront('frog-toad-giant')
    const victim = linkedToken(board, { id: 1, type: 'hero' })!
    const caught = applyCreatureGrip(board, undefined, 1, victim, 'frog-tongue')
    const source = linkedToken(caught, { id: 1, type: 'creature' })!
    const step = { actor: source.id, round: 1, token: true as const, dragGrip: true as const, rules: tokenMovementRules(caught, source)!,
      from: { x: 1, y: 1 }, to: { x: 1, y: 2 }, mode: 'walk' as const }
    expect(combatDestinationCost(caught, undefined, step)).toBe(10)
    expect(combatDestinationCost(caught, undefined, { ...step, smallHeroes: [1] })).toBe(5)
  })

  it('combines the Hipnotista movement limit with the cost of dragging an equal-size captive', () => {
    const original = confront('alligator-crocodile')
    const board = { ...original, tokens: original.tokens.map(token => token.heroId === 1 ? { ...token, size: 'large' as const } : token) }
    const victim = linkedToken(board, { id: 1, type: 'hero' })!
    const caught = applyCreatureGrip(board, undefined, 1, victim, 'crocodile-bite')
    const source = linkedToken(caught, { id: 1, type: 'creature' })!
    const step = { actor: source.id, round: 1, token: true as const, dragGrip: true as const, rules: tokenMovementRules(caught, source)!,
      from: { x: 1, y: 1 }, to: { x: 1, y: 2 }, mode: 'walk' as const }
    const choices = mesmerDestinations(caught, undefined, step, 'walk', 0)
    expect(choices).toContainEqual({ ...step.to, cost: 10 })
    expect(choices).not.toContainEqual(expect.objectContaining({ x: 1, y: 3 }))
    const moved = resolveMesmerMovement(caught, undefined, source, step, 0)!
    expect(moved.board.tokens).toMatchObject([{ x: 1, y: 2 }, { x: 2, y: 2 }])
    expect(moved.board.acted?.enemyIds).toEqual([1])
  })

  it('lets a creature spend its Action to escape another creature and immediately use half its speed without a roll', () => {
    const crocodile = enemy(1, 'alligator-crocodile')
    const frog = enemy(2, 'frog-toad-giant')
    const board = put(put(put(initial([crocodile, frog]), 'creature', 1, 0, 0), 'creature', 2, 1, 0), 'hero', 1, 8, 0)
    const target = linkedToken(board, { id: frog.id, type: 'creature' })!
    const caught = syncCombatGrips(applyCreatureGrip(board, undefined, crocodile.id, target, 'crocodile-bite'), undefined).tactical
    const captive = caught.enemies[1]!
    const currentSource = linkedToken(caught, { id: crocodile.id, type: 'creature' })!
    expect(captive.conditions).toContain('restrained')
    const random = vi.spyOn(Math, 'random')
    const plan = planEnemy(caught, captive, oppositionTargets(caught, [hero]))
    expect(plan).toMatchObject({ kind: 'escape', source: currentSource.id, to: { x: 3, y: 0 } })
    const moved = actEnemy(caught, start, captive, plan, 'opposing-escape')
    expect(linkedToken(moved.board, { id: frog.id, type: 'creature' })?.x).toBe(3)
    expect(moved.board.enemies[1]?.conditions).not.toContain('restrained')
    expect(moved.board.acted?.enemyIds).toEqual([frog.id])
    expect(moved.opposition.log.at(-1)?.text[0]).toContain('gastou a Ação')
    const state = { ...initialState(), party: [hero.id], pending: { id: 'event' as const, target: 'encounter', face: 2, tactical: caught } }
    const command = decodeCommand({ type: 'creatureGripEscape', token: target.id, source: currentSource.id, round: 1 })!
    const freed = advance(state, command)!
    const restored = freed.pending!.tactical!
    expect(restored.enemies[1]?.conditions).not.toContain('restrained')
    const rules = tokenMovementRules(restored, target)!
    expect(movementAllowance(restored, freed.pending?.movement, target.id, rules, true).remaining).toBe(10)
    expect(advance(freed, command)).toBeUndefined()
    expect(random).not.toHaveBeenCalled()
  })

  it('consumes the Action on either escape outcome and restores half Speed on success including after replay', () => {
    const board = confront('alligator-crocodile')
    const marker = linkedToken(board, { id: 1, type: 'hero' })!
    const caught = applyCreatureGrip(board, undefined, 1, marker, 'crocodile-bite')
    const state = { ...initialState(), party: [hero.id], pending: { id: 'event' as const, target: 'encounter', face: 2, tactical: caught } }
    const source = linkedToken(caught, { id: 1, type: 'creature' })!
    const roll = { actor: 1, source: source.id, round: 1, save: 'fortitude' as const, difficulty: 12, dice: [2] }
    const move = { type: 'combatMove' as const, step: { actor: 1, round: 1, from: { x: marker.x, y: marker.y },
      to: { x: marker.x + 1, y: marker.y }, mode: 'walk' as const, rules: movementRules(hero) } }
    expect(advance(state, move)).toBeUndefined()
    const failed = advance(state, { type: 'gripEscape', roll })!
    expect(failed.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(failed.pending?.spellHeroConditions).toMatchObject([{ actor: 1, condition: 'restrained' }])
    expect(advance(failed, { type: 'gripEscape', roll: { ...roll, dice: [20] } })).toBeUndefined()
    const decoded = decodeCommand(JSON.parse(JSON.stringify({ type: 'gripEscape', roll: { ...roll, dice: [12] } })))!
    const escaped = advance(state, decoded)!
    expect(escaped.pending?.spellHeroConditions).toBeUndefined()
    expect(escaped.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(escaped.pending?.opposition?.log.at(-1)?.text[0]).toContain('Soltou-se')
    const { tactical, movement } = escaped.pending!
    const rules = movementRules(hero)
    expect(movementAllowance(tactical!, movement, 1, rules).remaining).toBe(17.5)
    expect(advance(escaped, move)?.pending?.tactical?.tokens.find(token => token.heroId === 1)).toMatchObject(move.step.to)
    expect(movementAllowance({ ...tactical!, time: { ...tactical!.time, round: 2 } }, movement, 1, rules).remaining).toBe(35)
    expect(decodeCommand({ type: 'gripEscape', roll: { ...roll, dice: [21] } })).toBeUndefined()
  })
})

describe('Bully as a Defense weapon', () => {
  const brawler: HeroLink = { ...hero, grappleFavor: true, inventory: {
    ...advancedPlayClass('magus', 6), ancestry: 'orc', pack: 'knight', clothing: '', weapons: [],
    perks: { 'ancestry-beefy': { id: 'bully' } },
  } }
  const shield = (hp = 9) => {
    const captive: GmEnemy = { ...enemy(1, 'goblin'), kind: 'npc', hp, armor: 4 }
    const foe: GmEnemy = { ...enemy(2, 'knight'), weapon: 'longsword' }
    const scene = put(put(put(initial([captive, foe]), 'hero', 1, 1, 1), 'creature', 1, 2, 1), 'creature', 2, 1, 2)
    const target = linkedToken(scene, { id: 1, type: 'creature' })!
    const board = syncCombatGrips({ ...scene, tokens: scene.tokens.map(token => token.heroId === 1 ? {
      ...token, grip: { kind: 'hero-grapple' as const, size: 'large' as const, target: target.id, reach: 1, weapon: 'unarmed', skill: 'brawl' as const },
    } : token) }, undefined).tactical
    const plan = planEnemy(board, foe, oppositionTargets(board, [brawler]), undefined, false, true)
    const { opposition } = actEnemy(board, start, foe, plan, 'bully-defense')
    return { board, target, opposition, attack: opposition.turn!.incoming!, choice: guardChoices(brawler, board, 1)[0]! }
  }

  it('uses the captured creature’s d4 Defense and redirects the full damage when it reduces the blow', () => {
    const { board, target, opposition, attack, choice } = shield()
    expect(choice.weapon).toMatchObject({ bully: target.id, roll: { base: 4 } })
    vi.spyOn(Math, 'random').mockReturnValueOnce(.86).mockReturnValueOnce(.55).mockReturnValue(.74)
    attack.roll = rollDefense(attack, brawler, 'normal', false, choice)
    const resolved = defenseResult(attack)
    expect(resolved).toMatchObject({ passed: true, reduction: 3, bullyDamage: 6, damage: 1 })
    expect(decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board, opposition })))).toBeDefined()
    expect(decodeCommand({ type: 'tactical', board, opposition: { ...opposition, turn: { ...opposition.turn, incoming: {
      ...attack, roll: { ...attack.roll, guard: { ...attack.roll.guard, bully: target.id + 19 } },
    } } } })).toBeUndefined()
    const defended = finishDefense(board, opposition, brawler, 'normal')
    expect(defended.board.enemies[0]?.hp).toBe(3)
    expect(defended.effect.nextHp).toBe(14)
    expect(defended.opposition.log.at(-1)?.text[0]).toContain('sofreu 6 de dano')
    expect(syncCombatGrips(defended.board, undefined).tactical.tokens[0]?.grip?.target).toBe(target.id)
  })

  it('keeps the passive Armor calculation and clears the grapple when the captive falls', () => {
    const { board, opposition, attack, choice } = shield(4)
    vi.spyOn(Math, 'random').mockReturnValueOnce(.86).mockReturnValueOnce(.55).mockReturnValue(.74)
    attack.roll = rollDefense(attack, brawler, 'normal', false, choice)
    const armored = { ...attack, roll: { ...attack.roll, armor: 8 } }
    expect(defenseResult(armored)).toMatchObject({ bullyDamage: 0, damage: 0 })
    const defended = finishDefense(board, opposition, brawler, 'normal')
    expect(syncCombatGrips(defended.board, undefined).tactical.tokens[0]?.grip).toBeUndefined()
    const failed = { ...attack, roll: { ...attack.roll, d20: [1], guard: { ...attack.roll.guard!, reductions: [] } } }
    expect(defenseResult(failed)).toMatchObject({ bullyDamage: 0, passed: false })
  })
})
