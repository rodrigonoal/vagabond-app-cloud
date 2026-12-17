import type { HeroClass } from '@vagabond/rulebook/people'
import { sessionCriteria, type SessionCriterion } from '@vagabond/rulebook/session-xp'
import { coin, skillIds, statIds } from './choices'
import type { PerkDecision, Skill, Stat } from './choices'
import { isFeatureRevision } from './feature-revision'
import type { FeatureRevision } from './feature-revision'

const xpPaces = ['quick', 'normal', 'epic', 'saga'] as const
type XpPace = typeof xpPaces[number]
type LevelingMethod = XpPace | 'custom' | 'destiny'

const destinyMilestones = 9
export const supportedLevel = 10
export const jesterPaths = ['virtuoso', 'sneak-attack'] as const
export type JesterPath = typeof jesterPaths[number]
export const jesterFinales = ['climax', 'lethal-weapon'] as const
type JesterFinale = typeof jesterFinales[number]

export type LevelChoices = {
  stat?: Stat
  training?: Skill
  perk?: PerkDecision
  fightingStyle?: PerkDecision
  spell?: string
  formula?: string
  jesterFinale?: JesterFinale
}

export type RecordedAdvance = { method: LevelingMethod | 'manual'; choices: LevelChoices; xpCost?: number }
// Keep currency in copper. The last answer is derived so it can't get
// out of sync when an inventory receipt crosses the threshold.
export type SessionProgress = {
  answers: Exclude<SessionCriterion, 'treasure'>[]
  treasure: number
}
export const treasureGoal = 50 * coin.gold
export const sessionXp = ({ answers, treasure }: SessionProgress) => answers.length + Number(treasure >= treasureGoal)

export type ProgressState = {
  session?: SessionProgress
  method?: LevelingMethod; xp: number; milestones: number; targetXp?: number
  advances?: RecordedAdvance[]; revisions?: FeatureRevision[]
}
export const initialProgress: ProgressState = { xp: 0, milestones: 0 }

export function resizeCreationProgress(progress: ProgressState, level: number): ProgressState {
  const advances = progress.advances ?? []
  if (!Number.isInteger(level) || level < 1 || level > supportedLevel || level === advances.length + 1) return progress
  const target = level - 1
  const revisions = progress.revisions?.filter((entry) => entry.level <= level)
  return {
    ...progress,
    advances: Array.from({ length: target }, (_, index) => advances[index] ?? { method: 'manual', choices: {} }),
    ...(progress.revisions && { revisions }),
  }
}

type ProgressAction = { type: 'method'; method?: LevelingMethod }
  | { type: 'xp'; total: number; session?: SessionProgress; apply?: boolean }
  | { type: 'target'; total?: number }
  | { type: 'milestones'; total: number }

const hasMethod = (value: unknown): value is LevelingMethod => value === 'destiny' || value === 'custom' || xpPaces.includes(value as XpPace)
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const positive = (value: unknown): value is number => natural(value) && value > 0
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown) => typeof value === 'string'
const isPerk = (value: unknown) => record(value) && text(value.id) && (value.variant === undefined || text(value.variant))

export function isLevelChoices(value: unknown): value is LevelChoices {
  if (!record(value)) return false
  const { stat, training, perk, fightingStyle, spell, formula, jesterFinale } = value
  return (stat === undefined || statIds.includes(stat as Stat)) && (training === undefined || skillIds.includes(training as Skill))
    && (perk === undefined || isPerk(perk)) && (fightingStyle === undefined || isPerk(fightingStyle))
    && (spell === undefined || text(spell)) && (formula === undefined || text(formula))
    && (jesterFinale === undefined || jesterFinales.some((choice) => choice === jesterFinale))
}

function validSession(value: unknown): value is SessionProgress {
  return record(value) && natural(value.treasure) && Array.isArray(value.answers)
    && value.answers.length < sessionCriteria.length && new Set(value.answers).size === value.answers.length
    && value.answers.every(answer => answer !== 'treasure' && sessionCriteria.includes(answer))
}

export function isProgressState(value: unknown): value is ProgressState {
  if (!record(value)) return false
  const { method, xp, milestones, targetXp, advances, revisions } = value
  return (method === undefined || hasMethod(method)) && natural(xp) && natural(milestones) && milestones <= destinyMilestones
    && (value.session === undefined || validSession(value.session))
    && (targetXp === undefined || positive(targetXp))
    && (advances === undefined || Array.isArray(advances)
      && advances.every((advance) => record(advance) && (hasMethod(advance.method) || advance.method === 'manual') && isLevelChoices(advance.choices)
        && (advance.method === 'custom' ? positive(advance.xpCost) : advance.xpCost === undefined))
      && advances.filter(({ method }) => method === 'destiny').length <= milestones)
    && (revisions === undefined || Array.isArray(revisions) && revisions.every((item) => isFeatureRevision(item)
      && item.level <= (Array.isArray(advances) ? advances.length + 1 : 1)))
}

export function xpToAdvance(pace: XpPace, nextLevel: number): number | null {
  if (!natural(nextLevel) || nextLevel < 2) return null
  const cost = { quick: 5, normal: 5 * nextLevel, epic: 7 * nextLevel, saga: 10 * nextLevel }[pace]
  return natural(cost) ? cost : null
}

export function advanceCost(state: ProgressState, nextLevel: number) {
  if (!natural(nextLevel) || nextLevel < 2 || nextLevel > supportedLevel) return null
  if (state.method === 'destiny') return state.milestones > spentMilestones(state) ? 0 : null
  if (!state.method) return null
  const cost = state.method === 'custom' ? state.targetXp : xpToAdvance(state.method, nextLevel)
  return positive(cost) && state.xp >= cost ? cost : null
}

function spentMilestones(state: ProgressState) {
  return (state.advances ?? []).filter(({ method }) => method === 'destiny').length
}

const threeLevelCasters = new Set(['druid', 'magus', 'revelator'])

export function classGrowth(entry: HeroClass, level: number) {
  const slowCasting = threeLevelCasters.has(entry.id)
  const casting = entry.casting && {
    ...entry.casting,
    spells: entry.casting.spells + Math.floor((level - 1) / (slowCasting ? 3 : 2)),
    mana: entry.casting.mana * level,
    castMax: slowCasting ? 1 + Math.ceil(level / 2) : 2 + level,
  }
  const formulae = entry.formulae && {
    count: entry.formulae.count + Math.floor((level - 1) / 3),
    maxSilver: entry.formulae.maxSilver * level,
  }
  return { casting, formulae, sneakAttackDice: entry.id === 'rogue' ? Math.ceil(level / 3) : undefined }
}

export function maxHpForLevel(might: number | undefined, level: number, tough: number) {
  return might === undefined ? null : (might + tough) * level
}

export function recordProgress(state: ProgressState, action: ProgressAction): ProgressState {
  if (action.type === 'method') return (action.method === undefined || hasMethod(action.method)) && state.method !== action.method
    ? { ...state, method: action.method } : state
  if (action.type === 'target') return state.method === 'custom' && state.targetXp !== action.total
    && (action.total === undefined || positive(action.total)) ? { ...state, targetXp: action.total } : state
  if (!natural(action.total)) return state
  if (action.type === 'xp') {
    if (!action.session) return action.total === state.xp ? state : { ...state, xp: action.total }
    if (!validSession(action.session)) return state
    const xp = action.total + (action.apply ? sessionXp(action.session) : 0)
    if (!natural(xp)) return state
    const next = { ...state, xp }
    if (action.apply || (!action.session.answers.length && !action.session.treasure)) delete next.session
    else next.session = action.session
    return next
  }
  return state.method === 'destiny' && action.total >= spentMilestones(state) && action.total <= destinyMilestones && action.total !== state.milestones
    ? { ...state, milestones: action.total } : state
}
