import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { damageDie } from '@vagabond/domain/attack-dice'
import type { DamageRoll } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { changeEnemyHp, gmLimits, linkedToken, patchGmEnemy, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { englishSkills } from '@vagabond/rulebook/locale'
import { skills } from '@vagabond/rulebook/character-rules'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { Decisions } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/rulebook/character-rules'
import type { Text } from './catalog'
import { difficultFooting } from './combat-movement'
import type { CombatMovement } from './combat-movement'

export type AttackRelation = 'ordinary' | 'weak' | 'immune'
export type CriticalBenefit = 'damage' | 'luck'
export type AttackCircumstance = 'normal' | 'favor' | 'hinder'
type Ammo = { id: string; name: Text; quantity: number; container: boolean }
export type WeaponOption = {
  id: string; alternate: boolean; thrown?: true; throwHinder?: boolean; name: Text; damage: string; rangedHinder: boolean; range: number | null
  roll: DamageRoll; explosionFrom?: number; ammo?: Ammo[]
  rangedWeapon: boolean; skills: { id: Skill; difficulty: number; attribute: number; crit: number; keen: boolean; vicious: boolean; defense: boolean; sneakEligible: boolean; range: number | null }[]
}
export type AttackSelection = {
  actor: number; target: number; weapon: string; alternate: boolean; thrown?: true; skill: Skill; ammo?: string
  circumstance: AttackCircumstance; spendLuck: boolean; close: boolean; relation: AttackRelation
  flanked: boolean; steadyAim: boolean; mark?: true
}
export type AttackPlan = AttackSelection & {
  actorName: string; targetName: string; weaponName: Text
  difficulty: number; attribute: number; crit: number; vicious: boolean; knack: boolean; luck: number
  sneak: number; sneakExplodes: boolean; frightened: boolean; forcedCrit: boolean; fixed: boolean
  modifier: -1 | 0 | 1; armor: number; sides: number; bonus: number; perDie: number; explosionFrom?: number
  gunslingerCrit?: { grit: number; ignoresArmor: boolean }
  consumesAmmo: boolean; dualWield?: true; markedCrit?: true; precision?: number; consecrated?: true
}
export type AttackCheck = {
  key: string; plan: AttackPlan; d20: number[]; bonus?: number; rerolls?: number
  damage?: { benefit?: CriticalBenefit; dice: number[][]; sneak: number[][] }
}
export type AttackLog = { round: number; text: Text; sneakActor?: number; mark?: { actor: number; target: number } }

const damageSides = [1, 3, 4, 6, 8, 10, 12]
const actorId = (id: unknown) => integer(id, 1, gmLimits.number)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const short = (value: unknown, max = 120): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max
export const isAttackKey = (key: unknown): key is string => typeof key === 'string' && /^attack-[a-z0-9-]{1,53}$/i.test(key)
export const isSkill = (skill: unknown): skill is Skill => typeof skill === 'string' && Object.hasOwn(skills, skill)
export const isCircumstance = (value: unknown): value is AttackCircumstance => value === 'normal' || value === 'favor' || value === 'hinder'
export const isAttackRelation = (value: unknown): value is AttackRelation => value === 'ordinary' || value === 'weak' || value === 'immune'
export const isCriticalBenefit = (value: unknown): value is CriticalBenefit => value === 'damage' || value === 'luck'
export const attackSkillName = (id: Skill): Text => [skills[id].name, englishSkills[id]]
export const isConsecratableWeapon = (id: unknown): id is string => short(id) && id !== 'unarmed'
export const undeadTarget = (board: GmEncounter, target: number) => {
  const enemy = board.enemies.find(enemy => enemy.id === target)
  return enemy?.undead === true || /\bUndead\b/i.test(gmCreatureById.get(enemy?.profileId ?? '')?.type ?? '')
}

export function weaponOptions(sheet: Character): WeaponOption[] {
  const attacks = [...sheet.gear.attacks.map(attack => ({ attack, fromPack: false })),
    ...sheet.gear.throwableAttacks.map(attack => ({ attack, fromPack: true }))]
  return attacks.flatMap(({ attack, fromPack }) => {
    const item = itemById.get(attack.id.replace(/-[0-9]+$/, '').split('@')[0]!)
    const name: Text = [attack.name, item?.original ?? (attack.id === 'unarmed' ? 'Unarmed' : attack.name)]
    const keen = attack.properties.some(property => property.id === 'keen' && property.active)
    const vicious = attack.properties.some(property => property.id === 'vicious' && property.active)
    const defense = attack.properties.some(property => property.id === 'defense' && property.active)
    const finesseOrRanged = attack.skills.some(skill => skill.id === 'finesse' || skill.id === 'ranged')
    const options = attack.skills.flatMap(({ id, difficulty, trained }) => {
      const attribute = sheet.attributes[skills[id].stat]
      return difficulty == null || attribute == null ? [] : [{
        id, difficulty, attribute, crit: attack.critic + Number(keen && !trained), keen: keen && trained, vicious: vicious && trained, defense: defense && trained, sneakEligible: finesseOrRanged || keen && trained,
        range: attack.rangeFeet == null ? null : attack.rangeFeet / (attack.rangeDoubled && !trained ? 2 : 1),
      }]
    })
    const mechanics = attack.mechanics
    const entries = [{ roll: mechanics.damage, damage: attack.damage, alternate: false },
      ...(mechanics.alternative && attack.alternativeDamage ? [{ roll: mechanics.alternative, damage: attack.alternativeDamage, alternate: true }] : [])]
    const throwable = attack.properties.some(property => property.id === 'thrown' && property.active)
    return entries.flatMap(({ roll, alternate, damage }) => {
      if (roll.countdown || !options.length) return []
      const option: WeaponOption = {
        id: attack.id, alternate, damage, name, roll, range: attack.rangeFeet, rangedHinder: attack.closeHindered,
        rangedWeapon: attack.skills.some(skill => skill.id === 'ranged'),
        explosionFrom: alternate && damageDie(roll).sides !== damageDie(mechanics.damage).sides && mechanics.explosionFrom !== undefined
          ? damageDie(roll).sides - 1 : mechanics.explosionFrom,
        ammo: item?.weapon?.ammo === 'arrows' ? undefined : mechanics.ammunition?.map(({ item, carried }) => ({
          id: item.id, name: [item.name, item.original] as Text, quantity: carried, container: !!item.ammunition?.container,
        })),
        skills: options,
      }
      if (!throwable) return [option]
      const thrown: WeaponOption = { ...option, thrown: true, throwHinder: !sheet.countPerk('knife-juggler'),
        name: [name[0] + ' (arremesso)', name[1] + ' (thrown)'], range: null, rangedWeapon: true, rangedHinder: false, ammo: undefined,
        skills: options.map(skill => ({ ...skill, range: null, defense: false })) }
      return fromPack ? [thrown] : [option, thrown]
    })
  })
}

export function attackDistance(board: GmEncounter, actor: number, target: number) {
  const from = linkedToken(board, { id: actor, type: 'hero' })
  const to = linkedToken(board, { id: target, type: 'creature' })
  return from && to ? gmFootprintDistance(from, to, board.grid?.mode === 'hex') * feetPerSquare : undefined
}

const vulnerable = ['vulnerable', 'blinded', 'restrained', 'incapacitated', 'unconscious', 'paralyzed']
export function attackFooting(board: GmEncounter, selection: Pick<AttackSelection, 'actor' | 'target'>, movement?: CombatMovement) {
  return {
    actor: difficultFooting(movement, linkedToken(board, { type: 'hero', id: selection.actor })),
    target: difficultFooting(movement, linkedToken(board, { type: 'creature', id: selection.target })),
  }
}

export function vulnerableTarget(target: GmEnemy, option: WeaponOption, flanked: boolean, terrain = false) {
  return terrain || flanked || target.conditions.some(condition => vulnerable.includes(condition))
    || !option.rangedWeapon && target.conditions.includes('prone')
}

export function attackModifier(selection: Pick<AttackSelection, 'circumstance' | 'spendLuck' | 'close' | 'skill'>, option: WeaponOption,
  restrained: boolean, target: GmEnemy, flanked: boolean, terrain?: ReturnType<typeof attackFooting>, distance?: number) {
  const extra = Number(selection.circumstance === 'favor') - Number(selection.circumstance === 'hinder')
  const nearPenalty = selection.close && selection.skill === 'ranged' && option.rangedHinder
  const throwPenalty = !!option.throwHinder && distance !== undefined && distance > rangeLimits.near
  return Math.sign(extra + Number(selection.spendLuck) + Number(vulnerableTarget(target, option, flanked, terrain?.target)) - Number(nearPenalty || throwPenalty) - Number(restrained || terrain?.actor || false)) as -1 | 0 | 1
}

export function prepareAttack(board: GmEncounter, selection: AttackSelection, choices: Decisions, history: readonly AttackLog[], motion?: CombatMovement, consecrations: readonly string[] = []): AttackPlan | undefined {
  const sheet = deriveCharacter(choices)
  const { hp, luck } = currentResources(sheet, choices.tracking)
  const target = board.enemies.find(enemy => enemy.id === selection.target && enemy.hp > 0 && enemy.armor !== null)
  if (hp == null || hp <= 0 || !target || target.armor === null || luck === null || selection.spendLuck && luck < 1
    || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
  const option = weaponOptions(sheet).find(weapon => weapon.id === selection.weapon && weapon.alternate === selection.alternate && !!weapon.thrown === !!selection.thrown)
  const skill = option?.skills.find(skill => skill.id === selection.skill)
  if (!option || !skill) return
  const distance = attackDistance(board, selection.actor, selection.target)
  if (distance !== undefined && (selection.close !== (distance <= feetPerSquare) || skill.range != null && distance > skill.range)) return
  if (selection.steadyAim && (!option.rangedWeapon || !sheet.countPerk('steady-aim')) || selection.mark && sheet.heroClass?.id !== 'hunter') return
  const ammo = option.ammo?.find(entry => entry.id === selection.ammo)
  if (option.ammo && !ammo || !option.ammo && selection.ammo) return
  const { bonus = 0, bonusPerDie = 0, base, die, steps, exploding } = option.roll
  const resolved = die || steps ? damageDie(option.roll) : { sides: 1, overflow: 0 }
  const restrained = !!(sheet.gear.restrained || choices.tracking?.conditions?.some(condition => condition.id === 'restrained'))
  const modifier = attackModifier(selection, option, restrained, target, selection.flanked, attackFooting(board, selection, motion), distance)
  const sneak = modifier === 1 && skill.sneakEligible && !history.some(entry => entry.round === board.time.round && entry.sneakActor === selection.actor)
    ? sheet.sneakAttackDice ?? 0 : 0
  const sneakExplodes = sneak > 0 && sheet.heroClass?.id === 'rogue' && sheet.level >= 10
  const gunslingerCrit = sheet.heroClass?.id === 'gunslinger' && option.rangedWeapon && sheet.level >= 4
    ? { grit: Math.floor(sheet.level / 4), ignoresArmor: sheet.level >= 6 } : undefined
  const marked = sheet.heroClass?.id === 'hunter' && (selection.mark || history.findLast(entry => entry.mark?.actor === selection.actor)?.mark?.target === target.id)
  const markedCrit = marked && (skill.keen || skill.vicious)
  const consecrated = consecrations.includes(option.id) && undeadTarget(board, target.id)
  return { ...selection, actorName: choices.name, targetName: target.name, weaponName: option.name,
    difficulty: skill.difficulty, attribute: skill.attribute, crit: skill.crit - Number(markedCrit && !skill.keen),
    vicious: skill.vicious || markedCrit, markedCrit: markedCrit ? true : undefined,
    relation: marked && sheet.level >= 10 ? 'weak' : selection.relation, precision: marked ? Math.floor(sheet.level / 4) : undefined,
    knack: sheet.heroClass?.id === 'rogue' && sheet.level >= 4, luck, modifier, armor: target.armor, sides: resolved.sides,
    sneak, sneakExplodes, gunslingerCrit, frightened: !!choices.tracking?.conditions?.some(condition => condition.id === 'frightened'),
    forcedCrit: selection.close && target.conditions.includes('unconscious'), fixed: !die && !steps,
    bonus: bonus + (die || steps ? 0 : base - 1) + Number(consecrated), ...(consecrated && { consecrated: true }), perDie: bonusPerDie + resolved.overflow,
    explosionFrom: (exploding || sneakExplodes) && resolved.sides > 1 ? option.explosionFrom ?? resolved.sides : undefined,
    consumesAmmo: !!ammo && !ammo.container, dualWield: sheet.gear.equipped.length === 2 ? true : undefined,
  }
}

const oneDie = (sides: 6 | 20) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
export function rollAttackCheck(key: string, plan: AttackPlan): AttackCheck {
  return { key, plan, d20: [oneDie(20)], bonus: plan.modifier ? oneDie(6) : undefined }
}
export const rollAttackAgain = () => oneDie(20)
export const attackTotal = ({ plan, d20, bonus }: AttackCheck) => d20.at(-1)! + plan.modifier * (bonus ?? 0)
export const attackCritical = (attempt: AttackCheck) => attempt.plan.forcedCrit || attempt.d20.at(-1)! >= attempt.plan.crit
  || !!attempt.plan.markedCrit && attempt.plan.modifier === 1 && attackTotal(attempt) > attempt.plan.crit
export const attackHits = (attempt: AttackCheck) => attackCritical(attempt) || attackTotal(attempt) >= attempt.plan.difficulty
export const luckSpent = (attempt: AttackCheck) => Number(attempt.plan.spendLuck) + (attempt.rerolls ?? 0)
export const attackNextLuck = (attempt: AttackCheck) => attempt.plan.luck - luckSpent(attempt)
  + Number(attempt.damage?.benefit === 'luck') + Number(attackCritical(attempt) && attempt.plan.knack)

const damageCount = (attempt: AttackCheck) => attempt.plan.relation === 'immune' ? 0
  : 1 + Number(attempt.plan.relation === 'weak') + Number(attackCritical(attempt) && attempt.plan.vicious)

export function rollDamageDice(count: number, sides: number, explosionFrom?: number) {
  if (!count) return []
  if (sides === 1) return Array.from({ length: count }, () => [1])
  if (sides === 3) return Array.from({ length: count }, () => [Math.ceil(oneDie(6) / 2)])
  return rollQuickDice([{ sides: sides as 4 | 6 | 8 | 10 | 12, count,
    explosion: explosionFrom ? { from: explosionFrom, to: sides } : undefined,
  }]).groups[0]!.dice
}

function attackExplosion(attempt: AttackCheck) {
  const { explosionFrom, gunslingerCrit, sides } = attempt.plan
  return explosionFrom ?? (gunslingerCrit && attackCritical(attempt) && sides > 1 ? sides : undefined)
}

export function rollAttackDamage(attempt: AttackCheck, benefit?: CriticalBenefit): NonNullable<AttackCheck['damage']> {
  const { sides, sneak, sneakExplodes, relation } = attempt.plan
  return { benefit, dice: rollDamageDice(damageCount(attempt), sides, attackExplosion(attempt)),
    sneak: rollDamageDice(relation === 'immune' ? 0 : sneak, 4, sneakExplodes ? 4 : undefined) }
}

export function attackDamage(attempt: AttackCheck) {
  const { plan, damage } = attempt
  if (!damage || plan.relation === 'immune') return 0
  const dice = [...damage.dice, ...damage.sneak].flat().reduce((sum, face) => sum + face, 0)
  const penalty = plan.frightened ? 2 * (Number(!plan.fixed) * damage.dice.length + damage.sneak.length) : 0
  const gunslingerCrit = attackCritical(attempt) ? plan.gunslingerCrit : undefined
  const armor = plan.relation === 'weak' || gunslingerCrit?.ignoresArmor ? 0 : Math.max(0, plan.armor - damage.sneak.length)
  const harm = Math.max(0, dice + plan.bonus + (gunslingerCrit?.grit ?? 0) + damage.dice.length * plan.perDie + Number(plan.flanked) * 2 + Number(plan.steadyAim) * 2 - penalty
    + (damage.benefit === 'damage' ? plan.attribute : 0) - armor)
  return harm > 0 ? harm + (plan.precision ?? 0) : 0
}

export function zombieSurvives(board: GmEncounter, attempt: AttackCheck) {
  const target = board.enemies.find(enemy => enemy.id === attempt.plan.target)
  return !!target?.profileId && target.hp > 0 && attackDamage(attempt) >= target.hp
    && !attackCritical(attempt) && attempt.plan.relation === 'ordinary'
    && !!gmReferenceProfileById.get(target.profileId)?.actions.some(action => action.startsWith('Zombie: '))
}

export const isTrollTarget = (board: GmEncounter, attempt: AttackCheck) =>
  board.enemies.some(enemy => enemy.id === attempt.plan.target && enemy.profileId === 'troll')

export function trollSurvives(board: GmEncounter, attempt: AttackCheck) {
  const target = board.enemies.find(enemy => enemy.id === attempt.plan.target)
  return target?.profileId === 'troll' && target.hp > 0 && attackDamage(attempt) >= target.hp && attempt.plan.relation === 'ordinary'
}

export function withoutTrollArmor(attempt: AttackCheck): AttackCheck {
  return { ...attempt, plan: { ...attempt.plan, armor: 0 } }
}

function fortifiedCounter(enemy?: GmEnemy) {
  if (enemy?.profileId && gmCreatureById.get(enemy.profileId)?.fortified)
    return enemy.counters?.find(counter => counter.name === 'Fortificado')
}

export function fortifiedBlocks(board: GmEncounter, attempt: AttackCheck) {
  const counter = fortifiedCounter(board.enemies.find(enemy => enemy.id === attempt.plan.target))
  return !!counter?.value && attackHits(attempt) && !attackCritical(attempt)
    && attackTotal(attempt) - attempt.plan.difficulty < counter.value
}

export function applyAttackToBoard(board: GmEncounter, attempt: AttackCheck, acted: boolean, sunlight?: 'protect' | 'sunlight', nativeTrolls = false) {
  const target = board.enemies.find(enemy => enemy.id === attempt.plan.target)
  const protectedTarget = target && (sunlight === 'protect' && zombieSurvives(board, attempt)
    || nativeTrolls && sunlight !== 'sunlight' && trollSurvives(board, attempt))
  const exposedTroll = nativeTrolls && sunlight === 'sunlight' && isTrollTarget(board, attempt)
  const blocked = fortifiedBlocks(board, attempt)
  const harm = blocked ? 0 : protectedTarget ? target.hp - 1 : attackDamage(exposedTroll ? withoutTrollArmor(attempt) : attempt)
  const damaged = changeEnemyHp(board, attempt.plan.target, -harm)
  const counter = fortifiedCounter(target)
  const next = counter?.value && attackHits(attempt) ? patchGmEnemy(damaged, attempt.plan.target, enemy => ({
    ...enemy, counters: enemy.counters?.map(entry => entry.id === counter.id ? { ...entry, value: entry.value - 1 } : entry),
  })) : damaged
  return acted ? toggleGmActed(next, 'heroIds', attempt.plan.actor) : next
}

export function applyAttackToSheet(choices: Decisions, attempt: AttackCheck) {
  if (choices.tracking?.soloCombatReceipts?.includes(attempt.key)) return choices
  const nextLuck = attackNextLuck(attempt)
  const consumesAmmo = attempt.plan.consumesAmmo && attempt.plan.ammo !== 'arrow'
  if (nextLuck === attempt.plan.luck && !consumesAmmo) return choices
  const sheet = deriveCharacter(choices)
  const { luck } = currentResources(sheet, choices.tracking)
  if (luck !== attempt.plan.luck || nextLuck < 0) return
  let next = choices
  if (consumesAmmo) {
    const ammo = sheet.gear.lines.find(line => line.item.id === attempt.plan.ammo && !line.item.ammunition?.container)
    if (!ammo?.carried) return
    const inventory = planInventoryChange(choices, sheet, { id: ammo.item.id, quantity: ammo.quantity - 1, carried: ammo.carried - 1 })
    if (inventory.error) return
    next = { ...choices, ...inventory.patch }
  }
  return { ...next, tracking: { ...next.tracking, luck: nextLuck,
    soloCombatReceipts: [...(next.tracking?.soloCombatReceipts ?? []), attempt.key].slice(-4096),
  } }
}

export function attackSummary(attempt: AttackCheck, board: GmEncounter, sunlight?: 'protect' | 'sunlight', nativeTrolls = false): AttackLog {
  const { plan, damage } = attempt
  const title = plan.actorName + ' → ' + plan.targetName + ' · '
  const check = ' · d20 ' + attempt.d20.join(' → ') + (attempt.bonus ? (plan.modifier > 0 ? ' + ' : ' − ') + attempt.bonus : '')
    + ' = ' + attackTotal(attempt) + ' / ' + plan.difficulty
  const dieText = damage && [...damage.dice, ...damage.sneak].map(chain => chain.join('+')).join(' / ')
  const exposedTroll = nativeTrolls && sunlight === 'sunlight' && isTrollTarget(board, attempt)
  const blocked = fortifiedBlocks(board, attempt)
  const harm = (blocked ? 0 : attackDamage(exposedTroll ? withoutTrollArmor(attempt) : attempt)) + (dieText ? ' (' + dieText + ')' : '')
  const nextLuck = attackNextLuck(attempt)
  const luck = nextLuck !== plan.luck ? ' · ' + plan.luck + ' → ' + nextLuck : ''
  const survived = sunlight === 'protect' && zombieSurvives(board, attempt)
  const regenerated = nativeTrolls && sunlight !== 'sunlight' && trollSurvives(board, attempt)
  return { round: board.time.round, sneakActor: damage && plan.sneak ? plan.actor : undefined,
    mark: plan.mark ? { actor: plan.actor, target: plan.target } : undefined, text: [
    title + plan.weaponName[0] + check + (damage ? ' · ' + harm + ' de dano' : ' · Erro') + (luck ? luck + ' Sorte' : '')
      + (plan.consecrated && damage && plan.relation !== 'immune' ? ' · Consagração +1' : '')
      + (plan.consumesAmmo ? ' · 1 munição' : '') + (attackCritical(attempt) ? ' · Crítico' : '')
      + (blocked ? ' · Fortificado bloqueou o dano' : '')
      + (regenerated ? ' · Troll ficou com 1 PV pela Regeneração' : survived ? ' · Zumbi ficou com 1 PV' : sunlight === 'sunlight' ? ' · Luz solar' : ''),
    title + plan.weaponName[1] + check + (damage ? ' · ' + harm + ' damage' : ' · Miss') + (luck ? luck + ' Luck' : '')
      + (plan.consecrated && damage && plan.relation !== 'immune' ? ' · Consecration +1' : '')
      + (plan.consumesAmmo ? ' · 1 ammunition' : '') + (attackCritical(attempt) ? ' · Critical' : '')
      + (blocked ? ' · Fortified blocked the damage' : '')
      + (regenerated ? ' · Troll stayed at 1 HP through Regeneration' : survived ? ' · Zombie stayed at 1 HP' : sunlight === 'sunlight' ? ' · Sunlight' : ''),
  ] }
}

export function isAttackCheck(value: unknown): value is AttackCheck {
  if (!record(value) || !isAttackKey(value.key) || !record(value.plan) || !Array.isArray(value.d20)
    || value.d20.length !== 1 || !value.d20.every(face => integer(face, 1, 20))) return false
  const plan = value.plan
  return actorId(plan.actor) && actorId(plan.target) && short(plan.weapon) && typeof plan.alternate === 'boolean' && isSkill(plan.skill)
    && (plan.thrown === undefined || plan.thrown === true) && (plan.ammo === undefined || short(plan.ammo)) && isCircumstance(plan.circumstance) && typeof plan.spendLuck === 'boolean'
    && typeof plan.close === 'boolean' && isAttackRelation(plan.relation) && typeof plan.flanked === 'boolean' && typeof plan.steadyAim === 'boolean'
    && short(plan.actorName, gmLimits.name) && short(plan.targetName, gmLimits.name) && Array.isArray(plan.weaponName)
    && plan.weaponName.length === 2 && plan.weaponName.every(name => short(name)) && integer(plan.difficulty, -100, 1000)
    && integer(plan.attribute, 0, 100) && integer(plan.crit, 1, 20) && typeof plan.vicious === 'boolean' && typeof plan.knack === 'boolean'
    && integer(plan.sneak, 0, 40) && typeof plan.sneakExplodes === 'boolean' && typeof plan.frightened === 'boolean'
    && typeof plan.forcedCrit === 'boolean' && typeof plan.fixed === 'boolean'
    && integer(plan.luck, 0, gmLimits.number) && (!plan.spendLuck || plan.luck > 0) && integer(plan.modifier, -1, 1)
    && integer(plan.armor, 0, gmLimits.number) && damageSides.includes(plan.sides as number)
    && integer(plan.bonus, -100, 1000) && integer(plan.perDie, -100, 1000)
    && (plan.explosionFrom === undefined || integer(plan.explosionFrom, 2, plan.sides as number))
    && (plan.gunslingerCrit === undefined || record(plan.gunslingerCrit)
      && integer(plan.gunslingerCrit.grit, 1, 100) && typeof plan.gunslingerCrit.ignoresArmor === 'boolean')
    && (plan.mark === undefined || plan.mark === true) && (plan.markedCrit === undefined || plan.markedCrit === true)
    && (plan.precision === undefined || integer(plan.precision, 0, 100))
    && (plan.consecrated === undefined || plan.consecrated === true && isConsecratableWeapon(plan.weapon))
    && (plan.dualWield === undefined || plan.dualWield === true) && typeof plan.consumesAmmo === 'boolean' && (!plan.consumesAmmo || !!plan.ammo)
    && (plan.modifier ? integer(value.bonus, 1, 6) : value.bonus === undefined)
    && value.rerolls === undefined && value.damage === undefined
}

export function validAttackDamage(attempt: AttackCheck, { dice, sneak, benefit }: NonNullable<AttackCheck['damage']>) {
  if (!attackHits(attempt) || !!benefit !== attackCritical(attempt) || dice.length !== damageCount(attempt)
    || sneak.length !== (attempt.plan.relation === 'immune' ? 0 : attempt.plan.sneak)) return false
  const { sides, sneakExplodes } = attempt.plan
  return validDamageDice(dice, sides, attackExplosion(attempt)) && validDamageDice(sneak, 4, sneakExplodes ? 4 : undefined)
}

function validDamageDice(dice: number[][], sides: number, explosionFrom?: number) {
  return dice.every(chain => chain.length > 0 && chain.length <= quickDiceExplosionLimit + 1
    && chain.every((face, index) => integer(face, 1, sides) && (explosionFrom === undefined ? chain.length === 1
      : index < chain.length - 1 ? face >= explosionFrom : face < explosionFrom || chain.length === quickDiceExplosionLimit + 1)))
}
