import { damageDie } from '@vagabond/domain/attack-dice'
import { gmLimits, gmSizes, isGmHeroGrip, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmHeroGrip, GmSize, GmToken } from '@vagabond/domain/gm-table'
import { heroGripInReach } from './combat-contact'
import type { CombatMovement } from './combat-movement'
import { applyShove, isShoveChoice, sameShoveChoice, shoveChoices } from './combat-shove'
import type { ShoveChoice } from './combat-shove'
import type { AttackCheck, AttackLog, CriticalBenefit } from './hero-attack'

export type FisticuffsPlan = { size: GmSize; steps: number; grip?: GmHeroGrip; opening?: true }
export type FisticuffsChoice = { kind: 'grow' | 'grapple' } | ShoveChoice
export type FisticuffsDie = { faces: number[]; choice?: FisticuffsChoice }
export type FisticuffsRoll = { benefit?: CriticalBenefit; dice: FisticuffsDie[] }

export function isFisticuffsPlan(value: unknown): value is FisticuffsPlan {
  if (!value || typeof value !== 'object') return false
  const plan = value as FisticuffsPlan
  return gmSizes.includes(plan.size) && Number.isInteger(plan.steps) && plan.steps >= 0 && plan.steps <= gmLimits.number
    && (plan.grip === undefined || isGmHeroGrip(plan.grip) && plan.grip.size === plan.size)
    && (plan.opening === undefined || plan.opening === true)
}

export function isFisticuffsChoice(value: unknown): value is FisticuffsChoice {
  if (!value || typeof value !== 'object') return false
  const choice = value as FisticuffsChoice
  return choice.kind === 'grow' || choice.kind === 'grapple' || isShoveChoice(choice)
}

export function fisticuffsSteps(history: readonly AttackLog[], actor: number, round: number, opening = false) {
  return history.reduce((steps, entry) => {
    const boost = entry.fisticuffs
    return boost && boost.actor === actor && entry.round === round && (!boost.opening || opening) ? steps + boost.steps : steps
  }, 0)
}

export function fisticuffsDie(attack: AttackCheck, index = attack.fists?.dice.length ?? 0) {
  const { sides: base, explosionFrom } = attack.plan
  const previous = attack.fists?.dice.slice(0, index).filter(die => die.choice?.kind === 'grow').length ?? 0
  const { sides, overflow } = damageDie({ base, steps: (attack.plan.fisticuffs?.steps ?? 0) + previous })
  return { sides, overflow, explosionFrom: explosionFrom === undefined ? undefined : sides - (base - explosionFrom) }
}

function gripTarget(board: GmEncounter, source: GmToken, target: GmToken, grip: GmHeroGrip): GmEncounter {
  return { ...board, tokens: board.tokens.map(token => token === source ? { ...token, grip: { ...grip, target: target.id } } : token) }
}

function choicesAt(board: GmEncounter, attack: AttackCheck, movement?: CombatMovement): FisticuffsChoice[] {
  const choices: FisticuffsChoice[] = [{ kind: 'grow' }]
  const plan = attack.plan.fisticuffs
  const source = linkedToken(board, { id: attack.plan.actor, type: 'hero' })
  const marker = linkedToken(board, { id: attack.plan.target, type: 'creature' })
  const target = board.enemies.find(enemy => enemy.id === attack.plan.target)
  if (!plan || !source || !marker || !target?.hp) return choices
  if (plan.grip && source.grip?.target !== marker.id && heroGripInReach(board, source, marker, plan.grip, movement)) choices.push({ kind: 'grapple' })
  return [...choices, ...shoveChoices(board, source, marker, target, plan.size, movement)]
}

export function sameFisticuffsChoice(a: FisticuffsChoice, b: FisticuffsChoice) {
  return a.kind === 'push' || a.kind === 'prone' ? isShoveChoice(b) && sameShoveChoice(a, b) : a.kind === b.kind
}

export function applyFisticuffs(board: GmEncounter, attack: AttackCheck, movement?: CombatMovement) {
  let next = board
  for (const { choice } of attack.fists?.dice ?? []) {
    if (!choice || choice.kind === 'grow' || !choicesAt(next, attack, movement).some(option => sameFisticuffsChoice(option, choice))) continue
    const source = linkedToken(next, { id: attack.plan.actor, type: 'hero' })!
    const target = linkedToken(next, { id: attack.plan.target, type: 'creature' })!
    if (choice.kind === 'grapple' && attack.plan.fisticuffs?.grip) next = gripTarget(next, source, target, attack.plan.fisticuffs.grip)
    if (choice.kind === 'prone' || choice.kind === 'push') next = applyShove(next, target, attack.plan.target, choice)
  }
  return next
}

export function fisticuffsChoices(board: GmEncounter, attack: AttackCheck, movement?: CombatMovement) {
  return choicesAt(applyFisticuffs(board, attack, movement), attack, movement)
}
