import { maxBeastHitDice } from '@vagabond/rulebook/beasts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { linkedToken, moveGmToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { initialProgress, resizeCreationProgress } from '@vagabond/domain/progress'
import { deliveries, spells } from '@vagabond/rulebook/magic'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { gmDruidBeasts, gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmCreatureFootprint } from '@vagabond/domain/gm-size'
import { advance } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { append, decodeCommand, replay } from '../apps/web/src/solo/library'
import type { CampaignRecord } from '../apps/web/src/solo/library'
import { changeMesmerInventory } from '../apps/web/src/solo/mesmer'
import { applyCastToBoard, applyCastToSheet, castAttacksCharmer, castHarm, castNeedsPoint, castResources, castSkills, castTargetRelation, castUsesChoice, immediateDeliveries, newCastDraft, prepareCast, rollCast, rollCastDamage, validCastDamage } from '../apps/web/src/solo/spell-cast'
import type { CastDraft } from '../apps/web/src/solo/spell-cast'
import { blinkSpellActive, endedCombatFocus, focusMatches, nextFocusReview, prepareFocusUpkeep, recordFocus, wardedCombatants, wardSources } from '../apps/web/src/solo/spell-focus'
import { activeEnemy, canAmplifyWard, defenseResult, initialOpposition, oppositionTargets, planEnemy } from '../apps/web/src/solo/opposition'
import type { IncomingAttack } from '../apps/web/src/solo/opposition'
import type { HeroLink } from '../apps/web/src/solo/PlayArea'
import { isWardReaction, payWardReaction, rollWardReaction, wardReactionChoices } from '../apps/web/src/solo/ward-reaction'
import type { WardReactionCommand } from '../apps/web/src/solo/ward-reaction'
import { canCharmedEnemyAttack } from '../apps/web/src/solo/spell-effects'
import { combatDestinationCost, combatTerrain, difficultFooting, movementAllowance, movementRules, tokenMovementRules } from '../apps/web/src/solo/combat-movement'
import { burnCondition, burnDamage, enemyTurnBurnDice, heroBurnDice, isBurnRolls, rollBurnDice, sludgeBurnDice } from '../apps/web/src/solo/combat-burning'
import { applyAttackToBoard, attackDistance, combatWeaponOptions, naturalTactics, prepareAttack, rollAttackDamage } from '../apps/web/src/solo/hero-attack'
import { polymorphForms } from '../apps/web/src/solo/polymorph'
import type { CombatMovement } from '../apps/web/src/solo/combat-movement'
import { prepareGlyph } from '../apps/web/src/solo/combat-glyph'
import { heroSpellConditionIds, protectedConditions, withHeroSpellConditions } from '../apps/web/src/solo/spell-effects'
import { spellSpeed } from '../apps/web/src/solo/spell-movement'
import { buyer } from './fixtures/purchases'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = {
  ...buyer, heroClass: 'wizard', name: 'Iria', trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'cure', 'class-4': 'gust' },
  tracking: { hp: 4, mana: 4, luck: 4 },
}
const round: GmEncounter = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 },
  enemies: [1, 2, 3].map(id => ({ id, name: 'Goblin ' + id, profileId: 'goblin', hp: 10, maxHp: 10, armor: id, morale: 8, conditions: [], attacks: '' })),
}
const place = (board: GmEncounter, type: 'hero' | 'creature', id: number, x: number, y: number) => placeParticipant(board, { id, type }, x, y)
const board = place(place(place(place(place(round, 'hero', 1, 1, 3), 'hero', 2, 9, 8), 'creature', 1, 3, 3), 'creature', 2, 4, 4), 'creature', 3, 3, 6)
const token = (id: number, type: 'hero' | 'creature' = 'creature') => linkedToken(board, { id, type })!.id
const commands: Command[] = [{ type: 'link', hero: 'iria' }, { type: 'link', hero: 'lia' }, { type: 'begin', id: 'settle' },
  { type: 'roll', face: 1 }, { type: 'confirm' },
  { type: 'begin', id: 'travel', target: 'crossing', navigator: 'iria', speed: 35, pace: 'normal' }, { type: 'confirm' },
  { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
  { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 1 }, { type: 'tactical', board }]
const burn: CastDraft = { ...newCastDraft(1, 'burn'), skill: 'arcana', delivery: 'cone', mode: 'both', point: { x: 5, y: 3 } }
let wall: CombatMovement | undefined
for (let y = 0; y < board.rows; y++) wall = combatTerrain(board, wall, { x: 2, y }, 'wall')

afterEach(() => vi.restoreAllMocks())

describe('Conjuração direta no tabuleiro da Mesa Solo', () => {
  const archwizard = { ...wizard, progress: resizeCreationProgress(initialProgress, 10), tracking: { hp: 4, luck: 4 } }
  const holdCaster = { ...wizard, spells: { ...wizard.spells, 'class-4': 'hold' }, progress: resizeCreationProgress(initialProgress, 4) }
  const sleepCaster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'sleep' } }
  const controlCaster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'control' } }

  it('Dominação aplica o limite estrito a DV e nível, inclusive com aliados em posições não contíguas', () => {
    const scene = { ...board, heroIds: [1, 3], tokens: board.tokens.map(marker => marker.heroId === 2 ? { ...marker, heroId: 3 } : marker),
      enemies: board.enemies.map(enemy => ({ ...enemy, profileId: ['spider-giant', 'cultist', undefined][enemy.id - 1] })) }
    const draft = { ...newCastDraft(1, 'control'), skill: 'arcana' as const }
    const control = (target: number, effect = 0) => prepareCast(scene, { ...draft, effect, targets: [target] }, controlCaster, undefined, false, [4, null, 4])
    expect(control(token(1), 2)).toBeUndefined()
    expect(control(token(1), 3)).toMatchObject({ price: 3, control: { level: 4, partyLevels: [4, null, 4] } })
    expect(control(token(2), 3)).toBeUndefined()
    expect(control(token(3), 3)).toBeUndefined()
    expect(control(token(2, 'hero'))).toBeUndefined()
    expect(control(token(2, 'hero'), 1)).toMatchObject({ price: 1 })
    const area = prepareCast(scene, { ...draft, delivery: 'cone', point: { x: 3, y: 3 } }, controlCaster, undefined, false, [4, null, 4])
    expect(area?.targets.some(target => target.token === token(1))).toBe(true)
    expect(applyCastToBoard(scene, { key: 'cast-control-area', plan: area!, d20: [19] }).enemies.every(enemy => !enemy.conditions.includes('charmed'))).toBe(true)
  })

  it.each(immediateDeliveries)('Dominação por %s verifica a geometria e aplica Enfeitiçado no alvo elegível', delivery => {
    const target = token(1)
    const scene = moveGmToken(board, target, 2, 3)
    const draft: CastDraft = { ...newCastDraft(1, 'control'), delivery, skill: 'arcana', targets: [target],
      point: castNeedsPoint(delivery) ? { x: 2, y: 3 } : undefined }
    const plan = prepareCast(scene, draft, controlCaster)!
    expect(plan.targets.map(target => target.token)).toContain(target)
    const cast = { key: 'cast-control-delivery', plan, d20: [19] }
    expect(applyCastToBoard(scene, cast).enemies[0]?.conditions).toEqual(['charmed'])
  })

  it('Dominação em área encerra o efeito apenas no alvo que recebeu a ordem de se ferir', () => {
    const other = token(2)
    const scene = moveGmToken(board, other, 4, 3)
    const draft: CastDraft = { ...newCastDraft(1, 'control'), delivery: 'cube', point: { x: 3, y: 3 },
      steps: 1, focus: true, areaFocus: true, skill: 'arcana' }
    const plan = prepareCast(scene, draft, controlCaster)!
    const cast = { key: 'cast-control-covered', plan, d20: [19] }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: scene }, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    expect(state.pending?.mesmerOrders?.map(order => order.token)).toEqual([token(1), other])
    const shift = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const turn = advance(state, { type: 'tactical', board: state.pending!.tactical!, opposition: shift })!
    const result = advance(turn, { type: 'mesmerAction', token: token(1), source: cast.key,
      decision: { kind: 'attack', target: token(1), key: 'mesmer-self' } })!
    expect(result.pending?.mesmerOrders?.map(order => order.token)).toEqual([other])
    expect(result.pending?.focusedSpells?.[0]?.releasedTargets).toEqual([token(1)])
    expect(nextFocusReview(result.pending!.tactical!, result.pending!.focusedSpells![0]!)).toBeUndefined()
  })

  it('Dominação permite mover à Velocidade normal e atacar na mesma rodada, mantém Concentração e encerra ao mandar ferir a si mesmo', () => {
    const plan = prepareCast(board, { ...newCastDraft(1, 'control'), skill: 'arcana', focus: true, targets: [token(1)] }, controlCaster)!
    const cast = { key: 'cast-control', plan, d20: [19] }
    const castCommand = decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast })))!
    const controlled = replay([...commands, castCommand, { type: 'spellApply', key: cast.key }])
    const enemy = controlled.pending!.tactical!.enemies[0]!
    expect(enemy.effects?.[0]?.spell).toMatchObject({ key: cast.key, focus: cast.key, charmCaster: 1, control: true })
    const damaged = { ...controlled.pending!.tactical!, enemies: controlled.pending!.tactical!.enemies.map(enemy => enemy.id === 1 ? { ...enemy, hp: 9 }
      : enemy.id === 3 ? { ...enemy, armor: 1 } : enemy) }
    const turn = advance(controlled, { type: 'tactical', board: damaged, opposition: { ...initialOpposition, turn: { round: 1, damage: 0 } } })!
    const marker = linkedToken(damaged, { id: 1, type: 'creature' })!
    const order = (decision: Extract<Command, { type: 'mesmerAction' }>['decision']): Command =>
      ({ type: 'mesmerAction', token: marker.id, source: cast.key, decision })
    expect(turn.pending?.mesmerOrders?.[0]).toMatchObject({ round: 1, control: 1 })
    const move = order({ kind: 'move', step: { actor: marker.id, token: true, round: 1, rules: tokenMovementRules(damaged, marker)!,
      mode: 'walk', from: { x: 3, y: 3 }, to: { x: 4, y: 6 } } })
    const moved = advance(turn, move)!
    expect(linkedToken(moved.pending!.tactical!, { id: 1, type: 'creature' })).toMatchObject({ x: 4, y: 6 })
    expect(moved.pending?.tactical?.acted?.enemyIds ?? []).toEqual([])
    expect(advance(moved, move)).toBeUndefined()
    expect(advance(moved, order({ kind: 'attack', target: token(1, 'hero'), key: 'mesmer-caster' }))).toBeUndefined()
    const attacked = advance(moved, order({ kind: 'attack', target: token(3), key: 'mesmer-attack' }))!
    expect(attacked.pending?.tactical?.acted?.enemyIds).toEqual([1])
    expect(attacked.pending?.tactical?.enemies[2]?.hp).toBeLessThan(10)
    expect(advance(attacked, order({ kind: 'wait' }))).toBeUndefined()
    const next = { ...attacked.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const following = advance(attacked, { type: 'tactical', board: next, opposition: { ...initialOpposition, turn: { round: 2, damage: 0 } } })!
    expect(following.pending?.mesmerOrders?.[0]).toMatchObject({ round: 2, control: 1 })
    const stopped = advance(following, order({ kind: 'attack', target: marker.id, key: 'mesmer-self' }))!
    expect(stopped.pending?.tactical?.enemies[0]).toMatchObject({ hp: 9, conditions: [] })
    expect(stopped.pending?.mesmerOrders).toBeUndefined()
    expect(stopped.pending?.focusedSpells).toEqual([])
  })

  it('Dominação do aliado permite ordenar que espere, expira sem Concentração e aceita o histórico antigo', () => {
    const plan = prepareCast(board, { ...newCastDraft(1, 'control'), targets: [token(2, 'hero')] }, controlCaster, undefined, false, [4, 2])!
    const cast = { key: 'cast-control-ally', plan, d20: [] }
    const state = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    expect(heroSpellConditionIds(state.pending?.spellHeroConditions, 2)).toEqual(['charmed'])
    const wait = decodeCommand({ type: 'mesmerAction', token: token(2, 'hero'), source: cast.key, decision: { kind: 'wait' } })!
    const waited = advance(state, wait)!
    expect(waited.pending?.tactical?.acted?.heroIds).toEqual([1, 2])
    expect(heroSpellConditionIds(waited.pending?.spellHeroConditions, 2)).toEqual(['charmed'])
    const next = { ...waited.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const expired = advance(waited, { type: 'tactical', board: next })!
    expect(expired.pending?.mesmerOrders).toBeUndefined()
    expect(heroSpellConditionIds(expired.pending?.spellHeroConditions, 2)).toEqual([])
    const legacy = { ...cast, plan: { ...plan, control: undefined, tracksDebuff: undefined } }
    expect(decodeCommand({ type: 'spellCheck', cast: legacy })).toBeDefined()
    expect(replay([...commands, { type: 'spellCheck', cast: legacy }, { type: 'spellApply', key: cast.key }]).pending?.mesmerOrders).toBeUndefined()
  })

  it('aplica Dominação por Glifo apenas após o disparo e aceita desfazer Concentração', () => {
    const draft: CastDraft = { ...newCastDraft(1, 'control'), delivery: 'glyph', point: { x: 3, y: 3 }, skill: 'arcana', focus: true }
    const glyph = prepareGlyph(board, controlCaster, draft, 'cast-control-glyph', [])!
    const staged = advance(replay(commands), { type: 'glyphPrepare', glyph })!
    const placed = advance(staged, { type: 'glyphApply', key: glyph.key })!
    expect(placed.pending?.mesmerOrders).toBeUndefined()
    const plan = prepareCast(board, { ...draft, glyph: glyph.key }, controlCaster)!
    const cast = { key: 'cast-control-trigger', plan, d20: [19] }
    const checked = advance(placed, { type: 'spellCheck', cast })!
    const applied = advance(checked, { type: 'spellApply', key: cast.key })!
    expect(applied.pending?.mesmerOrders?.[0]).toMatchObject({ control: 1, source: cast.key, token: token(1) })
    const dropped = advance(applied, { type: 'focusDrop', source: cast.key })!
    expect(dropped.pending?.mesmerOrders).toBeUndefined()
    expect(dropped.pending?.tactical?.enemies[0]?.conditions).toEqual([])
  })

  it.each([['burn', 2], ['freeze', 2], ['zap', 2], ['goop', 0]] as const)
  ('applies Tempestade interior to the damage type of %s against an untransformed druid', (spellId, reduction) => {
    const caster = { ...archwizard, spells: { ...archwizard.spells, 'class-4': spellId } }
    const draft = { ...newCastDraft(2, spellId), targets: [token(1, 'hero')] }
    const plan = prepareCast(board, draft, caster)!
    const cast = { key: 'cast-tempest-type', plan, d20: [], rolled: { dice: [[5]] } }
    expect(castHarm(cast, plan.targets[0]!, 1, undefined, { heroClass: 'druid', level: 8 })).toBe(4 - reduction)
  })

  it('uses the winter wolf damage defenses for direct casting and for Burning', () => {
    const caster = { ...advancedPlayClass('druid', 8), name: 'Iria', weapons: [] }
    const scene = place(place({ ...newEncounter(1), heroIds: [1, 2], time: board.time }, 'hero', 1, 4, 3), 'hero', 2, 8, 3)
    const action = { ...newCastDraft(1, 'polymorph'), targets: [linkedToken(scene, { id: 1, type: 'hero' })!.id],
      form: { profileId: 'wolf-winter', variant: 0 } }
    const wolf = applyCastToBoard(scene, { key: 'cast-wolf-winter', plan: prepareCast(scene, action, caster)!, d20: [] })
    const marker = linkedToken(wolf, { id: 1, type: 'hero' })!
    const druid = { heroClass: 'druid', level: 8, form: gmHeroForm(wolf, 1) }
    expect(castTargetRelation(wolf, marker, 'Frio')).toBe('immune')
    const draft = { ...newCastDraft(2, 'burn'), targets: [marker.id] }
    const fire = prepareCast(wolf, draft, wizard)!
    expect(fire.targets).toEqual([{ token: marker.id, relation: 'weak' }])
    const cast = { key: 'cast-fire-weak', plan: fire, d20: [], rolled: { dice: [[6]], weak: [6] } }
    expect(castHarm(cast, fire.targets[0]!, 2, undefined, druid)).toBe(8)
    const fireCondition = burnCondition(undefined, 4, { source: 'firebolt:1', element: 'fire' }, 'Raio')
    const mixed = burnCondition(fireCondition, 4, { source: 'acid-basic:2', element: 'acid' }, 'Ácido')
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    const rolls = rollBurnDice(heroBurnDice(mixed, undefined, druid))
    expect(isBurnRolls(JSON.parse(JSON.stringify(rolls)))).toBe(true)
    expect(rolls[0]).toMatchObject({ face: 4, extra: 4, perDie: 2 })
    expect(burnDamage(rolls)).toBe(8)
    expect(burnDamage(rollBurnDice(heroBurnDice(fireCondition, 'fire', druid)))).toBe(2)
    expect(burnDamage(rollBurnDice(heroBurnDice(fireCondition, undefined, { ...druid, form: undefined })))).toBe(2)
  })

  it('usa o catálogo de feras e os limites de Selvageria em todos os níveis', () => {
    expect(Array.from({ length: 10 }, (_, index) => Math.max(...polymorphForms(index + 1, true).map(form => form.hd))))
      .toEqual(Array.from({ length: 10 }, (_, index) => maxBeastHitDice(index + 1)).map(limit => Math.max(...gmDruidBeasts.filter(form => form.hd <= limit).map(form => form.hd))))
    expect(polymorphForms(4, false).every(form => form.hd <= 4)).toBe(true)
  })

  it.each(gmDruidBeasts.filter(profile => profile.hd <= maxBeastHitDice(10)).flatMap(profile => creatureVariants(profile).map((_, variant) => ({ profileId: profile.id, variant }))))
  ('assume a forma $profileId ($variant) na Mesa Solo com a geometria e as velocidades da ficha', form => {
    const caster = { ...advancedPlayClass('druid', 10), name: 'Iria', weapons: [] }
    const scene = place({ ...newEncounter(1), heroIds: [1], time: board.time }, 'hero', 1, 5, 4)
    const target = linkedToken(scene, { id: 1, type: 'hero' })!
    const plan = prepareCast(scene, { ...newCastDraft(1, 'polymorph'), form, targets: [target.id] }, caster)!
    expect(plan).toMatchObject({ shapechanger: true, formLimit: maxBeastHitDice(10) })
    const shaped = applyCastToBoard(scene, { key: 'cast-polymorph-all', plan, d20: [] })
    const shape = gmHeroForm(shaped, 1)!
    const footprint = gmCreatureFootprint(shape)
    expect(linkedToken(shaped, { id: 1, type: 'hero' })).toMatchObject({ id: target.id, width: footprint?.width, height: footprint?.height })
    const hero: HeroLink = { id: 'iria', name: 'Iria', hp: 4, maxHp: 5, level: 10, speed: 30, fatigue: 0, mana: 2, luck: 4, form: shape }
    expect(movementRules(hero).speeds).toEqual(gmDruidProfile(shape)?.speeds)
  })

  it('transforma, mantém Concentração sem Mana e libera uma única ação de fera para a Mudança Feral', () => {
    const caster = { ...advancedPlayClass('druid', 6), name: 'Iria', weapons: [] }
    const action = { ...newCastDraft(1, 'polymorph'), targets: [token(1, 'hero')], focus: true, form: { profileId: 'wolf-dire', variant: 0 } }
    const cast = { key: 'cast-form-wolf', plan: prepareCast(board, action, caster)!, d20: [] }
    expect(prepareCast(board, action, { ...advancedPlayClass('druid', 1), weapons: [] })).toBeUndefined()
    expect(decodeCommand({ type: 'spellCheck', cast })).toBeDefined()
    const history: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    const state = replay(history)
    const pending = state.pending!
    expect(pending.polymorph?.[0]?.feralRound).toBe(1)
    const tactical = pending.tactical!
    const form = gmHeroForm(tactical, 1)
    expect(form?.profileId).toBe('wolf-dire')
    const sheet = applyCastToSheet(caster, cast, true, 0)!
    expect(sheet.tracking?.hp).toBe(4)
    const hero: HeroLink = { id: 'iria', name: 'Iria', hp: 4, maxHp: 5, level: 6, speed: 30, fatigue: 0, mana: 2, luck: 4, form, inventory: sheet }
    const bite = combatWeaponOptions(tactical, 1, hero).find(option => option.id === 'beast-creature-0')!
    expect(bite).toMatchObject({ damage: '2d4 + 2', skills: [{ id: 'survival' }] })
    const wolf = linkedToken(tactical, { id: 1, type: 'hero' })!
    const inReach = moveGmToken(tactical, token(1), wolf.x + (wolf.width ?? 1), wolf.y)
    expect(attackDistance(inReach, 1, 1)).toBe(5)
    const plan = prepareAttack(inReach, { actor: 1, target: 1, weapon: bite.id, alternate: false, skill: 'survival',
      circumstance: 'normal', spendLuck: false, close: true, relation: 'ordinary', flanked: false, steadyAim: false }, sheet, [])!
    const attack = { key: 'attack-feral', plan, d20: [19] }
    vi.spyOn(Math, 'random').mockReturnValue(.5)
    const damage = rollAttackDamage(attack)
    expect(damage.dice).toEqual([[3], [3]])
    const after = replay([...history, { type: 'tactical', board: inReach }, { type: 'attackCheck', attack },
      { type: 'attackDamage', key: attack.key, damage }, { type: 'attackApply', key: attack.key, acted: true }])
    expect(after.pending?.tactical?.enemies[0]?.hp).toBe(3)
    expect(after.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(after, { type: 'attackCheck', attack })).toBeUndefined()
    const next = { ...after.pending!.tactical!, time: { ...board.time, round: 2 }, acted: undefined }
    expect(nextFocusReview(next, pending.focusedSpells![0]!)).toBeUndefined()
    const ended = advance(after, { type: 'focusDrop', source: cast.key })!
    expect(gmHeroForm(ended.pending!.tactical!, 1)).toBeUndefined()
    expect(linkedToken(ended.pending!.tactical!, { id: 1, type: 'hero' })).toMatchObject({ x: 1, y: 3, width: undefined })
  })

  it('aplica Caça em grupo e Bote sem confundir vulnerabilidade com flanqueamento', () => {
    const caster = { ...advancedPlayClass('druid', 6), name: 'Iria', weapons: [] }
    const action = { ...newCastDraft(1, 'polymorph'), targets: [token(1, 'hero')], form: { profileId: 'wolf-dire', variant: 0 } }
    const cast = { key: 'cast-pack', plan: prepareCast(board, action, caster)!, d20: [] }
    const history: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    const shaped = replay(history).pending!.tactical!
    const wolf = linkedToken(shaped, { id: 1, type: 'hero' })!
    const enemyX = wolf.x + (wolf.width ?? 1)
    const positioned = moveGmToken(moveGmToken(shaped, token(1), enemyX, wolf.y), token(2, 'hero'), enemyX + 1, wolf.y)
    const selection = { actor: 1, target: 1, weapon: 'beast-creature-0', alternate: false, skill: 'survival',
      circumstance: 'normal', spendLuck: false, close: true, relation: 'ordinary', flanked: false, steadyAim: false } as const
    const motion: CombatMovement = { round: 1, spent: { 1: { used: 25, distance: 20 } }, terrain: {} }
    const living = new Set([1, 2])
    const plan = prepareAttack(positioned, selection, caster, [], motion, [], false, false, true, living)!
    expect(plan).toMatchObject({ modifier: 1, naturalPackAlly: token(2, 'hero'), naturalPounce: true, flanked: false })
    expect(naturalTactics(positioned, selection, motion, new Set([1])).packAllies).toEqual([])
    expect(naturalTactics(positioned, selection, { ...motion, spent: { 1: { used: 25, distance: 15 } } }, living).naturalPounce).toBeUndefined()
    expect(naturalTactics(positioned, selection, motion, living, false).naturalPounce).toBeUndefined()
    const huge: GmEncounter = { ...positioned, tokens: positioned.tokens.map(entry => entry.enemyId === 1 ? { ...entry, size: 'huge' } : entry) }
    expect(naturalTactics(huge, selection, motion, living).naturalPounce).toBeUndefined()
    const immune: GmEncounter = { ...positioned, enemies: positioned.enemies.map(enemy => enemy.id === 1
      ? { ...enemy, profileId: 'elemental-lesser-water' } : enemy) }
    const attack = { key: 'attack-pounce', plan, d20: [19], bonus: 2 }
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const resolved = { ...attack, damage: rollAttackDamage(attack) }
    expect(applyAttackToBoard(positioned, resolved, true).enemies[0]?.conditions).toContain('prone')
    expect(applyAttackToBoard(immune, resolved, true).enemies[0]?.conditions).toEqual([])
    expect(applyAttackToBoard(positioned, { ...attack, d20: [1] }, true).enemies[0]?.conditions).toEqual([])
    const state = replay([...history, { type: 'tactical', board: positioned }])
    expect(advance(state, { type: 'attackCheck', attack })).toBeUndefined()
    const packOnly = { ...attack, plan: { ...plan, naturalPounce: undefined } }
    expect(advance(state, { type: 'attackCheck', attack: packOnly })).toBeDefined()
    const alone = replay([...history, { type: 'tactical', board: moveGmToken(positioned, token(2, 'hero'), 9, 8) }])
    expect(advance(alone, { type: 'attackCheck', attack: packOnly })).toBeUndefined()
  })

  it.each([
    ['wolf', 'medium', 'large', false],
    ['wolf-dire', 'large', 'huge', false],
    ['wolf-winter', 'large', 'huge', false],
    ['cat-great', 'colossal', 'colossal', true],
    ['sabre-tooth-tiger', 'colossal', 'colossal', true],
  ] as const)('respeita os tamanhos atingidos pelo Bote de %s', (profileId, eligible, larger, unlimited) => {
    const caster = { ...advancedPlayClass('druid', 10), weapons: [] }
    const scene = place(place({ ...round, heroIds: [1] }, 'hero', 1, 4, 4), 'creature', 1, 10, 4)
    const action = { ...newCastDraft(1, 'polymorph'), targets: [linkedToken(scene, { id: 1, type: 'hero' })!.id],
      form: { profileId, variant: 0 } }
    const shaped = applyCastToBoard(scene, { key: 'cast-size-limit', plan: prepareCast(scene, action, caster)!, d20: [] })
    const targetSize = (size: GmToken['size']): GmEncounter => ({ ...shaped,
      tokens: shaped.tokens.map(entry => entry.enemyId === 1 ? { ...entry, size } : entry) })
    const motion: CombatMovement = { round: 1, spent: { 1: { used: 20, distance: 20 } }, terrain: {} }
    const selection = { actor: 1, target: 1 }
    expect(naturalTactics(targetSize(eligible), selection, motion).naturalPounce).toBe(true)
    expect(!!naturalTactics(targetSize(larger), selection, motion).naturalPounce).toBe(unlimited)
  })

  it('Gosma cobre o solo, restringe no crítico e mantém o dado fixo de ácido enquanto a área existe', () => {
    const draft: CastDraft = { ...newCastDraft(1, 'goop'), mode: 'both', skill: 'arcana', focus: true, targets: [token(1)] }
    const cast = { key: 'cast-sludge', plan: prepareCast(board, draft, archwizard)!, d20: [20] }
    vi.spyOn(Math, 'random').mockReturnValue(.5)
    const damage = rollCastDamage(cast, 'spell')
    const history: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellDamage', key: cast.key, damage }, { type: 'spellApply', key: cast.key }]
    const state = replay(history)
    const pending = state.pending!
    const tactical = pending.tactical!
    const foe = tactical.enemies[0]!
    expect(foe.conditions).toContain('restrained')
    expect(pending.movement?.sludge).toMatchObject([{ cells: ['3,3'], caustic: true }])
    expect(difficultFooting(pending.movement, tactical.tokens.find(marker => marker.id === token(1)))).toBe(true)
    const rolls = enemyTurnBurnDice(tactical, pending.movement, foe).map(die => ({ ...die, face: 1 }))
    expect(rolls).toEqual([{ source: 'sludge:1', sides: 6, face: 1 }])
    const opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const after = advance({ ...state, pending: { ...pending, opposition } }, { type: 'burnEnemyTurn', actor: 1, round: 1, rolls })!
    expect(after.pending?.tactical?.enemies[0]?.hp).toBe(foe.hp - 1)
    expect(enemyTurnBurnDice(tactical, after.pending?.movement, foe)).toEqual([{ source: 'sludge:1', sides: 6 }])
    expect(enemyTurnBurnDice(tactical, pending.movement, { ...foe, profileId: 'troll' }))
      .toEqual([{ source: 'sludge:1', sides: 6, defense: 'weak' }])
    expect(enemyTurnBurnDice(tactical, pending.movement, { ...foe, profileId: 'lindworm' })).toEqual([])
    expect(sludgeBurnDice(moveGmToken(tactical, token(2, 'hero'), 3, 3), pending.movement, { type: 'hero', id: 2 }, 'half'))
      .toEqual([{ source: 'sludge:1', sides: 6, defense: 'half' }])
    expect(enemyTurnBurnDice(moveGmToken(tactical, token(1), 4, 3), pending.movement, foe)).toEqual([])
    const dropped = replay([...history, { type: 'focusDrop', source: cast.key }]).pending!
    expect(dropped.movement?.sludge).toBeUndefined()
    expect(dropped.tactical?.enemies[0]?.conditions).not.toContain('restrained')
  })

  it('Gosma sem dano cobre uma área vazia e expira ao avançar a rodada', () => {
    const draft: CastDraft = { ...newCastDraft(1, 'goop'), delivery: 'cube', point: { x: 5, y: 3 }, mode: 'effect' }
    const cast = { key: 'cast-sludge-floor', plan: prepareCast(board, draft, archwizard)!, d20: [] }
    const state = replay([...commands, { type: 'combatTerrain', point: { x: 5, y: 3 }, terrain: 'climb' },
      { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    const tactical = state.pending!.tactical!
    expect(state.pending?.movement?.sludge).toMatchObject([{ cells: ['5,3'] }])
    const following = { ...tactical, acted: undefined, time: { ...tactical.time, round: 2 } }
    const cleared = advance(state, { type: 'tactical', board: following })?.pending?.movement
    expect(cleared?.sludge).toBeUndefined()
    expect(cleared?.terrain['5,3']).toBe('climb')
  })

  it('Enfeitiçar vincula o inimigo ao conjurador e termina ao sofrer dano', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'charm' } }
    const spell: CastDraft = { ...newCastDraft(1, 'charm'), skill: 'arcana', focus: true, targets: [token(1)] }
    const cast = { ...rollCast('cast-charm-foe', prepareCast(board, spell, caster)!), d20: [19] }
    const history: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    const campaign: CampaignRecord = { id: 'charm', name: 'Encanto', archived: false, commands: history }
    const before = replay(history).pending!.tactical!
    const target = before.enemies[0]!
    expect(target.conditions).toEqual(['charmed'])
    expect(canCharmedEnemyAttack(target, 1)).toBe(false)
    expect(canCharmedEnemyAttack(target, 2)).toBe(true)
    const injured = { ...before, enemies: before.enemies.map(enemy => enemy.id === 1 ? { ...enemy, hp: enemy.hp - 1 } : enemy) }
    const first = append(campaign, { type: 'tactical', board: injured })!
    const ended = replay(first.commands).pending!
    expect(ended.focusedSpells).toEqual([])
    expect(ended.tactical?.enemies[0]?.conditions).toEqual([])
    const second = append(first, { type: 'tactical', board: { ...ended.tactical!, enemies: ended.tactical!.enemies.map(enemy => ({ ...enemy, hp: 10 })) } })!
    expect(replay(second.commands).pending?.focusedSpells).toEqual([])
  })

  it('uma nova tentativa de Enfeitiçar encerra o encanto anterior do mesmo conjurador', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'charm' } }
    const spell: CastDraft = { ...newCastDraft(1, 'charm'), skill: 'arcana', focus: true, targets: [token(1)] }
    const cast = { ...rollCast('cast-charm-first', prepareCast(board, spell, caster)!), d20: [19] }
    const current = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    const nextBoard = { ...current.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const staged = advance(current, { type: 'tactical', board: nextBoard })!
    const retry = { ...rollCast('cast-charm-second', prepareCast(nextBoard, { ...spell, targets: [token(2)] }, caster)!), d20: [1] }
    const failed = advance(advance(staged, { type: 'spellCheck', cast: retry })!, { type: 'spellApply', key: retry.key })!
    expect(failed.pending?.tactical?.enemies.map(enemy => enemy.conditions)).toEqual([[], [], []])
    expect(failed.pending?.focusedSpells).toEqual([])
  })

  it('bloqueia um feitiço hostil contra o conjurador de Enfeitiçar e permite um efeito benéfico', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'charm' } }
    const charm = rollCast('cast-charm-ally', prepareCast(board, { ...newCastDraft(1, 'charm'), targets: [token(2, 'hero')] }, caster)!)
    const active = replay([...commands, { type: 'spellCheck', cast: charm }, { type: 'spellApply', key: charm.key }])
    const target = token(1, 'hero')
    const approach = { actor: 2, mode: 'effect' as const, spellId: 'color' }
    expect(castAttacksCharmer(board, approach, [target], active.pending?.spellHeroConditions)).toBe(true)
    expect(castAttacksCharmer(board, { ...approach, spellId: 'ward' }, [target], active.pending?.spellHeroConditions)).toBe(false)
    const victim = { ...wizard, name: 'Lia', spells: { ...wizard.spells, 'class-4': 'color' } }
    const hostile = rollCast('cast-reply-to-charm', prepareCast(active.pending!.tactical!,
      { ...newCastDraft(2, 'color'), targets: [target] }, victim)!)
    expect(advance(active, { type: 'spellCheck', cast: hostile })).toBeUndefined()
  })

  it('Medo exige uma fonte visível distinta do alvo e uma nova tentativa encerra apenas o Medo do próprio conjurador', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'fear' } }
    const source = token(1, 'hero')
    const spell: CastDraft = { ...newCastDraft(1, 'fear'), skill: 'arcana', focus: true, targets: [token(1)], fearSource: source }
    expect(prepareCast(board, { ...spell, fearSource: undefined }, caster)).toBeUndefined()
    expect(prepareCast(board, { ...spell, fearSource: token(1) }, caster)).toBeUndefined()
    expect(prepareCast(board, { ...spell, fearSource: token(2) }, caster, wall)).toBeUndefined()
    expect(prepareCast(board, spell, caster, undefined, false, [], new Set([1]))).toBeUndefined()
    const first = { ...rollCast('cast-fear-first', prepareCast(board, spell, caster)!), d20: [19] }
    const started = advance(replay(commands), decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast: first })))!)!
    const current = advance(started, { type: 'spellApply', key: first.key })!
    const active = current.pending!.tactical!
    expect(active.enemies[0]?.conditions).toEqual(['frightened'])
    expect(active.enemies[0]?.effects?.[0]?.spell?.fear).toEqual({ caster: 1, source })
    const second = { ...rollCast('cast-fear-other', prepareCast(active, { ...spell, actor: 2, targets: [token(2)] }, caster)!), d20: [19] }
    const mixed = advance(advance(current, { type: 'spellCheck', cast: second })!, { type: 'spellApply', key: second.key })!
    const nextBoard = { ...mixed.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const next = advance(mixed, { type: 'tactical', board: nextBoard })!
    const retry = { ...rollCast('cast-fear-failed-recast', prepareCast(next.pending!.tactical!, { ...spell, targets: [token(3)] }, caster)!), d20: [1] }
    const failed = advance(advance(next, { type: 'spellCheck', cast: retry })!, { type: 'spellApply', key: retry.key })!
    expect(failed.pending?.tactical?.enemies.map(enemy => enemy.conditions)).toEqual([[], ['frightened'], []])
    expect(failed.pending?.focusedSpells?.map(focus => focus.key)).toEqual([second.key])
  })

  it('Frenesi interrompe a Concentração, impede conjurar e receber Medo, e permite Movimento', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-3': 'fear', 'class-4': 'apoplex' } }
    const victim = token(2, 'hero')
    const ward = rollCast('cast-frenzy-nora-ward', prepareCast(board, { ...newCastDraft(2, 'ward'), focus: true, targets: [victim] }, wizard)!)
    const active = advance(advance(replay(commands), { type: 'spellCheck', cast: ward })!, { type: 'spellApply', key: ward.key })!
    expect(active.pending?.focusedSpells?.map(focus => focus.key)).toEqual([ward.key])
    const frenzy = rollCast('cast-frenzy', prepareCast(active.pending!.tactical!, { ...newCastDraft(1, 'apoplex'), focus: true, targets: [victim] }, caster)!)
    const updated = advance(advance(active, { type: 'spellCheck', cast: frenzy })!, { type: 'spellApply', key: frenzy.key })!
    expect(heroSpellConditionIds(updated.pending?.spellHeroConditions, 2)).toEqual(['berserk'])
    const ready = advance(updated, { type: 'tactical', board: { ...updated.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } } })!
    expect(ready.pending?.focusedSpells?.map(focus => focus.key)).toEqual([frenzy.key])
    const layout = ready.pending!.tactical!
    const wish = rollCast('cast-frenzy-blocked-ward', prepareCast(layout, { ...newCastDraft(2, 'ward'), targets: [victim] }, wizard)!)
    expect(advance(ready, { type: 'spellCheck', cast: wish })).toBeUndefined()
    const fear = rollCast('cast-frenzy-immune-fear', prepareCast(layout, { ...newCastDraft(1, 'fear'), targets: [victim], fearSource: token(1, 'hero') }, caster)!)
    const resisted = advance(advance(ready, { type: 'spellCheck', cast: fear })!, { type: 'spellApply', key: fear.key })!
    expect(heroSpellConditionIds(resisted.pending?.spellHeroConditions, 2)).toEqual(['berserk'])
    const hero = { id: 'lia', name: 'Lia', speed: 35, hp: 4, maxHp: 4, armor: 0, level: 1, luck: 3, fatigue: 0, mana: null, conditionIds: ['berserk' as const] }
    const step: Command = { type: 'combatMove', step: { actor: 2, round: 2, rules: movementRules(hero), mode: 'walk',
      from: { x: 9, y: 8 }, to: { x: 8, y: 8 } } }
    expect(advance(resisted, step)?.pending?.tactical?.tokens.find(marker => marker.id === victim)).toMatchObject({ x: 8, y: 8 })
  })

  it('Hipnotista exige dez pontos de margem e permite à criatura atacar a si mesma uma única vez', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'charm' }, perks: { initial: { id: 'mesmer' } } }
    const spell = { ...newCastDraft(1, 'charm'), skill: 'arcana' as const, circumstance: 'favor' as const, targets: [token(1)] }
    const plan = prepareCast(board, spell, caster)!
    expect(plan.mesmer).toBe(true)
    const prepare = (margin: number) => {
      const cast = { key: 'cast-mesmer', plan, bonus: 5, d20: [plan.difficulty! + margin - 5] }
      expect(cast.d20[0]).toBeLessThan(20)
      return [...commands, { type: 'spellCheck', cast } as const, { type: 'spellApply', key: cast.key } as const]
    }
    expect(replay(prepare(9)).pending?.mesmerOrders).toBeUndefined()
    const history = prepare(10).map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!)
    const active = replay(history)
    expect(active.pending?.mesmerOrders).toEqual([{ source: 'cast-mesmer', token: token(1), round: 1 }])
    const attack: Command = { type: 'mesmerAction', token: token(1), source: 'cast-mesmer',
      decision: { kind: 'attack', target: token(1), key: 'mesmer-self' } }
    expect(advance(active, attack)).toBeUndefined()
    const turn = advance(active, { type: 'tactical', board: active.pending!.tactical!, opposition: { ...initialOpposition, turn: { round: 1, damage: 0 } } })!
    const updated = advance(turn, decodeCommand(JSON.parse(JSON.stringify(attack)))!)!
    expect(updated.pending?.tactical?.enemies[0]?.hp).toBe(8)
    expect(updated.pending?.tactical?.acted?.enemyIds).toEqual([1])
    expect(updated.pending?.mesmerOrders).toBeUndefined()
    expect(advance(updated, attack)).toBeUndefined()
  })

  it('Hipnotista espera a próxima rodada de quem já agiu e limita o movimento ordenado', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'fear' }, perks: { initial: { id: 'mesmer' } } }
    const acted = { ...board, acted: { enemyIds: [1], heroIds: [] } }
    const plan = prepareCast(acted, { ...newCastDraft(1, 'fear'), skill: 'arcana', circumstance: 'favor', fearSource: token(1, 'hero'), targets: [token(1)] }, caster)!
    const cast = { key: 'cast-mesmer-after-turn', plan, bonus: 5, d20: [plan.difficulty! + 5] }
    const active = replay([...commands, { type: 'tactical', board: acted }, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    expect(active.pending?.mesmerOrders?.[0]?.round).toBe(2)
    const next = { ...active.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const turn = advance(active, { type: 'tactical', board: next, opposition: { ...initialOpposition, turn: { round: 2, damage: 0 } } })!
    const marker = linkedToken(next, { id: 1, type: 'creature' })!
    const move = (x: number): Command => ({ type: 'mesmerAction', token: marker.id, source: cast.key,
      decision: { kind: 'move', step: { actor: marker.id, token: true, round: 2, rules: tokenMovementRules(next, marker)!,
        mode: 'walk', from: { x: 3, y: 3 }, to: { x, y: 3 } } } })
    expect(advance(turn, move(8))).toBeUndefined()
    const moved = advance(turn, move(5))!
    expect(linkedToken(moved.pending!.tactical!, { id: 1, type: 'creature' })?.x).toBe(5)
    expect(moved.pending?.tactical?.acted?.enemyIds).toEqual([1])
    expect(moved.pending?.mesmerOrders).toBeUndefined()
  })

  it('guarda no mapa a arma que uma criatura larga por Hipnotista e permite que ela a apanhe depois', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'charm' }, perks: { initial: { id: 'mesmer' } } }
    const armed = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, weapon: 'longsword' } : enemy) }
    const spell = { ...newCastDraft(1, 'charm'), skill: 'arcana' as const, circumstance: 'favor' as const, targets: [token(1)] }
    const control = (layout: GmEncounter, key: string): Command[] => {
      const plan = prepareCast(layout, spell, caster)!
      return [{ type: 'spellCheck', cast: { key, plan, bonus: 5, d20: [plan.difficulty! + 5] } }, { type: 'spellApply', key }]
    }
    const first = replay([...commands, { type: 'tactical', board: armed }, ...control(armed, 'cast-mesmer-drop')])
    const shift = (board: GmEncounter): Command => ({ type: 'tactical', board, opposition: { ...initialOpposition, turn: { round: board.time.round, damage: 0 } } })
    const turn = advance(first, shift(first.pending!.tactical!))!
    const drop: Command = { type: 'mesmerAction', token: token(1), source: 'cast-mesmer-drop', decision: { kind: 'drop', item: { id: 'longsword' } } }
    expect(advance(turn, { ...drop, decision: { kind: 'drop', item: { id: 'shortbow' } } })).toBeUndefined()
    const landed = advance(turn, drop)!
    const ground = landed.pending?.tactical?.tokens.find(marker => marker.item?.id === 'longsword')!
    expect(ground).toMatchObject({ kind: 'object', x: 3, y: 3, allowPassage: true })
    expect(landed.pending?.tactical?.enemies[0]).toMatchObject({ disarmed: true, weapon: undefined })
    const next = { ...landed.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = advance(landed, { type: 'tactical', board: next })!
    const second = control(next, 'cast-mesmer-pickup').reduce((state, command) => advance(state, command)!, ready)
    const choosing = advance(second, shift(second.pending!.tactical!))!
    const pickup: Command = { type: 'mesmerAction', token: token(1), source: 'cast-mesmer-pickup', decision: { kind: 'pickup', target: ground.id } }
    const finished = advance(choosing, decodeCommand(JSON.parse(JSON.stringify(pickup)))!)!
    expect(finished.pending?.tactical?.tokens).not.toContainEqual(ground)
    expect(finished.pending?.tactical?.enemies[0]).toMatchObject({ weapon: 'longsword', disarmed: undefined })
  })

  it('remove uma unidade carregada ao largar e a devolve uma única vez ao apanhar', () => {
    const item = { id: 'dagger' }
    const equipped = { ...wizard, pack: '', purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }] }
    const dropped = changeMesmerInventory(equipped, item, -1)!
    expect(dropped.weapons).toEqual([])
    expect(deriveCharacter(dropped).gear.lines.find(({ key }) => key === 'dagger')?.carried ?? 0).toBe(0)
    expect(changeMesmerInventory(dropped, item, -1)).toBeUndefined()
    const restored = changeMesmerInventory(dropped, item, 1)!
    expect(deriveCharacter(restored).gear.lines.find(({ key }) => key === 'dagger')?.carried).toBe(1)
  })

  it('Invisibilidade permite andar, termina ao usar uma Ação e conserva um estado anterior', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'fade' } }
    const fade = rollCast('cast-fade-ally', prepareCast(board, { ...newCastDraft(1, 'fade'), focus: true,
      targets: [token(2, 'hero')] }, caster)!)
    const current = replay([...commands, { type: 'spellCheck', cast: fade }, { type: 'spellApply', key: fade.key }])
    const hero = { id: 'lia', name: 'Lia', speed: 35, hp: 4, maxHp: 4, armor: 0, level: 1, luck: 3, fatigue: 0, mana: null }
    const step: Command = { type: 'combatMove', step: { actor: 2, round: 1, rules: movementRules(hero), mode: 'walk',
      from: { x: 9, y: 8 }, to: { x: 8, y: 8 } } }
    const moving = advance(current, step)!
    expect(heroSpellConditionIds(moving.pending?.spellHeroConditions, 2)).toEqual(['invisible'])
    const ward = rollCast('cast-ally-ward-visible', prepareCast(moving.pending!.tactical!,
      { ...newCastDraft(2, 'ward'), targets: [token(2, 'hero')] }, { ...wizard, name: 'Lia' })!)
    const acted = advance(advance(moving, { type: 'spellCheck', cast: ward })!, { type: 'spellApply', key: ward.key })!
    expect(acted.pending?.focusedSpells).toEqual([])
    expect(heroSpellConditionIds(acted.pending?.spellHeroConditions, 2)).toEqual([])
    const manual = { ...wizard, tracking: { ...wizard.tracking, conditions: [{ id: 'invisible' as const, note: 'Poção' }] } }
    expect(withHeroSpellConditions(manual, acted.pending?.spellHeroConditions, 2)).toEqual(manual)
  })

  it('aplica Cego e muda a cor de um objeto pela mesma Rajada Cromática', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'color' } }
    const door: GmToken = { id: 100, kind: 'object', name: 'Porta da cripta', symbol: 'door', color: 'walnut', x: 2, y: 1 }
    const initial = { ...board, tokens: [...board.tokens, door] }
    const draft: CastDraft = { ...newCastDraft(1, 'color'), skill: 'arcana', steps: 1, focus: true,
      objectColor: 'cyan', targets: [token(1), door.id] }
    const cast = { ...rollCast('cast-color', prepareCast(initial, draft, caster)!), d20: [19] }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial },
      decodeCommand({ type: 'spellCheck', cast })!, { type: 'spellApply', key: cast.key }])
    const current = state.pending!
    expect(current.tactical?.enemies[0]?.conditions).toEqual(['blinded'])
    expect(current.objectTints).toMatchObject([{ token: door.id, color: 'cyan' }])
    expect(current.tactical?.tokens.find(marker => marker.id === door.id)?.color).toBe('walnut')
    const after = advance(state, { type: 'focusDrop', source: cast.key })!.pending!
    expect(after.tactical?.enemies[0]?.conditions).toEqual([])
    expect(after.objectTints).toBeUndefined()
  })

  it('deixa Confusão no crítico enquanto durar o encontro e respeita a imunidade do bestiário', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'confuse' } }
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 2 ? { ...enemy, profileId: 'dungeonheart' } : enemy) }
    const draft: CastDraft = { ...newCastDraft(1, 'confuse'), skill: 'arcana', steps: 1, focus: true, targets: [token(1), token(2)] }
    const cast = { ...rollCast('cast-confuse', prepareCast(initial, draft, caster)!), d20: [20] }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }, { type: 'spellCheck', cast },
      { type: 'spellDamage', key: cast.key, damage: { dice: [], benefit: 'spell' } }, { type: 'spellApply', key: cast.key }])
    expect(state.pending?.focusedSpells).toEqual([])
    expect(state.pending?.tactical?.enemies[0]).toMatchObject({ conditions: ['confused'], effects: [{ spell: { continual: true } }] })
    expect(state.pending?.tactical?.enemies[1]?.conditions).toEqual([])
    const next = { ...state.pending!.tactical!, time: { ...initial.time, round: 8 } }
    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board: next })))!
    expect(advance(state, command)?.pending?.tactical?.enemies[0]?.conditions).toEqual(['confused'])
  })

  it('Restauração encerra a Cegueira cromática e bloqueia novas aplicações durante a Concentração', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'color' } }
    const recipient = token(2, 'hero')
    const color = { ...newCastDraft(1, 'color'), targets: [recipient] }
    const blinded = rollCast('cast-ally-color', prepareCast(board, color, caster)!)
    const active: Command[] = [...commands, { type: 'spellCheck', cast: blinded }, { type: 'spellApply', key: blinded.key }]
    const before = replay(active)
    const healingCaster = { ...wizard, name: 'Lia' }
    const cleanse = rollCast('cast-ally-cure', prepareCast(before.pending!.tactical!,
      { ...newCastDraft(2, 'cure'), targets: [recipient], focus: true }, healingCaster)!)
    const recovered = replay([...active, { type: 'spellCheck', cast: cleanse }, { type: 'spellApply', key: cleanse.key }])
    expect(heroSpellConditionIds(recovered.pending?.spellHeroConditions, 2)).toEqual([])
    expect([...protectedConditions(recovered.pending?.spellProtections, recipient)]).toEqual(['blinded', 'sickened'])
    const end = advance(recovered, { type: 'focusDrop', source: cleanse.key })!
    expect(protectedConditions(end.pending?.spellProtections, recipient).size).toBe(0)
    const resume = (origin: typeof recovered) => {
      const current = { ...origin.pending!.tactical!, acted: undefined, time: { round: 2, shift: 0, scene: 0 } }
      const next = advance(origin, { type: 'tactical', board: current })!
      const retry = rollCast('cast-ally-recolor', prepareCast(current, color, caster)!)
      return advance(advance(next, { type: 'spellCheck', cast: retry })!, { type: 'spellApply', key: retry.key })!
    }
    expect(heroSpellConditionIds(resume(recovered).pending?.spellHeroConditions, 2)).toEqual([])
    expect(heroSpellConditionIds(resume(end).pending?.spellHeroConditions, 2)).toEqual(['blinded'])
  })

  it('Calmaria remove só os estados previstos e protege a criatura até a rodada seguinte', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'hymn' } }
    const initial: GmEncounter = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1
      ? { ...enemy, conditions: ['confused', 'frightened', 'sickened'] } : enemy) }
    const draft: CastDraft = { ...newCastDraft(1, 'hymn'), skill: 'arcana', targets: [token(1)] }
    const cast = { ...rollCast('cast-hymn', prepareCast(initial, draft, caster)!), d20: [19] }
    const cleaned = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    expect(cleaned.pending?.tactical?.enemies[0]?.conditions).toEqual(['sickened'])
    expect(protectedConditions(cleaned.pending?.spellProtections, token(1)).has('charmed')).toBe(true)
    const boardEdit: GmEncounter = { ...cleaned.pending!.tactical!, enemies: cleaned.pending!.tactical!.enemies.map(enemy => enemy.id === 1
      ? { ...enemy, conditions: ['sickened', 'charmed'] } : enemy) }
    expect(advance(cleaned, { type: 'tactical', board: boardEdit })?.pending?.tactical?.enemies[0]?.conditions).toEqual(['sickened'])
    const next = { ...boardEdit, time: { ...boardEdit.time, round: 2 } }
    expect(advance(cleaned, { type: 'tactical', board: next })?.pending?.tactical?.enemies[0]?.conditions).toEqual(['sickened', 'charmed'])
  })

  it('gasta Mana para ampliar (Des)Acelerar e usa a nova Velocidade ao validar o movimento', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'tempo' } }
    const recipient = token(2, 'hero')
    const draft = { ...newCastDraft(1, 'tempo'), tempo: 'faster' as const, effect: 1, targets: [recipient] }
    const plan = prepareCast(board, draft, caster)!
    expect(plan).toMatchObject({ price: 1, tempo: 'faster' })
    const cast = rollCast('cast-tempo-ally', plan)
    const state = replay([...commands, decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast })))!,
      { type: 'spellApply', key: cast.key }])
    const rules = movementRules({ id: 'lia', name: 'Lia', speed: 35, hp: 4, maxHp: 4, armor: 0, level: 1, luck: 3, fatigue: 0, mana: null })
    const step: Command = { type: 'combatMove', step: { actor: 2, round: 1, rules, mode: 'walk',
      from: { x: 9, y: 8 }, to: { x: 0, y: 8 } } }
    expect(advance(replay(commands), step)).toBeUndefined()
    expect(advance(state, step)?.pending?.movement?.spent[2]?.used).toBe(45)
    const next = advance(state, { type: 'tactical', board: { ...state.pending!.tactical!, time: { ...board.time, round: 2 } } })!
    expect(spellSpeed(next.pending?.spellSpeeds, recipient)).toBe(0)
  })

  it('ativa e encerra a mudança de Velocidade quando um aliado cruza uma área sustentada', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'tempo' } }
    const draft: CastDraft = { ...newCastDraft(1, 'tempo'), delivery: 'cube', point: { x: 2, y: 1 }, focus: true, areaFocus: true }
    const cast = rollCast('cast-tempo-area', prepareCast(board, draft, caster)!)
    const active = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    const recipient = token(2, 'hero')
    const stage = active.pending!.tactical!
    const enter = { ...stage, tokens: stage.tokens.map(marker => marker.id === recipient ? { ...marker, ...draft.point } : marker) }
    const inside = advance(active, { type: 'tactical', board: enter })!
    expect(spellSpeed(inside.pending?.spellSpeeds, recipient)).toBe(5)
    expect(spellSpeed(advance(inside, { type: 'tactical', board: stage })?.pending?.spellSpeeds, recipient)).toBe(0)
    expect(spellSpeed(advance(inside, { type: 'focusDrop', source: cast.key })?.pending?.spellSpeeds, recipient)).toBe(0)
  })

  it('mantém o crítico de Desacelerar por seis rodadas e exige um teste válido para aplicá-lo', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'tempo' } }
    const draft = { ...newCastDraft(1, 'tempo'), tempo: 'slower' as const, skill: 'arcana' as const, targets: [token(1)], focus: true }
    const cast = { ...rollCast('cast-tempo-critical', prepareCast(board, draft, caster)!), d20: [20] }
    const state = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellDamage', key: cast.key, damage: { dice: [], benefit: 'spell' } },
      { type: 'spellApply', key: cast.key }])
    expect(state.pending?.focusedSpells).toEqual([])
    expect(state.pending?.spellSpeeds?.[0]).toMatchObject({ token: token(1), feet: -5, duration: { lastRound: 6 } })
    const phase = (round: number) => ({ type: 'tactical' as const, board: { ...state.pending!.tactical!, time: { ...board.time, round } } })
    expect(spellSpeed(advance(state, phase(6))?.pending?.spellSpeeds, token(1))).toBe(-5)
    expect(spellSpeed(advance(state, phase(7))?.pending?.spellSpeeds, token(1))).toBe(0)
    const miss = { ...cast, d20: [1] }
    expect(replay([...commands, { type: 'spellCheck', cast: miss }, { type: 'spellApply', key: miss.key }]).pending?.spellSpeeds).toBeUndefined()
  })

  it('Congelar pelo Glifo torna a água transitável até o efeito acabar', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'freeze' } }
    const point = { x: 8, y: 8 }
    const draft: CastDraft = { ...newCastDraft(1, 'freeze'), delivery: 'glyph', mode: 'effect', focus: true, point }
    const key = 'cast-ice-glyph'
    const pending = replay([...commands, { type: 'combatTerrain', point, terrain: 'water' }])
    const rules = movementRules({ id: 'lia', name: 'Lia', speed: 5, hp: 4, maxHp: 4, armor: 0, level: 1, luck: 3, fatigue: 0, mana: null })
    const step: Command = { type: 'combatMove', step: { actor: 2, round: 1, rules, mode: 'walk',
      from: { x: 9, y: 8 }, to: point } }
    expect(advance(pending, step)).toBeUndefined()
    const glyph = prepareGlyph(board, caster, { ...draft, focus: false }, key, [])!
    const placed = advance(advance(pending, { type: 'glyphPrepare', glyph })!, { type: 'glyphApply', key })!
    const cast = rollCast('cast-ice-glyph-release', prepareCast(placed.pending!.tactical!, { ...draft, glyph: key }, caster)!)
    const active = advance(advance(placed, { type: 'spellCheck', cast })!, { type: 'spellApply', key: cast.key })!
    expect(active.pending?.movement).toMatchObject({ terrain: { '8,8': 'water' }, frozenWater: ['8,8'] })
    expect(advance(active, step)?.pending?.movement?.spent[2]?.used).toBe(5)
    const ended = advance(active, { type: 'focusDrop', source: cast.key })!
    expect(ended.pending?.movement?.frozenWater).toBeUndefined()
    expect(advance(ended, step)).toBeUndefined()
  })

  it('aplica Congelar continuamente no crítico e separa dano, efeito no ser e criação de gelo', () => {
    const caster = { ...holdCaster, spells: { ...wizard.spells, 'class-4': 'freeze' } }
    const draft = { ...newCastDraft(1, 'freeze'), skill: 'arcana' as const, targets: [token(1)] }
    const direct = (selection: CastDraft, key: string, d20: number) => ({ ...rollCast(key, prepareCast(board, selection, caster)!), d20: [d20] })
    const frost = direct({ ...draft, mode: 'effect', focus: true }, 'cast-freeze-critical', 20)
    const critical = replay([...commands, { type: 'spellCheck', cast: frost },
      { type: 'spellDamage', key: frost.key, damage: { dice: [], benefit: 'spell' } }, { type: 'spellApply', key: frost.key }])
    const later = advance(critical, { type: 'tactical', board: { ...critical.pending!.tactical!, time: { ...board.time, round: 10 } } })!
    expect(later.pending?.spellSpeeds?.[0]).toMatchObject({ token: token(1), feet: -10, continual: true })
    expect(later.pending?.focusedSpells).toEqual([])
    const ice = direct({ ...draft, mode: 'effect', freezeIce: true }, 'cast-create-ice', 19)
    expect(replay([...commands, { type: 'spellCheck', cast: ice }, { type: 'spellApply', key: ice.key }]).pending?.spellSpeeds).toBeUndefined()
    const harm = direct(draft, 'cast-freeze-harm', 19)
    const damaged = replay([...commands, { type: 'spellCheck', cast: harm },
      { type: 'spellDamage', key: harm.key, damage: { dice: [[4]] } }, { type: 'spellApply', key: harm.key }])
    expect(damaged.pending?.tactical?.enemies[0]?.hp).toBe(7)
    expect(damaged.pending?.spellSpeeds).toBeUndefined()
  })

  it('soma todos os DV de Sono, somando +1 ao nível efetivo, e preserva o total no histórico', () => {
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'bear' } : enemy) }
    const selected = { ...newCastDraft(1, 'sleep'), skill: 'arcana' as const, targets: [token(1), token(2)], steps: 1 }
    expect(prepareCast(initial, selected, sleepCaster)).toBeUndefined()
    const plan = prepareCast(initial, { ...selected, effect: 1 }, sleepCaster)!
    expect(plan).toMatchObject({ price: 1, sleep: { level: 4, partyLevels: [4, null] } })
    const cast = { ...rollCast('cast-sleep-hd', plan), d20: [19] }
    const read = decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast })))!
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }, read, { type: 'spellApply', key: cast.key }])
    expect(state.pending?.tactical?.enemies.map(enemy => enemy.conditions)).toEqual([['unconscious'], ['unconscious'], []])
    const unknown = { ...initial, enemies: initial.enemies.map(enemy => enemy.id === 2 ? { ...enemy, profileId: undefined } : enemy) }
    const unknownPlan = prepareCast(unknown, { ...selected, effect: 1 }, sleepCaster)!
    expect(applyCastToBoard(unknown, { ...cast, plan: unknownPlan }).enemies.every(enemy => !enemy.conditions.length)).toBe(true)
  })

  it('não escolhe um subconjunto quando os alvos de uma área de Sono excedem o limite', () => {
    const initial = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, profileId: 'bear' })) }
    const selected = { ...newCastDraft(1, 'sleep'), skill: 'arcana' as const, delivery: 'sphere' as const,
      point: { x: 3, y: 3 }, steps: 1 }
    const plan = prepareCast(initial, selected, sleepCaster)!
    expect(plan.targets.map(target => target.token)).toEqual(expect.arrayContaining([token(1), token(2)]))
    const result = applyCastToBoard(initial, { ...rollCast('cast-sleep-over', plan), d20: [19] })
    expect(result.enemies.every(enemy => !enemy.conditions.length)).toBe(true)
  })

  it('acorda cada alvo ferido e preserva Inconsciente registrado por outra fonte', () => {
    const initial: GmEncounter = { ...board, enemies: board.enemies.map(enemy =>
      enemy.id === 2 ? { ...enemy, conditions: ['unconscious'] } : enemy) }
    const selected = { ...newCastDraft(1, 'sleep'), skill: 'arcana' as const, focus: true, steps: 1, targets: [token(1), token(2)] }
    const cast = { ...rollCast('cast-sleep-harm', prepareCast(initial, selected, sleepCaster)!), d20: [19] }
    const history: Command[] = [...commands.slice(0, -1), { type: 'tactical', board: initial },
      { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    const campaign: CampaignRecord = { id: 'sleep', name: 'Sono', archived: false, commands: history }
    const before = replay(history).pending!.tactical!
    const damaged = { ...before, enemies: before.enemies.map(enemy => enemy.id <= 2 ? { ...enemy, hp: enemy.hp - 1 } : enemy) }
    const first = append(campaign, { type: 'tactical', board: damaged })!
    const after = replay(first.commands).pending!
    expect(after.tactical?.enemies.map(enemy => enemy.conditions)).toEqual([[], ['unconscious'], []])
    expect(after.focusedSpells?.[0]?.releasedTargets).toEqual([token(1), token(2)])
    const healed = { ...after.tactical!, enemies: after.tactical!.enemies.map(enemy => ({ ...enemy, hp: 10 })) }
    const second = append(first, { type: 'tactical', board: healed })!
    expect(replay(second.commands).pending?.focusedSpells?.[0]?.releasedTargets).toEqual([token(1), token(2)])
  })

  it('exige Ação e alcance de toque para acordar um aliado e registra no histórico', () => {
    const nearby = { ...board, tokens: board.tokens.map(marker => marker.heroId === 2 ? { ...marker, x: 1, y: 4 } : marker) }
    const key = 'cast-sleep-ally'
    const draft = { ...newCastDraft(1, 'sleep'), delivery: 'glyph' as const, point: { x: 1, y: 4 } }
    const pending = replay([...commands.slice(0, -1), { type: 'tactical', board: nearby }])
    const glyph = prepareGlyph(nearby, sleepCaster, { ...draft, focus: true }, 'cast-glyph', [])!
    const staged = advance(advance(pending, { type: 'glyphPrepare', glyph })!, { type: 'glyphApply', key: glyph.key })!
    const atRoundTwo = { ...staged.pending!.tactical!, time: { ...nearby.time, round: 2 }, acted: undefined }
    const fresh = advance(staged, { type: 'tactical', board: atRoundTwo })!
    const cast = rollCast(key, prepareCast(atRoundTwo, { ...draft, glyph: glyph.key }, sleepCaster, undefined, false, [4, 1])!)
    const sleeping = advance(fresh, { type: 'spellCheck', cast })
    expect(sleeping).toBeDefined()
    const asleep = advance(sleeping!, { type: 'spellApply', key })!
    expect(heroSpellConditionIds(asleep.pending?.spellHeroConditions, 2)).toEqual(['unconscious'])
    const wake = decodeCommand({ type: 'wakeSleeper', actor: 1, target: token(2, 'hero') })!
    expect(advance(asleep, { ...wake, actor: 2 } as Command)).toBeUndefined()
    const farAway = { ...asleep, pending: { ...asleep.pending!, tactical: {
      ...asleep.pending!.tactical!, tokens: asleep.pending!.tactical!.tokens.map(marker => marker.heroId === 1 ? { ...marker, x: 8 } : marker),
    } } }
    expect(advance(farAway, wake)).toBeUndefined()
    const diagonal = { ...asleep.pending!.tactical!, tokens: asleep.pending!.tactical!.tokens.map(marker =>
      marker.heroId === 2 ? { ...marker, x: 2 } : marker) }
    const corner = combatTerrain(diagonal, combatTerrain(diagonal, undefined, { x: 2, y: 3 }, 'wall'), { x: 1, y: 4 }, 'wall')
    expect(advance({ ...asleep, pending: { ...asleep.pending!, tactical: diagonal, movement: corner } }, wake)).toBeUndefined()
    const awake = advance(asleep, wake)!
    expect(heroSpellConditionIds(awake.pending?.spellHeroConditions, 2)).toEqual([])
    expect(awake.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(awake, wake)).toBeUndefined()
  })

  it('aplica o nível efetivo de Imobilizar aos DV do bestiário e ao nível de um protagonista', () => {
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'spider-giant' } : enemy) }
    const draft = { ...newCastDraft(1, 'hold'), skill: 'arcana' as const, targets: [token(1)] }
    expect(prepareCast(initial, { ...draft, effect: 1 }, holdCaster)).toBeUndefined()
    const plan = prepareCast(initial, { ...draft, effect: 2 }, holdCaster)!
    expect(plan).toMatchObject({ hold: { level: 4 }, price: 2 })
    const cast = { ...rollCast('cast-hold-hd', plan), d20: [19] }
    expect(applyCastToBoard(initial, cast).enemies[0]).toMatchObject({ hp: 10, conditions: ['paralyzed'] })
    const ally = { ...draft, targets: [token(2, 'hero')] }
    expect(prepareCast(initial, ally, holdCaster, undefined, false, [4, 5])).toBeUndefined()
    const heldAlly = rollCast('cast-hold-ally', prepareCast(initial, { ...ally, effect: 1 }, holdCaster, undefined, false, [4, 5])!)
    const state = replay([...commands, { type: 'spellCheck', cast: heldAlly }, { type: 'spellApply', key: heldAlly.key }])
    expect(heroSpellConditionIds(state.pending?.spellHeroConditions, 2)).toEqual(['paralyzed'])
  })

  it('conserva o crítico de Imobilizar por seis rodadas e respeita a imunidade ao estado', () => {
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'mermaid' }
      : enemy.id === 2 ? { ...enemy, profileId: 'golem-flesh' } : enemy) }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }])
    const plan = prepareCast(initial, { ...newCastDraft(1, 'hold'), skill: 'arcana', focus: true, steps: 1, targets: [token(1), token(2)] },
      { ...archwizard, spells: { ...archwizard.spells, 'class-4': 'hold' } })!
    const cast = { ...rollCast('cast-hold-critical', plan), d20: [20] }
    const roll = advance(state, { type: 'spellCheck', cast })!
    const critical = advance(roll, { type: 'spellDamage', key: cast.key, damage: { dice: [], benefit: 'spell' } })!
    const done = advance(critical, { type: 'spellApply', key: cast.key })!
    const tactical = done.pending!.tactical!
    expect(done.pending?.focusedSpells).toEqual([])
    expect(tactical.enemies.map(({ conditions }) => conditions)).toEqual([['paralyzed'], [], []])
    expect(tactical.enemies[0]?.effects?.[0]?.spell?.lastRound).toBe(6)
    const atRound = (round: number) => decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board: { ...tactical, time: { ...tactical.time, round } } })))!
    const last = advance(done, atRound(6))!
    expect(last.pending?.tactical?.enemies[0]?.conditions).toEqual(['paralyzed'])
    expect(advance(last, atRound(7))?.pending?.tactical?.enemies[0]?.conditions).toEqual([])
  })

  it('fixa um objeto e só libera a alteração depois de falhar no teste de Concentração', () => {
    const door: GmToken = { id: 100, kind: 'object', name: 'Porta da cripta', symbol: 'door', color: 'walnut', x: 2, y: 2 }
    const initial = { ...board, tokens: [...board.tokens, door] }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }])
    const plan = prepareCast(initial, { ...newCastDraft(1, 'hold'), focus: true, targets: [door.id] }, holdCaster)!
    const cast = rollCast('cast-hold-door', plan)
    const checking = advance(state, { type: 'spellCheck', cast })!
    const locked = advance(checking, { type: 'spellApply', key: cast.key })!
    const focus = locked.pending!.focusedSpells![0]!
    const where = { x: 3, y: 2 }
    const move = { type: 'combatDisplace', move: { token: door.id, round: 1, from: door, to: where, mode: 'forced' } } as const
    expect(advance(locked, move)).toBeUndefined()
    const actor = applyCastToSheet(holdCaster, cast, true, 0)!
    const upkeep = prepareFocusUpkeep(locked.pending!.tactical!, focus,
      { key: focus.key, damage: 0, spendLuck: false, action: false, object: door.id }, actor)!
    expect(upkeep).toMatchObject({ price: 0, upkeep: { object: door.id } })
    const attempt = (from: ReturnType<typeof replay>, face: number) => {
      const test = { ...rollCast('cast-door-' + face, upkeep), d20: [face] }
      return advance(advance(from, { type: 'spellCheck', cast: test })!, { type: 'spellApply', key: test.key })!
    }
    const held = attempt(locked, 19)
    expect(advance(held, move)).toBeUndefined()
    const opened = attempt(held, 1)
    expect(opened.pending?.objectHolds).toBeUndefined()
    expect(advance(opened, move)?.pending?.tactical?.tokens.find(marker => marker.id === door.id)).toMatchObject(where)
  })

  it('aplica Imobilizar pelo Glifo com amplificação apenas no disparo', () => {
    const point = { x: 3, y: 3 }
    const draft: CastDraft = { ...newCastDraft(1, 'hold'), delivery: 'glyph', point, skill: 'arcana' }
    const key = 'cast-hold-glyph'
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'bear' } : enemy) }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }])
    const prepared = advance(state, { type: 'glyphPrepare', glyph: prepareGlyph(initial, holdCaster, draft, key, [])! })!
    const placed = advance(prepared, { type: 'glyphApply', key })!
    expect(placed.pending?.tactical?.enemies[0]?.conditions).toEqual([])
    const plan = prepareCast(placed.pending!.tactical!, { ...draft, glyph: key, effect: 1 }, holdCaster)!
    expect(plan.price).toBe(1)
    const cast = { ...rollCast('cast-hold-glyph-trigger', plan), d20: [19] }
    const result = advance(advance(placed, { type: 'spellCheck', cast })!, { type: 'spellApply', key: cast.key })!
    expect(result.pending?.glyphs).toEqual([])
    expect(result.pending?.tactical?.enemies[0]).toMatchObject({ hp: 10, conditions: ['paralyzed'] })
  })
  it('aplica Relâmpago sem dano, conserva Atordoado preexistente e respeita a imunidade a Choque', () => {
    const targetIds = [token(1), token(2), token(3)]
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 2 ? { ...enemy, conditions: ['dazed' as const] }
      : enemy.id === 3 ? { ...enemy, profileId: 'mermaid' } : enemy) }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }])
    const caster = { ...archwizard, spells: { ...archwizard.spells, 'class-4': 'zap' } }
    const plan = prepareCast(initial, { ...newCastDraft(1, 'zap'), mode: 'effect', skill: 'arcana', steps: 2, targets: targetIds }, caster)!
    const cast = { ...rollCast('cast-zap-room', plan), d20: [19] }
    const prepared = advance(state, { type: 'spellCheck', cast })!
    const resolved = advance(prepared, { type: 'spellApply', key: cast.key })!
    const live = resolved.pending!.tactical!
    expect(live.enemies.map(({ hp, conditions }) => ({ hp, conditions }))).toEqual([
      { hp: 10, conditions: ['dazed'] }, { hp: 10, conditions: ['dazed'] }, { hp: 10, conditions: [] },
    ])
    const hero: HeroLink = { id: 'iria', name: 'Iria', level: 10, hp: 4, maxHp: 4, speed: 30, fatigue: 0, mana: 4, luck: 4 }
    const foes = oppositionTargets(live, [hero])
    const enemy = live.enemies[0]!
    expect(planEnemy(live, enemy, foes)).toMatchObject({ kind: 'move', steps: 1 })
    const next = advance(resolved, { type: 'tactical', board: { ...live, time: { ...live.time, round: 2 } } })!
    expect(next.pending!.tactical!.enemies.map(({ conditions }) => conditions)).toEqual([[], ['dazed'], []])
  })

  it('aplica Paralisado no crítico escolhido de Relâmpago e encerra o efeito ao perder Concentração', () => {
    const draft = { ...newCastDraft(1, 'zap'), mode: 'effect' as const, focus: true, skill: 'arcana' as const, targets: [token(1)] }
    const cast = { ...rollCast('cast-zap-critical', prepareCast(board, draft, archwizard)!), d20: [20] }
    const history: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellDamage', key: cast.key, damage: { dice: [], benefit: 'spell' } },
      { type: 'spellApply', key: cast.key }]
    const critical = replay(history.map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!))
    const tactical = critical.pending!.tactical!
    expect(tactical.enemies[0]).toMatchObject({ hp: 10, conditions: ['paralyzed'] })
    expect(activeEnemy(tactical.enemies[0]!)).toBe(false)
    const nextRound = advance(critical, { type: 'tactical', board: { ...tactical, time: { ...tactical.time, round: 2 } } })!
    expect(activeEnemy(nextRound.pending!.tactical!.enemies[0]!)).toBe(false)
    const released = advance(nextRound, { type: 'focusDrop', source: cast.key })!
    expect(activeEnemy(released.pending!.tactical!.enemies[0]!)).toBe(true)
    expect(released.pending!.tactical!.enemies[0]!.effects).toEqual([])
  })

  it('atualiza o estado de Relâmpago ao deslocar um alvo para fora e de volta ao cubo sustentado', () => {
    const point = { x: 3, y: 3 }
    const draft = { ...newCastDraft(1, 'zap'), mode: 'effect' as const, delivery: 'cube' as const,
      point, focus: true, areaFocus: true as const, skill: 'arcana' as const }
    const cast = { ...rollCast('cast-zap-area', prepareCast(board, draft, archwizard)!), d20: [19] }
    const resolved = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    expect(resolved.pending?.tactical?.enemies[0]?.conditions).toEqual(['dazed'])
    const out = { x: 2, y: 2 }
    const displaced = advance(resolved, { type: 'combatDisplace', move: { token: token(1), from: point, to: out, round: 1, mode: 'forced' } })!
    expect(displaced.pending?.tactical?.enemies[0]?.conditions).toEqual([])
    const returned = advance(displaced, { type: 'combatDisplace', move: { token: token(1), from: out, to: point, round: 1, mode: 'forced' } })!
    expect(returned.pending?.tactical?.enemies[0]?.conditions).toEqual(['dazed'])
  })

  it('dispara Relâmpago pelo Glifo e confere a imunidade a Atordoado do Rimehorn', () => {
    const point = { x: 3, y: 3 }
    const draft: CastDraft = { ...newCastDraft(1, 'zap'), mode: 'effect', delivery: 'glyph', point, skill: 'arcana' }
    const key = 'cast-zap-glyph'
    const initial = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'rimehorn' } : enemy) }
    const state = replay([...commands.slice(0, -1), { type: 'tactical', board: initial }])
    const prepare = advance(state, { type: 'glyphPrepare', glyph: prepareGlyph(initial, archwizard, draft, key, [])! })!
    const ready = advance(prepare, { type: 'glyphApply', key })!
    const plan = prepareCast(ready.pending!.tactical!, { ...draft, glyph: key }, archwizard)!
    expect(plan.targets).toContainEqual({ token: token(1), relation: 'ordinary' })
    const cast = { ...rollCast('cast-zap-trigger', plan), d20: [19] }
    const checking = advance(ready, { type: 'spellCheck', cast })!
    const triggered = advance(checking, { type: 'spellApply', key: cast.key })!
    expect(triggered.pending?.glyphs).toEqual([])
    expect(triggered.pending?.tactical?.enemies[0]).toMatchObject({ hp: 10, conditions: [] })
  })

  it('cobra uma Ação para mover um herói atordoado por Relâmpago até a próxima rodada', () => {
    const marker = linkedToken(board, { id: 2, type: 'hero' })!
    const cast = rollCast('cast-zap-hero', prepareCast(board, { ...newCastDraft(1, 'zap'), mode: 'effect', targets: [marker.id] }, archwizard)!)
    const state = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    const effects = state.pending!.spellHeroConditions
    expect(heroSpellConditionIds(effects, 2)).toEqual(['dazed'])
    expect(withHeroSpellConditions(wizard, effects, 2).tracking?.conditions).toEqual([{ id: 'dazed', note: '' }])
    const hero: HeroLink = { id: 'lia', name: 'Lia', level: 1, hp: 4, maxHp: 4, speed: 30, fatigue: 0, mana: null, luck: 4 }
    const step = { actor: 2, round: 1, from: { x: 9, y: 8 }, to: { x: 8, y: 8 }, mode: 'walk' as const, rules: movementRules(hero) }
    expect(advance(state, { type: 'combatMove', step })).toBeUndefined()
    const action = advance(state, { type: 'combatMove', step: { ...step, rules: movementRules({ ...hero, conditionIds: ['dazed'] }) } })!
    expect(action.pending?.tactical?.acted?.heroIds).toContain(2)
    const tactical = action.pending!.tactical!
    const renewed = advance(action, { type: 'tactical', board: { ...tactical, acted: undefined, time: { ...tactical.time, round: 2 } } })!
    expect(heroSpellConditionIds(renewed.pending?.spellHeroConditions, 2)).toEqual([])
  })

  it('cobra uma Ação para manter Concentração sobre um aliado quando o conjurador está Atordoado', () => {
    const cast = rollCast('cast-blink-focus', prepareCast(board, { ...newCastDraft(1, 'blink'), targets: [token(2, 'hero')], focus: true }, archwizard)!)
    const focused = replay([...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }])
    const second = { ...board, time: { ...board.time, round: 2 } }
    const state = advance(focused, { type: 'tactical', board: second })!
    const focus = state.pending!.focusedSpells![0]!
    expect(nextFocusReview(second, focus)).toBeUndefined()
    expect(nextFocusReview(second, focus, undefined, true)).toMatchObject({ cost: 0, check: false })
    const caster = applyCastToSheet(archwizard, cast, true, 0)!
    const dazed = { ...caster, tracking: { ...caster.tracking, conditions: [{ id: 'dazed' as const, note: '' }] } }
    const selection = { key: focus.key, damage: 0, spendLuck: false, action: true }
    expect(prepareFocusUpkeep(second, focus, { ...selection, action: false }, dazed)).toBeUndefined()
    const upkeep = rollCast('cast-focus-action', prepareFocusUpkeep(second, focus, selection, dazed)!)
    const pending = advance(state, { type: 'spellCheck', cast: upkeep })!
    const resolved = advance(pending, { type: 'spellApply', key: upkeep.key })!
    expect(resolved.pending?.tactical?.acted?.heroIds).toContain(1)
    expect(resolved.pending?.movement?.spent[1]?.usedAction).toBe(true)
    expect(nextFocusReview(resolved.pending!.tactical!, resolved.pending!.focusedSpells![0]!, undefined, true)).toBeUndefined()
  })
  it.each([false, true])('concede Teletransporte após a conjuração e respeita a duração com foco=%s', focus => {
    const marker = linkedToken(board, { id: 1, type: 'hero' })!
    const plan = prepareCast(board, { ...newCastDraft(1, 'blink'), targets: [marker.id], focus }, archwizard)!
    const cast = rollCast('cast-blink-test', plan)
    const castCommands: Command[] = [...commands, { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    const active = replay(castCommands)
    expect(blinkSpellActive(active.pending!.tactical!, active.pending!, marker)).toBe(true)
    const hero: HeroLink = { id: 'iria', name: 'Iria', level: 10, hp: 4, maxHp: 4, speed: 30, fatigue: 0, mana: 4, luck: 4 }
    const rules = movementRules(hero, true)
    const move = { type: 'combatMove', step: { actor: 1, round: 1, from: { x: 1, y: 3 }, to: { x: 4, y: 3 }, rules, mode: 'blink' } } as const
    expect(advance(replay(commands), move)).toBeUndefined()
    const obstructed = advance(active, { type: 'combatTerrain', point: { x: 2, y: 3 }, terrain: 'wall' })!
    expect(advance(obstructed, move)).toBeUndefined()
    expect(advance(active, { ...move, step: { ...move.step, to: { x: 3, y: 3 } } })).toBeUndefined()
    expect(advance(active, { ...move, step: { ...move.step, to: { x: 9, y: 3 } } })).toBeUndefined()
    const moved = advance(active, decodeCommand(JSON.parse(JSON.stringify(move)))!)!
    expect(linkedToken(moved.pending!.tactical!, { id: 1, type: 'hero' })).toMatchObject({ x: 4, y: 3 })
    expect(moved.pending?.movement?.spent[1]).toEqual({ used: 0, skippedMove: true })
    expect(movementAllowance(moved.pending!.tactical!, moved.pending!.movement, 1, rules)).toMatchObject({ walk: false, blink: false })
    const walked = advance(active, { ...move, step: { ...move.step, mode: 'walk', to: { x: 2, y: 3 } } })!
    expect(movementAllowance(walked.pending!.tactical!, walked.pending!.movement, 1, rules).blink).toBe(false)
    const nextBoard = { ...moved.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } }
    const next = advance(moved, { type: 'tactical', board: nextBoard })!
    expect(blinkSpellActive(nextBoard, next.pending!, marker)).toBe(focus)
    if (focus) {
      const ended = advance(next, { type: 'focusDrop', source: cast.key })!
      expect(blinkSpellActive(nextBoard, ended.pending!, marker)).toBe(false)
      expect(endedCombatFocus(castCommands, ended.pending!.focusedSpells).get(cast.key)).toBe('blink')
    }
  })

  it('concede Teletransporte pelo Glifo somente depois do disparo', () => {
    const marker = linkedToken(board, { id: 1, type: 'hero' })!
    const point = { x: marker.x, y: marker.y }
    const draft: CastDraft = { ...newCastDraft(1, 'blink'), delivery: 'glyph', point }
    const key = 'cast-blink-glyph'
    const glyph = prepareGlyph(board, archwizard, draft, key, [])!
    const initial = replay(commands)
    const preparing = advance(initial, { type: 'glyphPrepare', glyph })!
    const prepared = advance(preparing, { type: 'glyphApply', key })!
    const tactical = prepared.pending!.tactical!
    expect(blinkSpellActive(tactical, prepared.pending!, marker)).toBe(false)
    const cast = rollCast('cast-blink-trigger', prepareCast(tactical, { ...draft, glyph: key }, archwizard)!)
    const ready = advance(prepared, { type: 'spellCheck', cast })!
    const triggered = advance(ready, { type: 'spellApply', key: cast.key })!
    expect(blinkSpellActive(triggered.pending!.tactical!, triggered.pending!, marker)).toBe(true)
    expect(triggered.pending?.glyphs).toEqual([])
  })
  const heroAcrossWall = token(2, 'hero')
  const polymorphScene = moveGmToken(moveGmToken(board, token(1), 3, 4), heroAcrossWall, 3, 3)
  const wolfForm = { profileId: 'wolf', variant: 0 }
  const aquaInReach = moveGmToken(board, heroAcrossWall, 1, 4)
  it.each(spells.map(({ id }) => id))('confere elegibilidade, custo e recibo das entregas imediatas de %s', id => {
    const maximum = currentResources(deriveCharacter(archwizard), archwizard.tracking).mana!
    const scene = id === 'polymorph' ? polymorphScene : id === 'aqua' || id === 'control' ? aquaInReach : board
    for (const delivery of immediateDeliveries) {
      const effect = { ...newCastDraft(1, id), ...(id === 'fear' && { fearSource: token(2, 'hero') }),
        ...(id === 'polymorph' && { form: wolfForm }), delivery, mode: 'effect' as const, skill: 'arcana' as const,
        point: castNeedsPoint(delivery) ? { x: 3, y: 3 } : undefined,
        targets: castUsesChoice(delivery) ? [id === 'aqua' || id === 'control' ? heroAcrossWall : token(1, 'hero')] : [] }
      const plan = prepareCast(scene, effect, archwizard, undefined, false, [10, 1])
      expect(plan, delivery).toBeDefined()
      const price = deliveries.find(entry => entry.id === delivery)!.cost
      expect(plan?.price, delivery).toBe(price)
      const cast = rollCast('cast-matrix-' + delivery, plan!)
      const paid = applyCastToSheet(archwizard, cast, true, 0)
      expect(paid?.tracking?.mana, delivery).toBe(maximum - price)
      expect(applyCastToSheet(paid!, cast, true, 0), delivery).toBe(paid)
      const stopped = { ...archwizard, tracking: { ...archwizard.tracking, conditions: [{ id: 'paralyzed' as const }] } }
      expect(prepareCast(scene, effect, stopped), delivery).toBeUndefined()
    }
  })

  it.each(spells.map(({ id }) => id))('respeita paredes nas oito entregas de %s', spellId => {
    const source: GmToken = { id: 100, kind: 'object', name: 'Ídolo', symbol: 'door', color: 'walnut', x: 1, y: 1 }
    const scene = spellId === 'fear' ? { ...board, tokens: [...board.tokens, source] } : spellId === 'polymorph' ? polymorphScene
      : spellId === 'aqua' || spellId === 'control' ? aquaInReach : board
    const draft = { ...newCastDraft(1, spellId), ...(spellId === 'fear' && { fearSource: source.id }),
      ...(spellId === 'polymorph' && { form: wolfForm }), skill: 'arcana' as const, mode: 'effect' as const }
    const across = spellId === 'polymorph' ? heroAcrossWall : token(1)
    const reachable = spellId === 'aqua' || spellId === 'control' ? heroAcrossWall : token(1, 'hero')
    for (const delivery of ['remote', 'aura'] as const) {
      expect(prepareCast(scene, { ...draft, delivery, targets: [across] }, archwizard), delivery).toBeDefined()
      expect(prepareCast(scene, { ...draft, delivery, targets: [across] }, archwizard, wall), delivery).toBeUndefined()
      expect(prepareCast(scene, { ...draft, delivery, targets: [reachable] }, archwizard, wall, false, [10, 1]), delivery).toBeDefined()
    }
    const touchingWall = moveGmToken(scene, across, 2, 3)
    const touch = { ...draft, delivery: 'touch' as const, targets: [across] }
    expect(prepareCast(touchingWall, touch, archwizard)).toBeDefined()
    expect(prepareCast(touchingWall, touch, archwizard, wall)).toBeUndefined()
    for (const delivery of ['cone', 'line'] as const) {
      const placed = { ...draft, delivery, point: { x: 5, y: 3 } }
      expect(prepareCast(scene, placed, archwizard)?.targets.some(target => target.token === across), delivery).toBe(true)
      expect(prepareCast(scene, placed, archwizard, wall)?.targets.some(target => target.token === across) ?? false, delivery).toBe(false)
    }
    for (const delivery of ['cube', 'sphere'] as const) {
      const placed = { ...draft, delivery, point: { x: 3, y: 3 } }
      expect(prepareCast(scene, placed, archwizard), delivery).toBeDefined()
      expect(prepareCast(scene, placed, archwizard, wall), delivery).toBeUndefined()
      expect(prepareCast(scene, { ...placed, point: { x: 1, y: 3 } }, archwizard, wall), delivery).toBeDefined()
    }
    const glyph = { ...draft, delivery: 'glyph' as const, point: { x: 3, y: 3 } }
    expect(prepareGlyph(board, archwizard, glyph, 'cast-glyph-test', [])).toBeDefined()
    expect(prepareGlyph(board, archwizard, glyph, 'cast-glyph-test', [], wall)).toBeUndefined()
    const trigger = { ...glyph, glyph: 'cast-glyph-test' }
    expect(prepareCast(scene, trigger, archwizard, wall)?.targets.some(target => target.token === across)).toBe(true)
  })

  it('creates water on clear terrain, requires a check in occupied space, and preserves or drains it through replay', () => {
    const mage = { ...wizard, spells: { ...wizard.spells, 'class-4': 'aqua' } }
    const state = replay(commands)
    const at = { x: 8, y: 2 }
    const marked = advance(state, { type: 'combatTerrain', point: at, terrain: 'difficult' })!
    const draft: CastDraft = { ...newCastDraft(1, 'aqua'), delivery: 'cube', point: at, skill: 'arcana', aqua: 'fill' }
    const make = (current: ReturnType<typeof replay>, selection: CastDraft, key: string, face = 19) => {
      const { tactical, movement } = current.pending!
      const plan = prepareCast(tactical!, selection, mage, movement)!
      const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast: { key, plan, d20: plan.difficulty === undefined ? [] : [face] } })))!
      return advance(advance(current, command)!, { type: 'spellApply', key })!
    }
    expect(prepareCast(board, { ...draft, aqua: 'drain' }, mage)).toBeUndefined()
    const aura = prepareCast(board, { ...draft, delivery: 'aura', point: undefined }, mage)
    expect(aura?.targets.map(target => target.token)).toContain(token(1, 'hero'))
    expect(aura).toMatchObject({ price: 2, skill: 'arcana' })
    const occupied = { ...draft, point: { x: 9, y: 8 } }
    expect(prepareCast(board, occupied, mage)?.difficulty).toBeDefined()
    expect(make(marked, occupied, 'cast-aqua-fail', 1).pending?.movement?.aquaWater).toBeUndefined()
    const wet = make(marked, { ...draft, focus: true }, 'cast-aqua-temporary')
    expect(wet.pending?.movement).toMatchObject({ aquaWater: ['8,2'], terrain: { '8,2': 'difficult' } })
    expect(wet.pending?.focusedSpells?.[0]?.key).toBe('cast-aqua-temporary')
    expect(advance(wet, { type: 'focusDrop', source: 'cast-aqua-temporary' })?.pending?.movement?.aquaWater).toBeUndefined()
    const lasting = make(marked, { ...draft, aqua: 'fill-lasting' }, 'cast-aqua-lasting')
    const later = advance(lasting, { type: 'tactical', board: { ...lasting.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } } })!
    expect(later.pending?.movement?.aquaWater).toEqual(['8,2'])
    const drained = make(later, { ...draft, aqua: 'drain' }, 'cast-aqua-drain')
    expect(drained.pending?.movement?.aquaWater).toBeUndefined()
    expect(drained.pending?.movement?.terrain['8,2']).toBe('difficult')
  })

  it('pushes eligible creatures and loose items with Aqua, and rejects secured objects and high HD', () => {
    const mage = { ...wizard, spells: { ...wizard.spells, 'class-4': 'aqua' } }
    const dropped: GmToken = { id: 100, kind: 'object', name: 'Adaga', symbol: 'door', color: 'walnut', x: 3, y: 1, item: { id: 'dagger' } }
    const scene = { ...board, tokens: [...board.tokens, dropped], enemies: board.enemies.map(enemy => enemy.id === 2 ? { ...enemy, profileId: 'spider-giant' } : enemy) }
    const draft: CastDraft = { ...newCastDraft(1, 'aqua'), skill: 'arcana', targets: [dropped.id], push: 1 }
    expect(prepareCast(scene, { ...draft, targets: [token(2)] }, mage)).toBeUndefined()
    expect(prepareCast(scene, draft, mage, undefined, false, [], undefined,
      [{ token: dropped.id, duration: { key: 'cast-sealed-dagger', round: 1 } }])).toBeUndefined()
    const object = prepareCast(scene, draft, mage)!
    expect(object.price).toBe(1)
    expect(applyCastToBoard(scene, { key: 'cast-aqua-object', plan: object, d20: [] }).tokens.find(token => token.id === dropped.id)).toMatchObject({ x: 4, y: 0 })
    const goblin = prepareCast(scene, { ...draft, push: 0, targets: [token(1)] }, mage)!
    expect(applyCastToBoard(scene, { key: 'cast-aqua-goblin', plan: goblin, d20: [19] }).tokens.find(entry => entry.id === token(1))).toMatchObject({ x: 4, y: 3 })
  })

  it('uses the walking cost over Aqua pools for Water Walker and doubles it without the talent', () => {
    const hero: HeroLink = { id: 'iria', name: 'Iria', level: 1, hp: 4, maxHp: 4, mana: 1, luck: 4, fatigue: 0, speed: 30 }
    const motion: CombatMovement = { spent: {}, terrain: {}, round: 1, aquaWater: ['2,3'] }
    const move = { actor: 1, round: 1, from: { x: 1, y: 3 }, to: { x: 2, y: 3 }, mode: 'walk' as const }
    expect(combatDestinationCost(board, motion, { ...move, rules: movementRules(hero) })).toBe(10)
    expect(combatDestinationCost(board, motion, { ...move, rules: movementRules({ ...hero, waterWalk: true }) })).toBe(5)
  })

  it('valida a parede no replay de novas conjurações e conserva históricos anteriores à regra', () => {
    const state = replay(commands)
    const shaded = advance(state, { type: 'combatTerrain', point: { x: 2, y: 3 }, terrain: 'wall' })!
    const plan = prepareCast(board, { ...newCastDraft(1, 'gust'), skill: 'arcana', targets: [token(1)] }, wizard)!
    const cast = { key: 'cast-behind-wall', plan, d20: [18] }
    expect(decodeCommand({ type: 'spellCheck', cast })).toBeDefined()
    expect(advance(shaded, { type: 'spellCheck', cast })).toBeUndefined()
    const legacy = { ...cast, plan: { ...plan, respectsWalls: undefined } }
    expect(advance(shaded, { type: 'spellCheck', cast: legacy })?.pending?.spellCast).toEqual(legacy)
    const glyph = prepareGlyph(board, wizard, { ...newCastDraft(1, 'gust'), delivery: 'glyph', point: { x: 3, y: 3 } }, 'cast-wall-glyph', [])!
    expect(advance(shaded, { type: 'glyphPrepare', glyph })).toBeUndefined()
  })

  it('Rajada valida o limite de DV, empurra até a parede e mantém o deslocamento no replay', () => {
    const castDraft = { ...newCastDraft(1, 'gust'), skill: 'arcana' as const, targets: [token(1)], push: 1 }
    const heavy = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, profileId: 'spider-giant' })) }
    expect(prepareCast(heavy, castDraft, wizard)).toBeUndefined()
    const plan = prepareCast(board, castDraft, wizard)!
    const cast = { key: 'cast-gust-push', plan, d20: [18] }
    const point = { x: 5, y: 3 }
    const history: Command[] = [...commands, { type: 'combatTerrain', point, terrain: 'wall' },
      { type: 'spellCheck', cast }, { type: 'spellApply', key: cast.key }]
    expect(decodeCommand({ type: 'spellCheck', cast })).toBeDefined()
    expect(replay(history).pending?.tactical?.tokens.find(marker => marker.id === token(1))).toMatchObject({ x: 4, y: 3 })
    expect(replay(history).pending?.tactical?.acted?.heroIds).toContain(1)
    expect(applyCastToBoard(board, cast).tokens.find(marker => marker.id === token(1))).toMatchObject({ x: 5, y: 3 })
    expect(applyCastToBoard(board, { ...cast, d20: [1] }).tokens).toEqual(board.tokens)
    expect(applyCastToBoard(board, { ...cast, plan: { ...plan, gust: undefined } }).tokens).toEqual(board.tokens)
  })

  it('uma parede oculta quem entra na área sustentada e a retirada do bloqueio libera a manutenção', () => {
    const draft = { ...newCastDraft(1, 'gust'), delivery: 'line' as const, point: { x: 5, y: 3 },
      focus: true, areaFocus: true as const, skill: 'arcana' as const }
    const plan = prepareCast(board, draft, wizard, wall)!
    const spell = { key: 'cast-shaded-line', plan, d20: [] }
    const focus = recordFocus(board, [], spell)[0]!
    expect(focus.seen).not.toContain(token(1))
    expect(nextFocusReview(board, focus, wall)).toBeUndefined()
    expect(nextFocusReview(board, focus)).toMatchObject({ entrant: token(1), check: true, cost: 1 })
  })

  it.each([['adhere', 'acid'], ['freeze', 'cold'], ['burn', 'fire'], ['zap', 'shock']] as const)
  ('aplica a resistência elemental de %s aos PV depois da Armadura', (spellId, resistance) => {
    const draft = { ...newCastDraft(1, spellId), targets: [token(2, 'hero')] }
    const plan = prepareCast(board, draft, archwizard)!
    const cast = { key: 'cast-elemental-damage', plan, d20: [], rolled: { dice: [[6]] } }
    const target = plan.targets[0]!
    expect(castHarm(cast, target, 1)).toBe(5)
    expect(castHarm(cast, target, 1, resistance)).toBe(2)
    expect(castHarm(cast, target, 1, resistance === 'fire' ? 'cold' : 'fire')).toBe(5)
  })

  it('recusa alvos inválidos sem perder silenciosamente os demais, e centros fora da grade', () => {
    const source = token(1, 'hero')
    const touch = { ...newCastDraft(1, 'ward'), delivery: 'touch' as const }
    expect(prepareCast(board, { ...touch, targets: [source, token(2, 'hero')] }, wizard)).toBeUndefined()
    const remote = { ...newCastDraft(1, 'ward'), targets: [source, source], steps: 1 }
    expect(prepareCast(board, remote, wizard)).toBeUndefined()
    expect(prepareCast(board, { ...burn, delivery: 'sphere', point: { x: -1, y: 2 } }, wizard)).toBeUndefined()
    expect(prepareCast(board, { ...touch, targets: [source], point: { x: 1, y: 3 } }, wizard)).toBeUndefined()
  })

  it('aplica Desvantagem da Névoa à conjuração e reduz o dano etéreo depois da Armadura', () => {
    const mistBoard = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1 ? { ...enemy, profileId: 'mistblood' } : enemy) }
    const plan = prepareCast(mistBoard, burn, wizard, undefined, true)!
    expect(plan.modifier).toBe(-1)
    expect(prepareCast(mistBoard, { ...burn, spendLuck: true }, wizard, undefined, true)?.modifier).toBe(0)
    const cast = { key: 'cast-mist', plan, d20: [20], bonus: 3, rolled: { dice: [[6]] } }
    const applied = applyCastToBoard(mistBoard, cast)
    expect(applied.enemies[0]?.hp).toBe(7)
    expect(applied.enemies[1]?.hp).toBe(6)
  })

  it('limita o cone aos marcadores dentro da área, salva a rolagem e aplica dano uma vez por alvo', () => {
    const plan = prepareCast(board, burn, wizard)!
    expect(plan).toMatchObject({ price: 3, skill: 'arcana', dice: { count: 1, sides: 6 },
      targets: [{ token: token(1), relation: 'ordinary' }, { token: token(2), relation: 'ordinary' }] })
    vi.spyOn(Math, 'random').mockReturnValueOnce(.92).mockReturnValueOnce(.84)
    const cast = rollCast('cast-cone', plan)
    expect(cast.d20).toEqual([19])
    const recorded = rollCastDamage(cast)
    expect(recorded.dice).toEqual([[6]])
    expect(validCastDamage(cast, recorded)).toBe(true)
    expect(validCastDamage(cast, { ...recorded, dice: [[6, 6]] })).toBe(false)
    const start: Command = { type: 'spellCheck', cast }
    const rolling = replay([...commands, start], undefined)
    expect(rolling.pending?.spellCast).toMatchObject({ key: cast.key, d20: [19] })
    expect(advance(rolling, { type: 'spellApply', key: cast.key })).toBeUndefined()
    expect(advance(rolling, { type: 'tactical', board })).toBeUndefined()
    expect(advance(rolling, { type: 'confirm' })).toBeUndefined()
    const saved: Command = { type: 'spellDamage', key: cast.key, damage: recorded }
    const log = [...commands, start, saved].map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!)
    const resumed = replay(log, undefined)
    expect(resumed.pending?.spellCast?.rolled).toEqual(recorded)
    const finished = advance(resumed, { type: 'spellApply', key: cast.key })!
    expect(finished.pending?.tactical?.enemies.map(enemy => [enemy.hp, enemy.conditions])).toEqual([[5, ['burning']], [6, ['burning']], [10, []]])
    expect(finished.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(finished, { type: 'spellApply', key: cast.key })).toBeUndefined()
    expect(advance(finished, start)).toBeUndefined()
    const tracked = applyCastToSheet(wizard, resumed.pending!.spellCast!, true, 0)!
    expect(tracked.tracking).toMatchObject({ mana: 1, soloCombatReceipts: [cast.key] })
    expect(applyCastToSheet(tracked, resumed.pending!.spellCast!, true, 0)).toBe(tracked)
  })

  it('usa a silhueta da criatura do mapa para resolver as células do Cubo', () => {
    const shaped = { ...board, tokens: board.tokens.map(marker => marker.enemyId === 1 ? { ...marker, width: 2, height: 2,
      footprint: { archetype: 'custom' as const, count: 3, cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }] },
    } : marker) }
    const empty = prepareCast(shaped, { ...burn, delivery: 'cube', point: { x: 4, y: 3 } }, wizard)!
    expect(empty.targets).toEqual([])
    expect(empty.difficulty).toBeUndefined()
    const occupied = prepareCast(shaped, { ...burn, delivery: 'cube', point: { x: 3, y: 4 } }, wizard)!
    expect(occupied.targets).toEqual([{ token: token(1), relation: 'ordinary' }])
    expect(occupied.difficulty).toBeDefined()
  })

  it('aplica o dado extra de Fraqueza sem Armadura e ignora alvo imune', () => {
    const plan = prepareCast(board, { ...burn, overrides: [
      { token: token(1), relation: 'weak' }, { token: token(2), relation: 'immune' },
    ] }, wizard)!
    const cast = { key: 'cast-weak', plan, d20: [20], rolled: { benefit: 'damage' as const, dice: [[3]], weak: [2] } }
    expect(validCastDamage(cast, cast.rolled)).toBe(true)
    expect(castHarm(cast, plan.targets[0]!, 9)).toBe(5 + plan.attribute!)
    const applied = applyCastToBoard(board, cast)
    expect(applied.enemies[0]?.conditions).toContain('burning')
    expect(applied.enemies[1]).toMatchObject({ hp: 10, conditions: [] })
  })

  it('agenda para a próxima rodada a Combustão recebida durante o turno da companhia', () => {
    const plan = prepareCast(board, { ...newCastDraft(1, 'burn'), mode: 'effect', targets: [token(2, 'hero')] }, wizard)!
    const cast = rollCast('cast-friendly-fire', plan)
    const ready = replay([...commands, { type: 'spellCheck', cast }])
    const applied = advance(ready, { type: 'spellApply', key: cast.key })!
    const sheet = applyCastToSheet(wizard, cast, false, 0, plan.targets[0], 'archive:1')!
    expect(sheet.tracking?.conditions).toEqual([{ id: 'burning', note: 'Cd4 · Combustão', burning: { source: 'burn:archive:1', element: 'fire' } }])
    const tick = { type: 'burnHeroTurn' as const, actor: 2, key: 'burn-ally', name: 'Lia', hp: 4, round: 1,
      rolls: [{ source: 'burn:archive:1', sides: 4 as const, face: 3 }] }
    expect(advance(applied, tick)).toBeUndefined()
    const next = advance(applied, { type: 'tactical', board: { ...board, time: { ...board.time, round: 2 } } })!
    expect(advance(next, { ...tick, round: 2 })?.pending?.burnReview?.key).toBe(tick.key)
  })

  it('confere o Toque e a Mana, registra a Concentração voluntária e reaplica o custo da falha uma vez', () => {
    const ward = { ...newCastDraft(1, 'ward'), delivery: 'touch' as const, focus: true }
    expect(prepareCast(board, { ...ward, targets: [token(2, 'hero')] }, wizard)).toBeUndefined()
    const plan = prepareCast(board, { ...ward, targets: [token(1, 'hero')] }, wizard)!
    const cast = rollCast('cast-ward', plan)
    expect(cast.d20).toEqual([])
    expect(applyCastToSheet({ ...wizard, tracking: { ...wizard.tracking, concentration: ['light'] } }, cast, true, 0)?.tracking)
      .toMatchObject({ mana: 4, concentration: ['ward'] })
    expect(castSkills(deriveCharacter(wizard), 'burn')[0]?.id).toBe('arcana')
    expect(prepareCast(board, burn, { ...wizard, tracking: { ...wizard.tracking, mana: 2 } })).toBeUndefined()
    const failed = { key: 'cast-fail', plan: prepareCast(board, burn, wizard)!, d20: [1] }
    const result = applyCastToSheet(wizard, failed, true, 0)!
    expect(currentResources(deriveCharacter(result), result.tracking).mana).toBe(1)
    expect(applyCastToSheet(result, failed, true, 0)).toBe(result)
    expect(applyCastToBoard(board, failed).enemies).toEqual(board.enemies)
  })

  it('salva manutenção contra alvo involuntário, deixa a Ação livre e encerra na falha', () => {
    const gust = { ...newCastDraft(1, 'gust'), mode: 'effect' as const, skill: 'arcana' as const, focus: true, targets: [token(1)] }
    const original = { key: 'cast-gust', plan: prepareCast(board, gust, wizard)!, d20: [19] }
    const concentrating = applyCastToSheet(wizard, original, true, 0)!
    expect(concentrating.tracking).toMatchObject({ concentration: ['gust'], soloFocusKey: original.key, mana: 4 })
    const hardy = { ...concentrating, tracking: { ...concentrating.tracking, hp: 8, hpMaxOffset: 8 } }
    const directHarm = applyCastToSheet(hardy, { ...original, key: 'cast-direct' }, false, 5)
    expect(directHarm?.tracking?.concentration).toEqual(['gust'])

    const roundTwo = { ...board, time: { ...board.time, round: 2 } }
    const history: Command[] = [...commands, { type: 'spellCheck', cast: original }, { type: 'spellApply', key: original.key }, { type: 'tactical', board: roundTwo }]
    const before = replay(history, undefined)
    const focus = before.pending!.focusedSpells![0]!
    const upkeep = prepareFocusUpkeep(roundTwo, focus, { key: focus.key, damage: 0, spendLuck: false, action: false }, concentrating)!
    expect(upkeep).toMatchObject({ price: 1, upkeep: { source: focus.key, round: 2 }, difficulty: 14 })
    const maintain = { key: 'cast-upkeep', plan: upkeep, d20: [5] }
    const saved = decodeCommand(JSON.parse(JSON.stringify({ type: 'spellCheck', cast: maintain })))!
    const rolling = replay([...history, saved], undefined)
    expect(rolling.pending?.spellCast?.d20).toEqual([5])
    const finished = advance(rolling, { type: 'spellApply', key: maintain.key })!
    expect(finished.pending?.focusedSpells).toEqual([])
    expect(finished.pending?.tactical?.acted?.heroIds ?? []).toEqual([])
    expect(advance(finished, { type: 'spellCheck', cast: maintain })).toBeUndefined()
    const deducted = applyCastToSheet(concentrating, maintain, true, 0)!
    expect(deducted.tracking).toMatchObject({ mana: 3, concentration: [] })
    expect(applyCastToSheet(deducted, maintain, true, 0)).toBe(deducted)
  })

  it('cobra Proteção por alvo voluntário e exige Ação para manter enquanto Atordoado', () => {
    const ward = { ...newCastDraft(1, 'ward'), steps: 1, focus: true, targets: [token(1, 'hero'), token(2, 'hero')] }
    const original = { key: 'cast-ward-pair', plan: prepareCast(board, ward, wizard)!, d20: [] }
    const focused = recordFocus(board, undefined, original)[0]!
    const caster = applyCastToSheet(wizard, original, true, 0)!
    const roundTwo = { ...board, time: { ...board.time, round: 2 } }
    const selection = { key: focused.key, damage: 0, spendLuck: false, action: false }
    expect(nextFocusReview(board, focused)).toBeUndefined()
    expect(nextFocusReview(roundTwo, focused)).toMatchObject({ cost: 2, check: false })
    expect(prepareFocusUpkeep(roundTwo, focused, selection, caster)).toMatchObject({ price: 2, difficulty: undefined })
    expect(focusMatches(focused, 'ward', 'cast-other-ward')).toBe(false)
    const dazed = { ...caster, tracking: { ...caster.tracking, conditions: [{ id: 'dazed' as const, note: '' }] } }
    expect(prepareFocusUpkeep(roundTwo, focused, selection, dazed)).toBeUndefined()
    expect(prepareFocusUpkeep(roundTwo, focused, { ...selection, action: true }, dazed)?.upkeep?.action).toBe(true)
  })

  it('Proteção reduz em 1 o dano recebido por uma criatura e expira ao avançar sem Concentração', () => {
    const plan = prepareCast(board, { ...newCastDraft(1, 'ward'), skill: 'arcana', targets: [token(1)] }, wizard)!
    const ward = { key: 'cast-ward-enemy', plan, d20: [19] }
    const shielded = replay([...commands, { type: 'spellCheck', cast: ward }, { type: 'spellApply', key: ward.key }])
    expect(wardedCombatants(shielded.pending?.tactical, shielded.pending).enemies).toEqual(new Set([1]))
    expect(shielded.pending?.tactical?.enemies[0]?.armor).toBe(1)
    const burnPlan = prepareCast(shielded.pending!.tactical!, { ...newCastDraft(2, 'burn'), skill: 'arcana', targets: [token(1)] }, wizard)!
    const damage = { key: 'cast-burn-warded', plan: burnPlan, d20: [19] }
    const rolling = advance(shielded, { type: 'spellCheck', cast: damage })!
    const rolled = advance(rolling, { type: 'spellDamage', key: damage.key, damage: { dice: [[6]] } })!
    const applied = advance(rolled, { type: 'spellApply', key: damage.key })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 6, armor: 1 })
    const nextRound = advance(applied, { type: 'tactical', board: { ...applied.pending!.tactical!, time: { round: 2, scene: 0, shift: 0 } } })!
    expect(wardedCombatants(nextRound.pending?.tactical, nextRound.pending).enemies.size).toBe(0)
    expect(nextRound.pending?.tactical?.enemies[0]?.armor).toBe(1)
  })

  it('um Glifo de Proteção concede Armadura somente ao ser disparado', () => {
    const ward = { ...newCastDraft(1, 'ward'), delivery: 'glyph' as const, point: { x: 1, y: 3 } }
    const glyph = prepareGlyph(board, wizard, ward, 'cast-ward-glyph', [])!
    const prepared = replay([...commands, { type: 'glyphPrepare', glyph }, { type: 'glyphApply', key: glyph.key }])
    expect(wardedCombatants(prepared.pending?.tactical, prepared.pending).heroes.size).toBe(0)
    const plan = prepareCast(prepared.pending!.tactical!, { ...ward, glyph: glyph.key }, wizard)!
    const cast = rollCast('cast-ward-trigger', plan)
    const triggered = advance(prepared, { type: 'spellCheck', cast })!
    const applied = advance(triggered, { type: 'spellApply', key: cast.key })!
    expect(wardedCombatants(applied.pending?.tactical, applied.pending).heroes).toEqual(new Set([1]))
    expect(applied.pending?.glyphs).toEqual([])
  })

  it('guarda a amplificação do conjurador em um ataque a um aliado e cobra Mana uma vez', () => {
    const ward = rollCast('cast-ward-ally', prepareCast(board, { ...newCastDraft(1, 'ward'), targets: [token(2, 'hero')] }, wizard)!)
    const incoming: IncomingAttack = { id: 'hit-allied-ward', enemy: 1, hero: 2, circumstances: 0,
      strike: { action: ['Mordida', 'Bite'], sides: 6, count: 1, adjustment: 0 },
      roll: { d20: [4], difficulty: 13, harm: [6], armor: 1, hp: 4, luck: 3 } }
    const history: Command[] = [...commands, { type: 'spellCheck', cast: ward }, { type: 'spellApply', key: ward.key },
      { type: 'tactical', board, opposition: { ...initialOpposition, turn: { round: 1, damage: 0, incoming } } }]
    const state = replay(history)
    const sources = wardSources(board, state.pending!, { type: 'hero', id: 2 })
    expect(sources).toMatchObject([{ actor: 1, key: ward.key }])
    expect(wardSources(board, state.pending!, { type: 'hero', id: 1 })).toEqual([])
    const sheet = deriveCharacter(wizard)
    const caster: HeroLink = { id: 'iria', name: wizard.name, hp: 4, maxHp: 4, mana: 4, luck: 4, level: 1, speed: 30, fatigue: 0,
      casting: { sheet, resources: castResources(sheet, wizard) } }
    const party = [caster]
    const options = wardReactionChoices(sources, party)
    const request: WardReactionCommand = { type: 'wardReact', source: ward.key, amount: 2, skill: 'arcana', circumstance: 'normal' }
    const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.999).mockReturnValueOnce(.4).mockReturnValueOnce(.4)
    expect(rollWardReaction({ ...request, amount: 5 }, options, party)).toBeUndefined()
    const reaction = rollWardReaction(request, options, party)!
    expect(reaction).toMatchObject({ face: 20, dice: [3, 3], mana: 4, amount: 2 })
    expect(isWardReaction({ ...reaction, dice: [3] })).toBe(false)
    expect(isWardReaction({ ...reaction, dice: [3, 7] })).toBe(false)
    const command = decodeCommand(JSON.parse(JSON.stringify({ ...request, reaction })))!
    const restored = replay([...history, command])
    expect(advance(restored, command)).toBeUndefined()
    const amplified = restored.pending!.opposition!.turn!.incoming!
    expect(amplified.ward).toEqual(reaction)
    expect(defenseResult(amplified)).toMatchObject({ damage: 0, ward: 5, droppedFocus: false })
    expect(canAmplifyWard({ ...incoming, fire: [3, 3] })).toBe(false)
    expect(canAmplifyWard({ ...incoming, roll: { ...incoming.roll!, armor: 6 } })).toBe(false)
    const paid = payWardReaction(wizard, reaction, incoming.id)!
    expect(paid.tracking).toMatchObject({ mana: 2, hp: 4 })
    expect(payWardReaction(paid, reaction, incoming.id)).toBe(paid)
    random.mockReturnValueOnce(0)
    const failed = rollWardReaction(request, options, party)!
    expect(defenseResult({ ...incoming, ward: failed }).damage).toBe(5)
    expect(payWardReaction(wizard, failed, incoming.id)?.tracking?.mana).toBe(2)
    expect(wardReactionChoices(sources, [{ ...caster, mana: 0 }])).toEqual([])
    expect(wardReactionChoices(sources, [{ ...caster, conditionIds: ['paralyzed'] }])).toEqual([])
    expect(advance(state, { ...request, source: 'cast-unknown', reaction: { ...reaction, source: 'cast-unknown' } })).toBeUndefined()
  })

  it('reserva Mana por conjurador e conserva uma amplificação distinta por alvo da mesma conjuração', () => {
    const targets = [token(1, 'hero'), token(2, 'hero')]
    const ward = rollCast('cast-ward-for-two', prepareCast(board, { ...newCastDraft(1, 'ward'), steps: 1, targets }, wizard)!)
    const burn = rollCast('cast-shared-flame', prepareCast(board, { ...newCastDraft(2, 'burn'), steps: 1, targets }, wizard)!)
    const history: Command[] = [...commands, { type: 'spellCheck', cast: ward }, { type: 'spellApply', key: ward.key },
      { type: 'spellCheck', cast: burn }, { type: 'spellDamage', key: burn.key, damage: { dice: [[6]] } }]
    const request = (target: number, amount: number, dice: number[]): WardReactionCommand => ({
      type: 'wardReact', source: ward.key, skill: 'arcana', amount, circumstance: 'normal', hit: { type: 'cast', key: burn.key, target },
      reaction: { actor: 1, source: ward.key, skill: 'arcana', amount, mana: 3, difficulty: 14, face: 18, modifier: 0, dice },
    })
    const first = request(targets[0]!, 2, [1, 1])
    const saved = replay([...history, decodeCommand(JSON.parse(JSON.stringify(first)))!])
    expect(advance(saved, first)).toBeUndefined()
    expect(advance(saved, request(targets[1]!, 2, [1, 1]))).toBeUndefined()
    const second = decodeCommand(JSON.parse(JSON.stringify(request(targets[1]!, 1, [5]))))!
    const next = replay([...history, first, second])
    const cast = next.pending!.spellCast!
    expect(cast.wards?.map(ward => ward.target)).toEqual(targets)
    expect(cast.plan.targets.map(target => castHarm(cast, target, 1))).toEqual([3, 0])
  })

  it('mantém a Proteção de dois alvos e remove o bônus ao registrar a perda de Concentração', () => {
    const plan = prepareCast(board, { ...newCastDraft(1, 'ward'), steps: 1, focus: true,
      targets: [token(1, 'hero'), token(2, 'hero')] }, wizard)!
    const ward = rollCast('cast-ward-focus-lost', plan)
    const caster = applyCastToSheet(wizard, ward, true, 0)!
    expect(caster.tracking?.mana).toBe(3)
    const warded: Command[] = [...commands, { type: 'spellCheck', cast: ward }, { type: 'spellApply', key: ward.key }]
    const roundTwo = { ...board, time: { round: 2, scene: 0, shift: 0 } }
    const next = replay([...warded, { type: 'tactical', board: roundTwo }])
    expect(wardedCombatants(next.pending?.tactical, next.pending).heroes).toEqual(new Set([1, 2]))
    const focus = next.pending!.focusedSpells![0]!
    const upkeep = prepareFocusUpkeep(roundTwo, focus, { key: focus.key, damage: 0, action: false, spendLuck: false }, caster)!
    expect(upkeep.price).toBe(2)
    const renewed = rollCast('cast-renew-ward', upkeep)
    const incoming: IncomingAttack = { id: 'hit-ward', enemy: 1, hero: 1, circumstances: 0,
      strike: { action: ['Mordida', 'Bite'], sides: 6, count: 1, adjustment: 0 },
      roll: { d20: [3], difficulty: 13, harm: [5], armor: 1, hp: 4, luck: 4 } }
    const history: Command[] = [...warded, { type: 'tactical', board: roundTwo }, { type: 'spellCheck', cast: renewed },
      { type: 'spellApply', key: renewed.key },
      { type: 'tactical', board: roundTwo, opposition: { ...initialOpposition, turn: { round: 2, damage: 0, incoming } } }]
    const campaign: CampaignRecord = { id: 'ward', name: 'Proteção', archived: false, commands: history }
    const resolved = append(campaign, { type: 'tactical', board: roundTwo, focusLost: [1],
      opposition: { ...initialOpposition, turn: { round: 2, damage: 4 } } })!
    expect(resolved.commands).toHaveLength(history.length + 1)
    const restored = replay(resolved.commands.map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!))
    expect(wardedCombatants(restored.pending?.tactical, restored.pending).heroes.size).toBe(0)
    expect(restored.pending?.focusedSpells).toEqual([])
  })

  it('pede um novo teste por alvo involuntário que entra na área, sem duplicar o custo quando retorna', () => {
    const iceWizard = { ...wizard, spells: { ...wizard.spells, 'class-4': 'freeze' } }
    const freeze = { ...newCastDraft(1, 'freeze'), mode: 'effect' as const, delivery: 'sphere' as const, point: { x: 3, y: 3 },
      areaFocus: true as const, skill: 'arcana' as const, focus: true }
    const original = { key: 'cast-area-focus', plan: prepareCast(board, freeze, iceWizard)!, d20: [19] }
    const caster = applyCastToSheet(iceWizard, original, true, 0)!
    const focused = recordFocus(board, undefined, original)[0]!
    const entered = moveGmToken(board, token(3), 2, 3)
    const moved = { ...entered, acted: { heroIds: [1], enemyIds: [] } }
    const upkeep = prepareFocusUpkeep(moved, focused, { key: focused.key, damage: 1, spendLuck: false, action: false }, caster)!
    expect(upkeep).toMatchObject({ price: 2, targets: [{ token: token(3) }], upkeep: { entrant: token(3) }, dice: { count: 1, sides: 6 } })
    const cast = { key: 'cast-entrant', plan: upkeep, d20: [18], rolled: { dice: [[4]] } }
    const after = recordFocus(moved, [focused], cast)[0]!
    const out = moveGmToken(moved, token(3), 3, 6)
    expect(nextFocusReview(out, after)).toBeUndefined()
    expect(nextFocusReview(moved, after)).toBeUndefined()
    const roundTwo = { ...entered, time: { ...entered.time, round: 2 } }
    expect(nextFocusReview(roundTwo, after)).toMatchObject({ cost: 1, check: true })
  })

  it('encerra Cego e Enjoado com Curar, preservando outros estados e a Ação normal durante um crítico', () => {
    const target = token(1, 'hero')
    const plan = prepareCast(board, { ...newCastDraft(1, 'cure'), delivery: 'touch', targets: [target] }, wizard)!
    const cast = rollCast('cast-cure', plan)
    const sick = { ...wizard, tracking: { ...wizard.tracking, conditions: [
      { id: 'blinded' as const }, { id: 'sickened' as const }, { id: 'prone' as const },
    ] } }
    const healed = applyCastToSheet(sick, cast, true, 0, plan.targets[0])!
    expect(healed.tracking?.conditions).toEqual([{ id: 'prone' }])
    expect(healed.tracking?.mana).toBe(4 - plan.price)
    const alreadyActed = { ...board, acted: { heroIds: [1, 2], enemyIds: [] } }
    expect(applyCastToBoard(alreadyActed, cast, false).acted).toEqual(alreadyActed.acted)
  })
})
