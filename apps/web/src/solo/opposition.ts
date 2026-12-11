import { damageDie } from '@vagabond/domain/attack-dice'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmDruidDamageDefense, gmDruidDamageTypes, gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import type { GmDruidDamageType } from '@vagabond/domain/gm-druid'
import { canCharmedEnemyAttack, charmerOf } from './spell-effects'
import type { HeroSpellCondition } from './spell-effects'
import { spellSpeed } from './spell-movement'
import type { SpellSpeed } from './spell-movement'
import { gmFootprintDistance, gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMovementCells } from '@vagabond/domain/gm-path'
import { changeEnemyHp, gmLimits, linkedToken, moveGmToken, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmCreatureGripKind, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { Text } from './catalog'
import type { BurningSource } from '@vagabond/domain/burning'
import type { HeroLink } from './PlayArea'
import { difficultFooting, enemyTerrainMoves, moveCombatToken, swordSorcerySpent, unobstructedCombatLandings } from './combat-movement'
import type { CombatMovement, PairedAction, SwordSorceryUse } from './combat-movement'
import { attackDamage, attackSkillName, combatWeaponOptions, isMesmerHeroPlan, rollAttackDamage, rollDamageDice, attackLineClear, validAttackDamage } from './hero-attack'
import type { AttackCheck, AttackPlan, WeaponOption } from './hero-attack'
import { aimBreath, namedDragonColor, targetsInBreath } from './dragon-breath'
import type { BreathArea, BreathCharge, DragonColor } from './dragon-breath'
import { burnEnemy } from './combat-burning'
import { attachCombatWeb } from './combat-web'
import { validBullyGrip } from './bully'
import { eligibleCrowdTargets } from './crowd-control'
import type { CrowdFighter } from './crowd-control'
import { acceptsGrip, creatureGripKind, gripReach, grippingCreatures, liveCreatureGrip } from './combat-contact'
import { syncSkeletonGuard } from './icemark-caravan-of-bones'
import { youngUlrokProfile } from './icemark-ulrok-trial'
import { summonHungerCrow } from './icemark-hunger-crows'
import { fangrimTreant, farornTreant, isIcemarkTreant } from './icemark-treant-hand'
import { applyCreatureGrip, escapeCreatureGrip, releaseEnemyGrip } from './combat-grip'
import { imbueWeapons, magicDamageRelation } from './weapon-imbue'
import type { WeaponImbue } from './weapon-imbue'
import { isWardReaction, wardCheckTotal, wardReduction } from './ward-reaction'
import type { WardReaction } from './ward-reaction'

type DamageDie = 1 | 3 | 4 | 6 | 8 | 10 | 12
type Mode = 'normal' | 'favor' | 'hinder'
type Strike = { action: Text; sides: DamageDie; count: number; reach?: number; ranged?: true; rally?: true; adjustment: number
  fixedBonus?: number; damageType?: GmDruidDamageType; spell?: 'firebolt'; special?: GmCreatureGripKind | 'web' | 'spider-bite' | 'venom' | 'pounce' | 'maw-emergence' | 'frost-rat' | 'rat-matron' | 'bone-gnasher' | 'frost-hound' | 'frost-hound-leader' | 'mosqkrin' | 'mosqkrin-venom' | 'wolfshadow' | 'wolf-bite' | 'dire-wolf-bite' | 'hunger-crow-peck' | 'gorecrow-peck' | 'fangrim-slam' | 'farorn-slam' | 'ulrok-momentum' }
type DamageDefense = { immune?: true; weak?: number; perDie?: number }
export type DefenseRoll = { d20: number[]; bonus?: number; penalty?: number; usedLuck?: true; autoFail?: true; harm: number[]; heroDamage?: NonNullable<AttackCheck['damage']>; rally?: number; difficulty: number; armor: number; hp: number; maxHp?: number; luck: number; guard?: GuardRoll; fireResistant?: true; damageDefense?: DamageDefense }
type GuardRoll = { skill: Text; attribute: number; crit: number; bully?: number; reductions: { name: Text; dice: number[] }[] }
export type GuardChoice = { weapon: WeaponOption; skill: WeaponOption['skills'][number] }
export type DefenseChoice = 'normal' | 'luck' | 'action' | 'guard' | 'survive' | 'guard-survive' | 'luck-survive'
type ParryDefenseChoice = 'normal' | 'luck' | 'action'
type ParryRoll = { dice: [number, number]; weak?: number; recipient?: { hp: number; luck: number; armor: number; fireResistant?: true; damageDefense?: DamageDefense } }
export type SpellParryCommand = { type: 'spellParry'; target: number; choice: ParryDefenseChoice; roll?: ParryRoll }
type SpellParry = { target: number; choice: ParryDefenseChoice; roll: ParryRoll }
export type IncomingAttack = { id: string; enemy: number; hero: number; heroPlan?: AttackPlan; strike: Strike; circumstances: number; baseCircumstances?: number; roll?: DefenseRoll; parry?: SpellParry; ward?: WardReaction; fire?: number[]; acid?: number[]; followups?: Strike[]; remainingTargets?: number[]; free?: true; automaticBite?: true }
type CombatNote = { round: number; text: Text }
type BreathQueue = { key: string; enemy: number; area: BreathArea; targets: number[]; dice: number[]; adjustment?: number }
export type Opposition = {
  passes: number; checked: string[]; log: CombatNote[]
  rallies?: { enemy: number; round: number; allies: number[] }[]
  breaths?: BreathCharge[]
  webs?: { enemy: number; lastCheck: number }[]
  relentless?: { enemy: number; day: number }[]
  crowCalls?: { source: number; round: number }[]
  turn?: { round: number; damage: number; incoming?: IncomingAttack; breath?: BreathQueue; reaction?: number; reactionQueue?: number[]; positioned?: number[];
    transit?: { enemy: number; spent: number; stepsMoved: number; actionMove?: true }; manual?: true; swift?: true; heroDuel?: true }
  routed?: true
  swiftRound?: number
  firstStrike?: true
}
export type CombatEffect = { key: string; hero: string; hp: number; luck: number; nextHp: number; nextLuck: number; loseFocus?: true; sickened?: true; burning?: string; wound?: true
  burningSource?: BurningSource; burningDie?: 4 | 6; conditions?: { id: 'restrained' | 'sickened' | 'paralyzed' | 'prone'; note: string }[] }

export const initialOpposition: Opposition = { passes: 0, checked: [], log: [] }

export function canTakeHeroAction(board: GmEncounter, opposition: Opposition | undefined, hero: number) {
  if (opposition?.routed) return false
  if (opposition?.turn) return opposition.turn.reaction === hero
  return !board.acted?.heroIds.includes(hero) && !swiftTurnDue(board, opposition)
}

export const knowsSwordSorcery = (heroClass?: string, level = 0) => heroClass === 'magus' && level >= 10

export function swordSorceryUse(board: GmEncounter, movement: CombatMovement | undefined, opposition: Opposition | undefined,
  actor: number, action: PairedAction): SwordSorceryUse | undefined {
  if (opposition?.turn || opposition?.routed || swiftTurnDue(board, opposition)) return
  const spent = swordSorcerySpent(board, movement, actor)
  const acted = board.acted?.heroIds.includes(actor)
  if (!spent && !acted) return 'first'
  if (acted && spent && spent !== 'both' && spent !== action) return 'second'
}

export function canTakePairedAction(board: GmEncounter, movement: CombatMovement | undefined, opposition: Opposition | undefined,
  actor: number, action: PairedAction, use?: SwordSorceryUse) {
  return use ? use === swordSorceryUse(board, movement, opposition, actor, action) : canTakeHeroAction(board, opposition, actor)
}

export function finishCriticalAction(opposition: Opposition | undefined, hero: number) {
  const turn = opposition?.turn
  if (!opposition || turn?.reaction !== hero) return opposition
  if (turn.reactionQueue?.length) {
    const [reaction, ...remaining] = turn.reactionQueue
    return { ...opposition, turn: { ...turn, reaction, reactionQueue: remaining.length ? remaining : undefined } }
  }
  return { ...opposition, turn: turn.heroDuel ? undefined : { ...turn, reaction: undefined } }
}

export function startCriticalActions(board: GmEncounter, opposition: Opposition | undefined, [reaction, ...remaining]: readonly number[]) {
  if (reaction === undefined) return opposition
  return { ...opposition ?? initialOpposition, turn: { round: board.time.round, damage: 0, heroDuel: true as const,
    reaction, reactionQueue: remaining.length ? remaining : undefined } }
}
const attackLabels: Record<string, Text> = {
  Greatsword: ['Espada grande', 'Greatsword'], 'Heavy weapon': ['Arma pesada', 'Heavy weapon'], Weapon: ['Arma', 'Weapon'], Longbow: ['Arco longo', 'Longbow'],
  Blade: ['Lâmina', 'Blade'],
  Dagger: ['Adaga', 'Dagger'], Greatclub: ['Clava grande', 'Greatclub'],
  Longsword: ['Espada longa', 'Longsword'],
  Maul: ['Malho', 'Maul'], Bite: ['Mordida', 'Bite'], Tusk: ['Presa', 'Tusk'], Hooves: ['Cascos', 'Hooves'],
  Claw: ['Garra', 'Claw'], Claws: ['Garras', 'Claws'], Gore: ['Chifrada', 'Gore'], Stinger: ['Ferrão', 'Stinger'],
  Beak: ['Bico', 'Beak'], Morningstar: ['Maça estrelada', 'Morningstar'], Staff: ['Bordão', 'Staff'], Shortbow: ['Arco curto', 'Shortbow'],
}
// Profiles with enough rules data to resolve their complete physical action here.
const armedProfiles = new Set(['hobgoblin', 'knight', 'commander', 'archer', 'orc', 'ogre', 'skeleton', 'cultist', 'guard', 'bandit', 'brigand', 'wight'])
export const isCommandingEnemy = (enemy: GmEnemy) => enemy.profileId === 'knight' || enemy.profileId === 'commander'
const blocked = ['incapacitated', 'unconscious', 'paralyzed'] as const
const vulnerable = ['vulnerable', 'blinded', 'restrained', ...blocked] as const
const damageSides = [1, 3, 4, 6, 8, 10, 12] as const
const die = (sides: DamageDie | 20, count = 1) => sides === 1 ? Array<number>(count).fill(1)
  : rollQuickDice([{ sides: sides === 3 ? 6 : sides, count }]).groups[0]!.dice.map(chain => sides === 3 ? Math.ceil(chain[0]! / 2) : chain[0]!)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
export const activeEnemy = (enemy: GmEnemy) => enemy.hp > 0 && !blocked.some(id => enemy.conditions.includes(id))
export const isCombatant = (enemy: GmEnemy) => enemy.kind !== 'npc'
export const canFight = (hero?: HeroLink) => (hero?.hp ?? 0) > 0 && !blocked.some(id => hero?.conditionIds?.includes(id))
type Member = { id: number; hero: HeroLink; token: GmToken }
type TacticalTarget = Omit<Member, 'hero'> & { hero: CrowdFighter & Partial<Pick<HeroLink, 'luck'>> }

export function oppositionTargets(board: GmEncounter, heroes: readonly (HeroLink | undefined)[], includeIncapacitated = false): Member[] {
  return heroes.flatMap((hero, index) => {
    const id = index + 1
    const token = linkedToken(board, { type: 'hero', id })
    return hero && (includeIncapacitated ? (hero.hp ?? 0) > 0 : canFight(hero)) && token ? [{ id, hero, token }] : []
  })
}

type DragonBreathPlan = { kind: 'recharge'; sides: 4 | 6 } | { kind: 'prepare'; area: BreathArea }
  | { kind: 'release'; area: BreathArea; targets: number[] }

export function dragonBreathAction(board: GmEncounter, state: Opposition, enemy: GmEnemy, targets: Member[], motion?: CombatMovement, color: DragonColor = 'red', speeds?: readonly SpellSpeed[]): DragonBreathPlan | undefined {
  if (enemy.profileId !== 'dragon-hatchling' || board.grid?.mode === 'hex') return
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  if (!token) return
  const charge = state.breaths?.find(item => item.enemy === enemy.id)
  if (charge?.cooldown) return charge.lastCheck !== board.time.round ? { kind: 'recharge', sides: charge.cooldown } : undefined
  const charged = charge?.aim && { origin: { x: token.x, y: token.y }, end: { x: token.x + charge.aim.x, y: token.y + charge.aim.y } }
  if (color === 'black' && charged) {
    const area = { ...charged, acid: true } as const
    if (targetsInBreath(area, targets).some(actor => !canCharmedEnemyAttack(enemy, actor))) return
    return { kind: 'release', area, targets: targetsInBreath(area, targets) }
  }
  const allowed = targets.filter(target => canCharmedEnemyAttack(enemy, target.id))
  const threatensCharmer = (area: BreathArea) => targetsInBreath(area, targets).some(actor => !canCharmedEnemyAttack(enemy, actor))
  if (charged && threatensCharmer(charged)) return
  const safeAim = (origin: GmToken) => {
    const aim = aimBreath(origin, allowed, color)
    return aim && !threatensCharmer(aim.area) ? aim : undefined
  }
  let aimed = safeAim(token)
  if (!aimed && !state.turn?.positioned?.includes(enemy.id)) {
    const cells = enemyActionCells(board, enemy, token, motion, targets, spellSpeed(speeds, token.id))
    for (const cell of cells.sort((a, b) => a.steps - b.steps)) {
      if (!cell.steps) continue
      aimed = safeAim({ ...token, x: cell.x, y: cell.y })
      if (aimed) break
    }
  }
  if (charged) return { kind: 'release', area: aimed?.area ?? charged, targets: aimed?.targets ?? [] }
  if (aimed) return { kind: 'prepare', area: aimed.area }
}

export const breathDamage = (attack: IncomingAttack) => attack.acid ?? attack.fire

function fearDamagePenalty(enemy: GmEnemy, dice: number) {
  return enemy.conditions.includes('frightened') && enemy.profileId !== 'cultist' ? 2 * dice : 0
}

function breathIncoming({ key, enemy, area, targets, dice, adjustment = 0 }: BreathQueue): IncomingAttack {
  const hero = targets[0]!
  const action: Text = area.acid ? ['Sopro ácido', 'Acid breath'] : ['Sopro de fogo', 'Fire breath']
  return { id: key + '-' + hero, enemy, hero, ...(area.acid ? { acid: dice } : { fire: dice }), circumstances: 0, baseCircumstances: 0,
    strike: { action, sides: 6, count: dice.length, ranged: true, adjustment } }
}

export function resolveDragonBreath(board: GmEncounter, state: Opposition, enemy: GmEnemy, plan: DragonBreathPlan, key: string, rolled?: number[]) {
  const turn = state.turn!
  const round = turn.round
  const others = (state.breaths ?? []).filter(charge => charge.enemy !== enemy.id)
  if (plan.kind === 'recharge') {
    const face = die(plan.sides)[0]!
    const cooldown = face === 1 ? plan.sides === 6 ? 4 : undefined : plan.sides
    const result = ' · Cd' + plan.sides + ' → ' + face + (cooldown ? ' · Cd' + cooldown : '')
    return { board, opposition: log({ ...state, breaths: cooldown ? [...others, { enemy: enemy.id, cooldown, lastCheck: round }] : others },
      round, enemy.name + ' · Recarga' + result, enemy.name + ' · Recharge' + result) }
  }
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const positioned = token ? moveGmToken(board, token.id, plan.area.origin.x, plan.area.origin.y) : board
  if (plan.kind === 'prepare') {
    const aim = { x: plan.area.end.x - plan.area.origin.x, y: plan.area.end.y - plan.area.origin.y }
    return { board: toggleGmActed(positioned, 'enemyIds', enemy.id), opposition: log({ ...state, breaths: [...others, { enemy: enemy.id, aim }] },
      round, enemy.name + ' prepara o sopro.', enemy.name + ' prepares its breath.') }
  }
  const breaths: BreathCharge[] = [...others, { enemy: enemy.id, cooldown: 6, lastCheck: round }]
  const pt = enemy.name + (plan.area.acid ? ' exala ácido' : ' exala fogo')
  const en = enemy.name + (plan.area.acid ? ' breathes acid' : ' breathes fire')
  if (!plan.targets.length) return { board: toggleGmActed(positioned, 'enemyIds', enemy.id), opposition: log({ ...state, breaths }, round,
    pt + ' sem atingir a companhia.', en + ' without hitting the company.') }
  const dice = rolled ?? die(6, plan.area.acid ? 1 : 2)
  const adjustment = -fearDamagePenalty(enemy, dice.length)
  const breath: BreathQueue = { key, enemy: enemy.id, area: plan.area, targets: plan.targets, dice, ...(adjustment && { adjustment }) }
  const damage = ' · ' + breath.dice.join(' + ')
  return { board: positioned, opposition: log({ ...state, breaths, turn: { ...turn, breath, incoming: breathIncoming(breath) } }, round,
    pt + damage, en + damage) }
}

function log(state: Opposition, round: number, pt: string, en: string): Opposition {
  const entry: CombatNote = { round, text: [pt, en] }
  return { ...state, log: [...state.log, entry] }
}

function readStrike(line: string): Strike | undefined {
  if (line === 'Tongue [Melee Attack, Near (Medium or smaller Being)]: Restrained and pulled Close') {
    return { action: ['Língua', 'Tongue'], sides: 1, count: 0, reach: gripReach['frog-tongue'], adjustment: 0, special: 'frog-tongue' }
  }
  const rider = ' and Restrained if the Target is its size or smaller. This attack always hits a Target Restrained by this attack.'
  const crocodile = line.startsWith('Bite [') && line.endsWith(rider)
  if (crocodile) line = line.slice(0, -rider.length)
  const match = /^(.+?) \[(Melee Attack|Ranged Attack)(?:, (Near|Far|\d+'))?\]: (\d+)(?: \((\d*)d(3|4|6|8|10|12)([+-]\d+)?\))?(?: (Acid|Blunt|Cold|Fire|Magic|Pierce|Poison|Shock|Slash))?$/.exec(line)
  if (!match) return
  const [, name, type, distance, fixed, count, sides, bonus, element] = match
  const reach = distance === 'Near' ? rangeLimits.near / feetPerSquare
    : distance && distance !== 'Far' ? Math.ceil(parseInt(distance, 10) / feetPerSquare) : undefined
  return { action: attackLabels[name!] ?? [name!, name!], sides: sides ? Number(sides) as DamageDie : 1,
    count: sides ? Number(count || 1) : 1, fixedBonus: sides ? Number(bonus || 0) : Number(fixed) - 1,
    ranged: type === 'Ranged Attack' || distance === 'Far' ? true : undefined, reach, adjustment: 0,
    ...(element && { damageType: gmDruidDamageTypes.find(type => type === element.toLowerCase()) }),
    ...(crocodile && { special: 'crocodile-bite' as const }) }
}

function creatureActions(profile?: string) {
  const lines = gmReferenceProfileById.get(profile ?? '')?.actions ?? []
  return profile === 'frog-toad-giant' ? lines.join('\n').replace('smaller\nBeing)', 'smaller Being)').split('\n') : lines
}

function simpleCombo(lines: string[]): Strike[] | undefined {
  const entry = lines.find(line => line.startsWith('Combo: '))
  if (!entry || /\bor\b/i.test(entry)) return
  const actions = entry.slice('Combo: '.length).replace(/\.$/, '').split(/,\s*(?:and\s+)?|\s+and\s+/)
  const strikes: Strike[] = []
  for (const action of actions) {
    const order = /^(\d+)×(.+)$/.exec(action)
    if (!order) return
    const name = order[2]!
    const names = [name, name.replace(/s$/, '')]
    const strike = lines.filter(line => names.some(name => line.startsWith(name + ' ['))).map(readStrike).find(Boolean)
    const count = Number(order[1])
    if (!strike || count < 1 || count > 8 || strikes.length + count > 8) return
    strikes.push(...Array<Strike>(count).fill(strike))
  }
  return strikes.length > 1 ? strikes : undefined
}

export function enemyStrike(enemy: GmEnemy): Strike | undefined {
  if (enemy.disarmed) return { action: ['Desarmado', 'Unarmed'], sides: 1, count: 1, adjustment: 0 }
  const profile = enemy.profileId && gmCreatureById.get(enemy.profileId)
  if (profile && profile.id === 'mage-fire' && !enemy.conditions.includes('berserk'))
    return { action: ['Raio de fogo', 'Firebolt'], spell: 'firebolt', sides: 6, count: 2, ranged: true, adjustment: 0 }
  const item = enemy.weapon && itemById.get(enemy.weapon)
  const weapon = item && item.weapon
  const sides = weapon && weapon.die && damageSides.find(sides => sides === weapon.damage)
  if (item && weapon && sides) {
    const ranged = weapon.skills.includes('ranged')
    const reach = weapon.range === 'far' ? undefined
      : Math.floor(rangeLimits[weapon.range] * (weapon.properties.includes('long') ? 2 : 1) / feetPerSquare)
    return { action: [item.name, item.original], sides, count: 1, reach, ranged: ranged ? true : undefined, adjustment: 0 }
  }
  if (!profile) return
  // Goblin encounters without an assigned weapon use the published Warrior profile.
  if (profile.id === 'dog') return { action: attackLabels.Bite!, sides: enemy.variant === 1 ? 4 : 1, count: 1, adjustment: 0 }
  if (profile.id === 'goblin') return { action: attackLabels.Dagger!, sides: 4, count: 1, adjustment: 0 }
  if (profile.id === 'spider-giant') return { action: attackLabels.Bite!, sides: 8, count: 1, adjustment: 0, special: 'spider-bite' }
  if (!armedProfiles.has(profile.id)) {
    const line = gmReferenceProfileById.get(profile.id)?.actions.find(line => line !== 'ACTIONS' && (profile.id !== 'frog-toad-giant' || line.startsWith('Bite [')))
    const strike = line && readStrike(line)
    if (!strike) return
    if (profile.id === youngUlrokProfile) return { ...strike, special: 'ulrok-momentum' }
    if (profile.id === fangrimTreant || profile.id === farornTreant) return { ...strike,
      special: profile.id === fangrimTreant ? 'fangrim-slam' : 'farorn-slam' }
    if (profile.id === 'hunger-crow' || profile.id === 'gorecrow') return { ...strike,
      special: profile.id === 'hunger-crow' ? 'hunger-crow-peck' : 'gorecrow-peck' }
    if (profile.id === 'frost-rat' || profile.id === 'frost-rat-matron') {
      return { ...strike, special: profile.id === 'frost-rat' ? 'frost-rat' : 'rat-matron' }
    }
    if (profile.id === 'bone-gnasher' || profile.id === 'bone-gnasher-leader') return { ...strike, special: 'bone-gnasher' }
    if (profile.id === 'frost-hound' || profile.id === 'frost-hound-leader' || profile.id === 'mosqkrin'
      || profile.id === 'mosqkrin-venom' || profile.id === 'wolfshadow') return { ...strike, special: profile.id }
    if (profile.id.startsWith('wolf-icemark')) return { ...strike, special: profile.id === 'wolf-icemark-dire' ? 'dire-wolf-bite' : 'wolf-bite' }
    return strike
  }
  const [name, type, expression] = (profile.id === 'wight' ? profile.attacks.find(([, type]) => type === 'Melee Attack') : profile.attacks[0]) ?? []
  const match = /\((\d*)d(4|6|8|10|12)\)$/.exec(expression ?? '')
  if (!match || !name) return
  return { action: attackLabels[name] ?? [name, name], sides: Number(match[2]) as DamageDie,
    count: Number(match[1] || 1), ranged: type === 'Ranged Attack' ? true : undefined,
    reach: profile.id === 'cultist' ? 6 : undefined, adjustment: 0 }
}

type EnemyCell = GmPoint & { steps: number; via?: GmPoint[] }
function reachable(board: GmEncounter, token: GmToken, speed: number, includeRoute: boolean) {
  const cells: EnemyCell[] = [{ x: token.x, y: token.y, steps: 0 }]
  const used = new Set([token.y * board.columns + token.x])
  const obstacles = board.tokens.filter(item => item.id !== token.id && (item.enemyId === undefined
    || board.enemies.some(enemy => enemy.id === item.enemyId && enemy.hp > 0)))
  for (const cell of cells) {
    if (cell.steps >= speed) continue
    for (let y = Math.max(0, cell.y - 1); y <= Math.min(board.rows - (token.height ?? 1), cell.y + 1); y++) {
      for (let x = Math.max(0, cell.x - 1); x <= Math.min(board.columns - (token.width ?? 1), cell.x + 1); x++) {
        const key = y * board.columns + x
        if (used.has(key) || gmGridSteps(cell, { x, y }, board.grid?.mode === 'hex') !== 1) continue
        if (obstacles.some(item => x < item.x + (item.width ?? 1) && x + (token.width ?? 1) > item.x
          && y < item.y + (item.height ?? 1) && y + (token.height ?? 1) > item.y)) continue
        used.add(key)
        cells.push({ x, y, steps: cell.steps + 1,
          ...(includeRoute && cell.steps > 0 && { via: [...cell.via ?? [], { x: cell.x, y: cell.y }] }) })
      }
    }
  }
  return cells
}

const crowFlight = (enemy: GmEnemy) => (enemy.profileId === 'hunger-crow' || enemy.profileId === 'gorecrow') && !enemy.conditions.includes('prone')

const tokenDistance = (board: GmEncounter, a: GmToken, b: GmToken) => gmFootprintDistance(a, b, board.grid?.mode === 'hex')

type EnemyPlan = { kind: 'emerge'; to: GmPoint; targets: number[] } | { kind: 'manual' } | { kind: 'contest-grip'; source: GmToken } | { kind: 'escape'; source: number; to: GmPoint } | { kind: 'move' | 'rally'; to: GmPoint; steps: number }
  | { kind: 'intercept'; to: GmPoint; steps: number; actionMove?: true }
  | { kind: 'strike'; target: TacticalTarget; strike: Strike; to: GmPoint; steps: number; followups?: Strike[] }

function enemyActionCells(board: GmEncounter, enemy: GmEnemy, token: GmToken, motion: CombatMovement | undefined, targets: TacticalTarget[], modifier: number, useActionToMove = false, includeRoute = false): EnemyCell[] {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const crawls = enemy.conditions.includes('prone')
  const flight = crowFlight(enemy)
  const printedSpeed = profile?.stats.Speed ?? '0'
  const baseSpeed = Number.parseInt(flight ? /Fly (\d+)/.exec(printedSpeed)?.[1] ?? printedSpeed : printedSpeed, 10) || 0
  const speed = !baseSpeed || enemy.conditions.includes('dazed') && !useActionToMove || enemy.conditions.includes('restrained')
      || grippingCreatures(board, token.id, motion).length ? 0 : Math.max(0, baseSpeed + modifier)
  return board.grid?.mode !== 'hex'
    ? [{ x: token.x, y: token.y, steps: 0 }, ...enemyTerrainMoves(board, enemy.profileId === 'mistblood' ? undefined : motion, token, speed, crawls, targets.filter(member => member.hero.small).map(member => member.id), flight ? 'fly' : 'walk', includeRoute)
      .map(({ x, y, cost, via }) => ({ x, y, steps: cost / feetPerSquare, ...(via && { via }) }))]
    : reachable(board, token, Math.floor(speed / feetPerSquare / (crawls ? 2 : 1)), includeRoute)
}

function crowdInterception(board: GmEncounter, enemy: GmEnemy, token: GmToken, destination: EnemyCell, cells: EnemyCell[], vanguards: TacticalTarget[], motion?: CombatMovement): Extract<EnemyPlan, { kind: 'intercept' }> | undefined {
  if (!vanguards.length || !(destination.steps > 0)) return
  const hex = board.grid?.mode === 'hex'
  const route = [...destination.via ?? [], destination]
  const crossings = hex ? route : route.flatMap((point, index) => gmMovementCells(route[index - 1] ?? token, point))
  for (const point of crossings.slice(0, -1)) {
    const arriving = vanguards.filter(hero => tokenDistance(board, token, hero.token) > 1
      && tokenDistance(board, { ...token, ...point }, hero.token) <= 1)
    if (!arriving.length) continue
    const stop = cells.find(cell => cell.x === point.x && cell.y === point.y && cell.steps > 0 && cell.steps <= destination.steps)
    if (!stop) continue
    const moved = moveCombatToken(board, motion, token, stop, crowFlight(enemy) ? 'fly' : 'walk', true)
    if (moved !== board && arriving.some(({ id, hero }) => eligibleCrowdTargets(moved, id, hero, motion, undefined, false).includes(enemy.id))) {
      return { kind: 'intercept', to: { x: stop.x, y: stop.y }, steps: stop.steps }
    }
  }
}

export function webRecharge(board: GmEncounter, state: Opposition, enemy: GmEnemy) {
  return enemy.profileId === 'spider-giant' && state.webs?.some(web => web.enemy === enemy.id && web.lastCheck < board.time.round)
}

export function rechargeWeb(board: GmEncounter, state: Opposition, enemy: GmEnemy): Opposition {
  const face = die(4)[0]!
  const round = board.time.round
  const remaining = (state.webs ?? []).filter(web => web.enemy !== enemy.id)
  const webs = face === 1 ? remaining : [...remaining, { enemy: enemy.id, lastCheck: round }]
  return log({ ...state, webs }, round, `${enemy.name} · Recarga da teia (Cd4) → ${face}`, `${enemy.name} · Web recharge (Cd4) → ${face}`)
}

function mawEmergence(board: GmEncounter, enemy: GmEnemy, token: GmToken, targets: TacticalTarget[], motion?: CombatMovement): EnemyPlan | undefined {
  if (enemy.profileId !== 'ice-maw' && enemy.profileId !== 'ice-maw-ancient') return
  if (enemy.conditions.some(id => ['prone', 'dazed', 'restrained', 'blinded'].includes(id))) return
  if (targets.some(target => tokenDistance(board, token, target.token) === 1)) return
  const cells = unobstructedCombatLandings(board, motion, token).flatMap(to => {
    const adjacent = targets.filter(target => tokenDistance(board, { ...token, ...to }, target.token) === 1)
    if (!adjacent.length || adjacent.some(target => !canCharmedEnemyAttack(enemy, target.token.heroId))) return []
    return [{ to, targets: adjacent.map(target => target.id), distance: tokenDistance(board, token, { ...token, ...to }) }]
  })
  const best = cells.sort((a, b) => b.targets.length - a.targets.length || a.distance - b.distance || a.to.y - b.to.y || a.to.x - b.to.x)[0]
  if (best) return { kind: 'emerge', to: best.to, targets: best.targets }
}

const webShot: Strike = { action: ['Disparo de teia', 'Web Shot'], sides: 1, count: 0, ranged: true, adjustment: 0, special: 'web' }

function escapeDestination(board: GmEncounter, enemy: GmEnemy, token: GmToken, motion: CombatMovement | undefined,
  targets: TacticalTarget[], modifier: number) {
  if (!targets.length || board.grid?.mode === 'hex') return token
  const cells = enemyActionCells(board, enemy, token, motion, targets, modifier)
  const nearest = (point: GmPoint) => Math.min(...targets.map(target => tokenDistance(board, { ...token, ...point }, target.token)))
  return cells.sort((a, b) => nearest(a) - nearest(b) || a.steps - b.steps)[0] ?? token
}

export function resolveHeroGrappleContest(board: GmEncounter, movement: CombatMovement | undefined, enemy: GmEnemy,
  marker: GmToken, source: GmToken, maintains: boolean, oppositionTurn: boolean, speeds?: readonly SpellSpeed[]) {
  if (maintains) return { board: toggleGmActed(board, 'enemyIds', enemy.id), movement }
  const released = releaseEnemyGrip(board, movement, marker, source)
  const freed = released.board.enemies.find(entry => entry.id === enemy.id)!
  const to = oppositionTurn ? escapeDestination(released.board, freed, marker, released.movement,
    [{ id: source.heroId!, token: source, hero: {} }], spellSpeed(speeds, marker.id)) : marker
  return { ...released, board: moveCombatToken(released.board, movement, marker, to, 'walk', true) }
}

export function planEnemy(board: GmEncounter, enemy: GmEnemy, targets: TacticalTarget[], motion?: CombatMovement, dragon = false, alreadyMoved = false, state?: Opposition, speeds?: readonly SpellSpeed[]): EnemyPlan {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const firstAction = profile?.actions.find(action => action !== 'ACTIONS')
  const combo = profile && !enemy.weapon && !enemy.disarmed && (firstAction?.startsWith('Combo: ') || dragon && profile.id === 'dragon-hatchling')
    ? simpleCombo(creatureActions(profile.id)) : undefined
  const meleeCombo = combo?.every(strike => !strike.ranged && (strike.reach ?? 1) === 1) ? combo : undefined
  const strike = meleeCombo?.[0] ?? enemyStrike(enemy)
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  if (!token) return { kind: 'manual' }
  const transit = state?.turn?.transit?.enemy === enemy.id ? state.turn.transit : undefined
  const speed = spellSpeed(speeds, token.id) - (transit?.spent ?? 0)
  const vanguards = state?.turn && isCombatant(enemy) && !alreadyMoved
    ? targets.filter(({ hero, token }) => token.heroId !== undefined && hero.heroClass === 'vanguard') : []
  const allowed = targets.filter(target => canCharmedEnemyAttack(enemy, target.token.heroId))
  const escape = (): Extract<EnemyPlan, { kind: 'escape' | 'contest-grip' }> | undefined => {
    const released = escapeCreatureGrip(board, motion, token)
    if (released) {
      const freed = released.board.enemies.find(entry => entry.id === enemy.id)!
      const to = alreadyMoved ? token : escapeDestination(released.board, freed, token, released.movement, allowed, speed)
      return { kind: 'escape', source: released.source.id, to }
    }
    const source = !enemy.conditions.includes('berserk') && grippingCreatures(board, token.id, motion).find(holder => holder.grip?.kind === 'hero-grapple')
    if (source) return { kind: 'contest-grip', source }
  }
  if (!strike || !targets.length) return escape() ?? { kind: 'manual' }
  if (!allowed.length) return escape() ?? { kind: 'move', to: token, steps: 0 }
  const emergence = !alreadyMoved && !transit && mawEmergence(board, enemy, token, targets, motion)
  if (emergence) return emergence
  const cells = alreadyMoved ? [{ x: token.x, y: token.y, steps: 0 }] : enemyActionCells(board, enemy, token, motion, targets, speed, false, !!vanguards.length)
  const intercept = (cell: EnemyCell, candidates = cells) => crowdInterception(board, enemy, token, cell, candidates, vanguards, motion)
  const grip = board.grid?.mode !== 'hex' && liveCreatureGrip(board, token, motion)
  const positionedTarget = (cell: GmPoint, target: TacticalTarget) => grip && grip.target === target.token.id
    ? { ...target.token, x: target.token.x + cell.x - token.x, y: target.token.y + cell.y - token.y } : target.token
  const range = (cell: GmPoint, target: TacticalTarget) => tokenDistance(board, { ...token, ...cell }, positionedTarget(cell, target))
  const visible = (cell: GmPoint, target: TacticalTarget) => attackLineClear(board, motion, { ...token, ...cell }, positionedTarget(cell, target))
  const sorted = allowed.slice().sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity)
    || range(token, a) - range(token, b) || a.id - b.id)
  const nearest = (options: EnemyCell[]) => options.sort((a, b) => range(a, sorted[0]!) - range(b, sorted[0]!) || a.steps - b.steps)[0]!
  const moveAsAction = (): EnemyPlan => {
    const candidates = enemyActionCells(board, enemy, token, motion, targets, speed, true, !!vanguards.length)
    const destination = nearest(candidates)
    const interrupted = intercept(destination, candidates)
    return interrupted ? { ...interrupted, actionMove: true } : { kind: 'move', to: destination, steps: destination.steps }
  }
  if (transit && (transit.actionMove || enemy.conditions.includes('dazed'))) return moveAsAction()
  if (enemy.profileId === 'spider-giant' && board.tokens.length < gmLimits.tokens && !state?.webs?.some(web => web.enemy === enemy.id)
    && !enemy.conditions.includes('blinded')) {
    for (const target of sorted) {
      if (target.hero.conditionIds?.some(id => id === 'invisible' || id === 'restrained')) continue
      const cell = cells.filter(origin => visible(origin, target)).sort((a, b) => range(b, target) - range(a, target) || a.steps - b.steps)[0]
      if (!cell) continue
      return intercept(cell) ?? { kind: 'strike', target, strike: webShot, to: cell, steps: cell.steps }
    }
  }
  const blinded = enemy.conditions.includes('blinded')
  const held = strike.special === 'crocodile-bite' && liveCreatureGrip(board, token, motion)
  const captive = held && sorted.find(target => target.token.id === held.target)
  if (captive) return { kind: 'strike', target: captive, strike, to: token, steps: 0 }
  if (combo?.[0]?.special === 'frog-tongue') {
    for (const target of sorted) {
      if (!acceptsGrip(board, token, target.token, 'frog-tongue', target.hero.small) || target.hero.conditionIds?.includes('invisible')) continue
      const cell = cells.find(origin => range(origin, target) <= (blinded ? 1 : gripReach['frog-tongue']) && visible(origin, target))
      if (cell) return intercept(cell) ?? { kind: 'strike', target, strike: combo[0], to: cell, steps: cell.steps, followups: combo.slice(1) }
    }
  }
  const reach = strike?.reach ?? (strike?.ranged ? Infinity : 1)
  for (const target of sorted) {
    if (target.hero.conditionIds?.includes('invisible')) continue
    const viable = cells.filter(cell => range(cell, target) <= reach && visible(cell, target)
      && (!blinded || !strike.ranged && !strike.spell && range(cell, target) <= 1))
    if (!viable.length) continue
    const backline = profile?.stats.Zone === 'Backline' || profile?.stats.Zone === 'Midline' && enemy.hp * 2 <= enemy.maxHp
      || enemy.weapon && strike.ranged
    const charging = enemy.profileId === 'rimehorn' && range(token, target) >= 3
      ? viable.find(cell => gmGridSteps(token, cell, board.grid?.mode === 'hex') >= 2)
      : undefined
    const cell = charging ?? (backline && strike.ranged
      ? viable.sort((a, b) => range(b, target) - range(a, target) || a.steps - b.steps)[0]! : viable[0]!)
    return intercept(cell) ?? { kind: 'strike', target, strike, to: cell, steps: cell.steps, followups: meleeCombo?.slice(1) }
  }
  const escapePlan = escape()
  if (escapePlan) return escapePlan
  const to = nearest(cells)
  if (isCommandingEnemy(enemy) && !enemy.conditions.includes('berserk') && board.enemies.some(other => other !== enemy
    && isCombatant(other) && activeEnemy(other))) return intercept(to) ?? { kind: 'rally', to, steps: to.steps }
  if (!alreadyMoved && enemy.conditions.includes('dazed')) return moveAsAction()
  return intercept(to) ?? { kind: 'move', to, steps: to.steps }
}

export function resolveCreatureEscape(board: GmEncounter, state: Opposition, enemy: GmEnemy, marker: GmToken,
  source: number, movement: CombatMovement | undefined, to?: GmPoint) {
  const released = escapeCreatureGrip(board, movement, marker, source)
  if (!released) return
  const tactical = to ? moveCombatToken(released.board, movement, marker, to, 'walk', true) : released.board
  return { board: tactical, movement: released.movement, opposition: log(state, board.time.round,
    enemy.name + ' gastou a Ação para se soltar de ' + released.source.name + '.',
    enemy.name + ' spent its Action to escape from ' + released.source.name + '.') }
}

export function actEnemy(board: GmEncounter, state: Opposition, enemy: GmEnemy, plan: EnemyPlan, id: string, motion?: CombatMovement, enemiesHindered = false) {
  if (plan.kind === 'contest-grip') return { board, opposition: state }
  const transit = state.turn?.transit?.enemy === enemy.id ? state.turn.transit : undefined
  if (state.turn?.transit) state = { ...state, turn: { ...state.turn, transit: undefined } }
  if (plan.kind === 'escape') {
    const marker = linkedToken(board, { id: enemy.id, type: 'creature' })
    const escaped = marker && resolveCreatureEscape(board, state, enemy, marker, plan.source, motion, plan.to)
    return escaped || { board, opposition: state }
  }
  const turn = state.turn!
  if ((enemy.profileId === 'mistblood' || isIcemarkTreant(enemy.profileId)) && enemy.hp > 0 && enemy.hp < enemy.maxHp && !transit
    && !board.acted?.enemyIds.includes(enemy.id) && !turn.positioned?.includes(enemy.id)) {
    board = { ...board, enemies: board.enemies.map(entry => entry.id === enemy.id ? { ...entry, hp: entry.hp + 1 } : entry) }
    state = log(state, turn.round, enemy.name + ' regenerou 1 PV.', enemy.name + ' regenerated 1 HP.')
  }
  const rallies = (state.rallies ?? []).filter(rally => rally.enemy !== enemy.id && rally.round === turn.round)
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const moved = token && 'to' in plan ? moveCombatToken(board, motion, token, plan.to, crowFlight(enemy) ? 'fly' : 'walk', true) : board
  const round = turn.round
  if (plan.kind === 'intercept' && token) {
    const spent = (transit?.spent ?? 0) + plan.steps * feetPerSquare * (board.grid?.mode === 'hex' && enemy.conditions.includes('prone') ? 2 : 1)
    const stepsMoved = (transit?.stepsMoved ?? 0) + gmGridSteps(token, plan.to, board.grid?.mode === 'hex')
    const actionMove = plan.actionMove ?? transit?.actionMove
    return { board: moved, opposition: log({ ...state, turn: { ...turn, transit: { enemy: enemy.id, spent, stepsMoved, ...(actionMove && { actionMove }) } } }, round,
      enemy.name + ' entrou em alcance Imediato.', enemy.name + ' moved within Close range.') }
  }
  if (plan.kind === 'emerge') {
    const [hero, ...remainingTargets] = plan.targets
    const incoming: IncomingAttack = { id, enemy: enemy.id, hero: hero!, remainingTargets, circumstances: 0, baseCircumstances: 0,
      strike: { action: ['Emergência subterrânea', 'Burst from below'], sides: 1, count: 0, adjustment: 0, special: 'maw-emergence' } }
    return { board: moved, opposition: log({ ...state, turn: { ...turn, incoming, positioned: [...turn.positioned ?? [], enemy.id] } }, round,
      enemy.name + ' emergiu sob a companhia.', enemy.name + ' burst up beneath the company.') }
  }
  if (plan.kind === 'strike') {
    const target = { ...plan.target, token: moved.tokens.find(token => token.id === plan.target.token.id) ?? plan.target.token }
    const adjacent = moved.enemies.filter(ally => ally.id !== enemy.id && isCombatant(ally) && activeEnemy(ally)
      && moved.tokens.some(marker => marker.enemyId === ally.id && tokenDistance(board, marker, target.token) <= 1))
    const flanked = !plan.strike.spell && adjacent.length + Number(!!token && tokenDistance(board, { ...token, ...plan.to }, target.token) <= 1) >= 2
    const wolf = enemy.profileId === 'wolf' || enemy.profileId === 'wolf-dire'
    const stepsMoved = (transit?.stepsMoved ?? 0) + (token ? gmGridSteps(token, plan.to, board.grid?.mode === 'hex') : 0)
    const pounce = wolf && stepsMoved * feetPerSquare >= 20
    const glacialCharge = enemy.profileId === 'rimehorn' && stepsMoved >= 2
    const ambush = enemy.profileId === 'bugbear' && round === 1 && !moved.acted?.heroIds.includes(target.id)
    const count = plan.strike.count + Number(ambush)
    const rally = !plan.strike.spell && !!count && rallies.some(rally => rally.allies.includes(enemy.id))
    const adjustment = (strike: Strike, dice: number) => strike.adjustment + (flanked && !strike.spell ? 2 : 0)
      - fearDamagePenalty(enemy, (strike.sides > 1 ? dice : 0) + Number(rally && !strike.spell))
    const strike: Strike = { ...plan.strike, count,
      ...(glacialCharge && { action: ['Investida glacial', 'Glacial charge'] as Text, fixedBonus: (plan.strike.fixedBonus ?? 0) + 2 }),
      special: pounce ? 'pounce' : plan.strike.special,
      adjustment: adjustment(plan.strike, count), rally: rally ? true : undefined }
    const penalized = flanked || (wolf || enemy.profileId === 'hobgoblin') && adjacent.length > 0
      || difficultFooting(motion, target.token) || !!target.hero.conditionIds?.some(condition => [...vulnerable, 'prone'].includes(condition))
    const favored = !crowFlight(enemy) && difficultFooting(motion, token && { ...token, ...plan.to }) || enemy.conditions.some(condition => vulnerable.some(id => id === condition))
      || !strike.ranged && enemy.conditions.includes('prone')
    const baseCircumstances = Number(favored) + Number(enemiesHindered) - Number(penalized) - Number(enemy.conditions.includes('invisible'))
    const incoming: IncomingAttack = { id, enemy: enemy.id, hero: target.id, strike, baseCircumstances,
      ...(strike.special === 'crocodile-bite' && token && liveCreatureGrip(moved, { ...token, ...plan.to }, motion)?.target === target.token.id && { automaticBite: true as const }),
      circumstances: Math.sign(baseCircumstances + Number(enemy.conditions.includes('confused')) - Number(target.hero.conditionIds?.includes('confused') ?? false)), followups: plan.followups?.map(followup => ({ ...followup,
        rally: followup.spell ? undefined : strike.rally, adjustment: adjustment(followup, followup.count) })) }
    const webs = strike.special === 'web' ? [...state.webs ?? [], { enemy: enemy.id, lastCheck: round }] : state.webs
    return { board: moved, opposition: { ...state, rallies, webs, turn: { ...turn, incoming } } }
  }
  const acted = toggleGmActed(moved, 'enemyIds', enemy.id)
  if (plan.kind === 'rally') {
    const allies = moved.enemies.filter(ally => ally.id !== enemy.id && isCombatant(ally) && activeEnemy(ally)).map(ally => ally.id)
    return { board: acted, opposition: log({ ...state, rallies: [...rallies, { enemy: enemy.id, round, allies }] }, round,
      enemy.name + ' usou Brado. Aliados ganham d4 em dano e Vontade por uma rodada.',
      enemy.name + ' used Rally. Allies add d4 to damage and Will for one round.') }
  }
  const steps = plan.kind === 'move' ? plan.steps : 0
  return { board: acted, opposition: log({ ...state, rallies }, round, enemy.name + (steps ? ' se aproximou.' : ' encerrou sua ação.'),
    enemy.name + (steps ? ' moved closer.' : ' ended its action.')) }
}

function creatureTargets(board: GmEncounter, includes: (enemy: GmEnemy) => boolean): TacticalTarget[] {
  return board.enemies.flatMap(enemy => {
    const token = linkedToken(board, { type: 'creature', id: enemy.id })
    return token && includes(enemy) && activeEnemy(enemy)
      ? [{ id: enemy.id, token, hero: { conditionIds: enemy.conditions } }] : []
  })
}

function fixedCreatureStrike(board: GmEncounter, state: Opposition, attacker: GmEnemy, plan: Extract<EnemyPlan, { kind: 'strike' }>, protectedEnemies?: ReadonlySet<number>, movement?: CombatMovement, pounce = false) {
  let next = syncSkeletonGuard(board)
  const target = next.enemies.find(enemy => enemy.id === plan.target.id)!
  const armor = (target.armor ?? 0) + Number(protectedEnemies?.has(target.id) ?? false)
  // Vagabond leaves clashes between creatures to the table without rolls (p. 192).
  let applied = 0
  for (const strike of [plan.strike, ...(plan.followups ?? [])]) {
    const source = linkedToken(next, { id: attacker.id, type: 'creature' })
    const victim = linkedToken(next, { id: target.id, type: 'creature' })
    if (!source || !victim || applied >= target.hp || tokenDistance(next, source, victim) > (strike.reach ?? (strike.ranged ? Infinity : 1))
      || !attackLineClear(next, movement, source, victim)) break
    const damage = Math.max(0, strike.count * Math.ceil((strike.sides + 1) / 2) + strike.adjustment
      - fearDamagePenalty(attacker, strike.sides > 1 ? strike.count : 0) + (strike.fixedBonus ?? 0) - armor)
    applied = Math.min(applied + damage, target.hp)
    if (applied < target.hp && (strike.special === 'frog-tongue' || strike.special === 'crocodile-bite'))
      next = applyCreatureGrip(next, movement, attacker.id, victim, strike.special)
  }
  const knockedProne = pounce && applied < target.hp && !target.conditions.includes('prone')
  next = { ...next, enemies: next.enemies.map(enemy => enemy.id === target.id ? { ...enemy, hp: enemy.hp - applied,
    conditions: knockedProne ? [...enemy.conditions, 'prone'] : enemy.conditions } : enemy) }
  if (knockedProne) state = log(state, board.time.round,
    attacker.name + ' derrubou ' + target.name + '.', attacker.name + ' knocked ' + target.name + ' Prone.')
  return { board: next, opposition: log(state, board.time.round,
    attacker.name + ' atacou ' + target.name + ' · ' + applied + ' de dano.',
    attacker.name + ' attacked ' + target.name + ' · ' + applied + ' damage.') }
}

export function compelledCreatureStrike(board: GmEncounter, attacker: GmEnemy, victim: GmToken,
  movement?: CombatMovement, hero?: TacticalTarget['hero']) {
  const source = linkedToken(board, { id: attacker.id, type: 'creature' })
  const enemy = board.enemies.find(enemy => enemy.id === victim.enemyId)
  if (!source || victim.kind === 'object' || victim.heroId === undefined && (!enemy || !enemy.hp)) return
  const defaultStrike = enemyStrike(attacker)
  const strike = defaultStrike && !defaultStrike.spell ? defaultStrike
    : creatureActions(attacker.profileId).map(readStrike).find(Boolean)
  const distance = tokenDistance(board, source, victim)
  if (!strike || distance > (strike.reach ?? (strike.ranged ? Infinity : 1)) || !attackLineClear(board, movement, source, victim)
    || distance > 1 && (attacker.conditions.includes('blinded') || enemy?.conditions.includes('invisible') || hero?.conditionIds?.includes('invisible'))) return
  return { kind: 'strike', target: { id: victim.heroId ?? enemy!.id, token: victim, hero: hero ?? { conditionIds: enemy?.conditions } },
    strike, to: source, steps: 0 } as const
}

type CreatureAttackChoice = { id: string; label: Text; plan: Extract<EnemyPlan, { kind: 'strike' }> }
const attackId = (name: string) => 'strike-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const isCreatureAttackChoice = (value: unknown): value is string =>
  typeof value === 'string' && /^(?:combo|web|strike-[a-z0-9-]{1,80})$/.test(value)

export function compelledCreatureAttacks(board: GmEncounter, attacker: GmEnemy, victim: GmToken,
  state: Opposition | undefined, movement?: CombatMovement, hero?: TacticalTarget['hero']): CreatureAttackChoice[] {
  const source = linkedToken(board, { id: attacker.id, type: 'creature' })
  const enemy = board.enemies.find(enemy => enemy.id === victim.enemyId)
  if (!source || !activeEnemy(attacker) || victim.kind === 'object'
    || victim.heroId === undefined && (!enemy || !enemy.hp) || !attackLineClear(board, movement, source, victim)) return []
  const conditions = hero?.conditionIds ?? enemy?.conditions ?? []
  const distance = tokenDistance(board, source, victim)
  const unseen = attacker.conditions.includes('blinded') || conditions.includes('invisible')
  const fits = (strike: Strike) => !strike.spell && distance <= (strike.reach ?? (strike.ranged ? Infinity : 1))
    && (!unseen || !strike.ranged && distance <= 1)
    && (strike.special !== 'frog-tongue' || acceptsGrip(board, source, victim, 'frog-tongue', hero?.small))
  const actions = attacker.disarmed || attacker.weapon ? [] : creatureActions(attacker.profileId)
  const primary = enemyStrike(attacker)
  const options = new Map<string, CreatureAttackChoice>()
  const add = (id: string, label: Text, strike: Strike, followups?: Strike[]) => {
    if (!isCreatureAttackChoice(id) || options.has(id) || !fits(strike) || strike.special !== 'frog-tongue' && followups?.some(strike => !fits(strike))) return
    options.set(id, { id, label, plan: { kind: 'strike',
      target: { id: victim.heroId ?? enemy!.id, token: victim, hero: hero ?? { conditionIds: enemy?.conditions } },
      strike, followups, to: source, steps: 0 } })
  }
  if (primary) add(attackId(primary.action[1]), primary.action, primary)
  for (const line of actions) {
    const strike = readStrike(line)
    if (strike) add(attackId(strike.action[1]), strike.action, strike)
  }
  if (attacker.profileId === 'spider-giant' && board.tokens.length < gmLimits.tokens && !state?.webs?.some(web => web.enemy === attacker.id)
    && !board.tokens.some(token => token.web?.target === victim.id)) add('web', webShot.action, webShot)
  const combo = simpleCombo(actions)
  if (combo) {
    const parts = new Map<string, { action: Text; count: number }>()
    for (const strike of combo) {
      const entry = parts.get(strike.action[1])
      parts.set(strike.action[1], { action: strike.action, count: (entry?.count ?? 0) + 1 })
    }
    const label = (language: 0 | 1) => 'Combo · ' + [...parts.values()].map(({ action, count }) => count + '× ' + action[language]).join(' + ')
    add('combo', [label(0), label(1)], combo[0]!, combo.slice(1))
  }
  return [...options.values()]
}

export function resolveCompelledCreatureStrike(board: GmEncounter, state: Opposition, attacker: GmEnemy, plan: Extract<EnemyPlan, { kind: 'strike' }>,
  key: string, movement?: CombatMovement, protectedEnemies?: ReadonlySet<number>, enemiesHindered = false) {
  if (plan.target.token.heroId !== undefined) return actEnemy(board, state, attacker, plan, key, movement, enemiesHindered)
  const acted = toggleGmActed(board, 'enemyIds', attacker.id)
  if (plan.strike.special === 'web') {
    const target = board.enemies.find(enemy => enemy.id === plan.target.id)!
    return { board: attachCombatWeb(acted, plan.target.token),
      opposition: log({ ...state, webs: [...state.webs ?? [], { enemy: attacker.id, lastCheck: board.time.round }] }, board.time.round,
        attacker.name + ' prendeu ' + target.name + ' em teia.', attacker.name + ' restrained ' + target.name + ' with webs.') }
  }
  return fixedCreatureStrike(acted, state, attacker, plan, protectedEnemies, movement)
}

export function compelledDragonBreath(board: GmEncounter, state: Opposition | undefined, attacker: GmEnemy, victim: GmToken,
  color: DragonColor | undefined, heroIds: ReadonlySet<number>, movement?: CombatMovement) {
  color ??= namedDragonColor(attacker)
  if (!color || attacker.profileId !== 'dragon-hatchling' || board.grid?.mode === 'hex' || !activeEnemy(attacker)) return
  const source = linkedToken(board, { id: attacker.id, type: 'creature' })
  const charge = state?.breaths?.find(entry => entry.enemy === attacker.id)
  if (!source || charge?.cooldown || victim.id === source.id) return
  const permitted = board.tokens.filter(token => token.id !== source.id && token.kind !== 'object'
    && (token.heroId !== undefined ? heroIds.has(token.heroId) : board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp > 0))
    && attackLineClear(board, movement, source, token))
  if (!permitted.some(token => token.id === victim.id)) return
  const area: BreathArea | undefined = color === 'black' && charge?.aim
    ? { origin: source, end: { x: source.x + charge.aim.x, y: source.y + charge.aim.y }, acid: true }
    : aimBreath(source, [{ id: victim.id, token: victim }], color)?.area
  if (!area) return
  const affected = new Set(targetsInBreath(area, permitted.map(token => ({ id: token.id, token }))))
  if (!affected.has(victim.id)) return
  const targets = permitted.filter(token => affected.has(token.id))
  const heroes = targets.flatMap(token => token.heroId ?? [])
  const creatures = targets.flatMap(token => token.enemyId ?? [])
  return { kind: charge?.aim ? 'release' : 'prepare', area, targets: heroes, creatures } as const
}

export function resolveCompelledDragonBreath(board: GmEncounter, state: Opposition, attacker: GmEnemy,
  plan: NonNullable<ReturnType<typeof compelledDragonBreath>>, key: string, protectedEnemies: ReadonlySet<number>, rolled?: number[]) {
  const resolved = resolveDragonBreath(board, state, attacker, plan, key, rolled)
  if (plan.kind !== 'release') return resolved
  let next = resolved.board
  let opposition = resolved.opposition
  const amount = plan.area.acid ? 3 : 7
  const source = 'breath:' + attacker.id
  for (const id of plan.creatures) {
    const target = next.enemies.find(enemy => enemy.id === id)!
    const relation = magicDamageRelation(target, plan.area.acid ? 'Ácido' : 'Fogo')
    if (relation === 'immune') continue
    const base = Math.max(0, amount - fearDamagePenalty(attacker, plan.area.acid ? 1 : 2))
    const damage = Math.min(target.hp, relation === 'weak' ? base + 3 - fearDamagePenalty(attacker, 1) : Math.max(0,
      base - (target.armor ?? 0) - Number(protectedEnemies.has(id))))
    const hit = changeEnemyHp(next, id, -damage)
    next = target.hp > damage ? burnEnemy(hit, id, 4, { source, element: plan.area.acid ? 'acid' : 'fire' }, attacker.name) : hit
    opposition = log(opposition, board.time.round, attacker.name + ' atingiu ' + target.name + ' com o sopro · ' + damage + ' de dano.',
      attacker.name + ' hit ' + target.name + ' with its breath · ' + damage + ' damage.')
  }
  return { board: next, opposition }
}

export function wallRetaliation(board: GmEncounter, enemy: GmEnemy, defenders: readonly string[], moved: boolean, motion?: CombatMovement, speeds?: readonly SpellSpeed[]) {
  if (!defenders.length) return
  const targets = creatureTargets(board, fighter => !!fighter.namedId && defenders.includes(fighter.namedId))
  const plan = planEnemy(board, enemy, targets, motion, false, moved, undefined, speeds)
  if (plan.kind === 'strike') return plan
}

export function resolveWallRetaliation(board: GmEncounter, state: Opposition, enemy: GmEnemy, plan: Extract<EnemyPlan, { kind: 'strike' }>, protectedEnemies?: ReadonlySet<number>, motion?: CombatMovement) {
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const moved = token ? moveCombatToken(board, motion, token, plan.to, 'walk', true) : board
  return fixedCreatureStrike(toggleGmActed(moved, 'enemyIds', enemy.id), state, enemy, plan, protectedEnemies, motion)
}

export function resolveWallDefenders(board: GmEncounter, state: Opposition, defenders: readonly string[], motion?: CombatMovement, protectedEnemies?: ReadonlySet<number>, speeds?: readonly SpellSpeed[]) {
  let current = board
  let opposition = state
  const round = board.time.round
  for (const defender of board.enemies) {
    if (!defender.namedId || !defenders.includes(defender.namedId) || !activeEnemy(defender)
      || current.acted?.enemyIds.includes(defender.id)) continue
    const marker = linkedToken(current, { type: 'creature', id: defender.id })
    const plan = planEnemy(current, defender, creatureTargets(current, isCombatant), motion, false, false, undefined, speeds)
    if (plan.kind === 'contest-grip') continue
    if (plan.kind === 'escape' && marker) {
      const escaped = resolveCreatureEscape(current, opposition, defender, marker, plan.source, motion, plan.to)
      if (escaped) { current = escaped.board; opposition = escaped.opposition }
      continue
    }
    if (marker && 'to' in plan) current = moveCombatToken(current, motion, marker, plan.to, 'walk', true)
    current = toggleGmActed(current, 'enemyIds', defender.id)
    if (plan.kind === 'move' && plan.steps) opposition = log(opposition, round,
      defender.name + ' avançou contra a oposição.', defender.name + ' advanced toward the opposition.')
    if (plan.kind === 'strike') {
      const victim = current.enemies.find(enemy => enemy.id === plan.target.id)
      const size = gmCreatureById.get(victim?.profileId ?? '')?.size ?? 'Medium'
      const pounce = defender.profileId === 'wolf' && !!marker && ['Tiny', 'Small', 'Medium'].includes(size)
        && gmGridSteps(marker, plan.to, current.grid?.mode === 'hex') * feetPerSquare >= 20
      const hit = fixedCreatureStrike(current, opposition, defender, plan, protectedEnemies, motion, pounce)
      current = hit.board
      opposition = hit.opposition
    }
  }
  return { board: current, opposition }
}

export function relentlessDice(board: GmEncounter, defeated: GmEncounter, state: Opposition | undefined, target: number, minute: number) {
  const enemy = board.enemies.find(enemy => enemy.id === target)
  if (!enemy?.hp || defeated.enemies.find(entry => entry.id === target)?.hp !== 0
    || state?.relentless?.some(entry => entry.enemy === target && entry.day === Math.floor(minute / 1440))) return 0
  return enemy.profileId === 'boar' ? 1 : enemy.profileId === 'boar-giant' ? 2 : 0
}

export function recordRelentless(board: GmEncounter, state: Opposition = initialOpposition, target: number, minute: number, dice: number[]) {
  const enemy = board.enemies.find(entry => entry.id === target)!
  const hp = Math.min(sum(dice), enemy.maxHp)
  const day = Math.floor(minute / 1440)
  const relentless = [...(state.relentless ?? []).filter(entry => entry.enemy !== target), { enemy: target, day }]
  return { board: { ...board, enemies: board.enemies.map(entry => entry === enemy ? { ...enemy, hp } : entry) },
    opposition: log({ ...state, relentless }, board.time.round,
      `${enemy.name} · Incansável · 0 → ${hp} PV (${dice.join(' + ')})`, `${enemy.name} · Relentless · 0 → ${hp} HP (${dice.join(' + ')})`) }
}

export function incomingCombatant(board: GmEncounter, attack: IncomingAttack): GmEnemy | undefined {
  if (!attack.heroPlan) return board.enemies.find(enemy => enemy.id === attack.enemy)
  return { id: attack.heroPlan.actor, name: attack.heroPlan.actorName, hp: 1, maxHp: 1, armor: null, morale: null, conditions: [], attacks: '' }
}

export function stageHeroDuel(board: GmEncounter, opposition: Opposition | undefined, key: string, plan: AttackPlan): Opposition {
  const strike: Strike = { action: plan.weaponName, sides: plan.sides as DamageDie, count: 1, adjustment: 0 }
  return { ...opposition ?? initialOpposition, turn: { round: board.time.round, damage: 0, heroDuel: true,
    incoming: { id: key, enemy: plan.actor, hero: plan.target, heroPlan: plan, strike, circumstances: Math.sign(-plan.modifier) } } }
}

export function defenseCircumstances(attack: IncomingAttack, hero: HeroLink, enemy: GmEnemy, guarding: boolean) {
  if (attack.heroPlan) return attack.circumstances - Number(!guarding && hero.conditionIds?.includes('confused'))
  if (attack.baseCircumstances === undefined) return attack.circumstances
  return attack.baseCircumstances - Number(hero.conditionIds?.includes('confused') ?? false)
    + Number(!guarding && enemy.conditions.includes('confused'))
}

export function defenseMode(automatic: number, circumstance: Mode, useLuck: boolean, ignoresHinder: boolean) {
  const net = automatic + Number(circumstance === 'favor') - Number(circumstance === 'hinder') + Number(useLuck)
  return net > 0 ? 'favor' : net < 0 && !ignoresHinder ? 'hinder' : 'normal'
}

export function guardChoices(hero: HeroLink, board?: GmEncounter, actor?: number, movement?: CombatMovement): GuardChoice[] {
  if (!canFight(hero)) return []
  const weapons = board && actor !== undefined ? combatWeaponOptions(board, actor, hero, movement) : hero.weapons ?? []
  return weapons.filter(weapon => !weapon.alternate && !weapon.thrown).flatMap(weapon =>
    weapon.skills.filter(skill => skill.defense).map(skill => ({ weapon, skill })))
}

const drainsBlood = (strike: Strike) => strike.special === 'mosqkrin' || strike.special === 'mosqkrin-venom'

export const effectiveDefenseArmor = (attack: IncomingAttack, hero: HeroLink) =>
  Math.max(0, (hero.armor ?? 0) - Number(attack.strike.special === 'frost-rat' || attack.strike.special === 'rat-matron' || drainsBlood(attack.strike)))

function heroAttackOnSave(attack: IncomingAttack, roll: Pick<DefenseRoll, 'armor' | 'd20'>): AttackCheck | undefined {
  if (!attack.heroPlan) return
  const dice = roll.d20.length ? Math.max(...roll.d20) : 20
  return { key: 'attack-mesmer', plan: { ...attack.heroPlan, modifier: 0, difficulty: 1, armor: roll.armor }, d20: [21 - dice] }
}

function incomingDamageType(attack: IncomingAttack): GmDruidDamageType | undefined {
  const { strike } = attack
  if (attack.fire || strike.spell === 'firebolt') return 'fire'
  if (attack.acid) return 'acid'
  if (strike.special === 'venom') return 'poison'
  return strike.damageType ?? (/\b(?:club|staff|mace|maul|slam|unarmed|fist|hoof|hooves|punch|hammer)\b/i.test(strike.action[1])
    || /(?:greatclub|morningstar|warhammer)$/i.test(strike.action[1]) ? 'blunt' : undefined)
}

function rollDamageDefense(hero: HeroLink, type: GmDruidDamageType | undefined, sides: DamageDie): DamageDefense | undefined {
  // Solo still applies Tempest Within per damage die; the shared rules now expose it as a flat reduction.
  const { immune, weak, reduction: perDie } = gmDruidDamageDefense(hero, hero.form, type, false)
  if (immune && !weak) return { immune: true }
  if (weak || perDie) return { ...(weak && { weak: die(sides)[0]! }), ...(perDie > 0 && { perDie }) }
}

function rollIncomingDamage(attack: IncomingAttack, defense: Pick<DefenseRoll, 'armor' | 'd20'>, receivesDamage: boolean, hero: HeroLink) {
  if (!receivesDamage) return { harm: [] }
  const attempt = heroAttackOnSave(attack, defense)
  if (attempt) {
    const benefit = attempt.plan.forcedCrit || attempt.d20[0]! >= attempt.plan.crit ? 'damage' : undefined
    const heroDamage = rollAttackDamage(attempt, benefit)
    const harm = [...heroDamage.dice.flat(), ...heroDamage.sneak.flat()]
    return { harm, heroDamage, ...(harm.length > 0 && { damageDefense: rollDamageDefense(hero, incomingDamageType(attack), attack.strike.sides) }) }
  }
  const harm = breathDamage(attack) ?? die(attack.strike.sides, attack.strike.count)
  return { harm, ...(harm.length > 0 && { damageDefense: rollDamageDefense(hero, incomingDamageType(attack), attack.strike.sides) }) }
}

export function rollDefense(attack: IncomingAttack, hero: HeroLink, mode: Mode, usedLuck: boolean, choice?: GuardChoice): DefenseRoll {
  const fortitude = attack.strike.special === 'venom'
  const breath = breathDamage(attack)
  const fireResistant = attack.strike.spell === 'firebolt' && hero.draconicElement === 'fire' ? true : undefined
  if (attack.automaticBite || attack.strike.special === 'frog-tongue' || attack.strike.spell || breath || fortitude || attack.strike.special === 'web' || attack.strike.special === 'maw-emergence') choice = undefined
  const autoFail = attack.automaticBite || !fortitude && !canFight(hero)
  if (autoFail) {
    const defense = { armor: effectiveDefenseArmor(attack, hero), d20: [] }
    return { ...defense, autoFail: true, difficulty: hero.saves?.reflex ?? 0, hp: hero.hp!, maxHp: hero.maxHp!,
      luck: hero.luck ?? 0, ...rollIncomingDamage(attack, defense, true, hero), fireResistant,
      rally: attack.strike.rally ? die(4)[0] : undefined }
  }
  const d20 = die(20, !fortitude && !choice && hero.heroClass === 'dancer' ? 2 : 1)
  const bonus = mode === 'favor' ? die(6)[0] : undefined
  const penalty = mode === 'hinder' ? die(6)[0] : undefined
  const difficulty = choice?.skill.difficulty ?? hero.saves![fortitude ? 'fortitude' : 'reflex']!
  const armor = effectiveDefenseArmor(attack, hero)
  const enemyCrit = attack.heroPlan && Math.max(...d20) <= 21 - attack.heroPlan.crit
  const passed = !enemyCrit && (Math.max(...d20) >= (choice?.skill.crit ?? 20) || Math.max(...d20) + (bonus ?? 0) - (penalty ?? 0) >= difficulty)
  const receivesDamage = !passed || !!choice || !!breath
  const weapons = choice?.weapon.bully ? [choice.weapon] : [...new Set(guardChoices(hero).map(entry => entry.weapon))]
  const reductions = choice && passed ? weapons.map(weapon => {
    const { sides } = weapon.roll.die || weapon.roll.steps ? damageDie(weapon.roll) : { sides: 1 }
    return { name: weapon.name, dice: rollDamageDice(1, sides, weapon.roll.exploding ? weapon.explosionFrom ?? sides : undefined)[0]! }
  }) : []
  const guard = choice ? { skill: attackSkillName(choice.skill.id), crit: choice.skill.crit, attribute: choice.skill.attribute, reductions, bully: choice.weapon.bully } : undefined
  return { d20, bonus, penalty, difficulty, armor, hp: hero.hp!, maxHp: hero.maxHp!, luck: hero.luck ?? 0, usedLuck: usedLuck ? true : undefined, guard, fireResistant,
    ...rollIncomingDamage(attack, { armor, d20 }, receivesDamage, hero),
    rally: receivesDamage && attack.strike.rally ? die(4)[0] : undefined }
}

export function defenseResult(attack: IncomingAttack, addStat = false) {
  const roll = attack.roll!
  const total = roll.autoFail ? 0 : Math.max(...roll.d20) + (roll.bonus ?? 0) - (roll.penalty ?? 0)
  const critical = !roll.autoFail && Math.max(...roll.d20) >= (roll.guard?.crit ?? 20)
  const enemyCrit = attack.heroPlan && roll.d20.length && Math.max(...roll.d20) <= 21 - attack.heroPlan.crit
  const passed = !roll.autoFail && !enemyCrit && (critical || total >= roll.difficulty)
  const reduction = Math.max(0, ...(roll.guard?.reductions.map(entry => sum(entry.dice)) ?? []))
  const stat = roll.guard && critical && addStat ? roll.guard.attribute : 0
  const missBy = passed ? 0 : roll.difficulty - total
  const frostPoison = attack.strike.special === 'frost-rat' && missBy >= 4
    || attack.strike.special === 'rat-matron' && missBy >= 5
  const freezingBite = attack.strike.special === 'rat-matron' && frostPoison
  const frenziedBite = (attack.strike.special === 'bone-gnasher' || attack.strike.special === 'hunger-crow-peck') && missBy >= 5
  const crowCall = attack.strike.special === 'gorecrow-peck' && missBy >= 6
  const corruptedSlam = attack.strike.special === 'farorn-slam' && missBy >= 5
  const wardenBlow = attack.strike.special === 'fangrim-slam' && missBy >= 5
  const ulrokMomentum = attack.strike.special === 'ulrok-momentum' && missBy >= 5
  const bleeding = frenziedBite || (attack.strike.special === 'frost-hound' || attack.strike.special === 'dire-wolf-bite') && missBy >= 4
    || attack.strike.special === 'wolf-bite' && missBy >= 5
  const coordinatedBite = attack.strike.special === 'frost-hound-leader' && missBy >= 5
  const defense = roll.damageDefense
  const weak = defense?.weak ?? 0
  const armor = weak ? 0 : roll.armor
  const rolled = sum(roll.harm) + (roll.rally ?? 0) + attack.strike.adjustment + (attack.strike.fixedBonus ?? 0) + Number(freezingBite || frenziedBite || corruptedSlam)
  const attempt = heroAttackOnSave(attack, roll)
  const full = roll.harm.length ? Math.max(0, breathDamage(attack) && passed ? Math.floor((rolled + weak) / 2) : rolled + weak) : 0
  const beforeDefense = defense?.immune ? 0 : attempt
    ? attackDamage({ ...attempt, plan: { ...attempt.plan, armor }, damage: roll.heroDamage }) + weak : Math.max(0, full - armor)
  const damageDice = roll.heroDamage ? roll.heroDamage.dice.length + roll.heroDamage.sneak.length : roll.harm.length
  const tempest = Math.min(beforeDefense, (defense?.perDie ?? 0) * (damageDice + Number(weak > 0)))
  const afterArmor = Math.max(0, beforeDefense - reduction - stat - tempest)
  const bullyDamage = roll.guard?.bully && passed && beforeDefense > afterArmor
    ? attempt ? attackDamage({ ...attempt, plan: { ...attempt.plan, armor: 0 }, damage: roll.heroDamage }) : full : 0
  const beforeWard = roll.fireResistant ? Math.floor(afterArmor / 2) : afterArmor
  const ward = Math.min(beforeWard, wardReduction(attack.ward))
  const damage = beforeWard - ward
  return { total, critical, passed, attackerCritical: !!(attack.heroPlan && (attack.heroPlan.forcedCrit || enemyCrit)), damage, reduction, ward, tempest, bullyDamage, frostPoison, freezingBite, frenziedBite, bleeding, coordinatedBite, crowCall, corruptedSlam, wardenBlow, ulrokMomentum,
    droppedFocus: !passed && damage > 0 && (roll.autoFail || total <= roll.difficulty - 5) }
}

export function canAmplifyWard(attack: IncomingAttack) {
  return !!attack.roll && !attack.parry && !attack.ward && !breathDamage(attack) && attack.strike.special !== 'venom'
    && defenseResult(attack).damage > 0
}

export function spellParryMargin(heroClass?: string, level = 0) {
  if (heroClass === 'magus' && level >= 2) return 10 - Math.min(2, Math.floor((level - 2) / 4))
}

function parrySave(attack: IncomingAttack, margin: number) {
  if (attack.strike.spell !== 'firebolt' || !attack.roll || attack.roll.guard || attack.roll.autoFail) return false
  const result = defenseResult(attack)
  return result.passed && !result.damage && result.total - attack.roll.difficulty >= margin
}

export function canParrySpell(attack: IncomingAttack, hero: HeroLink, imbues: readonly WeaponImbue[]) {
  const margin = spellParryMargin(hero.heroClass, hero.level)
  if (margin === undefined || !parrySave(attack, margin) || !canFight(hero) || hero.conditionIds?.includes('berserk') || !hero.casting) return false
  const equipped = imbueWeapons(hero.casting.sheet).filter(weapon => weapon.equipped)
  return imbues.some(imbue => imbue.wielder === hero.id && equipped.some(weapon => weapon.id === imbue.weapon))
}

export function spellParryTargets(board: GmEncounter, attack: IncomingAttack, heroes: readonly (HeroLink | undefined)[],
  movement?: CombatMovement, spellHeroConditions?: readonly HeroSpellCondition[]) {
  const defender = board.tokens.find(token => token.heroId === attack.hero)
  if (!defender || heroes[attack.hero - 1]?.conditionIds?.includes('blinded')) return []
  return board.tokens.flatMap(token => {
    if (token.kind === 'object' || token.heroId === attack.hero || !attackLineClear(board, movement, defender, token)) return []
    const enemy = board.enemies.find(enemy => enemy.id === token.enemyId && enemy.hp > 0 && !enemy.conditions.includes('invisible'))
    if (enemy) return [{ token: token.id, name: enemy.name }]
    const hero = token.heroId === undefined ? undefined : heroes[token.heroId - 1]
    return hero && (hero.hp ?? 0) > 0 && !hero.conditionIds?.includes('invisible')
      && !charmerOf(spellHeroConditions, attack.hero, token.heroId!) ? [{ token: token.id, name: hero.name }] : []
  })
}

export function rollSpellParry(board: GmEncounter, targetId: number, heroes: readonly (HeroLink | undefined)[]): ParryRoll {
  const token = board.tokens.find(token => token.id === targetId)
  const enemy = board.enemies.find(enemy => enemy.id === token?.enemyId)
  const hero = token?.heroId === undefined ? undefined : heroes[token.heroId - 1]
  return { dice: [die(6)[0]!, die(6)[0]!],
    ...(enemy && magicDamageRelation(enemy, 'Fogo') === 'weak' && { weak: die(6)[0]! }),
    ...(hero?.hp && { recipient: { hp: hero.hp, luck: hero.luck ?? 0, armor: hero.armor ?? 0,
      fireResistant: hero.draconicElement === 'fire' ? true : undefined, damageDefense: rollDamageDefense(hero, 'fire', 6) } }),
  }
}

export function validSpellParry(board: GmEncounter, attack: IncomingAttack, parry: SpellParry, movement?: CombatMovement) {
  if (!parrySave(attack, 8) || !isParryRoll(parry.roll) || !isSpellParryChoice(parry.choice)
    || !board.enemies.some(enemy => enemy.id === attack.enemy && enemy.profileId === 'mage-fire')) return false
  const { critical } = defenseResult(attack)
  const token = board.tokens.find(token => token.id === parry.target)
  const defender = board.tokens.find(token => token.heroId === attack.hero)
  if (!token || !defender || token.kind === 'object' || token.heroId === attack.hero
    || !attackLineClear(board, movement, defender, token) || (parry.choice !== 'normal') !== critical) return false
  if (token.heroId !== undefined) return !!parry.roll.recipient && parry.roll.weak === undefined
    && validFormDamageDefense(board, token.heroId, 'fire', parry.roll.recipient.damageDefense)
  const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
  return !parry.roll.recipient && !!enemy?.hp && !enemy.conditions.includes('invisible')
    && (parry.roll.weak !== undefined) === (magicDamageRelation(enemy, 'Fogo') === 'weak')
}

function redirectFirebolt(board: GmEncounter, attack: IncomingAttack, hero?: HeroLink, protectedEnemies?: ReadonlySet<number>) {
  const parry = attack.parry
  if (!parry) return
  const target = board.tokens.find(token => token.id === parry.target)
  const enemy = board.enemies.find(enemy => enemy.id === target?.enemyId)
  if (!enemy && !hero) return
  if (enemy && magicDamageRelation(enemy, 'Fogo') === 'immune') return { board, name: enemy.name, damage: 0, effect: undefined }
  const { dice, weak, recipient } = parry.roll
  const armor = enemy ? (enemy.armor ?? 0) + Number(protectedEnemies?.has(enemy.id) ?? false) : recipient?.armor ?? 0
  const defense = recipient?.damageDefense
  const weakness = weak ?? defense?.weak
  const tempest = (defense?.perDie ?? 0) * (dice.length + Number(!!weakness))
  const afterArmor = defense?.immune ? 0 : Math.max(0, sum(dice) + (weakness ?? -armor) - tempest)
  const damage = recipient?.fireResistant ? Math.floor(afterArmor / 2) : afterArmor
  const burningSource = { source: 'firebolt:' + attack.enemy, element: 'fire' as const }
  if (enemy) {
    const dealt = changeEnemyHp(board, enemy.id, -damage)
    return { board: burnEnemy(dealt, enemy.id, 4, burningSource, attack.strike.action[0]), name: enemy.name, damage, effect: undefined }
  }
  if (!hero || !recipient) return
  const hp = Math.max(0, recipient.hp - damage)
  const effect: CombatEffect = { key: 'p-' + attack.id.slice(0, 58), hero: hero.id, hp: recipient.hp, luck: recipient.luck,
    nextHp: hp, nextLuck: recipient.luck, ...(hp > 0 && !defense?.immune && { burning: attack.strike.action[0], burningSource }) }
  return { board, name: hero.name, damage, effect }
}

function coordinatedHound(board: GmEncounter, leader: GmEnemy, attack: IncomingAttack, targets: Member[]) {
  const marker = linkedToken(board, { type: 'creature', id: leader.id })
  if (!marker) return
  const hounds = board.enemies.filter(enemy => enemy.profileId === 'frost-hound' && activeEnemy(enemy))
  for (const hound of hounds.sort((a, b) => a.id - b.id)) {
    const token = linkedToken(board, { type: 'creature', id: hound.id })
    if (!token || tokenDistance(board, marker, token) !== 1) continue
    const target = targets.filter(member => member.hero.hp && canCharmedEnemyAttack(hound, member.id) && !member.hero.conditionIds?.includes('invisible')
      && tokenDistance(board, token, member.token) === 1)
      .sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity) || a.id - b.id)[0]
    const strike = target && enemyStrike(hound)
    if (target && strike) {
      const baseCircumstances = Number(hound.conditions.some(condition => vulnerable.some(id => id === condition) || condition === 'prone'))
        - Number(!!target.hero.conditionIds?.some(condition => [...vulnerable, 'prone'].includes(condition)))
      const circumstances = Math.sign(baseCircumstances + Number(hound.conditions.includes('confused')) - Number(target.hero.conditionIds?.includes('confused') ?? false))
      return { id: 'h-' + attack.id.slice(0, 49) + '-' + hound.id, enemy: hound.id, hero: target.id, circumstances, baseCircumstances,
        strike: { ...strike, adjustment: strike.adjustment - fearDamagePenalty(hound, strike.count) }, free: true } as const
    }
  }
}

export function finishDefense(board: GmEncounter, state: Opposition, hero: HeroLink, choice: DefenseChoice, targets: Member[] = [], redirectedHero?: HeroLink, protectedEnemies?: ReadonlySet<number>, movement?: CombatMovement) {
  const turn = state.turn!
  const incoming = turn.incoming!
  const survive = choice === 'survive' || choice === 'guard-survive' || choice === 'luck-survive'
  const gainLuck = choice === 'luck' || choice === 'luck-survive'
  const addStat = choice === 'guard' || choice === 'guard-survive'
  const emergence = incoming.strike.special === 'maw-emergence'
  const { total, critical, passed, damage, reduction, ward, tempest, bullyDamage, droppedFocus, frostPoison, bleeding, coordinatedBite, crowCall, corruptedSlam, wardenBlow, ulrokMomentum } = defenseResult(incoming, addStat)
  const enemy = incomingCombatant(board, incoming)!
  const before = incoming.roll!
  const captive = before.guard?.bully && bullyDamage ? validBullyGrip(board, incoming.hero, before.guard.bully, movement) : undefined
  const luck = before.luck - Number(!!before.usedLuck) + Number(gainLuck) - Number(survive)
  const hp = survive ? Math.min(luck, before.maxHp ?? hero.maxHp ?? luck) : Math.max(0, before.hp - damage)
  const hit = !passed || !!before.guard && damage > 0
  const conditions: CombatEffect['conditions'] = []
  if (hp > 0 && hit) {

    if (incoming.strike.special === 'venom') conditions.push({ id: 'sickened', note: 'Cd8 · ' + enemy.name }, { id: 'paralyzed', note: 'Cd8 · ' + enemy.name })
    if (frostPoison || incoming.strike.special === 'mosqkrin-venom' || incoming.strike.special === 'wolfshadow' && !passed && before.difficulty - total >= 5)
      conditions.push({ id: 'sickened', note: 'Cd6 · ' + enemy.name + (incoming.strike.special === 'wolfshadow' ? ' · Maldição lunar / Mooncurse · Icemark p. 422' : '') })
    if (corruptedSlam && !hero.immuneToSickness) conditions.push({ id: 'sickened', note: 'Cd6 · ' + enemy.name })
    if (incoming.strike.special === 'pounce' || emergence || wardenBlow || ulrokMomentum) conditions.push({ id: 'prone', note: enemy.name })
  }
  const firebolt = incoming.strike.spell === 'firebolt'
  const immunities = gmDruidProfile(hero.form)?.immunities ?? []
  const appliedConditions = conditions.filter(condition => !immunities.includes(condition.id))
  const effect: CombatEffect = { key: incoming.id, hero: hero.id, hp: before.hp, luck: before.luck, nextHp: hp, nextLuck: luck,
    loseFocus: droppedFocus ? true : undefined, ...(hp > 0 && (breathDamage(incoming) || firebolt) && !passed && !before.damageDefense?.immune && {
      burning: enemy.name, burningSource: { source: (firebolt ? 'firebolt:' : 'breath:') + enemy.id, element: incoming.acid ? 'acid' : 'fire' },
      ...(firebolt && { burningDie: Math.max(...before.d20) === 1 ? 6 as const : 4 as const }),
    }),
    wound: hp > 0 && bleeding ? true : undefined, ...(appliedConditions.length ? { conditions: appliedConditions } : {}) }
  const damageDice = [...before.harm, ...[before.rally, before.damageDefense?.weak].flatMap(die => die === undefined ? [] : [die])]
  const { d20, bonus, penalty } = incoming.roll!
  const result = before.autoFail ? '' : ' · d20 ' + d20.join('/') + (bonus ? ' + ' + bonus : penalty ? ' − ' + penalty : '') + ' = ' + total
  const hpChange = ' · ' + before.hp + ' → ' + hp
  const dice = damageDice.length ? ' (' + damageDice.join(' + ') + ')' : ''
  const luckChange = luck === before.luck ? '' : ' · ' + before.luck + ' → ' + luck
  const blockedByGuard = reduction + (addStat ? before.guard?.attribute ?? 0 : 0)
  const wardNote = incoming.ward ? ' · ' + wardCheckTotal(incoming.ward) + ' / ' + incoming.ward.difficulty
    + ' · ' + incoming.ward.amount + ' Mana · −' + ward : ''
  const pt = (emergence ? hit ? 'ficou Caído' : 'manteve-se de pé' : damageDice.length ? damage + ' de dano' + dice : hit ? (incoming.strike.special === 'frog-tongue' ? 'foi agarrado pela língua' : 'foi atingido pela teia') : 'evitou o ataque') + hpChange + ' PV'
    + (luckChange ? luckChange + ' Sorte' : '') + (blockedByGuard ? ' · Defesa reduziu ' + blockedByGuard : '')
    + (wardNote ? ' · Escudo Arcano' + wardNote : '') + (tempest ? ' · Tempestade interior −' + tempest : '') + (survive ? ' · Armadura de Enredo' : '')
  const en = (emergence ? hit ? 'fell Prone' : 'stayed on their feet' : damageDice.length ? damage + ' damage' + dice : hit ? (incoming.strike.special === 'frog-tongue' ? 'was caught by the tongue' : 'was hit by the web') : 'avoided the attack') + hpChange + ' HP'
    + (luckChange ? luckChange + ' Luck' : '') + (blockedByGuard ? ' · Defense reduced ' + blockedByGuard : '')
    + (wardNote ? ' · Ward' + wardNote : '') + (tempest ? ' · Tempest Within −' + tempest : '') + (survive ? ' · Plot Armor' : '')
  const woundPt = effect.wound ? ' · ferimento sangrando' : ''
  const woundEn = effect.wound ? ' · bleeding wound' : ''
  const left = turn.breath?.targets.slice(1)
  const breath = left?.length && turn.breath ? { ...turn.breath, targets: left } : undefined
  const venom: IncomingAttack | undefined = hp > 0 && hit && incoming.strike.special === 'spider-bite' && hero.saves?.fortitude != null ? {
    id: 'v-' + incoming.id.slice(0, 58), enemy: enemy.id, hero: incoming.hero, circumstances: Number(!!hero.poisonSaveFavor), baseCircumstances: Number(!!hero.poisonSaveFavor),
    strike: { action: ['Veneno da mordida', 'Bite venom'], sides: 8, count: 1, adjustment: -fearDamagePenalty(enemy, 1), special: 'venom' },
  } : undefined
  const [nextStrike, ...followups] = incoming.followups ?? []
  const victim = linkedToken(board, { id: incoming.hero, type: 'hero' })
  const kind = incoming.strike.special
  const grapple = kind === 'frog-tongue' || kind === 'crocodile-bite'
  const gripped = hit && hp > 0 && grapple && victim ? applyCreatureGrip(board, movement, enemy.id, victim, kind, hero.small) : board
  const releasedGrip = (token: GmToken) => !!token.grip && (hp === 0 && token.grip.target === victim?.id
    || token.id === victim?.id && (hp === 0 || appliedConditions.some(condition => condition.id === 'paralyzed')))
  const heldBoard = gripped.tokens.some(releasedGrip) ? { ...gripped, tokens: gripped.tokens.map(token => releasedGrip(token) ? { ...token, grip: undefined } : token) } : gripped
  const source = linkedToken(heldBoard, { id: enemy.id, type: 'creature' })
  const movedVictim = victim && heldBoard.tokens.find(token => token.id === victim.id)
  const fitsFollowup = kind !== 'frog-tongue' || !!(nextStrike && source && movedVictim
    && tokenDistance(heldBoard, source, movedVictim) <= (nextStrike.reach ?? 1) && attackLineClear(heldBoard, movement, source, movedVictim))
  const restored = drainsBlood(incoming.strike) ? Math.min(enemy.maxHp - enemy.hp, before.hp - hp) : 0
  const attackerFell = captive && captive.id === incoming.enemy && !incoming.heroPlan && bullyDamage >= captive.hp + restored
  const nextCombo: IncomingAttack | undefined = hp > 0 && !attackerFell && nextStrike && fitsFollowup ? { id: 'c-' + incoming.id.slice(0, 58),
    enemy: incoming.enemy, hero: incoming.hero, circumstances: incoming.circumstances, baseCircumstances: incoming.baseCircumstances, strike: nextStrike,
    followups: followups.length ? followups : undefined } : undefined
  const [nextTarget, ...targetsAfter] = incoming.remainingTargets ?? []
  const followingEmergence: IncomingAttack | undefined = emergence && nextTarget
    ? { ...incoming, id: 'm-' + incoming.id.slice(0, 49) + '-' + nextTarget, hero: nextTarget, roll: undefined, remainingTargets: targetsAfter } : undefined
  const marker = enemy.profileId === 'rimehorn' && hp === 0 ? linkedToken(board, { type: 'creature', id: enemy.id }) : undefined
  const nextVictim = marker && !enemy.conditions.includes('blinded')
    ? targets.filter(target => target.id !== incoming.hero && canCharmedEnemyAttack(enemy, target.id) && target.hero.hp && !target.hero.conditionIds?.includes('invisible')
      && tokenDistance(board, marker, target.token) === 1)
      .sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity) || a.id - b.id)[0] : undefined
  const gore = nextVictim && enemyStrike(enemy)
  const sweep: IncomingAttack | undefined = gore && nextVictim ? {
    id: 'g-' + incoming.id.slice(0, 49) + '-' + nextVictim.id, enemy: enemy.id, hero: nextVictim.id, circumstances: 0, baseCircumstances: 0,
    strike: { ...gore, action: ['Chifrada ampla', 'Sweeping gore'], adjustment: gore.adjustment - fearDamagePenalty(enemy, gore.count) },
  } : undefined
  const coordination = coordinatedBite && coordinatedHound(board, enemy, incoming, hp > 0 ? targets : targets.filter(target => target.id !== incoming.hero))
  const following = breath ? breathIncoming(breath) : venom ?? nextCombo ?? followingEmergence ?? sweep ?? (coordination || undefined)
  const markActed = !incoming.heroPlan && (!following || coordination) && !emergence && !incoming.free && !board.acted?.enemyIds.includes(incoming.enemy)
  const healed = restored > 0 ? { ...heldBoard, enemies: heldBoard.enemies.map(entry => entry === enemy ? { ...enemy, hp: enemy.hp + restored } : entry) } : heldBoard
  const webbed = hit && hp > 0 && incoming.strike.special === 'web' && linkedToken(healed, { id: incoming.hero, type: 'hero' })
  const bound = webbed ? attachCombatWeb(healed, webbed) : healed
  const guardedBoard = captive ? changeEnemyHp(bound, captive.id, -bullyDamage) : bound
  const updatedBoard = markActed ? toggleGmActed(guardedBoard, 'enemyIds', incoming.enemy) : guardedBoard
  const parry = redirectFirebolt(updatedBoard, incoming, redirectedHero, protectedEnemies)
  const reaction = choice === 'action' && critical ? incoming.hero : undefined
  const nextTurn = turn.heroDuel && reaction === undefined ? undefined : { ...turn, breath, incoming: following, reaction, damage: turn.damage + damage }
  const defenseLog = log({ ...state, turn: nextTurn }, turn.round,
      enemy.name + ' → ' + hero.name + (incoming.automaticBite ? ' · Mordida automática' : before.autoFail ? ' · Falha automática em Reflexo' : before.guard ? ' · Defesa' : '') + result + ' · ' + pt + woundPt + (restored > 0 ? ' · ' + enemy.name + ' recuperou ' + restored + ' PV' : '') + (choice === 'action' && critical ? ' · ação de crítico' : ''),
      enemy.name + ' → ' + hero.name + (incoming.automaticBite ? ' · Automatic bite' : before.autoFail ? ' · Automatic Reflex failure' : before.guard ? ' · Defense' : '') + result + ' · ' + en + woundEn + (restored > 0 ? ' · ' + enemy.name + ' recovered ' + restored + ' HP' : '') + (choice === 'action' && critical ? ' · critical action' : ''))
  const called = crowCall ? log({ ...defenseLog, crowCalls: [...state.crowCalls ?? [], { source: enemy.id, round: turn.round + 1 }] },
    turn.round, enemy.name + ' · Chamado da carniça. Outro corvo chega na próxima rodada.',
    enemy.name + ' · Carrion Call. Another crow arrives next round.') : defenseLog
  const opposition = captive ? log(called, turn.round,
    hero.name + ' · Brutamontes · ' + captive.name + ' sofreu ' + bullyDamage + ' de dano.',
    hero.name + ' · Bully · ' + captive.name + ' took ' + bullyDamage + ' damage.') : called
  return { board: parry?.board ?? updatedBoard, effect, redirectedEffect: parry?.effect,
    opposition: parry ? log(opposition, turn.round,
      hero.name + ' · Aparar feitiço → ' + parry.name + ' · ' + parry.damage + ' de dano',
      hero.name + ' · Spell Parry → ' + parry.name + ' · ' + parry.damage + ' damage') : opposition }
}

export const swiftEnemy = (enemy: GmEnemy) => enemy.profileId === 'frost-hound' || enemy.profileId === 'frost-hound-leader' || enemy.profileId === 'wolfshadow'
  || enemy.profileId?.startsWith('wolf-icemark') === true
export const swiftTurnDue = (board: GmEncounter, opposition?: Opposition) => !opposition?.turn && !opposition?.routed && !opposition?.firstStrike
  && opposition?.swiftRound !== board.time.round
  && board.enemies.some(enemy => swiftEnemy(enemy) && isCombatant(enemy) && activeEnemy(enemy) && !board.acted?.enemyIds.includes(enemy.id))
const cowardlyBeast = (enemy: GmEnemy) => enemy.profileId === 'bone-gnasher' || enemy.profileId === 'bone-gnasher-leader'

export function resolveCarrionCalls(board: GmEncounter, state?: Opposition, movement?: CombatMovement) {
  const due = state?.crowCalls?.filter(call => call.round <= board.time.round)
  if (!state || !due?.length) return { board, opposition: state, arrived: 0 }
  let next = board
  for (const call of due) next = summonHungerCrow(next, call.source, movement)
  const arrived = next.enemies.length - board.enemies.length
  const remaining = state.crowCalls!.filter(call => call.round > board.time.round)
  const opposition = { ...state, crowCalls: remaining.length ? remaining : undefined }
  return { board: next, arrived, opposition: arrived ? log(opposition, board.time.round,
    arrived + ' Corvo(s) Faminto(s) responderam ao chamado da carniça.', arrived + ' Hunger Crow(s) answered the Carrion Call.') : opposition }
}

export function nextMorale(board: GmEncounter, state: Opposition, group: GmEnemy[], endOfRound: boolean) {
  if (state.routed) return
  const fallen = group.filter(enemy => enemy.hp === 0)
  const standing = group.filter(activeEnemy)
  if (!standing.length) return
  const lone = standing.length === 1 ? standing[0] : undefined
  if (fallen.length && lone && cowardlyBeast(lone) && !lone.conditions.includes('berserk')) return { checks: [], morale: 0, coward: lone }
  if (state.passes >= 3) return
  const checks = [
    ...(fallen.length ? ['first'] : []),
    ...(fallen.some(isCommandingEnemy) ? ['leader'] : []),
    ...standing.filter(enemy => enemy.hp * 2 < enemy.maxHp).map(enemy => 'below-' + enemy.id),
    ...(group.length - standing.length >= Math.ceil(group.length / 2) ? ['half'] : []),
    ...(endOfRound && !state.turn?.manual && !state.turn?.damage ? ['round-' + board.time.round] : []),
  ].filter(key => !state.checked.includes(key))
  const eligible = standing.filter(enemy => enemy.morale !== null && !enemy.conditions.includes('berserk'))
  if (!checks.length || !eligible.length) return
  const leader = eligible.find(enemy => enemy.profileId === 'knight' && !enemy.conditions.includes('invisible')
    && standing.some(ally => ally.id !== enemy.id && !ally.conditions.includes('blinded')))
  return { checks, morale: Math.max(...eligible.map(enemy => enemy.morale!)), leader }
}

export function resolveMorale(board: GmEncounter, state: Opposition, check: NonNullable<ReturnType<typeof nextMorale>>) {
  const marked = { ...state, checked: [...state.checked, ...check.checks] }
  if (check.coward) return log({ ...marked, routed: true }, board.time.round,
    check.coward.name + ' fugiu após a queda do restante da matilha.', check.coward.name + ' fled after the rest of the pack fell.')
  if (check.leader) return log(marked, board.time.round, 'A presença de ' + check.leader.name + ' mantém seus aliados firmes.',
    check.leader.name + ' keeps their allies steady.')
  const faces = die(6, 2)
  const passed = sum(faces) <= check.morale
  const result = ' · ' + faces.join(' + ') + ' = ' + sum(faces) + ' / ' + check.morale
  return log({ ...marked, passes: marked.passes + Number(passed), routed: passed ? undefined : true }, board.time.round,
    'Moral' + result + (passed ? ' · mantiveram posição.' : ' · os inimigos batem em retirada.'),
    'Morale' + result + (passed ? ' · held firm.' : ' · the enemies retreat.'))
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const number = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const id = (value: unknown) => number(value, 1, gmLimits.number)
const text = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(item => typeof item === 'string' && item.length <= 450)
const point = (value: unknown): value is GmPoint => object(value) && [value.x, value.y].every(axis =>
  typeof axis === 'number' && Number.isFinite(axis) && Math.abs(axis) <= gmLimits.maxGrid + 1)
const area = (value: unknown) => object(value) && point(value.origin) && point(value.end) &&
  (value.origin.x !== value.end.x || value.origin.y !== value.end.y)
const breathDice = (value: unknown, count: number): value is number[] => Array.isArray(value) && value.length === count && value.every(face => number(face, 1, 6))
const effectKey = (value: unknown) => typeof value === 'string' && /^[a-z0-9-]{1,60}$/i.test(value)
function isDamageDefense(value: unknown, sides: number) {
  return value === undefined || object(value)
    && (value.immune === true ? value.weak === undefined && value.perDie === undefined
      : value.immune === undefined && (value.weak !== undefined || value.perDie !== undefined)
        && (value.weak === undefined || number(value.weak, 1, sides))
        && (value.perDie === undefined || number(value.perDie, 1, 3)))
}
function validFormDamageDefense(board: GmEncounter, actor: number, type: GmDruidDamageType | undefined, recorded?: DamageDefense) {
  if (!recorded) return true
  const { immune, weak } = gmDruidDamageDefense({ level: null }, gmHeroForm(board, actor), type, false)
  return Boolean(recorded.immune) === (immune && !weak) && (recorded.weak !== undefined) === weak
    && (recorded.perDie === undefined || type === 'cold' || type === 'fire' || type === 'shock')
}
export const isSpellParryChoice = (value: unknown): value is ParryDefenseChoice => value === 'normal' || value === 'luck' || value === 'action'
export function isParryRoll(value: unknown): value is ParryRoll {
  if (!object(value) || !breathDice(value.dice, 2) || value.weak !== undefined && !number(value.weak, 1, 6)) return false
  const recipient = value.recipient
  return recipient === undefined || object(recipient) && number(recipient.hp, 1, gmLimits.number)
    && number(recipient.luck, 0, gmLimits.number) && number(recipient.armor, 0, gmLimits.number)
    && (recipient.fireResistant === undefined || recipient.fireResistant === true) && isDamageDefense(recipient.damageDefense, 6)
}
function isStrike(value: unknown) {
  if (!object(value)) return false
  const strike = value
  return text(strike.action) && damageSides.some(side => side === strike.sides)
    && (strike.damageType === undefined || gmDruidDamageTypes.some(type => type === strike.damageType))
    && (strike.spell === undefined || strike.spell === 'firebolt' && strike.sides === 6 && strike.count === 2
      && strike.ranged === true && strike.special === undefined && strike.rally === undefined && strike.fixedBonus === undefined)
    && number(strike.count, strike.special === 'web' || strike.special === 'maw-emergence' || strike.special === 'frog-tongue' ? 0 : 1, 20)
    && (strike.fixedBonus === undefined || number(strike.fixedBonus, -20, 200))
    && (strike.special === undefined || ['frog-tongue', 'crocodile-bite', 'web', 'spider-bite', 'venom', 'pounce', 'maw-emergence', 'frost-rat', 'rat-matron', 'bone-gnasher', 'frost-hound', 'frost-hound-leader', 'mosqkrin', 'mosqkrin-venom', 'wolfshadow', 'wolf-bite', 'dire-wolf-bite', 'hunger-crow-peck', 'gorecrow-peck', 'fangrim-slam', 'farorn-slam', 'ulrok-momentum'].some(kind => kind === strike.special))
    && (strike.special !== 'web' && strike.special !== 'maw-emergence' && strike.special !== 'frog-tongue' || strike.count === 0 && strike.sides === 1)
    && (strike.ranged === undefined || strike.ranged === true) && (strike.rally === undefined || strike.rally === true)
    && (strike.reach === undefined || number(strike.reach, 1, gmLimits.maxGrid)) && number(strike.adjustment, -40, 2)
}

function isDamageRollForHero(plan: AttackPlan, roll: Record<string, unknown>) {
  const damage = roll.heroDamage as NonNullable<DefenseRoll['heroDamage']>
  if (damage.benefit !== undefined && damage.benefit !== 'damage' || !Array.isArray(damage.dice) || !Array.isArray(damage.sneak) || !damage.dice.every(Array.isArray) || !damage.sneak.every(Array.isArray)) return false
  const faces = [...damage.dice.flat(), ...damage.sneak.flat()]
  const harm = roll.harm as unknown[]
  const saves = roll.d20 as number[]
  const attack: AttackCheck = { key: 'attack-mesmer', plan: { ...plan, modifier: 0, difficulty: 1, armor: roll.armor as number },
    d20: [saves.length ? 21 - Math.max(...saves) : 1] }
  return faces.length === harm.length && faces.every((face, index) => face === harm[index]) && validAttackDamage(attack, damage)
}

function isIncoming(value: unknown, board: GmEncounter) {
  if (!object(value) || !effectKey(value.id)
    || !board.heroIds.some(hero => hero === value.hero) || !object(value.strike)) return false
  if (value.heroPlan === undefined ? !board.enemies.some(enemy => enemy.id === value.enemy)
    : !isMesmerHeroPlan(value.heroPlan) || value.heroPlan.target !== value.hero || value.heroPlan.actor !== value.enemy
      || !board.heroIds.includes(value.heroPlan.actor) || value.fire !== undefined || value.acid !== undefined
      || value.followups !== undefined || value.free !== undefined || value.strike.spell !== undefined || value.strike.special !== undefined
      || value.strike.count !== 1 || value.strike.sides !== value.heroPlan.sides) return false
  const strike = value.strike
  if (!isStrike(strike) || !number(value.circumstances, -1, 1)
    || value.baseCircumstances !== undefined && !number(value.baseCircumstances, -3, 3)
    || strike.spell !== undefined && (value.free !== undefined || value.followups !== undefined || value.fire !== undefined || value.acid !== undefined
      || !board.enemies.some(enemy => enemy.id === value.enemy && enemy.profileId === 'mage-fire'))
    || value.free !== undefined && (value.free !== true || strike.special !== 'frost-hound'
      || !board.enemies.some(enemy => enemy.id === value.enemy && enemy.profileId === 'frost-hound') || value.followups !== undefined || value.fire !== undefined || value.acid !== undefined)
    || value.followups !== undefined && (!Array.isArray(value.followups) || value.followups.length > 7 || !value.followups.every(isStrike))) return false
  if (strike.special === 'maw-emergence') {
    const attacker = board.enemies.find(enemy => enemy.id === value.enemy)
    const remaining = value.remainingTargets
    if (attacker?.profileId !== 'ice-maw' && attacker?.profileId !== 'ice-maw-ancient' || value.fire !== undefined || value.acid !== undefined || value.followups !== undefined
      || !Array.isArray(remaining) || remaining.length >= board.heroIds.length || new Set(remaining).size !== remaining.length
      || remaining.some(hero => hero === value.hero || !board.heroIds.includes(hero))) return false
  } else if (value.remainingTargets !== undefined) return false
  const attacker = board.enemies.find(enemy => enemy.id === value.enemy)
  if ((strike.special === 'frog-tongue' || strike.special === 'crocodile-bite')
    && creatureGripKind(attacker?.profileId) !== strike.special) return false
  const roll = value.roll
  if (value.automaticBite !== undefined && (value.automaticBite !== true || strike.special !== 'crocodile-bite'
    || !board.tokens.some(source => source.enemyId === value.enemy && source.grip?.kind === 'crocodile-bite'
      && board.tokens.some(target => target.heroId === value.hero && target.id === source.grip?.target))
    || object(roll) && roll.autoFail !== true)) return false
  if (value.fire !== undefined && value.acid !== undefined) return false
  const breath = value.acid ?? value.fire
  const count = value.acid === undefined ? 2 : 1
  if (breath !== undefined && (!breathDice(breath, count) || strike.sides !== 6 || strike.count !== count
    || object(roll) && (roll.guard !== undefined || !breathDice(roll.harm, count) || roll.harm.some((face, index) => face !== breath[index])))) return false
  if (object(roll) && object(roll.guard) && roll.guard.bully !== undefined
    && (!id(roll.guard.bully) || !id(value.hero) || !validBullyGrip(board, value.hero, roll.guard.bully)
      || value.automaticBite || strike.special === 'web' || strike.special === 'frog-tongue' || strike.special === 'venom' || strike.special === 'maw-emergence')) return false
  const validRoll = roll === undefined || object(roll) && isGuardRoll(roll.guard) && Array.isArray(roll.d20)
    && (strike.spell === undefined || roll.guard === undefined && roll.rally === undefined)
    && (roll.fireResistant === undefined || roll.fireResistant === true && strike.spell === 'firebolt')
    && isDamageDefense(roll.damageDefense, strike.sides as number)
    && (roll.autoFail === true ? !roll.d20.length && roll.guard === undefined && roll.usedLuck === undefined && roll.bonus === undefined && roll.penalty === undefined
      : roll.autoFail === undefined && number(roll.d20.length, 1, 2))
    && roll.d20.every(face => number(face, 1, 20)) && number(roll.difficulty, -gmLimits.number, gmLimits.number)
    && number(roll.armor, 0, gmLimits.number) && number(roll.hp, 1, gmLimits.number) && (roll.maxHp === undefined || number(roll.maxHp, roll.hp, gmLimits.number))
    && number(roll.luck, 0, gmLimits.number)
    && (roll.bonus === undefined || roll.penalty === undefined) && (roll.bonus === undefined || number(roll.bonus, 1, 6))
    && (roll.penalty === undefined || number(roll.penalty, 1, 6)) && (roll.usedLuck === undefined || roll.usedLuck === true)
    && Array.isArray(roll.harm)
    && (value.heroPlan === undefined
      ? roll.heroDamage === undefined && (roll.harm.length === 0 || roll.harm.length === strike.count) && roll.harm.every(face => number(face, 1, strike.sides as number))
      : roll.heroDamage === undefined && !roll.harm.length || object(roll.heroDamage) && isDamageRollForHero(value.heroPlan as AttackPlan, roll))
    && (roll.rally === undefined || number(roll.rally, 1, 4))
  const parry = value.parry
  const ward = value.ward
  return validRoll && (!object(roll) || roll.damageDefense === undefined || typeof value.hero === 'number'
    && Array.isArray(roll.harm) && roll.harm.length > 0
    && validFormDamageDefense(board, value.hero, incomingDamageType(value as unknown as IncomingAttack), roll.damageDefense as DamageDefense))
    && (ward === undefined || roll !== undefined && parry === undefined && isWardReaction(ward)
    && board.heroIds.includes(ward.actor)
    && canAmplifyWard({ ...value, ward: undefined } as unknown as IncomingAttack))
    && (parry === undefined || roll !== undefined && object(parry)
    && number(parry.target, 1, gmLimits.number) && isSpellParryChoice(parry.choice) && isParryRoll(parry.roll)
    && validSpellParry(board, value as unknown as IncomingAttack, { target: parry.target, choice: parry.choice, roll: parry.roll }))
}

function isGuardRoll(value: unknown) {
  return value === undefined || object(value) && text(value.skill) && number(value.attribute, 0, 100)
    && number(value.crit, 1, 20) && Array.isArray(value.reductions) && value.reductions.length <= (value.bully ? 1 : 3)
    && value.reductions.every(entry => object(entry) && text(entry.name) && Array.isArray(entry.dice)
      && number(entry.dice.length, 1, 21) && entry.dice.every(face => number(face, 1, 12)))
}

export function isOpposition(value: unknown, board: GmEncounter): value is Opposition {
  if (!object(value) || !number(value.passes, 0, 3) || value.routed !== undefined && value.routed !== true
    || value.swiftRound !== undefined && !number(value.swiftRound, 1, board.time.round)
    || value.firstStrike !== undefined && value.firstStrike !== true
    || !Array.isArray(value.checked) || value.checked.length > gmLimits.number
    || value.checked.some(item => typeof item !== 'string' || !/^(?:first|leader|half|(?:round|below)-[0-9]{1,5})$/.test(item))
    || !Array.isArray(value.log) || value.log.length > 6000
    || value.log.some(entry => !object(entry) || !id(entry.round) || !text(entry.text))) return false
  if (value.rallies !== undefined && (!Array.isArray(value.rallies) || value.rallies.length > gmLimits.enemies
    || value.rallies.some(rally => !object(rally) || !id(rally.enemy) || !id(rally.round) || !Array.isArray(rally.allies)
      || rally.allies.length > gmLimits.enemies || !rally.allies.every(id)))) return false
  if (value.breaths !== undefined && (!Array.isArray(value.breaths) || value.breaths.length > gmLimits.enemies
    || value.breaths.some(charge => !object(charge) || !id(charge.enemy)
      || (charge.aim !== undefined ? !point(charge.aim) || charge.aim.x === 0 && charge.aim.y === 0 || charge.cooldown !== undefined
        : charge.cooldown !== 4 && charge.cooldown !== 6)
      || charge.lastCheck !== undefined && !id(charge.lastCheck)))) return false
  if (value.webs !== undefined && (!Array.isArray(value.webs) || value.webs.length > gmLimits.enemies
    || value.webs.some(web => !object(web) || !id(web.enemy) || !id(web.lastCheck)))) return false
  if (value.relentless !== undefined && (!Array.isArray(value.relentless) || value.relentless.length > gmLimits.enemies
    || value.relentless.some(entry => !object(entry) || !id(entry.enemy) || !number(entry.day, 0, gmLimits.number)))) return false
  if (value.crowCalls !== undefined && (!Array.isArray(value.crowCalls) || value.crowCalls.length > gmLimits.enemies
    || value.crowCalls.some(call => !object(call) || !id(call.source) || !number(call.round, board.time.round, board.time.round + 1)
      || !board.enemies.some(enemy => enemy.id === call.source && enemy.profileId === 'gorecrow')))) return false
  const turn = value.turn
  if (object(turn) && turn.breath !== undefined) {
    const breath = turn.breath
    if (!object(breath) || !object(breath.area)) return false
    const acid = breath.area.acid
    const count = acid ? 1 : 2
    if (acid !== undefined && acid !== true || !effectKey(breath.key) || !id(breath.enemy) || !area(breath.area) || !breathDice(breath.dice, count)
      || (breath.adjustment !== undefined && breath.adjustment !== -2 * count)
      || !Array.isArray(breath.targets) || !breath.targets.length || breath.targets.length > board.heroIds.length
      || new Set(breath.targets).size !== breath.targets.length || !breath.targets.every(hero => board.heroIds.includes(hero))
      || !object(turn.incoming) || turn.incoming.enemy !== breath.enemy || turn.incoming.hero !== breath.targets[0]
      || !object(turn.incoming.strike) || turn.incoming.strike.adjustment !== (breath.adjustment ?? 0)
      || (acid ? turn.incoming.fire !== undefined : turn.incoming.acid !== undefined)) return false
    const rolled = acid ? turn.incoming.acid : turn.incoming.fire
    const dice = breath.dice
    if (!breathDice(rolled, count) || rolled.some((die, index) => die !== dice[index])) return false
  } else if (object(turn) && object(turn.incoming) && (turn.incoming.fire !== undefined || turn.incoming.acid !== undefined)) return false
  const transit = object(turn) ? turn.transit : undefined
  return turn === undefined || object(turn) && turn.round === board.time.round && number(turn.damage, 0, gmLimits.number * 20)
    && (turn.heroDuel === undefined ? !object(turn.incoming) || turn.incoming.heroPlan === undefined
      : turn.heroDuel === true && !turn.swift && (object(turn.incoming) ? isMesmerHeroPlan(turn.incoming.heroPlan) : turn.reaction !== undefined))
    && (turn.manual === undefined || turn.manual === true) && (turn.swift === undefined || turn.swift === true && value.swiftRound === turn.round)
    && (turn.reaction === undefined || board.heroIds.some(hero => hero === turn.reaction))
    && (turn.reactionQueue === undefined || turn.heroDuel === true && turn.reaction !== undefined && turn.incoming === undefined
      && Array.isArray(turn.reactionQueue) && turn.reactionQueue.length > 0 && turn.reactionQueue.length < board.heroIds.length
      && new Set(turn.reactionQueue).size === turn.reactionQueue.length
      && turn.reactionQueue.every(actor => actor !== turn.reaction && board.heroIds.includes(actor)))
    && (turn.positioned === undefined || Array.isArray(turn.positioned) && turn.positioned.length <= gmLimits.enemies
      && turn.positioned.every(id) && new Set(turn.positioned).size === turn.positioned.length)
    && (transit === undefined || object(transit) && id(transit.enemy) && typeof transit.spent === 'number'
      && transit.spent > 0 && transit.spent <= gmLimits.number && id(transit.stepsMoved)
      && (transit.actionMove === undefined || transit.actionMove === true)
      && board.enemies.some(enemy => enemy.id === transit.enemy && isCombatant(enemy)))
    && (turn.incoming === undefined || isIncoming(turn.incoming, board))
}
