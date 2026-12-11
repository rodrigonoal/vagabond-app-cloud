import { gmProfileActions } from '@vagabond/domain/gm-action-range'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmDruidDamageDefense, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { canPlaceToken, gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import { skills } from '@vagabond/rulebook/character-rules'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Skill } from '@vagabond/rulebook/character-rules'
import { gmAreaCoverage, gmHasDirection } from '../sheet/gm-map-geometry'
import type { GmArea } from '../sheet/gm-map-geometry'
import { attackLineClear } from './combat-contact'
import { beastRecharge } from './beast-actions'
import { attackSkillName } from './hero-attack'
import { spellCheckHinder } from './spell-effects'
import { magicDamageRelation } from './weapon-imbue'
import { wardReduction } from './ward-reaction'
import type { WardReaction } from './ward-reaction'
import type { CombatMovement } from './combat-movement'
import type { HeroLink } from './PlayArea'

export const areaBeastKinds = {
  gas: { profile: 'beetle-bombardier', name: 'Noxious Gas', tool: 'cone', sides: 6, recharge: 6 },
  frost: { profile: 'wolf-winter', name: 'Frost Breath', tool: 'aura', sides: 4, recharge: 4 },
} as const
type BeastAreaKind = keyof typeof areaBeastKinds
export type BeastAreaDraft = { actor: number; kind: BeastAreaKind; point?: GmPoint; chosen: number[]; spendLuck?: true }
type BeastAreaTest = { d20: number; difficulty: number; bonus?: number; penalty?: number }
type BeastAreaSave = BeastAreaTest & {
  token: number; hp: number; armor: number; luck: number; immune?: true; weak?: true; perDie?: number; resistant?: true
  benefit?: BeastSaveCritical
}
export type BeastAreaCheck = {
  key: string; draft: BeastAreaDraft;
  check?: BeastAreaTest & { skill: Skill; attribute: number; luck: number };
  creatures: number[]; saves: BeastAreaSave[];
  dice: number[]; weak?: number; savagery: number; frightened?: true
  wards?: { target: number; reaction: WardReaction }[]; wardCritical?: BeastAreaCritical
  chooseSaveCritical?: true
}
export type BeastAreaCritical = 'damage' | 'luck'
export type BeastSaveCritical = 'action' | 'luck'
export const isBeastAreaKey = (value: unknown): value is string => typeof value === 'string' && /^beast-[a-z0-9-]{1,54}$/i.test(value)

const one = (sides: 4 | 6 | 20) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
const total = (test: BeastAreaTest) => test.d20 + (test.bonus ?? 0) - (test.penalty ?? 0)
const passed = (test: BeastAreaTest) => test.d20 === 20 || total(test) >= test.difficulty

export function beastAreaAction(board: GmEncounter, { actor, kind }: Pick<BeastAreaDraft, 'actor' | 'kind'>) {
  const form = gmHeroForm(board, actor)
  const spec = areaBeastKinds[kind]
  if (!spec || form?.profileId !== spec.profile || form.ownActions || board.grid?.mode === 'hex') return
  const action = gmProfileActions(form.profileId).find(action => action.names[1] === spec.name)
  if (!action?.range || action.range.area !== spec.tool || !action.range.size) return
  const rules = gmActionConsequences(action)
  return { ...spec, weapon: 'beast-' + action.id, names: action.names, feet: action.range.size,
    count: rules.damageDice, half: rules.half }
}

export function beastAreaDrawing(board: GmEncounter, draft: BeastAreaDraft): GmArea | undefined {
  const source = linkedToken(board, { id: draft.actor, type: 'hero' })
  const action = beastAreaAction(board, draft)
  const point = draft.point
  if (!source || !action || action.tool !== 'cone' || !point || !canPlaceToken(board, point.x, point.y) || !gmHasDirection(source, point)) return
  return { tool: 'cone', origin: { x: source.x, y: source.y }, end: point, sizeFeet: action.feet, steps: 0, widthSteps: 0, heightSteps: 0 }
}

export function beastAreaCells(board: GmEncounter, draft: BeastAreaDraft, movement?: CombatMovement) {
  const source = linkedToken(board, { id: draft.actor, type: 'hero' })
  const action = beastAreaAction(board, draft)
  if (!source || !action) return []
  const origins = gmFootprintCells(source)
  const inside = new Set(origins.map(({ x, y }) => x + ',' + y))
  const area = beastAreaDrawing(board, draft)
  const coverage = area && gmAreaCoverage(area)
  if (action.tool === 'cone' && !coverage) return []
  const reach = action.feet / feetPerSquare
  const minX = Math.max(0, Math.min(...origins.map(({ x }) => x)) - reach - 1)
  const maxX = Math.min(board.columns - 1, Math.max(...origins.map(({ x }) => x)) + reach + 1)
  const minY = Math.max(0, Math.min(...origins.map(({ y }) => y)) - reach - 1)
  const maxY = Math.min(board.rows - 1, Math.max(...origins.map(({ y }) => y)) + reach + 1)
  const cells: GmPoint[] = []
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const cell = { x, y }
    if (inside.has(x + ',' + y) || movement?.terrain[x + ',' + y] === 'wall') continue
    const visible = coverage ? coverage(cell) && attackLineClear(board, movement, source, cell)
      : origins.some(origin => Math.max(Math.abs(origin.x - x), Math.abs(origin.y - y)) <= reach && attackLineClear(board, movement, origin, cell))
    if (visible) cells.push(cell)
  }
  return cells
}

export function beastAreaTargets(board: GmEncounter, draft: BeastAreaDraft, movement?: CombatMovement, heroes?: readonly (HeroLink | undefined)[]) {
  const cells = new Set(beastAreaCells(board, draft, movement).map(({ x, y }) => x + ',' + y))
  return board.tokens.filter(token => token.heroId !== draft.actor && (token.heroId !== undefined
    ? !heroes || (heroes[token.heroId - 1]?.hp ?? 0) > 0
    : board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp > 0 && enemy.armor !== null))
    && gmFootprintCells(token).some(({ x, y }) => cells.has(x + ',' + y)))
}

export function beastAreaSkill(board: GmEncounter, draft: BeastAreaDraft, hero?: HeroLink) {
  const sheet = hero?.casting?.sheet ?? (hero?.inventory && deriveCharacter(hero.inventory))
  const form = gmHeroForm(board, draft.actor)
  const id = form?.usesCastingSkill && sheet?.castingSkill ? sheet.castingSkill : draft.kind === 'gas' ? 'brawl' : 'arcana'
  const skill = hero?.skills?.find(check => check.id === id)
  return skill && skill.difficulty != null ? { id, name: attackSkillName(id), difficulty: skill.difficulty,
    attribute: sheet?.attributes[skills[id].stat] ?? 0 } : undefined
}

function rollAreaTest(difficulty: number, modifier: number): BeastAreaTest {
  return { difficulty, d20: one(20), ...(modifier > 0 && { bonus: one(6) }), ...(modifier < 0 && { penalty: one(6) }) }
}

function enemyRelation(kind: BeastAreaKind, enemy: GmEnemy) {
  return kind === 'frost' ? magicDamageRelation(enemy, 'Frio') : 'ordinary'
}

export function rollBeastArea(board: GmEncounter, draft: BeastAreaDraft, key: string, heroes: readonly (HeroLink | undefined)[],
  movement?: CombatMovement, environment = 0): BeastAreaCheck | undefined {
  const action = beastAreaAction(board, draft)
  const hero = heroes[draft.actor - 1]
  if (!action || !hero?.hp || hero.conditionIds?.some(id => id === 'incapacitated' || id === 'unconscious' || id === 'paralyzed')
    || beastRecharge(hero.beastRecharges, gmHeroForm(board, draft.actor), action.weapon)
    || draft.kind === 'frost' && hero.conditionIds?.includes('berserk')) return
  const exposed = beastAreaTargets(board, draft, movement, heroes)
  const targets = draft.kind === 'gas' ? exposed : exposed.filter(token => draft.chosen.includes(token.id))
  if (!targets.length || draft.kind === 'frost' && targets.length !== draft.chosen.length) return
  const creatures = targets.filter(token => token.enemyId !== undefined).map(token => token.id)
  const skill = creatures.length ? beastAreaSkill(board, draft, hero) : undefined
  const luck = hero.luck ?? 0
  if (creatures.length && !skill || draft.spendLuck && (!skill || luck < 1)) return
  const check = skill && { ...rollAreaTest(skill.difficulty, Number(!!draft.spendLuck) - spellCheckHinder(hero.conditionIds) - environment),
    skill: skill.id, attribute: skill.attribute, luck }
  const saves: BeastAreaSave[] = targets.flatMap(token => {
    if (token.heroId === undefined) return []
    const defender = heroes[token.heroId - 1]
    const difficulty = defender?.saves?.fortitude
    if (!defender?.hp || difficulty == null) return []
    const frost = draft.kind === 'frost'
    const defense = gmDruidDamageDefense(defender, defender.form, frost ? 'cold' : undefined, false)
    return [{ token: token.id, hp: defender.hp, armor: defender.armor ?? 0, luck: defender.luck ?? 0, ...rollAreaTest(difficulty,
      Number(!!hero.conditionIds?.includes('blinded')) - spellCheckHinder(defender.conditionIds)
      - Number(!frost && !!defender.conditionIds?.includes('restrained'))),
      ...(defense.immune && !defense.weak && { immune: true as const }), ...(defense.weak && { weak: true as const }),
      ...(defense.reduction && { perDie: defense.reduction }), ...(frost && defender.draconicElement === 'cold' && { resistant: true as const }) }]
  })
  if (saves.length + creatures.length !== targets.length) return
  const weak = draft.kind === 'frost' && (saves.some(save => save.weak) || targets.some(token =>
    board.enemies.some(enemy => enemy.id === token.enemyId && enemyRelation(draft.kind, enemy) === 'weak')))
  return { key, draft, creatures, check, saves, chooseSaveCritical: saves.some(save => save.d20 === 20) ? true : undefined,
    dice: Array.from({ length: action.count }, () => one(action.sides)),
    weak: weak ? one(action.sides) : undefined,
    savagery: draft.kind === 'gas' && hero.heroClass === 'druid' ? Math.floor((hero.level + 2) / 4) : 0,
    frightened: hero.conditionIds?.includes('frightened') ? true : undefined }
}

export function beastAreaEnemyDamage(attempt: BeastAreaCheck, enemy: GmEnemy, armor: number, critical?: BeastAreaCritical, token?: number) {
  const check = attempt.check
  if (!check || check.d20 === 1 && !passed(check)) return 0
  const relation = enemyRelation(attempt.draft.kind, enemy)
  if (relation === 'immune' || relation === 'guided' || attempt.draft.kind === 'frost' && !passed(check)) return 0
  const weak = relation === 'weak' ? attempt.weak ?? 0 : 0
  const damage = baseDamage(attempt, weak, critical)
  const reduced = passed(check) ? damage : Math.floor(damage / 2)
  return Math.max(0, reduced - (weak ? 0 : armor) - beastWardReduction(attempt, token))
}

export function beastAreaHeroDamage(attempt: BeastAreaCheck, save?: BeastAreaSave, critical?: BeastAreaCritical) {
  if (!save || save.d20 === 20 && save.benefit !== 'luck' || passed(save) && attempt.draft.kind === 'frost') return { damage: 0, loseFocus: false }
  if (save.immune) return { damage: 0, loseFocus: false }
  const weak = save.weak ? attempt.weak ?? 0 : 0
  const raw = baseDamage(attempt, weak, critical)
  const damage = Math.max(0, (passed(save) ? Math.floor(raw / 2) : raw) - (weak ? 0 : save.armor)
    - (save.perDie ?? 0) * (attempt.dice.length + Number(weak > 0)))
  const adjusted = Math.max(0, (save.resistant ? Math.floor(damage / 2) : damage) - beastWardReduction(attempt, save.token))
  return { damage: adjusted, loseFocus: adjusted > 0 && save.difficulty - total(save) >= 5 }
}

function beastWardReduction(attempt: BeastAreaCheck, token?: number) {
  return wardReduction(attempt.wards?.find(ward => ward.target === token)?.reaction)
}

export function beastAreaHeroLosses(board: GmEncounter, attempt: BeastAreaCheck, critical?: BeastAreaCritical) {
  return attempt.saves.flatMap(save => {
    const actor = board.tokens.find(token => token.id === save.token)?.heroId
    if (actor === undefined) return []
    const { damage, loseFocus } = beastAreaHeroDamage(attempt, save, critical)
    return [{ actor, hp: save.hp, luck: save.luck, nextHp: Math.max(0, save.hp - damage), loseFocus,
      ...(save.benefit === 'luck' && { nextLuck: save.luck + 1 }), ...(save.benefit === 'action' && { react: true as const }) }]
  })
}

function baseDamage(attempt: BeastAreaCheck, weak: number, critical?: BeastAreaCritical) {
  const dice = attempt.dice.reduce((sum, die) => sum + die, weak)
  const frightened = attempt.frightened ? 2 * (attempt.dice.length + Number(weak > 0)) : 0
  return dice + attempt.savagery - frightened + (critical === 'damage' && attempt.check?.d20 === 20 ? attempt.check.attribute : 0)
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const tokenId = (value: unknown) => integer(value, 1, gmLimits.number)
const uniqueTokens = (value: unknown): value is number[] => Array.isArray(value) && value.length <= gmLimits.tokens
  && value.every(tokenId) && new Set(value).size === value.length
const validTest = (value: unknown): value is BeastAreaTest => object(value) && integer(value.d20, 1, 20)
  && integer(value.difficulty, -gmLimits.number, gmLimits.number)
  && (value.bonus === undefined || value.penalty === undefined && integer(value.bonus, 1, 6))
  && (value.penalty === undefined || integer(value.penalty, 1, 6))

export function isBeastAreaCheck(value: unknown): value is BeastAreaCheck {
  if (!object(value) || !isBeastAreaKey(value.key) || value.wards !== undefined || value.wardCritical !== undefined
    || !object(value.draft) || !integer(value.draft.actor, 1, gmLimits.heroes) || !uniqueTokens(value.draft.chosen)
    || value.draft.spendLuck !== undefined && value.draft.spendLuck !== true
    || value.draft.kind !== 'gas' && value.draft.kind !== 'frost') return false
  const { kind, point, chosen, spendLuck } = value.draft
  const spec = areaBeastKinds[kind]
  if (kind === 'gas' ? chosen.length || !object(point) || !integer(point.x, 0, gmLimits.maxGrid) || !integer(point.y, 0, gmLimits.maxGrid)
    : point !== undefined) return false
  return uniqueTokens(value.creatures) && Array.isArray(value.saves) && value.saves.length <= gmLimits.heroes
    && (value.chooseSaveCritical === undefined || value.chooseSaveCritical === true && value.saves.some(save => object(save) && save.d20 === 20))
    && value.saves.every(save => object(save) && tokenId(save.token) && integer(save.hp, 1, gmLimits.number)
      && save.benefit === undefined
      && integer(save.luck, 0, gmLimits.number) && integer(save.armor, 0, gmLimits.number)
      && (save.immune === undefined || kind === 'frost' && save.immune === true && save.weak === undefined)
      && (save.weak === undefined || kind === 'frost' && save.weak === true)
      && (save.perDie === undefined || kind === 'frost' && integer(save.perDie, 1, 3))
      && (save.resistant === undefined || kind === 'frost' && save.resistant === true) && validTest(save))
    && new Set([...value.creatures, ...value.saves.map(save => save.token)]).size === value.creatures.length + value.saves.length
    && value.creatures.length + value.saves.length > 0
    && (value.creatures.length ? object(value.check) && typeof value.check.skill === 'string'
      && Object.hasOwn(skills, value.check.skill) && integer(value.check.attribute, 0, gmLimits.number)
      && integer(value.check.luck, spendLuck ? 1 : 0, gmLimits.number) && validTest(value.check)
      : value.check === undefined && !spendLuck)
    && Array.isArray(value.dice) && value.dice.every(face => integer(face, 1, spec.sides))
    && value.dice.length === (kind === 'gas' ? 2 : 6)
    && (value.weak === undefined || kind === 'frost' && integer(value.weak, 1, spec.sides))
    && integer(value.savagery, 0, kind === 'gas' ? 3 : 0) && (value.frightened === undefined || value.frightened === true)
}
