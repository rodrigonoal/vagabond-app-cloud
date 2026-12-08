import { damageDie } from '@vagabond/domain/attack-dice'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFootprintDistance, gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmLimits, linkedToken, moveGmToken, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { Text } from './catalog'
import type { HeroLink } from './PlayArea'
import { difficultFooting, enemyTerrainMoves, unobstructedCombatLandings } from './combat-movement'
import type { CombatMovement } from './combat-movement'
import { attackSkillName, rollDamageDice } from './hero-attack'
import type { WeaponOption } from './hero-attack'
import { aimBreath, targetsInBreath } from './dragon-breath'
import type { BreathArea, BreathCharge, DragonColor } from './dragon-breath'

type DamageDie = 1 | 3 | 4 | 6 | 8 | 10 | 12
type Mode = 'normal' | 'favor' | 'hinder'
type Strike = { action: Text; sides: DamageDie; count: number; reach?: number; ranged?: true; rally?: true; adjustment: number
  fixedBonus?: number; special?: 'web' | 'spider-bite' | 'venom' | 'pounce' | 'maw-emergence' | 'frost-rat' | 'rat-matron' | 'bone-gnasher' | 'frost-hound' | 'frost-hound-leader' }
export type DefenseRoll = { d20: number[]; bonus?: number; penalty?: number; usedLuck?: true; autoFail?: true; harm: number[]; rally?: number; difficulty: number; armor: number; hp: number; maxHp?: number; luck: number; guard?: GuardRoll }
type GuardRoll = { skill: Text; attribute: number; crit: number; reductions: { name: Text; dice: number[] }[] }
export type GuardChoice = { weapon: WeaponOption; skill: WeaponOption['skills'][number] }
export type DefenseChoice = 'normal' | 'luck' | 'action' | 'guard' | 'survive' | 'guard-survive' | 'luck-survive'
export type IncomingAttack = { id: string; enemy: number; hero: number; strike: Strike; circumstances: number; roll?: DefenseRoll; fire?: number[]; acid?: number[]; followups?: Strike[]; remainingTargets?: number[]; free?: true }
type CombatNote = { round: number; text: Text }
type BreathQueue = { key: string; enemy: number; area: BreathArea; targets: number[]; dice: number[] }
export type Opposition = {
  passes: number; checked: string[]; log: CombatNote[]
  rallies?: { enemy: number; round: number; allies: number[] }[]
  breaths?: BreathCharge[]
  webs?: { enemy: number; lastCheck: number }[]
  relentless?: { enemy: number; day: number }[]
  turn?: { round: number; damage: number; incoming?: IncomingAttack; breath?: BreathQueue; reaction?: number; positioned?: number[]; manual?: true; swift?: true }
  routed?: true
  swiftRound?: number
}
export type CombatEffect = { key: string; hero: string; hp: number; luck: number; nextHp: number; nextLuck: number; loseFocus?: true; sickened?: true; burning?: string; wound?: true
  conditions?: { id: 'restrained' | 'sickened' | 'paralyzed' | 'prone'; note: string }[] }

export const initialOpposition: Opposition = { passes: 0, checked: [], log: [] }

export function canTakeHeroAction(board: GmEncounter, opposition: Opposition | undefined, hero: number) {
  if (opposition?.routed) return false
  if (opposition?.turn) return opposition.turn.reaction === hero
  return !board.acted?.heroIds.includes(hero) && !swiftTurnDue(board, opposition)
}

export function finishCriticalAction(opposition: Opposition | undefined, hero: number) {
  const turn = opposition?.turn
  if (!opposition || turn?.reaction !== hero) return opposition
  return { ...opposition, turn: { ...turn, reaction: undefined } }
}
const attackLabels: Record<string, Text> = {
  Greatsword: ['Espada grande', 'Greatsword'], Weapon: ['Arma', 'Weapon'], Longbow: ['Arco longo', 'Longbow'],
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

export function oppositionTargets(board: GmEncounter, heroes: readonly (HeroLink | undefined)[], includeIncapacitated = false): Member[] {
  return heroes.flatMap((hero, index) => {
    const id = index + 1
    const token = linkedToken(board, { type: 'hero', id })
    return hero && (includeIncapacitated ? (hero.hp ?? 0) > 0 : canFight(hero)) && token ? [{ id, hero, token }] : []
  })
}

type DragonBreathPlan = { kind: 'recharge'; sides: 4 | 6 } | { kind: 'prepare'; area: BreathArea }
  | { kind: 'release'; area: BreathArea; targets: number[] }

export function dragonBreathAction(board: GmEncounter, state: Opposition, enemy: GmEnemy, targets: Member[], motion?: CombatMovement, color: DragonColor = 'red'): DragonBreathPlan | undefined {
  if (enemy.profileId !== 'dragon-hatchling' || board.grid?.mode === 'hex') return
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  if (!token) return
  const charge = state.breaths?.find(item => item.enemy === enemy.id)
  if (charge?.cooldown) return charge.lastCheck !== board.time.round ? { kind: 'recharge', sides: charge.cooldown } : undefined
  const charged = charge?.aim && { origin: { x: token.x, y: token.y }, end: { x: token.x + charge.aim.x, y: token.y + charge.aim.y } }
  if (color === 'black' && charged) {
    const area = { ...charged, acid: true } as const
    return { kind: 'release', area, targets: targetsInBreath(area, targets) }
  }
  let aimed = aimBreath(token, targets, color)
  if (!aimed && !state.turn?.positioned?.includes(enemy.id)) {
    const cells = enemyActionCells(board, enemy, token, motion, targets)
    for (const cell of cells.sort((a, b) => a.steps - b.steps)) {
      if (!cell.steps) continue
      aimed = aimBreath({ ...token, x: cell.x, y: cell.y }, targets, color)
      if (aimed) break
    }
  }
  if (charged) return { kind: 'release', area: aimed?.area ?? charged, targets: aimed?.targets ?? [] }
  if (aimed) return { kind: 'prepare', area: aimed.area }
}

export const breathDamage = (attack: IncomingAttack) => attack.acid ?? attack.fire

function breathIncoming({ key, enemy, area, targets, dice }: BreathQueue): IncomingAttack {
  const hero = targets[0]!
  const action: Text = area.acid ? ['Sopro ácido', 'Acid breath'] : ['Sopro de fogo', 'Fire breath']
  return { id: key + '-' + hero, enemy, hero, ...(area.acid ? { acid: dice } : { fire: dice }), circumstances: 0,
    strike: { action, sides: 6, count: area.acid ? 1 : 2, ranged: true, adjustment: 0 } }
}

export function resolveDragonBreath(board: GmEncounter, state: Opposition, enemy: GmEnemy, plan: DragonBreathPlan, key: string) {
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
  const breath = { key, enemy: enemy.id, area: plan.area, targets: plan.targets, dice: die(6, plan.area.acid ? 1 : 2) }
  const damage = ' · ' + breath.dice.join(' + ')
  return { board: positioned, opposition: log({ ...state, breaths, turn: { ...turn, breath, incoming: breathIncoming(breath) } }, round,
    pt + damage, en + damage) }
}

function log(state: Opposition, round: number, pt: string, en: string): Opposition {
  const entry: CombatNote = { round, text: [pt, en] }
  return { ...state, log: [...state.log, entry] }
}

function readStrike(line: string): Strike | undefined {
  const match = /^(.+?) \[(Melee Attack|Ranged Attack)(?:, (Near|Far|\d+'))?\]: (\d+)(?: \((\d*)d(3|4|6|8|10|12)([+-]\d+)?\))?$/.exec(line)
  if (!match) return
  const [, name, type, distance, fixed, count, sides, bonus] = match
  const reach = distance === 'Near' ? rangeLimits.near / feetPerSquare
    : distance && distance !== 'Far' ? Math.ceil(parseInt(distance, 10) / feetPerSquare) : undefined
  return { action: attackLabels[name!] ?? [name!, name!], sides: sides ? Number(sides) as DamageDie : 1,
    count: sides ? Number(count || 1) : 1, fixedBonus: sides ? Number(bonus || 0) : Number(fixed) - 1,
    ranged: type === 'Ranged Attack' || distance === 'Far' ? true : undefined, reach, adjustment: 0 }
}

function simpleCombo(lines: string[]): Strike[] | undefined {
  const entry = lines.find(line => line.startsWith('Combo: '))
  const order = /^Combo: (\d+)×([\w ]+?) and (\d+)×([\w ]+?)\.?$/.exec(entry ?? '')
  if (!order) return
  const strikes: Strike[] = []
  for (const [amount, name] of [[order[1]!, order[2]!], [order[3]!, order[4]!]]) {
    const strike = lines.filter(line => line.startsWith(name + ' [')).map(readStrike).find(Boolean)
    const count = Number(amount)
    if (!strike || strike.ranged || (strike.reach ?? 1) !== 1 || count < 1 || count > 4) return
    strikes.push(...Array<Strike>(count).fill(strike))
  }
  return strikes
}

export function enemyStrike(enemy: GmEnemy): Strike | undefined {
  const profile = enemy.profileId && gmCreatureById.get(enemy.profileId)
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
  if (profile.id === 'goblin') return { action: attackLabels.Dagger!, sides: 4, count: 1, adjustment: 0 }
  if (profile.id === 'spider-giant') return { action: attackLabels.Bite!, sides: 8, count: 1, adjustment: 0, special: 'spider-bite' }
  if (!armedProfiles.has(profile.id)) {
    const line = gmReferenceProfileById.get(profile.id)?.actions.find(line => line !== 'ACTIONS')
    const strike = line && readStrike(line)
    if (!strike) return
    if (profile.id === 'frost-rat' || profile.id === 'frost-rat-matron') {
      return { ...strike, special: profile.id === 'frost-rat' ? 'frost-rat' : 'rat-matron' }
    }
    if (profile.id === 'bone-gnasher' || profile.id === 'bone-gnasher-leader') return { ...strike, special: 'bone-gnasher' }
    if (profile.id === 'frost-hound' || profile.id === 'frost-hound-leader') return { ...strike, special: profile.id }
    return strike
  }
  const [name, type, expression] = (profile.id === 'wight' ? profile.attacks.find(([, type]) => type === 'Melee Attack') : profile.attacks[0]) ?? []
  const match = /\((\d*)d(4|6|8|10|12)\)$/.exec(expression ?? '')
  if (!match || !name) return
  return { action: attackLabels[name] ?? [name, name], sides: Number(match[2]) as DamageDie,
    count: Number(match[1] || 1), ranged: type === 'Ranged Attack' ? true : undefined,
    reach: profile.id === 'cultist' ? 6 : undefined, adjustment: 0 }
}

function reachable(board: GmEncounter, token: GmToken, speed: number) {
  const cells = [{ x: token.x, y: token.y, steps: 0 }]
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
        cells.push({ x, y, steps: cell.steps + 1 })
      }
    }
  }
  return cells
}

const tokenDistance = (board: GmEncounter, a: GmToken, b: GmToken) => gmFootprintDistance(a, b, board.grid?.mode === 'hex')

type EnemyPlan = { kind: 'emerge'; to: GmPoint; targets: number[] } | { kind: 'manual' } | { kind: 'move' | 'rally'; to: GmPoint; steps: number }
  | { kind: 'strike'; target: Member; strike: Strike; to: GmPoint; steps: number; followups?: Strike[] }

function enemyActionCells(board: GmEncounter, enemy: GmEnemy, token: GmToken, motion: CombatMovement | undefined, targets: Member[]) {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const crawls = enemy.conditions.includes('prone')
  const speed = enemy.conditions.includes('dazed') || enemy.conditions.includes('restrained') ? 0
    : Number.parseInt(profile?.stats.Speed ?? '0', 10) || 0
  return board.grid?.mode !== 'hex'
    ? [{ x: token.x, y: token.y, steps: 0 }, ...enemyTerrainMoves(board, motion, token, speed, crawls, targets.filter(member => member.hero.small).map(member => member.id))
      .map(({ x, y, cost }) => ({ x, y, steps: cost / feetPerSquare }))]
    : reachable(board, token, Math.floor(speed / feetPerSquare / (crawls ? 2 : 1)))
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

function mawEmergence(board: GmEncounter, enemy: GmEnemy, token: GmToken, targets: Member[], motion?: CombatMovement): EnemyPlan | undefined {
  if (enemy.profileId !== 'ice-maw' && enemy.profileId !== 'ice-maw-ancient') return
  if (enemy.conditions.some(id => ['prone', 'dazed', 'restrained', 'charmed', 'blinded'].includes(id))) return
  if (targets.some(target => tokenDistance(board, token, target.token) === 1)) return
  const cells = unobstructedCombatLandings(board, motion, token).flatMap(to => {
    const adjacent = targets.filter(target => tokenDistance(board, { ...token, ...to }, target.token) === 1)
    if (!adjacent.length) return []
    return [{ to, targets: adjacent.map(target => target.id), distance: tokenDistance(board, token, { ...token, ...to }) }]
  })
  const best = cells.sort((a, b) => b.targets.length - a.targets.length || a.distance - b.distance || a.to.y - b.to.y || a.to.x - b.to.x)[0]
  if (best) return { kind: 'emerge', to: best.to, targets: best.targets }
}

export function planEnemy(board: GmEncounter, enemy: GmEnemy, targets: Member[], motion?: CombatMovement, dragon = false, alreadyMoved = false, state?: Opposition): EnemyPlan {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const firstAction = profile?.actions.find(action => action !== 'ACTIONS')
  const combo = profile && !enemy.weapon && (firstAction?.startsWith('Combo: ') || dragon && profile.id === 'dragon-hatchling')
    ? simpleCombo(profile.actions) : undefined
  const strike = combo?.[0] ?? enemyStrike(enemy)
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  if (!strike || !token || !targets.length) return { kind: 'manual' }
  const emergence = !alreadyMoved && mawEmergence(board, enemy, token, targets, motion)
  if (emergence) return emergence
  const cells = alreadyMoved ? [{ x: token.x, y: token.y, steps: 0 }] : enemyActionCells(board, enemy, token, motion, targets)
  const range = (cell: GmPoint, target: Member) => tokenDistance(board, { ...token, ...cell }, target.token)
  const sorted = targets.slice().sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity)
    || range(token, a) - range(token, b) || a.id - b.id)
  // Far reaches any visible target in the scene. The shared battlemap has no line-of-sight barriers.
  if (enemy.profileId === 'spider-giant' && !state?.webs?.some(web => web.enemy === enemy.id)
    && !enemy.conditions.includes('blinded') && !enemy.conditions.includes('charmed')) {
    const target = sorted.find(({ hero }) => !hero.conditionIds?.some(id => id === 'invisible' || id === 'restrained'))
    if (target) {
      const cell = cells.sort((a, b) => range(b, target) - range(a, target) || a.steps - b.steps)[0]!
      return { kind: 'strike', target, strike: { action: ['Disparo de teia', 'Web Shot'], sides: 1, count: 0,
        ranged: true, adjustment: 0, special: 'web' }, to: cell, steps: cell.steps }
    }
  }
  const reach = strike?.reach ?? (strike?.ranged ? Infinity : 1)
  for (const target of sorted) {
    if (target.hero.conditionIds?.includes('invisible') || enemy.conditions.includes('blinded') || enemy.conditions.includes('charmed')) continue
    const viable = cells.filter(cell => range(cell, target) <= reach)
    if (!viable.length) continue
    const backline = profile?.stats.Zone === 'Backline' || profile?.stats.Zone === 'Midline' && enemy.hp * 2 <= enemy.maxHp
      || enemy.weapon && strike.ranged
    const charging = enemy.profileId === 'rimehorn' && range(token, target) >= 3
      ? viable.find(cell => gmGridSteps(token, cell, board.grid?.mode === 'hex') >= 2)
      : undefined
    const cell = charging ?? (backline && strike.ranged
      ? viable.sort((a, b) => range(b, target) - range(a, target) || a.steps - b.steps)[0]! : viable[0]!)
    return { kind: 'strike', target, strike, to: cell, steps: cell.steps, followups: combo?.slice(1) }
  }
  const target = sorted[0]!
  const to = cells.sort((a, b) => range(a, target) - range(b, target) || a.steps - b.steps)[0]!
  if (isCommandingEnemy(enemy) && !enemy.conditions.includes('berserk') && board.enemies.some(other => other !== enemy
    && isCombatant(other) && activeEnemy(other))) return { kind: 'rally', to, steps: to.steps }
  return { kind: 'move', to, steps: to.steps }
}

export function actEnemy(board: GmEncounter, state: Opposition, enemy: GmEnemy, plan: EnemyPlan, id: string, motion?: CombatMovement, enemiesHindered = false) {
  const turn = state.turn!
  const rallies = (state.rallies ?? []).filter(rally => rally.enemy !== enemy.id && rally.round === turn.round)
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const moved = token && 'to' in plan ? moveGmToken(board, token.id, plan.to.x, plan.to.y) : board
  const round = turn.round
  if (plan.kind === 'emerge') {
    const [hero, ...remainingTargets] = plan.targets
    const incoming: IncomingAttack = { id, enemy: enemy.id, hero: hero!, remainingTargets, circumstances: 0,
      strike: { action: ['Emergência subterrânea', 'Burst from below'], sides: 1, count: 0, adjustment: 0, special: 'maw-emergence' } }
    return { board: moved, opposition: log({ ...state, turn: { ...turn, incoming, positioned: [...turn.positioned ?? [], enemy.id] } }, round,
      enemy.name + ' emergiu sob a companhia.', enemy.name + ' burst up beneath the company.') }
  }
  if (plan.kind === 'strike') {
    const target = plan.target
    const adjacent = moved.enemies.filter(ally => ally.id !== enemy.id && isCombatant(ally) && activeEnemy(ally)
      && moved.tokens.some(marker => marker.enemyId === ally.id && tokenDistance(board, marker, target.token) <= 1))
    const flanked = adjacent.length + Number(!!token && tokenDistance(board, { ...token, ...plan.to }, target.token) <= 1) >= 2
    const wolf = enemy.profileId === 'wolf' || enemy.profileId === 'wolf-dire'
    const pounce = wolf && token && gmGridSteps(token, plan.to, board.grid?.mode === 'hex') * feetPerSquare >= 20
    const glacialCharge = enemy.profileId === 'rimehorn' && token && gmGridSteps(token, plan.to, board.grid?.mode === 'hex') >= 2
    const ambush = enemy.profileId === 'bugbear' && round === 1 && !moved.acted?.heroIds.includes(target.id)
    const strike: Strike = { ...plan.strike, count: plan.strike.count + Number(ambush),
      ...(glacialCharge && { action: ['Investida glacial', 'Glacial charge'] as Text, fixedBonus: (plan.strike.fixedBonus ?? 0) + 2 }),
      special: pounce ? 'pounce' : plan.strike.special,
      adjustment: (flanked ? 2 : 0) - (enemy.conditions.includes('frightened') && enemy.profileId !== 'cultist' ? 2 : 0) * plan.strike.count,
      rally: plan.strike.count && rallies.some(rally => rally.allies.includes(enemy.id)) ? true : undefined }
    const penalized = flanked || (wolf || enemy.profileId === 'hobgoblin') && adjacent.length > 0
      || difficultFooting(motion, target.token) || !!target.hero.conditionIds?.some(condition => [...vulnerable, 'prone', 'confused'].includes(condition))
    const favored = difficultFooting(motion, token && { ...token, ...plan.to }) || enemy.conditions.some(condition => [...vulnerable, 'confused'].includes(condition))
      || !strike.ranged && enemy.conditions.includes('prone')
    const incoming: IncomingAttack = { id, enemy: enemy.id, hero: target.id, strike,
      circumstances: Math.sign(Number(favored) + Number(enemiesHindered) - Number(penalized)), followups: plan.followups?.map(followup => ({ ...followup,
        rally: strike.rally, adjustment: strike.adjustment })) }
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

export function defenseMode(automatic: number, circumstance: Mode, useLuck: boolean, ignoresHinder: boolean) {
  const net = automatic + Number(circumstance === 'favor') - Number(circumstance === 'hinder') + Number(useLuck)
  return net > 0 ? 'favor' : net < 0 && !ignoresHinder ? 'hinder' : 'normal'
}

export function guardChoices(hero: HeroLink): GuardChoice[] {
  if (!canFight(hero)) return []
  return (hero.weapons ?? []).filter(weapon => !weapon.alternate && !weapon.thrown).flatMap(weapon =>
    weapon.skills.filter(skill => skill.defense).map(skill => ({ weapon, skill })))
}

export const effectiveDefenseArmor = (attack: IncomingAttack, hero: HeroLink) =>
  Math.max(0, (hero.armor ?? 0) - Number(attack.strike.special === 'frost-rat' || attack.strike.special === 'rat-matron'))

export function rollDefense(attack: IncomingAttack, hero: HeroLink, mode: Mode, usedLuck: boolean, choice?: GuardChoice): DefenseRoll {
  const fortitude = attack.strike.special === 'venom'
  const breath = breathDamage(attack)
  if (breath || fortitude || attack.strike.special === 'web' || attack.strike.special === 'maw-emergence') choice = undefined
  const autoFail = !fortitude && !canFight(hero)
  if (autoFail) {
    return { d20: [], autoFail: true, difficulty: hero.saves?.reflex ?? 0, armor: effectiveDefenseArmor(attack, hero), hp: hero.hp!, maxHp: hero.maxHp!,
      luck: hero.luck ?? 0, harm: breath ?? die(attack.strike.sides, attack.strike.count),
      rally: attack.strike.rally ? die(4)[0] : undefined }
  }
  const d20 = die(20, !fortitude && !choice && hero.heroClass === 'dancer' ? 2 : 1)
  const bonus = mode === 'favor' ? die(6)[0] : undefined
  const penalty = mode === 'hinder' ? die(6)[0] : undefined
  const difficulty = choice?.skill.difficulty ?? hero.saves![fortitude ? 'fortitude' : 'reflex']!
  const armor = effectiveDefenseArmor(attack, hero)
  const passed = Math.max(...d20) >= (choice?.skill.crit ?? 20) || Math.max(...d20) + (bonus ?? 0) - (penalty ?? 0) >= difficulty
  const receivesDamage = !passed || !!choice || !!breath
  const weapons = [...new Set(guardChoices(hero).map(entry => entry.weapon))]
  const reductions = choice && passed ? weapons.map(weapon => {
    const { sides } = weapon.roll.die || weapon.roll.steps ? damageDie(weapon.roll) : { sides: 1 }
    return { name: weapon.name, dice: rollDamageDice(1, sides, weapon.roll.exploding ? weapon.explosionFrom ?? sides : undefined)[0]! }
  }) : []
  const guard = choice ? { skill: attackSkillName(choice.skill.id), crit: choice.skill.crit, attribute: choice.skill.attribute, reductions } : undefined
  return { d20, bonus, penalty, difficulty, armor, hp: hero.hp!, maxHp: hero.maxHp!, luck: hero.luck ?? 0, usedLuck: usedLuck ? true : undefined, guard,
    harm: breath ?? (receivesDamage ? die(attack.strike.sides, attack.strike.count) : []),
    rally: receivesDamage && attack.strike.rally ? die(4)[0] : undefined }
}

export function defenseResult(attack: IncomingAttack, addStat = false) {
  const roll = attack.roll!
  const total = roll.autoFail ? 0 : Math.max(...roll.d20) + (roll.bonus ?? 0) - (roll.penalty ?? 0)
  const critical = !roll.autoFail && Math.max(...roll.d20) >= (roll.guard?.crit ?? 20)
  const passed = !roll.autoFail && (critical || total >= roll.difficulty)
  const reduction = Math.max(0, ...(roll.guard?.reductions.map(entry => sum(entry.dice)) ?? []))
  const stat = roll.guard && critical && addStat ? roll.guard.attribute : 0
  const missBy = passed ? 0 : roll.difficulty - total
  const frostPoison = attack.strike.special === 'frost-rat' && missBy >= 4
    || attack.strike.special === 'rat-matron' && missBy >= 5
  const freezingBite = attack.strike.special === 'rat-matron' && frostPoison
  const frenziedBite = attack.strike.special === 'bone-gnasher' && missBy >= 5
  const bleeding = frenziedBite || attack.strike.special === 'frost-hound' && missBy >= 4
  const coordinatedBite = attack.strike.special === 'frost-hound-leader' && missBy >= 5
  const rolled = sum(roll.harm) + (roll.rally ?? 0) + attack.strike.adjustment + (attack.strike.fixedBonus ?? 0) + Number(freezingBite || frenziedBite)
  const damage = roll.harm.length ? Math.max(0, (breathDamage(attack) && passed ? Math.floor(rolled / 2) : rolled) - roll.armor - reduction - stat) : 0
  return { total, critical, passed, damage, reduction, frostPoison, freezingBite, frenziedBite, bleeding, coordinatedBite, droppedFocus: !passed && damage > 0 && (roll.autoFail || total <= roll.difficulty - 5) }
}

function coordinatedHound(board: GmEncounter, leader: GmEnemy, attack: IncomingAttack, targets: Member[]) {
  const marker = linkedToken(board, { type: 'creature', id: leader.id })
  if (!marker) return
  const hounds = board.enemies.filter(enemy => enemy.profileId === 'frost-hound' && activeEnemy(enemy))
  for (const hound of hounds.sort((a, b) => a.id - b.id)) {
    const token = linkedToken(board, { type: 'creature', id: hound.id })
    if (!token || tokenDistance(board, marker, token) !== 1) continue
    const target = targets.filter(member => member.hero.hp && !member.hero.conditionIds?.includes('invisible')
      && tokenDistance(board, token, member.token) === 1)
      .sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity) || a.id - b.id)[0]
    const strike = target && enemyStrike(hound)
    if (target && strike) {
      const circumstances = Number(hound.conditions.some(condition => vulnerable.some(id => id === condition) || condition === 'prone'))
        - Number(!!target.hero.conditionIds?.some(condition => [...vulnerable, 'prone', 'confused'].includes(condition)))
      return { id: 'h-' + attack.id.slice(0, 49) + '-' + hound.id, enemy: hound.id, hero: target.id, circumstances, strike, free: true } as const
    }
  }
}

export function finishDefense(board: GmEncounter, state: Opposition, hero: HeroLink, choice: DefenseChoice, targets: Member[] = []) {
  const turn = state.turn!
  const incoming = turn.incoming!
  const survive = choice === 'survive' || choice === 'guard-survive' || choice === 'luck-survive'
  const gainLuck = choice === 'luck' || choice === 'luck-survive'
  const addStat = choice === 'guard' || choice === 'guard-survive'
  const emergence = incoming.strike.special === 'maw-emergence'
  const { total, critical, passed, damage, reduction, droppedFocus, frostPoison, bleeding, coordinatedBite } = defenseResult(incoming, addStat)
  const enemy = board.enemies.find(item => item.id === incoming.enemy)!
  const before = incoming.roll!
  const luck = before.luck - Number(!!before.usedLuck) + Number(gainLuck) - Number(survive)
  const hp = survive ? Math.min(luck, before.maxHp ?? hero.maxHp ?? luck) : Math.max(0, before.hp - damage)
  const hit = !passed || !!before.guard && damage > 0
  const conditions: CombatEffect['conditions'] = []
  if (hp > 0 && hit) {
    if (incoming.strike.special === 'web') conditions.push({ id: 'restrained', note: 'Teia / Web · 4 PV / HP · Armadura / Armor 1' })
    if (incoming.strike.special === 'venom') conditions.push({ id: 'sickened', note: 'Cd8 · ' + enemy.name }, { id: 'paralyzed', note: 'Cd8 · ' + enemy.name })
    if (frostPoison) conditions.push({ id: 'sickened', note: 'Cd6 · ' + enemy.name })
    if (incoming.strike.special === 'pounce' || emergence) conditions.push({ id: 'prone', note: enemy.name })
  }
  const effect: CombatEffect = { key: incoming.id, hero: hero.id, hp: before.hp, luck: before.luck, nextHp: hp, nextLuck: luck,
    loseFocus: droppedFocus ? true : undefined, ...(hp > 0 && breathDamage(incoming) && !passed && { burning: enemy.name }),
    wound: hp > 0 && bleeding ? true : undefined, ...(conditions.length ? { conditions } : {}) }
  const damageDice = [...incoming.roll!.harm, ...(incoming.roll!.rally === undefined ? [] : [incoming.roll!.rally])]
  const { d20, bonus, penalty } = incoming.roll!
  const result = before.autoFail ? '' : ' · d20 ' + d20.join('/') + (bonus ? ' + ' + bonus : penalty ? ' − ' + penalty : '') + ' = ' + total
  const hpChange = ' · ' + before.hp + ' → ' + hp
  const dice = damageDice.length ? ' (' + damageDice.join(' + ') + ')' : ''
  const luckChange = luck === before.luck ? '' : ' · ' + before.luck + ' → ' + luck
  const blockedByGuard = reduction + (addStat ? before.guard?.attribute ?? 0 : 0)
  const pt = (emergence ? hit ? 'ficou Caído' : 'manteve-se de pé' : damageDice.length ? damage + ' de dano' + dice : hit ? 'foi atingido pela teia' : 'evitou o ataque') + hpChange + ' PV'
    + (luckChange ? luckChange + ' Sorte' : '') + (blockedByGuard ? ' · Defesa reduziu ' + blockedByGuard : '') + (survive ? ' · Armadura de Enredo' : '')
  const en = (emergence ? hit ? 'fell Prone' : 'stayed on their feet' : damageDice.length ? damage + ' damage' + dice : hit ? 'was hit by the web' : 'avoided the attack') + hpChange + ' HP'
    + (luckChange ? luckChange + ' Luck' : '') + (blockedByGuard ? ' · Defense reduced ' + blockedByGuard : '') + (survive ? ' · Plot Armor' : '')
  const woundPt = effect.wound ? ' · ferimento sangrando' : ''
  const woundEn = effect.wound ? ' · bleeding wound' : ''
  const left = turn.breath?.targets.slice(1)
  const breath = left?.length && turn.breath ? { ...turn.breath, targets: left } : undefined
  const venom: IncomingAttack | undefined = hp > 0 && hit && incoming.strike.special === 'spider-bite' && hero.saves?.fortitude != null ? {
    id: 'v-' + incoming.id.slice(0, 58), enemy: enemy.id, hero: incoming.hero, circumstances: Number(!!hero.poisonSaveFavor),
    strike: { action: ['Veneno da mordida', 'Bite venom'], sides: 8, count: 1, adjustment: 0, special: 'venom' },
  } : undefined
  const [nextStrike, ...followups] = incoming.followups ?? []
  const nextCombo: IncomingAttack | undefined = hp > 0 && nextStrike ? { id: 'c-' + incoming.id.slice(0, 58),
    enemy: incoming.enemy, hero: incoming.hero, circumstances: incoming.circumstances, strike: nextStrike,
    followups: followups.length ? followups : undefined } : undefined
  const [nextTarget, ...targetsAfter] = incoming.remainingTargets ?? []
  const followingEmergence: IncomingAttack | undefined = emergence && nextTarget
    ? { ...incoming, id: 'm-' + incoming.id.slice(0, 49) + '-' + nextTarget, hero: nextTarget, roll: undefined, remainingTargets: targetsAfter } : undefined
  const marker = enemy.profileId === 'rimehorn' && hp === 0 ? linkedToken(board, { type: 'creature', id: enemy.id }) : undefined
  const nextVictim = marker && !enemy.conditions.includes('blinded') && !enemy.conditions.includes('charmed')
    ? targets.filter(target => target.id !== incoming.hero && target.hero.hp && !target.hero.conditionIds?.includes('invisible')
      && tokenDistance(board, marker, target.token) === 1)
      .sort((a, b) => (a.hero.luck ?? Infinity) - (b.hero.luck ?? Infinity) || a.id - b.id)[0] : undefined
  const gore = nextVictim && enemyStrike(enemy)
  const sweep: IncomingAttack | undefined = gore && nextVictim ? {
    id: 'g-' + incoming.id.slice(0, 49) + '-' + nextVictim.id, enemy: enemy.id, hero: nextVictim.id, circumstances: 0,
    strike: { ...gore, action: ['Chifrada ampla', 'Sweeping gore'] },
  } : undefined
  const coordination = coordinatedBite && coordinatedHound(board, enemy, incoming, hp > 0 ? targets : targets.filter(target => target.id !== incoming.hero))
  const following = breath ? breathIncoming(breath) : venom ?? nextCombo ?? followingEmergence ?? sweep ?? (coordination || undefined)
  const markActed = (!following || coordination) && !emergence && !incoming.free && !board.acted?.enemyIds.includes(incoming.enemy)
  return { board: markActed ? toggleGmActed(board, 'enemyIds', incoming.enemy) : board,
    opposition: log({ ...state, turn: { ...turn, breath, incoming: following, reaction: choice === 'action' && critical ? incoming.hero : undefined, damage: turn.damage + damage } }, turn.round,
      enemy.name + ' → ' + hero.name + (before.autoFail ? ' · Falha automática em Reflexos' : before.guard ? ' · Defesa' : '') + result + ' · ' + pt + woundPt + (choice === 'action' && critical ? ' · ação de crítico' : ''),
      enemy.name + ' → ' + hero.name + (before.autoFail ? ' · Automatic Reflex failure' : before.guard ? ' · Defense' : '') + result + ' · ' + en + woundEn + (choice === 'action' && critical ? ' · critical action' : '')),
    effect }
}

export const swiftEnemy = (enemy: GmEnemy) => enemy.profileId === 'frost-hound' || enemy.profileId === 'frost-hound-leader'
export const swiftTurnDue = (board: GmEncounter, opposition?: Opposition) => !opposition?.turn && !opposition?.routed
  && opposition?.swiftRound !== board.time.round
  && board.enemies.some(enemy => swiftEnemy(enemy) && isCombatant(enemy) && activeEnemy(enemy) && !board.acted?.enemyIds.includes(enemy.id))
const cowardlyBeast = (enemy: GmEnemy) => enemy.profileId === 'bone-gnasher' || enemy.profileId === 'bone-gnasher-leader'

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
function isStrike(value: unknown) {
  if (!object(value)) return false
  const strike = value
  return text(strike.action) && damageSides.some(side => side === strike.sides)
    && number(strike.count, strike.special === 'web' || strike.special === 'maw-emergence' ? 0 : 1, 20)
    && (strike.fixedBonus === undefined || number(strike.fixedBonus, -20, 200))
    && (strike.special === undefined || ['web', 'spider-bite', 'venom', 'pounce', 'maw-emergence', 'frost-rat', 'rat-matron', 'bone-gnasher', 'frost-hound', 'frost-hound-leader'].some(kind => kind === strike.special))
    && (strike.special !== 'web' && strike.special !== 'maw-emergence' || strike.count === 0 && strike.sides === 1)
    && (strike.ranged === undefined || strike.ranged === true) && (strike.rally === undefined || strike.rally === true)
    && (strike.reach === undefined || number(strike.reach, 1, gmLimits.maxGrid)) && number(strike.adjustment, -40, 2)
}

function isIncoming(value: unknown, board: GmEncounter) {
  if (!object(value) || !effectKey(value.id)
    || !board.enemies.some(enemy => enemy.id === value.enemy) || !board.heroIds.some(hero => hero === value.hero)
    || !object(value.strike)) return false
  const strike = value.strike
  if (!isStrike(strike) || !number(value.circumstances, -1, 1)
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
  const roll = value.roll
  if (value.fire !== undefined && value.acid !== undefined) return false
  const breath = value.acid ?? value.fire
  const count = value.acid === undefined ? 2 : 1
  if (breath !== undefined && (!breathDice(breath, count) || strike.sides !== 6 || strike.count !== count
    || object(roll) && (roll.guard !== undefined || !breathDice(roll.harm, count) || roll.harm.some((face, index) => face !== breath[index])))) return false
  return roll === undefined || object(roll) && isGuardRoll(roll.guard) && Array.isArray(roll.d20)
    && (roll.autoFail === true ? !roll.d20.length && roll.guard === undefined && roll.usedLuck === undefined && roll.bonus === undefined && roll.penalty === undefined
      : roll.autoFail === undefined && number(roll.d20.length, 1, 2))
    && roll.d20.every(face => number(face, 1, 20)) && number(roll.difficulty, -gmLimits.number, gmLimits.number)
    && number(roll.armor, 0, gmLimits.number) && number(roll.hp, 1, gmLimits.number) && (roll.maxHp === undefined || number(roll.maxHp, roll.hp, gmLimits.number))
    && number(roll.luck, 0, gmLimits.number)
    && (roll.bonus === undefined || roll.penalty === undefined) && (roll.bonus === undefined || number(roll.bonus, 1, 6))
    && (roll.penalty === undefined || number(roll.penalty, 1, 6)) && (roll.usedLuck === undefined || roll.usedLuck === true)
    && Array.isArray(roll.harm) && (roll.harm.length === 0 || roll.harm.length === strike.count)
    && roll.harm.every(face => number(face, 1, strike.sides as number)) && (roll.rally === undefined || number(roll.rally, 1, 4))
}

function isGuardRoll(value: unknown) {
  return value === undefined || object(value) && text(value.skill) && number(value.attribute, 0, 100)
    && number(value.crit, 1, 20) && Array.isArray(value.reductions) && value.reductions.length <= 3
    && value.reductions.every(entry => object(entry) && text(entry.name) && Array.isArray(entry.dice)
      && number(entry.dice.length, 1, 21) && entry.dice.every(face => number(face, 1, 12)))
}

export function isOpposition(value: unknown, board: GmEncounter): value is Opposition {
  if (!object(value) || !number(value.passes, 0, 3) || value.routed !== undefined && value.routed !== true
    || value.swiftRound !== undefined && !number(value.swiftRound, 1, board.time.round)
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
  const turn = value.turn
  if (object(turn) && turn.breath !== undefined) {
    const breath = turn.breath
    if (!object(breath) || !object(breath.area)) return false
    const acid = breath.area.acid
    const count = acid ? 1 : 2
    if (acid !== undefined && acid !== true || !effectKey(breath.key) || !id(breath.enemy) || !area(breath.area) || !breathDice(breath.dice, count)
      || !Array.isArray(breath.targets) || !breath.targets.length || breath.targets.length > board.heroIds.length
      || new Set(breath.targets).size !== breath.targets.length || !breath.targets.every(hero => board.heroIds.includes(hero))
      || !object(turn.incoming) || turn.incoming.enemy !== breath.enemy || turn.incoming.hero !== breath.targets[0]
      || (acid ? turn.incoming.fire !== undefined : turn.incoming.acid !== undefined)) return false
    const rolled = acid ? turn.incoming.acid : turn.incoming.fire
    const dice = breath.dice
    if (!breathDice(rolled, count) || rolled.some((die, index) => die !== dice[index])) return false
  } else if (object(turn) && object(turn.incoming) && (turn.incoming.fire !== undefined || turn.incoming.acid !== undefined)) return false
  return turn === undefined || object(turn) && turn.round === board.time.round && number(turn.damage, 0, gmLimits.number * 20)
    && (turn.manual === undefined || turn.manual === true) && (turn.swift === undefined || turn.swift === true && value.swiftRound === turn.round)
    && (turn.reaction === undefined || board.heroIds.some(hero => hero === turn.reaction))
    && (turn.positioned === undefined || Array.isArray(turn.positioned) && turn.positioned.length <= gmLimits.enemies
      && turn.positioned.every(id) && new Set(turn.positioned).size === turn.positioned.length)
    && (turn.incoming === undefined || isIncoming(turn.incoming, board))
}
