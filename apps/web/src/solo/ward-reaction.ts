import { spellCheckHinder } from './spell-effects'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmLimits } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { Skill } from '@vagabond/rulebook/character-rules'
import { isCircumstance, isSkill } from './hero-attack'
import type { AttackCircumstance } from './hero-attack'
import type { HeroLink } from './PlayArea'
import type { BeastAreaCritical } from './beast-area'
import { castSkills } from './spell-cast'
import { focusBlocked, focusMatches } from './spell-focus'
import type { wardSources } from './spell-focus'

export type WardReaction = {
  actor: number; source: string; skill: Skill; amount: number; mana: number; difficulty: number
  face: number; modifier: -1 | 0 | 1; circumstanceDie?: number; dice: number[]
}
export type WardHit = { key: string; target: number } & (
  { type: 'cast' } | { type: 'attack'; sunlight?: true } | { type: 'beast'; critical?: BeastAreaCritical })
export type WardReactionCommand = {
  type: 'wardReact'; source: string; skill: Skill; amount: number; circumstance: AttackCircumstance; reaction?: WardReaction; hit?: WardHit
}

export const isWardSource = (value: unknown): value is string => typeof value === 'string' && /^(cast|attack)-[a-z0-9-]{1,55}$/i.test(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export function wardCheckTotal(reaction: WardReaction) {
  return reaction.face + reaction.modifier * (reaction.circumstanceDie ?? 0)
}

export const wardCheckPassed = (reaction: WardReaction) => reaction.face === 20 || wardCheckTotal(reaction) >= reaction.difficulty
export const wardReduction = (reaction?: WardReaction) =>
  reaction && wardCheckPassed(reaction) ? reaction.dice.reduce((total, die) => total + die, 0) : 0

export function isWardReaction(value: unknown): value is WardReaction {
  if (!value || typeof value !== 'object') return false
  const roll = value as Partial<WardReaction>
  if (!integer(roll.actor, 1, gmLimits.heroes) || !isWardSource(roll.source) || !isSkill(roll.skill)
    || !integer(roll.mana, 1, gmLimits.number) || !integer(roll.amount, 1, roll.mana)
    || !integer(roll.difficulty, -gmLimits.number, gmLimits.number) || !integer(roll.face, 1, 20)
    || !integer(roll.modifier, -1, 1) || (roll.modifier ? !integer(roll.circumstanceDie, 1, 6) : roll.circumstanceDie !== undefined)
    || !Array.isArray(roll.dice) || !roll.dice.every(die => integer(die, 1, 6))) return false
  return roll.dice.length === (wardCheckPassed(roll as WardReaction) ? roll.amount : 0)
}

export function wardReactionChoices(sources: ReturnType<typeof wardSources>, heroes: readonly (HeroLink | undefined)[], reserved?: ReadonlyMap<number, number>) {
  const seen = new Set<number>()
  return sources.flatMap(source => {
    const hero = heroes[source.actor - 1]
    const casting = hero?.casting
    const mana = hero?.mana ?? 0
    const available = mana - (reserved?.get(source.actor) ?? 0)
    if (seen.has(source.actor) || !hero || !casting || available <= 0 || (hero.hp ?? 0) <= 0 || focusBlocked(hero.conditionIds)
      || source.focus && !focusMatches(source.focus, casting.focus, casting.focusKey)) return []
    const skills = castSkills(casting.sheet, 'ward')
    if (!skills.length) return []
    seen.add(source.actor)
    return [{ source: source.key, actor: source.actor, name: hero.name, mana, available, skills }]
  })
}

export function rollWardReaction(command: WardReactionCommand, choices: ReturnType<typeof wardReactionChoices>,
  heroes: readonly (HeroLink | undefined)[], mist = false): WardReaction | undefined {
  const source = choices.find(option => option.source === command.source)
  const skill = source?.skills.find(option => option.id === command.skill)
  if (!source || !skill || !integer(command.amount, 1, source.available) || !isCircumstance(command.circumstance)) return
  const hero = heroes[source.actor - 1]
  const modifier = Math.sign(Number(command.circumstance === 'favor') - Number(command.circumstance === 'hinder')
    - spellCheckHinder(hero?.conditionIds) - Number(mist)) as WardReaction['modifier']
  const face = rollQuickDice([{ sides: 20, count: 1 }]).groups[0]!.dice[0]![0]!
  const circumstanceDie = modifier ? rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0] : undefined
  const reaction: WardReaction = { actor: source.actor, source: source.source, skill: skill.id, amount: command.amount,
    mana: source.mana, difficulty: skill.difficulty, face, modifier, circumstanceDie, dice: [] }
  if (wardCheckPassed(reaction)) reaction.dice = rollQuickDice([{ sides: 6, count: command.amount }]).groups[0]!.dice.map(chain => chain[0]!)
  return reaction
}

export function payWardReaction(choices: Decisions, reaction: WardReaction, attack: string) {
  return payWardReactions(choices, [reaction], attack)
}

export function payWardReactions(choices: Decisions, reactions: readonly WardReaction[], hit: string, alreadySpent = 0) {
  if (!reactions.length) return choices
  const tracking = choices.tracking
  const key = 'ward-' + hit.slice(0, 55)
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const { mana } = currentResources(deriveCharacter(choices), tracking)
  const amount = reactions.reduce((total, reaction) => total + reaction.amount, 0)
  if (mana === null || reactions.some(reaction => mana + alreadySpent !== reaction.mana) || mana < amount) return
  return { ...choices, tracking: { ...tracking, mana: mana - amount,
    soloCombatReceipts: [...tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
}
