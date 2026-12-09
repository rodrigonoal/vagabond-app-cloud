import { feetPerSquare } from '@vagabond/domain/distance'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintCells, gmFootprintDistance, gmGridSteps } from '@vagabond/domain/gm-grid'
import { attackLineClear, creatureSize, heroGripInReach } from './combat-contact'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { damageDie } from '@vagabond/domain/attack-dice'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import type { DamageRoll } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { describeHeldBeingAttack, itemById, rangeLimits } from '@vagabond/domain/gear'
import { changeEnemyHp, gmLimits, gmSizes, isGmHeroGrip, linkedToken, nextGmId, patchGmEnemy, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmDruidForm, GmEncounter, GmEnemy, GmHeroGrip, GmSize, GmToken } from '@vagabond/domain/gm-table'
import { englishSkills } from '@vagabond/rulebook/locale'
import { skills } from '@vagabond/rulebook/character-rules'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { skraethPoisonDagger } from '@vagabond/rulebook/gear'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'
import { check } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/rulebook/character-rules'
import type { Text } from './catalog'
import { combatDistanceMoved, difficultFooting, isSwordSorceryUse } from './combat-movement'
import type { CombatMovement, SwordSorceryUse } from './combat-movement'
import { damageImmunities, imbueSpell, isAttackImbue, magicDamageRelation, rollImbueDamage, validImbueDamage } from './weapon-imbue'
import type { AttackImbue, ImbueDamage, ImbueSelection } from './weapon-imbue'
import { applyEnemySpellCondition, canControlEnemy, cleanseEnemy, cleansedConditions, debuffCondition, enemyCanReceiveShockCondition, enemyHitDice, enemyImmuneToCondition, forbidsOtherActions, holdCriticalDuration } from './spell-effects'
import { burnEnemy } from './combat-burning'
import { alchemicalPotency, alchemicalThrow, eurekaMargin, gainStudiedDie, useItemChange } from './combat-alchemy'
import { wardReduction } from './ward-reaction'
import { bullyWeaponId, heldBullyCreature, validBullyGrip } from './bully'
import { fisticuffsDie, fisticuffsSteps, isFisticuffsPlan } from './fisticuffs'
import type { FisticuffsPlan, FisticuffsRoll } from './fisticuffs'
import { heroShove } from './combat-shove'
import type { ShoveChoice, ShovePlan } from './combat-shove'
import type { HeroLink } from './PlayArea'
import type { WardReaction } from './ward-reaction'
import { beastAttacks } from './beast-actions'
import type { DamageBase } from '@vagabond/rulebook/magic'
import type { GmCountdownFace } from '@vagabond/domain/gm-table'

export type AttackRelation = 'ordinary' | 'weak' | 'immune'
export type CriticalBenefit = 'damage' | 'luck' | 'spell'
export type AttackCircumstance = 'normal' | 'favor' | 'hinder'
type Ammo = { id: string; name: Text; quantity: number; container: boolean }
export type WeaponOption = {
  id: string; alternate: boolean; thrown?: true; throwHinder?: boolean; name: Text; damage: string; rangedHinder: boolean; range: number | null
  roll: DamageRoll; explosionFrom?: number; ammo?: Ammo[]; bully?: number
  natural?: { count: number; element?: DamageBase; recharge?: GmCountdownFace; acidBurn?: boolean }
  rangedWeapon: boolean; skills: { id: Skill; difficulty: number; attribute: number; crit: number; keen: boolean; vicious: boolean; defense: boolean; sneakEligible: boolean; range: number | null; grapple?: true }[]
}
export type AttackSelection = {
  actor: number; target: number; weapon: string; alternate: boolean; thrown?: true; skill: Skill; ammo?: string
  circumstance: AttackCircumstance; spendLuck: boolean; close: boolean; relation: AttackRelation
  flanked: boolean; steadyAim: boolean; mark?: true; imbue?: ImbueSelection; grapple?: 'grab' | 'hold'; shove?: true; crowdControl?: true
}
export type AttackPlan = Omit<AttackSelection, 'imbue' | 'grapple' | 'shove' | 'crowdControl'> & {
  grapple?: GmHeroGrip & { hold?: true }
  shove?: ShovePlan
  fisticuffs?: FisticuffsPlan
  bully?: { token: number; armor: number; relation: AttackRelation }
  swordSorcery?: SwordSorceryUse
  imbue?: AttackImbue
  respectsWalls?: true
  actorName: string; targetName: string; weaponName: Text
  difficulty: number; attribute: number; crit: number; vicious: boolean; knack: boolean; luck: number
  sneak: number; sneakExplodes: boolean; frightened: boolean; forcedCrit: boolean; fixed: boolean
  modifier: -1 | 0 | 1; armor: number; sides: number; bonus: number; perDie: number; explosionFrom?: number
  gunslingerCrit?: { grit: number; ignoresArmor: boolean }
  consumesAmmo: boolean; dualWield?: true; markedCrit?: true; precision?: number; consecrated?: true; ethereal?: true
  towerBlade?: true
  naturalDice?: number
  naturalPackAlly?: number
  naturalPounce?: true
  naturalAcid?: true
  eureka?: number
}
export type AttackCheck = {
  key: string; plan: AttackPlan; d20: number[]; bonus?: number; rerolls?: number
  damage?: { benefit?: CriticalBenefit; dice: number[][]; sneak: number[][]; imbue?: ImbueDamage; bullyWeak?: number[] }
  fists?: FisticuffsRoll
  ward?: WardReaction
  wardSunlight?: true
}
export type AttackLog = { round: number; text: Text; sneakActor?: number; mark?: { actor: number; target: number }; gearKey?: string; arcaneSurge?: string;
  fisticuffs?: { actor: number; steps: number; opening?: true } }

const damageSides = [1, 3, 4, 6, 8, 10, 12]
export const isTowerBlessedWeapon = (id: string) => !!itemById.get(id.replace(/-[0-9]+$/, '').split('@')[0]!)?.weapon
const actorId = (id: unknown) => integer(id, 1, gmLimits.number)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const short = (value: unknown, max = 120): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max
export const isAttackKey = (key: unknown): key is string => typeof key === 'string' && /^attack-[a-z0-9-]{1,53}$/i.test(key)
export const isSkill = (skill: unknown): skill is Skill => typeof skill === 'string' && Object.hasOwn(skills, skill)
export const isCircumstance = (value: unknown): value is AttackCircumstance => value === 'normal' || value === 'favor' || value === 'hinder'
export const isAttackRelation = (value: unknown): value is AttackRelation => value === 'ordinary' || value === 'weak' || value === 'immune'
export const isCriticalBenefit = (value: unknown): value is CriticalBenefit => value === 'damage' || value === 'luck' || value === 'spell'
export const attackSkillName = (id: Skill): Text => [skills[id].name, englishSkills[id]]
export const isConsecratableWeapon = (id: unknown): id is string => short(id) && id !== 'unarmed'
export const undeadTarget = (board: GmEncounter, target: number) => {
  const enemy = board.enemies.find(enemy => enemy.id === target)
  return enemy?.undead === true || /\bUndead\b/i.test(gmCreatureById.get(enemy?.profileId ?? '')?.type ?? '')
}

export function weaponOptions(sheet: Character, held?: NonNullable<ReturnType<typeof heldBullyCreature>>): WeaponOption[] {
  const captive = held && { attack: describeHeldBeingAttack(bullyWeaponId(held.marker.id), held.enemy.name, sheet), fromPack: false }
  const attacks = [...sheet.gear.attacks.map(attack => ({ attack, fromPack: false })),
    ...sheet.gear.throwableAttacks.map(attack => ({ attack, fromPack: true })), ...(captive ? [captive] : [])]
  return attacks.flatMap(({ attack, fromPack }) => {
    const item = itemById.get(attack.id.replace(/-[0-9]+$/, '').split('@')[0]!)
    const isCaptive = attack === captive?.attack
    const name: Text = isCaptive ? ['Criatura contida · ' + attack.name, 'Held creature · ' + attack.name]
      : [attack.name, item?.original ?? (attack.id === 'unarmed' ? 'Unarmed' : attack.name)]
    const keen = attack.properties.some(property => property.id === 'keen' && property.active)
    const vicious = attack.properties.some(property => property.id === 'vicious' && property.active)
    const defense = attack.properties.some(property => property.id === 'defense' && property.active)
    const grapple = attack.properties.some(property => property.id === 'grapple' && property.active)
    const finesseOrRanged = attack.skills.some(skill => skill.id === 'finesse' || skill.id === 'ranged')
    const options = attack.skills.flatMap(({ id, difficulty, trained }) => {
      const attribute = sheet.attributes[skills[id].stat]
      return difficulty == null || attribute == null ? [] : [{
        id, difficulty, attribute, crit: attack.critic + Number(keen && !trained), keen: keen && trained, vicious: vicious && trained, defense: defense && trained, sneakEligible: finesseOrRanged || keen && trained,
        range: attack.rangeFeet == null ? null : attack.rangeFeet / (attack.rangeDoubled && !trained ? 2 : 1),
        grapple: grapple && trained ? true as const : undefined,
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
        bully: isCaptive ? held?.marker.id : undefined,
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
        skills: options.map(skill => ({ ...skill, range: null, defense: false, grapple: undefined })) }
      return fromPack ? [thrown] : [option, thrown]
    })
  }).concat(sheet.gear.hands < 2 ? sheet.gear.lines.flatMap(({ item, carried }): WeaponOption[] => {
    if (!carried || !alchemicalThrow(item.id)) return []
    const options = (['craft', 'ranged'] as const).flatMap(id => {
      const attribute = sheet.attributes[skills[id].stat]
      const difficulty = check(attribute, sheet.trainings.has(id))
      return difficulty == null || attribute == null ? [] : [{ id, difficulty, attribute, crit: 20,
        keen: false, vicious: false, defense: false, sneakEligible: false, range: null }]
    })
    const potency = alchemicalPotency(sheet)
    return options.length ? [{ id: item.id, name: [item.name + ' (arremesso)', item.original + ' (thrown)'], damage: potency ? 'd6! +' + potency : 'd6',
      roll: { base: 6, die: true, bonusPerDie: potency, exploding: potency > 0 }, alternate: false,
      thrown: true, throwHinder: !sheet.countPerk('knife-juggler'), range: null, rangedHinder: true, rangedWeapon: true, skills: options }] : []
  }) : [])
}

function bullyForSheet(board: GmEncounter, actor: number, sheet: Character, movement?: CombatMovement) {
  return sheet.countPerk('bully') && sheet.gear.hands === 0
    ? heldBullyCreature(board, actor, movement, sheet.ancestry?.size === 'Pequeno') : undefined
}

function naturalWeapons(form: GmDruidForm, sheet: Character): WeaponOption[] {
  const savagery = sheet.heroClass?.id === 'druid' ? Math.floor((sheet.level + 2) / 4) : 0
  return beastAttacks(form).flatMap(({ weapon, names, base, count, die, exploding, range, ranged, recharge, element, acidBurn }) => {
    const id = form.usesCastingSkill && sheet.castingSkill ? sheet.castingSkill : ranged ? 'ranged' : 'brawl'
    const skill = sheet.skillList.find(candidate => candidate.id === id)
    const attribute = sheet.attributes[skills[id].stat]
    if (skill?.difficulty == null || attribute == null) return []
    return [{ id: weapon, alternate: false, name: names,
      damage: (die ? `${count === 1 ? '' : count}d${base}${exploding ? '!' : ''}` : base) + (savagery ? ` + ${savagery}` : ''),
      range, rangedHinder: false, rangedWeapon: ranged, natural: { count, element, recharge, acidBurn },
      roll: { base, die, bonus: savagery }, explosionFrom: exploding ? base : undefined,
      skills: [{ id, difficulty: skill.difficulty, attribute, range, crit: 20, keen: false, vicious: false, defense: false, sneakEligible: false }] }]
  })
}

export function naturalDefense(option: Pick<WeaponOption, 'natural'>, enemy: GmEnemy, beastMode: boolean) {
  if (!option.natural) return undefined
  const element = option.natural.element
  const relation = element && element !== 'Contusão'
    ? magicDamageRelation(enemy, element, beastMode) : bullyDamageRelation(enemy, beastMode)
  return relation === 'guided' ? 'ordinary' : relation
}

export function naturalTactics(board: GmEncounter, selection: Pick<AttackSelection, 'actor' | 'target'>,
  motion?: CombatMovement, livingHeroes?: ReadonlySet<number>, ownTurn = true) {
  const form = gmHeroForm(board, selection.actor)
  const abilities = gmDruidProfile(form)?.profile.beast?.abilities
  const target = linkedToken(board, { id: selection.target, type: 'creature' })
  if (!target || !abilities?.length) return { packAllies: [], naturalPounce: undefined }
  const pack = abilities.some(({ en }) => en.startsWith('Pack Hunter:'))
  const allies = pack ? board.tokens.filter(token => token.heroId !== selection.actor && gmTokenSide(token) === 'party'
    && (token.heroId !== undefined ? livingHeroes?.has(token.heroId) ?? true : board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp > 0))
    && gmFootprintDistance(token, target, board.grid?.mode === 'hex') <= 1 && attackLineClear(board, motion, token, target)) : []
  const pounce = ownTurn && abilities.find(({ en }) => en.startsWith('Pounce:'))?.en
  const distance = pounce && /moves at least (\d+)'/.exec(pounce)?.[1]
  const maximum = pounce && /if it is (\w+) or smaller/.exec(pounce)?.[1]?.toLowerCase()
  const size = maximum ? gmSizes.findIndex(item => item === maximum) : gmSizes.length - 1
  const knockdown = !!distance && combatDistanceMoved(board, motion, selection.actor) >= Number(distance)
    && creatureSize(board, target) <= size
  return { packAllies: allies.map(ally => ally.id), naturalPounce: knockdown ? true as const : undefined }
}

export function combatWeaponOptions(board: GmEncounter, actor: number, hero: HeroLink, movement?: CombatMovement) {
  const form = gmHeroForm(board, actor)
  if (form && !form.ownActions) return hero.inventory ? naturalWeapons(form, deriveCharacter(hero.inventory)) : []
  const sheet = hero.grappleFavor && hero.inventory && deriveCharacter(hero.inventory)
  const captive = sheet && bullyForSheet(board, actor, sheet, movement)
  return sheet && captive ? weaponOptions(sheet, captive) : hero.weapons ?? []
}

export function bullyDamageRelation(enemy: GmEnemy, bypassNonRelic = false): AttackRelation {
  const immunity = damageImmunities(enemy, bypassNonRelic)
  if (/\bPhysical\b/i.test(immunity)) return 'immune'
  const relation = magicDamageRelation(enemy, 'Contusão', bypassNonRelic)
  return relation === 'guided' ? 'ordinary' : relation
}

export function attackDistance(board: GmEncounter, actor: number, target: number) {
  const from = linkedToken(board, { id: actor, type: 'hero' })
  const to = linkedToken(board, { id: target, type: 'creature' })
  return from && to ? gmFootprintDistance(from, to, board.grid?.mode === 'hex') * feetPerSquare : undefined
}

export function attackTargetVisible(board: GmEncounter, actor: number, target: number, motion?: CombatMovement) {
  const from = linkedToken(board, { id: actor, type: 'hero' })
  const to = linkedToken(board, { id: target, type: 'creature' })
  if (!from || !to) return false
  return attackLineClear(board, motion, from, to)
}

export function canShakeAwake(board: GmEncounter, actor: number, target: GmToken, movement?: CombatMovement) {
  if (target.heroId === actor || board.acted?.heroIds.includes(actor)) return false
  const source = linkedToken(board, { id: actor, type: 'hero' })
  if (!source) return false
  const hex = board.grid?.mode === 'hex'
  if (hex || !movement) return gmFootprintDistance(source, target, hex) <= 1
  const wall = (x: number, y: number) => movement.terrain[`${x},${y}`] === 'wall'
  return gmFootprintCells(source).some(from => gmFootprintCells(target).some(to =>
    gmGridSteps(from, to, false) <= 1 && !wall(to.x, to.y)
    && (from.x === to.x || from.y === to.y || !wall(from.x, to.y) || !wall(to.x, from.y))))
}

export { attackLineClear } from './combat-contact'

const vulnerable = ['vulnerable', 'blinded', 'restrained', 'incapacitated', 'unconscious', 'paralyzed']
export function attackFooting(board: GmEncounter, selection: Pick<AttackSelection, 'actor' | 'target'>, movement?: CombatMovement) {
  return {
    actor: difficultFooting(movement, linkedToken(board, { type: 'hero', id: selection.actor })),
    target: difficultFooting(movement, linkedToken(board, { type: 'creature', id: selection.target })),
  }
}

export function vulnerableTarget(target: GmEnemy, option: Pick<WeaponOption, 'rangedWeapon'>, flanked: boolean, terrain = false) {
  return terrain || flanked || target.conditions.some(condition => vulnerable.includes(condition))
    || !option.rangedWeapon && target.conditions.includes('prone')
}

export function attackModifier(selection: Pick<AttackSelection, 'circumstance' | 'spendLuck' | 'close' | 'skill'>, option: Pick<WeaponOption, 'rangedWeapon' | 'throwHinder' | 'rangedHinder'>,
  restrained: boolean, target: GmEnemy, flanked: boolean, terrain?: ReturnType<typeof attackFooting>, distance?: number, environmentalHinder: number | boolean = false) {
  const extra = Number(selection.circumstance === 'favor') - Number(selection.circumstance === 'hinder')
  const nearPenalty = selection.close && selection.skill === 'ranged' && option.rangedHinder
  const throwPenalty = !!option.throwHinder && distance !== undefined && distance > rangeLimits.near
  return Math.sign(extra + Number(selection.spendLuck) + Number(vulnerableTarget(target, option, flanked, terrain?.target)) - Number(nearPenalty || throwPenalty) - Number(restrained || terrain?.actor || false) - Number(environmentalHinder)) as -1 | 0 | 1
}

export function attackConditionPenalties(conditions: readonly string[] | undefined, restrained: boolean, unseenTarget = false) {
  return {
    vulnerable: restrained || !!conditions?.some(id => ['restrained', 'blinded', 'vulnerable'].includes(id)),
    hinder: Number(conditions?.includes('confused') ?? false) + Number(unseenTarget && !conditions?.includes('blinded')),
  }
}

export function grappleContestSelection(board: GmEncounter, source: GmToken, target: number): AttackSelection | undefined {
  const grip = source.grip
  if (source.heroId === undefined || grip?.kind !== 'hero-grapple') return
  const distance = attackDistance(board, source.heroId, target)
  if (distance === undefined) return
  return { actor: source.heroId, target, weapon: grip.weapon, skill: grip.skill, alternate: false, grapple: 'hold',
    circumstance: 'normal', spendLuck: false, close: distance <= feetPerSquare, relation: 'ordinary', flanked: false, steadyAim: false }
}

export function heroGrappleOption(board: GmEncounter, actor: number, target: number, weapon: WeaponOption, skill: WeaponOption['skills'][number],
  small: boolean, hulking: boolean, motion?: CombatMovement) {
  const source = linkedToken(board, { id: actor, type: 'hero' })
  const marker = linkedToken(board, { id: target, type: 'creature' })
  if (!source || !marker || !skill.grapple || weapon.thrown || skill.range === null) return
  const sizeRank = Math.min(gmSizes.length - 1, creatureSize(board, source, small) + Number(hulking))
  const grip: GmHeroGrip = { kind: 'hero-grapple', size: gmSizes[sizeRank]!, reach: Math.floor(skill.range / feetPerSquare), weapon: weapon.id, skill: skill.id }
  if (!heroGripInReach(board, source, marker, grip, motion)) return
  return { grip, smaller: creatureSize(board, marker) < sizeRank }
}

export function prepareAttack(board: GmEncounter, selection: AttackSelection, choices: Decisions, history: readonly AttackLog[], motion?: CombatMovement, consecrations: readonly string[] = [], environmentalHinder: number | boolean = false, swiftOpening = false, ownTurn = true, livingHeroes?: ReadonlySet<number>): AttackPlan | undefined {
  const sheet = deriveCharacter(choices)
  const { hp, luck } = currentResources(sheet, choices.tracking)
  const form = gmHeroForm(board, selection.actor)
  const conditions = gmFormConditions(choices.tracking?.conditions?.map(({ id }) => id) ?? [], form)
  const target = board.enemies.find(enemy => enemy.id === selection.target && enemy.hp > 0 && enemy.armor !== null)
  if (hp == null || hp <= 0 || !target || target.armor === null || luck === null || selection.spendLuck && luck < 1
    || conditions.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition))) return
  if (selection.crowdControl && (!selection.shove || sheet.heroClass?.id !== 'vanguard')) return
  if (selection.shove) {
    if (form && !form.ownActions) return
    const shove = heroShove(board, selection.actor, target.id, {
      small: sheet.ancestry?.size === 'Pequeno', ancestry: sheet.ancestry?.id, heroClass: sheet.heroClass?.id, level: sheet.level,
    }, motion, ownTurn)
    const difficulty = sheet.skillList.find(skill => skill.id === 'brawl')?.difficulty
    const attribute = sheet.attributes.might
    if (!shove || difficulty == null || attribute == null || forbidsOtherActions(conditions)) return
    const penalties = attackConditionPenalties(conditions, !!sheet.gear.restrained, target.conditions.includes('invisible'))
    const modifier = attackModifier({ ...selection, skill: 'brawl', close: true }, { rangedWeapon: false, rangedHinder: false }, penalties.vulnerable,
      target, selection.flanked, attackFooting(board, selection, motion), undefined,
      Number(environmentalHinder) + penalties.hinder - Number(shove.smaller && sheet.countPerk('bully') > 0))
    return { actor: selection.actor, target: selection.target, weapon: 'shove', skill: 'brawl', alternate: false, circumstance: selection.circumstance,
      spendLuck: selection.spendLuck, close: true, relation: 'ordinary', flanked: selection.flanked, steadyAim: false,
      shove: { ...shove.plan, ...(selection.crowdControl && { crowdControl: true }) },
      respectsWalls: true, actorName: choices.name, targetName: target.name, weaponName: ['Empurrar', 'Shove'], difficulty, attribute, crit: 20,
      modifier, luck, armor: target.armor, forcedCrit: false, fixed: true, frightened: false, vicious: false, knack: false,
      sides: 1, bonus: 0, perDie: 0, sneak: 0, sneakExplodes: false, consumesAmmo: false, ethereal: target.profileId === 'mistblood' ? true : undefined }
  }
  const captive = bullyForSheet(board, selection.actor, sheet, motion)
  const weapons = form && !form.ownActions ? naturalWeapons(form, sheet) : weaponOptions(sheet, captive)
  const option = weapons.find(weapon => weapon.id === selection.weapon && weapon.alternate === selection.alternate && !!weapon.thrown === !!selection.thrown)
  const skill = option?.skills.find(skill => skill.id === selection.skill)
  if (!option || !skill) return
  const bully = option.bully !== undefined && captive
  if (bully && (selection.grapple || selection.imbue || selection.target === bully.enemy.id)) return
  const distance = attackDistance(board, selection.actor, selection.target)
  const gettingGrip = selection.grapple && heroGrappleOption(board, selection.actor, selection.target, option, skill,
    sheet.ancestry?.size === 'Pequeno', sheet.ancestry?.id === 'orc', motion)
  if (selection.grapple && (!gettingGrip || selection.imbue)) return
  const item = alchemicalThrow(option.id)
  if (option.natural && (selection.grapple || selection.imbue || distance === undefined)) return
  const mappedAttack = distance !== undefined || !!item || !!selection.imbue || !!bully
  if (item && selection.imbue || mappedAttack && !attackTargetVisible(board, selection.actor, selection.target, motion)) return
  const defense = bully ? bullyDamageRelation(target) : item ? magicDamageRelation(target, item.element)
    : naturalDefense(option, target, sheet.heroClass?.id === 'druid' && sheet.level >= 6)
  if (distance !== undefined && (selection.close !== (distance <= feetPerSquare) || skill.range != null && distance > skill.range)) return
  if (selection.steadyAim && (!option.rangedWeapon || !sheet.countPerk('steady-aim')) || selection.mark && sheet.heroClass?.id !== 'hunter') return
  const ammo = option.ammo?.find(entry => entry.id === selection.ammo)
  if (option.ammo && !ammo || !option.ammo && selection.ammo) return
  const { bonus = 0, bonusPerDie = 0, base, die, steps, exploding } = option.roll
  const resolved = die || steps ? damageDie(option.roll) : { sides: 1, overflow: 0 }
  const penalties = attackConditionPenalties(conditions, (!form || !!form.ownActions) && !!sheet.gear.restrained, target.conditions.includes('invisible'))
  const tactics = option.natural ? naturalTactics(board, selection, motion, livingHeroes, ownTurn) : undefined
  const modifier = attackModifier(selection, option, penalties.vulnerable, target, selection.flanked || !!tactics?.packAllies.length, attackFooting(board, selection, motion),
    distance, Number(environmentalHinder) + penalties.hinder - Number(!!gettingGrip && gettingGrip.smaller && sheet.countPerk('bully') > 0))
  const sneak = modifier === 1 && skill.sneakEligible && !history.some(entry => entry.round === board.time.round && entry.sneakActor === selection.actor)
    ? sheet.sneakAttackDice ?? 0 : 0
  const sneakExplodes = sneak > 0 && sheet.heroClass?.id === 'rogue' && sheet.level >= 10
  const gunslingerCrit = sheet.heroClass?.id === 'gunslinger' && option.rangedWeapon && sheet.level >= 4
    ? { grit: Math.floor(sheet.level / 4), ignoresArmor: sheet.level >= 6 } : undefined
  const marked = sheet.heroClass?.id === 'hunter' && (selection.mark || history.findLast(entry => entry.mark?.actor === selection.actor)?.mark?.target === target.id)
  const markedCrit = marked && (skill.keen || skill.vicious)
  const consecrated = consecrations.includes(option.id) && undeadTarget(board, target.id)
  const { imbue: _request, grapple: _grapple, shove: _shove, crowdControl: _crowdControl, ...weaponSelection } = selection
  if (gettingGrip) return { ...weaponSelection, grapple: { ...gettingGrip.grip, hold: selection.grapple === 'hold' ? true : undefined },
    respectsWalls: true, alternate: false, relation: 'ordinary', actorName: choices.name, targetName: target.name, weaponName: option.name,
    difficulty: skill.difficulty, attribute: skill.attribute, crit: skill.crit, modifier, luck, armor: target.armor,
    forcedCrit: selection.close && target.conditions.includes('unconscious'), fixed: true, frightened: false, vicious: false,
    knack: sheet.heroClass?.id === 'rogue' && sheet.level >= 4, sides: 1, bonus: 0, perDie: 0, sneak: 0, sneakExplodes: false,
    consumesAmmo: false, ammo: undefined, steadyAim: false, mark: undefined,
    ethereal: target.profileId === 'mistblood' ? true : undefined }
  const source = linkedToken(board, { id: selection.actor, type: 'hero' })
  const brawlerSize = source ? creatureSize(board, source, sheet.ancestry?.size === 'Pequeno') : sheet.ancestry?.size === 'Pequeno' ? 0 : 1
  const fisticuffs = sheet.heroClass?.id === 'pugilist' && selection.skill === 'brawl' && (die || steps) && !selection.thrown
    ? { size: gmSizes[Math.min(gmSizes.length - 1, brawlerSize + Number(sheet.ancestry?.id === 'orc'))]!,
      steps: fisticuffsSteps(history, selection.actor, board.time.round, swiftOpening), opening: swiftOpening ? true as const : undefined,
      grip: bully ? undefined : [option, ...weapons.filter(weapon => weapon !== option)].flatMap(weapon => weapon.skills.flatMap(grappleSkill => {
        const grip = heroGrappleOption(board, selection.actor, selection.target, weapon, grappleSkill,
          sheet.ancestry?.size === 'Pequeno', sheet.ancestry?.id === 'orc', motion)
        return grip ? [grip.grip] : []
      }))[0] } : undefined
  return { ...weaponSelection, fisticuffs,
    bully: bully ? { token: bully.marker.id, armor: bully.enemy.armor ?? 0, relation: bullyDamageRelation(bully.enemy) } : undefined,
    respectsWalls: mappedAttack ? true : undefined, actorName: choices.name, targetName: target.name, weaponName: option.name,
    difficulty: skill.difficulty, attribute: skill.attribute, crit: skill.crit - Number(markedCrit && !skill.keen),
    eureka: selection.skill === 'craft' ? eurekaMargin(sheet) : undefined,
    vicious: skill.vicious || markedCrit, markedCrit: markedCrit ? true : undefined,
    relation: defense && defense !== 'guided' ? defense : marked && sheet.level >= 10 ? 'weak' : selection.relation, precision: marked ? Math.floor(sheet.level / 4) : undefined,
    knack: sheet.heroClass?.id === 'rogue' && sheet.level >= 4, luck, modifier, armor: target.armor, sides: resolved.sides,
    sneak, sneakExplodes, gunslingerCrit, frightened: conditions.includes('frightened'),
    forcedCrit: selection.close && target.conditions.includes('unconscious'), fixed: !die && !steps,
    bonus: bonus + (die || steps ? 0 : base - 1) + Number(consecrated), ...(consecrated && { consecrated: true }), perDie: bonusPerDie + resolved.overflow,
    ...(option.natural && { naturalDice: option.natural.count, naturalPackAlly: tactics?.packAllies[0], naturalPounce: tactics?.naturalPounce,
      ...(option.natural.acidBurn && { naturalAcid: true as const }) }),
    explosionFrom: (exploding || sneakExplodes) && resolved.sides > 1 ? option.explosionFrom ?? resolved.sides : undefined,
    ethereal: target.profileId === 'mistblood' ? true : undefined,
    consumesAmmo: !!ammo && !ammo.container, dualWield: !item && sheet.gear.equipped.length === 2 ? true : undefined,
  }
}

export function mappedWeaponAttackOptions(board: GmEncounter, source: GmToken, target: GmToken, choices: Decisions,
  defender: GmEnemy, movement?: CombatMovement) {
  if (!source.heroId || !attackLineClear(board, movement, source, target)) return []
  const close = gmFootprintDistance(source, target, board.grid?.mode === 'hex') <= 1
  const layout: GmEncounter = { ...board, enemies: [defender], tokens: [
    ...board.tokens.filter(token => token.enemyId === undefined),
    { ...target, id: nextGmId(board.tokens), kind: 'enemy', enemyId: defender.id, heroId: undefined },
  ] }
  return weaponOptions(deriveCharacter(choices)).flatMap(weapon => {
    if (alchemicalThrow(weapon.id) || !weapon.skills.length) return []
    const ammo = weapon.ammo?.find(entry => entry.container) ?? weapon.ammo?.[0]
    return weapon.skills.flatMap(({ id: skill }) => {
      const plan = prepareAttack(layout, { actor: source.heroId!, target: defender.id, weapon: weapon.id, alternate: weapon.alternate, thrown: weapon.thrown,
        skill, ammo: ammo?.id, circumstance: 'normal', spendLuck: false, close, relation: 'ordinary', flanked: false, steadyAim: false }, choices, [], movement)
      return plan ? [{ ...plan, fisticuffs: undefined }] : []
    })
  })
}

const oneDie = (sides: 6 | 20) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
export function rollAttackCheck(key: string, plan: AttackPlan): AttackCheck {
  return { key, plan, d20: [oneDie(20)], bonus: plan.modifier ? oneDie(6) : undefined }
}
export const rollAttackAgain = () => oneDie(20)
export const attackTotal = ({ plan, d20, bonus }: AttackCheck) => d20.at(-1)! + plan.modifier * (bonus ?? 0) + (plan.shove?.bonus ?? 0)
export const attackEarnsStudy = (attempt: AttackCheck) => attempt.plan.eureka !== undefined
  && attackTotal(attempt) - attempt.plan.difficulty >= attempt.plan.eureka
export const attackCritical = (attempt: AttackCheck) => attempt.plan.forcedCrit || attempt.d20.at(-1)! >= attempt.plan.crit
  || !!attempt.plan.markedCrit && attempt.plan.modifier === 1 && attackTotal(attempt) > attempt.plan.crit
export const attackHits = (attempt: AttackCheck) => attackCritical(attempt) || attackTotal(attempt) >= attempt.plan.difficulty
export const luckSpent = (attempt: AttackCheck) => Number(attempt.plan.spendLuck) + (attempt.rerolls ?? 0)
export const attackNextLuck = (attempt: AttackCheck) => attempt.plan.luck - luckSpent(attempt)
  + Number(attempt.damage?.benefit === 'luck' || !!(attempt.plan.grapple || attempt.plan.shove) && attackCritical(attempt)) + Number(attackCritical(attempt) && attempt.plan.knack)

export const damageCount = (attempt: AttackCheck) => attempt.plan.shove || attempt.plan.relation === 'immune' && !attempt.plan.bully ? 0
  : (attempt.plan.naturalDice ?? 1) + Number(attempt.plan.relation === 'weak') + Number(attackCritical(attempt) && attempt.plan.vicious)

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

export function usesFisticuffs(attack: AttackCheck) {
  return !!attack.plan.fisticuffs && attackHits(attack) && damageCount(attack) > 0
}

export function validFisticuffsDie(attack: AttackCheck, faces: number[], benefit?: CriticalBenefit) {
  const count = attack.fists?.dice.length ?? 0
  if (!usesFisticuffs(attack) || count >= damageCount(attack) || attack.damage
    || count > 0 && (!attack.fists?.dice.at(-1)?.choice || benefit !== undefined)
    || count === 0 && (!!benefit !== attackCritical(attack) || benefit === 'spell' && !canUseImbueCritical(attack.plan))) return false
  const { sides, explosionFrom } = fisticuffsDie(attack)
  return validDamageDice([faces], sides, explosionFrom)
}

export function rollAttackDamage(attempt: AttackCheck, benefit?: CriticalBenefit): NonNullable<AttackCheck['damage']> {
  const { sides, sneak, sneakExplodes, relation } = attempt.plan
  const explosionFrom = attackExplosion(attempt)
  const captiveDie = attempt.plan.bully?.relation === 'weak' && relation !== 'weak'
  const collateral = attempt.fists ? fisticuffsDie(attempt) : { sides, explosionFrom }
  return { benefit, bullyWeak: captiveDie ? rollDamageDice(1, collateral.sides, collateral.explosionFrom)[0] : undefined,
    dice: attempt.fists ? attempt.fists.dice.map(die => die.faces) : rollDamageDice(damageCount(attempt), sides, explosionFrom),
    sneak: rollDamageDice(relation === 'immune' ? 0 : sneak, 4, sneakExplodes ? 4 : undefined),
    imbue: attempt.plan.imbue?.release ? rollImbueDamage(attempt.plan.imbue) : undefined }
}

export const canUseImbueCritical = (plan: AttackPlan) =>
  !!plan.imbue?.release && plan.imbue.release.relation !== 'immune' && !!imbueSpell(plan.imbue.spell)?.critical

export function attackDamage(attempt: AttackCheck) {
  return Math.max(0, attackBaseDamage(attempt) - wardReduction(attempt.ward))
}

function attackOverflow(attempt: AttackCheck) {
  return attempt.fists?.dice.reduce((total, _, index) => total + fisticuffsDie(attempt, index).overflow, 0) ?? 0
}

function attackBaseDamage(attempt: AttackCheck) {
  const { plan, damage } = attempt
  if (!damage || plan.grapple || plan.shove) return 0
  const dice = [...damage.dice, ...damage.sneak].flat().reduce((sum, face) => sum + face, 0)
  const penalty = plan.frightened ? 2 * (Number(!plan.fixed) * damage.dice.length + damage.sneak.length) : 0
  const gunslingerCrit = attackCritical(attempt) ? plan.gunslingerCrit : undefined
  const attribute = damage.benefit === 'damage' ? plan.attribute : 0
  const damageDice = alchemicalThrow(plan.weapon) ? damage.dice.flat().length : damage.dice.length
  const overflow = attackOverflow(attempt)
  const weapon = plan.relation === 'immune' ? 0 : Math.max(0, dice + overflow + plan.bonus + (gunslingerCrit?.grit ?? 0) + Number(!!plan.towerBlade) + damageDice * plan.perDie + Number(plan.flanked) * 2
    + Number(plan.steadyAim) * 2 - penalty + attribute)
  const release = plan.imbue?.release
  const pool = damage.imbue ? [...damage.imbue.dice.flat(), ...damage.imbue.weak ?? []] : []
  const magic = release?.relation === 'immune' || !pool.length ? 0 : Math.max(0,
    pool.reduce((sum, face) => sum + face, 0) - (release?.frightened ? 2 * pool.length : 0) + (plan.relation === 'immune' ? attribute : 0))
  const armor = Math.max(0, plan.armor - damage.sneak.length)
  const ordinaryWeapon = plan.relation === 'weak' || gunslingerCrit?.ignoresArmor ? 0 : weapon
  const ordinaryMagic = release?.relation === 'weak' ? 0 : magic
  const ordinary = Math.max(0, ordinaryWeapon + ordinaryMagic - armor)
  const harm = ordinary + (weapon - ordinaryWeapon) + (magic - ordinaryMagic)
  const damageAfterArmor = harm > 0 ? harm + (plan.precision ?? 0) : 0
  if (!plan.ethereal) return damageAfterArmor
  if (!plan.consecrated) return Math.ceil(damageAfterArmor / 2)
  // The sanctified weapon bypasses Mistblood resistance, but its spell damage still suffers it.
  const magicAfterArmor = magic - ordinaryMagic + Math.max(0, ordinary - ordinaryWeapon)
  return damageAfterArmor - Math.floor(magicAfterArmor / 2)
}

function bypassesTroll(attempt: AttackCheck) {
  const { imbue, relation, weapon, naturalAcid } = attempt.plan
  const bypass = (type?: string | null) => type === 'Fogo' || type === 'Ácido'
  return (naturalAcid || bypass(alchemicalThrow(weapon)?.element ?? imbue?.converted)) && relation !== 'immune' || !!imbue?.release?.damage
    && imbue.release.relation !== 'immune' && bypass(imbueSpell(imbue.spell)?.damageBase)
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
  return target?.profileId === 'troll' && target.hp > 0 && attackDamage(attempt) >= target.hp && attempt.plan.relation === 'ordinary' && !bypassesTroll(attempt)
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

function daggerPoison(board: GmEncounter, attempt: AttackCheck) {
  const { weapon, target, difficulty, relation } = attempt.plan
  if (weapon.replace(/-[0-9]+$/, '').split('@')[0] !== skraethPoisonDagger.id || relation === 'immune'
    || attackTotal(attempt) - difficulty < 4 || undeadTarget(board, target)) return false
  const enemy = board.enemies.find(enemy => enemy.id === target)
  return !!enemy?.hp && !enemy.conditions.includes('sickened') && magicDamageRelation(enemy, 'Veneno') !== 'immune'
}

export function bullyAttackOnCaptive(board: GmEncounter, attempt: AttackCheck) {
  const grip = attempt.plan.bully
  const damage = attempt.damage
  if (!grip || !damage || !attackHits(attempt)) return
  const captive = validBullyGrip(board, attempt.plan.actor, grip.token)
  if (!captive || captive.id === attempt.plan.target) return
  const dropsWeak = attempt.plan.relation === 'weak' && grip.relation !== 'weak'
  const dice = dropsWeak ? damage.dice.slice(0, -1) : damage.bullyWeak ? [...damage.dice, damage.bullyWeak] : damage.dice
  const fists = attempt.fists && { ...attempt.fists, dice: dice.map((faces, index) => attempt.fists?.dice[index] ?? { faces }) }
  const plan: AttackPlan = { ...attempt.plan, bully: undefined, target: captive.id, targetName: captive.name, armor: grip.armor,
    relation: grip.relation, flanked: false, sneak: 0, precision: undefined, imbue: undefined, ethereal: captive.profileId === 'mistblood' ? true : undefined }
  return { ...attempt, plan, fists, damage: { benefit: damage.benefit, dice, sneak: [] }, ward: undefined, wardSunlight: undefined } satisfies AttackCheck
}

export function applyAttackToBoard(board: GmEncounter, attempt: AttackCheck, acted: boolean, sunlight?: 'protect' | 'sunlight', nativeTrolls = false,
  caster = attempt.plan.actor) {
  if (attempt.plan.grapple) {
    const { grapple, actor, target } = attempt.plan
    const source = linkedToken(board, { id: actor, type: 'hero' })
    const marker = linkedToken(board, { id: target, type: 'creature' })
    const held = source && marker && attackHits(attempt) && !grapple.hold && heroGripInReach(board, source, marker, grapple)
    const next = held ? { ...board, tokens: board.tokens.map(token => token === source ? {
      ...token, grip: { kind: grapple.kind, size: grapple.size, reach: grapple.reach, weapon: grapple.weapon, skill: grapple.skill, target: marker.id },
    } : token) } : board
    return acted ? toggleGmActed(next, 'heroIds', actor) : next
  }
  const target = board.enemies.find(enemy => enemy.id === attempt.plan.target)
  const protectedTarget = target && (sunlight === 'protect' && zombieSurvives(board, attempt)
    || nativeTrolls && sunlight !== 'sunlight' && trollSurvives(board, attempt))
  const exposedTroll = nativeTrolls && sunlight === 'sunlight' && isTrollTarget(board, attempt)
  const blocked = fortifiedBlocks(board, attempt)
  const harm = blocked ? 0 : protectedTarget ? target.hp - 1 : attackDamage(exposedTroll ? withoutTrollArmor(attempt) : attempt)
  const damaged = changeEnemyHp(board, attempt.plan.target, -harm)
  const counter = fortifiedCounter(target)
  let next = counter?.value && attackHits(attempt) ? patchGmEnemy(damaged, attempt.plan.target, enemy => ({
    ...enemy, counters: enemy.counters?.map(entry => entry.id === counter.id ? { ...entry, value: entry.value - 1 } : entry),
  })) : damaged
  if (!blocked && daggerPoison(next, attempt)) next = patchGmEnemy(next, attempt.plan.target, enemy => ({
    ...enemy, conditions: [...enemy.conditions, 'sickened'],
  }))
  const dazedTarget = next.enemies.find(enemy => enemy.id === attempt.plan.target)
  if (!blocked && dazedTarget?.hp && attempt.plan.naturalPounce && attackHits(attempt)
    && !dazedTarget.conditions.includes('prone') && !enemyImmuneToCondition(dazedTarget, 'prone')) {
    next = patchGmEnemy(next, dazedTarget.id, enemy => ({ ...enemy, conditions: [...enemy.conditions, 'prone'] }))
  }
  if (!blocked && dazedTarget?.hp && attempt.plan.weapon.replace(/-[0-9]+$/, '') === 'treant-mace' && attempt.plan.relation !== 'immune'
    && attackTotal(attempt) >= attempt.plan.difficulty + 5) {
    next = applyEnemySpellCondition(next, dazedTarget.id, 'dazed', { key: attempt.key, round: board.time.round }, attempt.plan.weaponName[0])
  }
  const imbue = attempt.plan.imbue
  const criticalEffect = attempt.damage?.benefit === 'spell'
  const flask = alchemicalThrow(attempt.plan.weapon)
  if (!blocked && attempt.plan.naturalAcid && attackHits(attempt) && attempt.plan.relation !== 'immune')
    next = burnEnemy(next, attempt.plan.target, 6, { source: 'acid-spit:' + attempt.plan.actor, element: 'acid' }, attempt.plan.weaponName[0])
  if (!blocked && flask?.burning && attackHits(attempt) && attempt.plan.relation !== 'immune')
    next = burnEnemy(next, attempt.plan.target, 4, { source: attempt.plan.weapon + ':' + attempt.plan.actor,
      element: flask.element === 'Ácido' ? 'acid' : 'fire' }, itemById.get(attempt.plan.weapon)?.name ?? attempt.plan.weaponName[0])
  if (imbue?.release && attackHits(attempt) && imbue.release.relation !== 'immune'
    && (imbue.release.mode !== 'damage' || criticalEffect)) {
    if (!blocked && imbue.spell === 'burn') next = burnEnemy(next, attempt.plan.target, criticalEffect ? 6 : 4,
      { source: 'burn:' + caster, element: 'fire' }, imbueSpell('burn')!.name)
    const cleansing = (imbue.spell === 'cure' || imbue.release.tracksCleanse) && cleansedConditions(imbue.spell)
    if (!blocked && cleansing) next = cleanseEnemy(next, attempt.plan.target, cleansing)
    const debuff = imbue.release.tracksDebuff && debuffCondition(imbue.spell)
    if (!blocked && target && debuff) next = applyEnemySpellCondition(next, target.id, debuff,
      { key: attempt.key, round: board.time.round, continual: criticalEffect ? true : undefined,
        ...(imbue.spell === 'charm' && { charmCaster: caster }), ...(imbue.spell === 'fade' && { endsOnAction: true }),
        ...(imbue.spell === 'fear' && imbue.release.fearSource !== undefined && { fear: { caster, source: imbue.release.fearSource } }) }, imbueSpell(imbue.spell)!.name)
    if (!blocked && target && imbue.release.controlLevel !== undefined && canControlEnemy(target, imbue.release.controlLevel))
      next = applyEnemySpellCondition(next, target.id, 'charmed', { key: attempt.key, round: board.time.round,
        charmCaster: caster, control: true }, imbueSpell('control')!.name)
    const shock = criticalEffect ? 'paralyzed' : 'dazed'
    if (imbue.release.tracksZap && target && enemyCanReceiveShockCondition(target, shock))
      next = applyEnemySpellCondition(next, target.id, shock, { key: attempt.key, round: board.time.round }, imbueSpell('zap')!.name)
    const hd = target && enemyHitDice(target)
    if (target && hd !== undefined && imbue.release.sleepLimit !== undefined && hd <= imbue.release.sleepLimit)
      next = applyEnemySpellCondition(next, target.id, 'unconscious', { key: attempt.key, round: board.time.round }, imbueSpell('sleep')!.name)
    if (target && hd !== undefined && imbue.release.holdLimit !== undefined && hd <= imbue.release.holdLimit)
      next = applyEnemySpellCondition(next, target.id, 'paralyzed', criticalEffect ? holdCriticalDuration(board, attempt.key)
        : { key: attempt.key, round: board.time.round }, imbueSpell('hold')!.name)
  }
  const captiveAttack = bullyAttackOnCaptive(board, attempt)
  if (captiveAttack) next = applyAttackToBoard(next, captiveAttack, false, sunlight, nativeTrolls, caster)
  return acted ? toggleGmActed(next, 'heroIds', attempt.plan.actor) : next
}

export function applyAttackToSheet(choices: Decisions, attempt: AttackCheck) {
  if (choices.tracking?.soloCombatReceipts?.includes(attempt.key)) return choices
  const nextLuck = attackNextLuck(attempt)
  const consumesAmmo = attempt.plan.consumesAmmo && attempt.plan.ammo !== 'arrow'
  const item = alchemicalThrow(attempt.plan.weapon)
  const studied = attackEarnsStudy(attempt)
  if (nextLuck === attempt.plan.luck && !consumesAmmo && !item && !studied) return choices
  const sheet = deriveCharacter(choices)
  const { luck } = currentResources(sheet, choices.tracking)
  if (luck !== attempt.plan.luck || nextLuck < 0 || studied && eurekaMargin(sheet) !== attempt.plan.eureka) return
  let next = item ? useItemChange(choices, sheet, attempt.plan.weapon, -1) : choices
  if (!next) return
  if (consumesAmmo) {
    const ammo = sheet.gear.lines.find(line => line.item.id === attempt.plan.ammo && !line.item.ammunition?.container)
    if (!ammo?.carried) return
    const inventory = planInventoryChange(choices, sheet, { id: ammo.item.id, quantity: ammo.quantity - 1, carried: ammo.carried - 1 })
    if (inventory.error) return
    next = { ...choices, ...inventory.patch }
  }
  if (studied) next = gainStudiedDie(next)
  return { ...next, tracking: { ...next.tracking, luck: nextLuck,
    soloCombatReceipts: [...(next.tracking?.soloCombatReceipts ?? []), attempt.key].slice(-4096),
  } }
}

export function attackSummary(attempt: AttackCheck, board: GmEncounter, sunlight?: 'protect' | 'sunlight', nativeTrolls = false, shove?: ShoveChoice): AttackLog {
  const { plan, damage } = attempt
  const title = plan.actorName + ' → ' + plan.targetName + ' · '
  const check = ' · d20 ' + attempt.d20.join(' → ') + (attempt.bonus ? (plan.modifier > 0 ? ' + ' : ' − ') + attempt.bonus : '')
    + (plan.shove?.bonus ? ' + ' + plan.shove.bonus : '') + ' = ' + attackTotal(attempt) + ' / ' + plan.difficulty
  if (plan.grapple) {
    const hit = attackHits(attempt)
    const pt = plan.grapple.hold ? hit ? 'Manteve o agarrão' : 'O alvo se soltou' : hit ? 'Alvo contido' : 'Falhou ao agarrar'
    const en = plan.grapple.hold ? hit ? 'Maintained the grapple' : 'Target escaped' : hit ? 'Target restrained' : 'Grapple failed'
    return { round: board.time.round, text: [title + pt + check, title + en + check] }
  }
  if (plan.shove) {
    const result: Text = shove?.kind === 'prone' ? ['Alvo derrubado', 'Target knocked Prone']
      : shove?.launch ? ['Alvo arremessado', 'Target launched']
      : shove ? ['Alvo empurrado', 'Target shoved back'] : ['Falhou ao empurrar', 'Shove failed']
    return { round: board.time.round, text: [title + result[0] + check, title + result[1] + check] }
  }
  const dieText = damage && [...damage.dice, ...damage.sneak, ...damage.imbue?.dice ?? [],
    ...damage.imbue?.weak ? [damage.imbue.weak] : []].map(chain => chain.join('+')).join(' / ')
  const exposedTroll = nativeTrolls && sunlight === 'sunlight' && isTrollTarget(board, attempt)
  const blocked = fortifiedBlocks(board, attempt)
  const hpLost = blocked ? 0 : attackDamage(exposedTroll ? withoutTrollArmor(attempt) : attempt)
  const harm = hpLost + (dieText ? ' (' + dieText + ')' : '')
  const nextLuck = attackNextLuck(attempt)
  const luck = nextLuck !== plan.luck ? ' · ' + plan.luck + ' → ' + nextLuck : ''
  const survived = sunlight === 'protect' && zombieSurvives(board, attempt)
  const regenerated = nativeTrolls && sunlight !== 'sunlight' && trollSurvives(board, attempt)
  const spell = plan.imbue && imbueSpell(plan.imbue.spell)
  const payment = plan.imbue?.release
  const consumable = alchemicalThrow(plan.weapon)
  const studied = attackEarnsStudy(attempt)
  const wardCost = attempt.ward ? ' · ' + attempt.ward.amount + ' Mana' : ''
  const targetHp = board.enemies.find(enemy => enemy.id === plan.target)?.hp ?? 0
  const poisoned = !blocked && (targetHp > hpLost || survived || regenerated) && daggerPoison(board, attempt)
  const captive = bullyAttackOnCaptive(board, attempt)
  const steps = attempt.fists?.dice.filter(die => die.choice?.kind === 'grow').length ?? 0
  const fisticuffs = steps ? { actor: plan.actor, steps, opening: plan.fisticuffs?.opening } : undefined
  return { round: board.time.round, fisticuffs, sneakActor: damage && plan.sneak ? plan.actor : undefined,
    mark: plan.mark ? { actor: plan.actor, target: plan.target } : undefined, text: [
    title + plan.weaponName[0] + check + (damage ? ' · ' + harm + ' de dano' : ' · Erro') + (luck ? luck + ' Sorte' : '')
      + (plan.consecrated && damage && plan.relation !== 'immune' ? ' · Consagração +1' : '')
      + (plan.consumesAmmo ? ' · 1 munição' : '') + (attackCritical(attempt) ? ' · Crítico' : '')
      + (consumable ? ' · 1 frasco' : '')
      + (studied ? ' · Eureca · +1 dado de Estudo' : '')
      + (captive ? ' · Brutamontes atingiu ' + captive.plan.targetName : '')
      + (steps ? ' · Arte dos punhos +' + steps + (steps === 1 ? ' categoria' : ' categorias') : '')
      + (spell && payment ? ' · Imbuir ' + spell.name + ' · ' + payment.price + ' Mana' + (payment.surge ? ' · Surto arcano' : '') : '')
      + (plan.imbue?.converted ? ' · Fluxo esotérico: ' + plan.imbue.converted : '')
      + (blocked ? ' · Fortificado bloqueou o dano' : '')
      + (poisoned ? ' · Enjoado (veneno)' : '')
      + (wardCost ? ' · Escudo Arcano' + wardCost : '')
      + (regenerated ? ' · Troll ficou com 1 PV pela Regeneração' : survived ? ' · Zumbi ficou com 1 PV' : sunlight === 'sunlight' ? ' · Luz solar' : ''),
    title + plan.weaponName[1] + check + (damage ? ' · ' + harm + ' damage' : ' · Miss') + (luck ? luck + ' Luck' : '')
      + (plan.consecrated && damage && plan.relation !== 'immune' ? ' · Consecration +1' : '')
      + (plan.consumesAmmo ? ' · 1 ammunition' : '') + (attackCritical(attempt) ? ' · Critical' : '')
      + (consumable ? ' · 1 flask' : '')
      + (studied ? ' · Eureka · +1 Studied die' : '')
      + (captive ? ' · Bully hit ' + captive.plan.targetName : '')
      + (steps ? ' · Fisticuffs +' + steps + (steps === 1 ? ' die size' : ' die sizes') : '')
      + (spell && payment ? ' · Imbue ' + spell.original + ' · ' + payment.price + ' Mana' + (payment.surge ? ' · Arcane Surge' : '') : '')
      + (plan.imbue?.converted ? ' · Esoteric Flow' : '')
      + (wardCost ? ' · Ward' + wardCost : '')
      + (blocked ? ' · Fortified blocked the damage' : '')
      + (poisoned ? ' · Sickened (poison)' : '')
      + (regenerated ? ' · Troll stayed at 1 HP through Regeneration' : survived ? ' · Zombie stayed at 1 HP' : sunlight === 'sunlight' ? ' · Sunlight' : ''),
  ] }
}

export function isMesmerHeroPlan(value: unknown): value is AttackPlan {
  return record(value) && !value.bully && !value.fisticuffs && !value.grapple && !value.shove && !value.imbue && !value.eureka && !value.swordSorcery && !value.mark && !value.spendLuck
    && isAttackCheck({ key: 'attack-mesmer', plan: value, d20: [19], bonus: value.modifier ? 1 : undefined })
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
    && (plan.naturalDice === undefined ? !/^beast-creature-\d+$/.test(plan.weapon as string)
      : integer(plan.naturalDice, 1, 16) && /^beast-creature-\d+$/.test(plan.weapon as string) && !plan.imbue && !plan.grapple && !plan.shove && !plan.thrown)
    && (plan.naturalPackAlly === undefined || !!plan.naturalDice && actorId(plan.naturalPackAlly))
    && (plan.naturalPounce === undefined || !!plan.naturalDice && plan.naturalPounce === true)
    && (plan.naturalAcid === undefined || !!plan.naturalDice && plan.naturalAcid === true)
    && (plan.explosionFrom === undefined || integer(plan.explosionFrom, 2, plan.sides as number))
    && (plan.gunslingerCrit === undefined || record(plan.gunslingerCrit)
      && integer(plan.gunslingerCrit.grit, 1, 100) && typeof plan.gunslingerCrit.ignoresArmor === 'boolean')
    && (plan.mark === undefined || plan.mark === true) && (plan.markedCrit === undefined || plan.markedCrit === true)
    && (plan.precision === undefined || integer(plan.precision, 0, 100))
    && (plan.consecrated === undefined || plan.consecrated === true && isConsecratableWeapon(plan.weapon))
    && (plan.ethereal === undefined || plan.ethereal === true)
    && (plan.swordSorcery === undefined || isSwordSorceryUse(plan.swordSorcery))
    && (plan.towerBlade === undefined || plan.towerBlade === true && isTowerBlessedWeapon(plan.weapon))
    && (plan.shove === undefined ? plan.weapon !== 'shove' : record(plan.shove) && gmSizes.includes(plan.shove.size as GmSize)
      && (plan.shove.forceUnrelenting === undefined || plan.shove.forceUnrelenting === true)
      && (plan.shove.crowdControl === undefined || plan.shove.crowdControl === true)
      && (plan.shove.pushAhead === undefined || plan.shove.pushAhead === true)
      && integer(plan.shove.bonus, 0, gmSizes.length - 1) && plan.weapon === 'shove' && plan.skill === 'brawl' && plan.close === true
      && plan.fixed === true && plan.crit === 20 && !plan.forcedCrit && !plan.knack && !plan.vicious && !plan.steadyAim && plan.relation === 'ordinary'
      && plan.respectsWalls === true && !plan.grapple && !plan.imbue && !plan.fisticuffs && !plan.bully && !plan.mark && !plan.alternate
      && !plan.thrown && !plan.ammo && !plan.consumesAmmo && !plan.dualWield && !plan.swordSorcery && plan.sneak === 0)
    && (plan.bully === undefined ? !/^bully-[0-9]+$/.test(plan.weapon as string)
      : record(plan.bully) && actorId(plan.bully.token) && bullyWeaponId(plan.bully.token) === plan.weapon
        && integer(plan.bully.armor, 0, gmLimits.number) && isAttackRelation(plan.bully.relation) && plan.skill === 'brawl'
        && plan.respectsWalls === true && !plan.grapple && !plan.fixed && !plan.imbue && !plan.thrown && !plan.ammo && !plan.mark
        && !plan.consumesAmmo && !plan.consecrated && !plan.towerBlade && !plan.dualWield && plan.sneak === 0)
    && (plan.fisticuffs === undefined || !plan.grapple && !plan.thrown && !plan.fixed && plan.skill === 'brawl' && isFisticuffsPlan(plan.fisticuffs))
    && (plan.eureka === undefined || plan.skill === 'craft' && integer(plan.eureka, 8, 10))
    && (plan.imbue === undefined || isAttackImbue(plan.imbue))
    && (plan.grapple === undefined || isGmHeroGrip(plan.grapple) && record(plan.grapple)
      && (!('hold' in plan.grapple) || plan.grapple.hold === undefined || plan.grapple.hold === true)
      && plan.grapple.weapon === plan.weapon && plan.grapple.skill === plan.skill && !plan.thrown && !plan.imbue
      && plan.respectsWalls === true && !plan.ammo && !plan.consumesAmmo && !plan.dualWield && !plan.towerBlade && !plan.mark
      && (plan.weapon === 'unarmed' || itemById.get((plan.weapon as string).replace(/-[0-9]+$/, '').split('@')[0]!)?.weapon?.properties.includes('grapple') === true))
    && (plan.respectsWalls === undefined || plan.respectsWalls === true)
    && (plan.dualWield === undefined || plan.dualWield === true) && typeof plan.consumesAmmo === 'boolean' && (!plan.consumesAmmo || !!plan.ammo)
    && (!alchemicalThrow(plan.weapon) || plan.thrown === true && !plan.imbue && !plan.dualWield && !plan.ammo && !plan.alternate
      && (plan.skill === 'craft' || plan.skill === 'ranged') && plan.sides === 6 && integer(plan.perDie, 0, 2))
    && (plan.modifier ? integer(value.bonus, 1, 6) : value.bonus === undefined)
    && value.rerolls === undefined && value.damage === undefined && value.fists === undefined && value.ward === undefined && value.wardSunlight === undefined
}

export function validAttackDamage(attempt: AttackCheck, { dice, sneak, benefit, imbue, bullyWeak }: NonNullable<AttackCheck['damage']>) {
  if (attempt.plan.grapple || attempt.plan.shove || !attackHits(attempt) || !!benefit !== attackCritical(attempt) || dice.length !== damageCount(attempt)
    || sneak.length !== (attempt.plan.relation === 'immune' ? 0 : attempt.plan.sneak)) return false
  const { sides, sneakExplodes } = attempt.plan
  const explosionFrom = attackExplosion(attempt)
  const fists = attempt.fists
  const captiveDie = attempt.plan.bully?.relation === 'weak' && attempt.plan.relation !== 'weak'
  const collateral = fists ? fisticuffsDie(attempt) : { sides, explosionFrom }
  if (captiveDie ? !Array.isArray(bullyWeak) || !validDamageDice([bullyWeak], collateral.sides, collateral.explosionFrom) : bullyWeak !== undefined) return false
  const weaponDice = usesFisticuffs(attempt)
    ? !!fists && benefit === fists.benefit && dice.length === fists.dice.length && fists.dice.every((die, index) =>
      !!die.choice && die.faces.length === dice[index]?.length && die.faces.every((face, dieIndex) => face === dice[index]?.[dieIndex]))
    : !fists && validDamageDice(dice, sides, explosionFrom)
  return (benefit !== 'spell' || canUseImbueCritical(attempt.plan)) && validImbueDamage(attempt.plan.imbue, imbue)
    && weaponDice && validDamageDice(sneak, 4, sneakExplodes ? 4 : undefined)
}

function validDamageDice(dice: number[][], sides: number, explosionFrom?: number) {
  return dice.every(chain => chain.length > 0 && chain.length <= quickDiceExplosionLimit + 1
    && chain.every((face, index) => integer(face, 1, sides) && (explosionFrom === undefined ? chain.length === 1
      : index < chain.length - 1 ? face >= explosionFrom : face < explosionFrom || chain.length === quickDiceExplosionLimit + 1)))
}
