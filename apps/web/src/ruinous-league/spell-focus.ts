import { focusCost, paragonDiscount } from '@vagabond/domain/spell-calculator'
import { deriveCharacter } from '@vagabond/domain/character'
import { planConcentration } from '@vagabond/domain/concentration'
import type { GmResolutionReceipt } from '@vagabond/domain/gm-resolution'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'
import { leagueRestoration } from './spell-restoration'
import { resolveLeagueLife } from './revival'
import type { Revival } from './revival'
import type { LeagueWard } from './spell-ward'
import type { LeagueBattle } from './combat-round'
import type { GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordLeagueFreeze, recordLeagueRoundCondition } from './combat-conditions'

type ProtectionFocus = { spell: 'cure' | 'hymn' | 'fade'; targets: number[]; paidThrough?: number; aura?: boolean }
export type LifeFocus = { spell: 'life'; targets: number[]; healing?: QuickDiceResult }
export type WardFocus = { spell: 'ward'; aura?: boolean; source: number; targets: number[]; paidThrough: number }
export type FreezeFocus = { spell: 'freeze'; source: number; targets: number[]; enemies: number[]; ice: number[]; paidThrough: number; damage?: true }
type EnemyFocus = { spell: 'guide' | 'hold'; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: never }
type BlinkFocus = { spell: 'blink'; targets: number[] }
type ActiveFocus = BlinkFocus | ProtectionFocus | LifeFocus | WardFocus | FreezeFocus | EnemyFocus

export const supportsLeagueFocus = (spell: string): spell is ActiveFocus['spell'] =>
  spell === 'blink' || spell === 'fade' || spell === 'cure' || spell === 'hymn' || spell === 'life' || spell === 'ward' || spell === 'freeze' || spell === 'guide' || spell === 'hold'
export type LeagueFocus = Record<number, ActiveFocus[]>

export function startLeagueFocus(focus: LeagueFocus | undefined, hero: PartyHero, effect: ActiveFocus) {
  const plan = planLeagueFocus(focus, hero, effect.spell)
  if (!plan?.next) return focus
  const prior = focus?.[hero.id]?.filter(({ spell }) => spell !== effect.spell && plan.next?.includes(spell)) ?? []
  return { ...focus, [hero.id]: [...prior, effect] }
}

export function updateLeaguePaidFocus(focus: LeagueFocus, caster: number, spell: Exclude<ActiveFocus['spell'], 'life'>, paidThrough?: number): LeagueFocus | undefined {
  const updated = { ...focus }
  const effects = updated[caster].flatMap<ActiveFocus>((effect) => effect.spell !== spell ? [effect]
    : paidThrough !== undefined ? [{ ...effect, paidThrough }] : [])
  if (effects.length) updated[caster] = effects
  else delete updated[caster]
  return Object.keys(updated).length ? updated : undefined
}

function leagueWardFocuses(focus: LeagueFocus | undefined) {
  return Object.entries(focus ?? {}).flatMap(([id, spells]) => spells.flatMap((effect) =>
    effect.spell === 'ward' ? [{ ...effect, caster: Number(id) }] : []))
}

export function protectionUpkeepCost(effect: ProtectionFocus | WardFocus, caster: PartyHero) {
  const sheet = deriveCharacter(caster.choices)
  return focusCost(effect.spell, effect.targets.length, false,
    effect.aura ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0)
}

export function leagueWardUpkeep(focus: LeagueFocus | undefined, round: number) {
  // Keep the existing upkeep prompt and save format for all per-target effects.
  for (const [caster, entries] of Object.entries(focus ?? {})) {
    for (const effect of entries) {
      if ('enemies' in effect || effect.spell === 'life' || effect.spell === 'blink') continue
      if ((effect.spell === 'ward' || effect.targets.length > 1) && (effect.paidThrough ?? 0) < round) return { ...effect, caster: Number(caster) }
    }
  }
}

function leagueFreezeFocuses(focus: LeagueFocus | undefined) {
  return Object.entries(focus ?? {}).flatMap(([id, spells]) => spells.flatMap((effect) =>
    effect.spell === 'freeze' ? [{ ...effect, caster: Number(id) }] : []))
}

// Preserve the saved freeze-focus decision and its ordering when more than one spell needs a Check.
export function hostileUpkeep(focus: LeagueFocus | undefined, round: number) {
  for (const [caster, entries] of Object.entries(focus ?? {})) {
    for (const effect of entries) {
      if ('enemies' in effect && effect.paidThrough < round) return { ...effect, caster: Number(caster) }
    }
  }
}

export function syncHostileFocus(state: LeagueBattle): LeagueBattle {
  const { encounter, heroes } = state
  const { round } = encounter.time
  const focused = leagueFreezeFocuses(state.focus)
  if (!focused.length && !Object.values(state.focus ?? {}).some(entries => entries.some(effect => effect.spell === 'guide' || effect.spell === 'hold'))
    && !encounter.tokens.some(({ spellIce }) => spellIce?.concentrated)
    && !encounter.enemies.some(({ effects }) => effects?.some(({ name }) => name === 'freeze-focus' || name === 'hold-focus'))
    && !Object.values(state.effects).some((effects) => effects.some(({ name }) => name === 'freeze-focus'))) return state
  const iceIds = new Set(encounter.tokens.filter(({ spellIce }) => spellIce).map(({ id }) => id))
  const liveHeroes = new Set(heroes.filter(({ fallen }) => !fallen).map(({ id }) => id))
  const liveEnemies = new Set(encounter.enemies.filter(({ hp }) => hp > 0).map(({ id }) => id))
  const ice = new Set<number>()
  const heldEnemies = new Set<number>()
  const slowedHeroes = new Set<number>()
  const slowedEnemies = new Set<number>()
  const focus: LeagueFocus = {}
  for (const [id, entries] of Object.entries(state.focus ?? {})) {
    const caster = Number(id)
    const spells = entries.flatMap<ActiveFocus>((effect) => {
      if (effect.spell === 'guide' || effect.spell === 'hold') {
        const enemies = effect.enemies.filter(id => liveEnemies.has(id))
        if (effect.spell === 'hold' && effect.paidThrough === round) enemies.forEach(id => heldEnemies.add(id))
        return enemies.length ? [{ ...effect, enemies }] : []
      }
      if (effect.spell !== 'freeze') return [effect]
      const targets = effect.targets.filter((target) => liveHeroes.has(target))
      const enemies = effect.enemies.filter((target) => liveEnemies.has(target))
      const cells = effect.ice.filter((target) => iceIds.has(target))
      if (!targets.length && !enemies.length && !cells.length) return []
      const paidThrough = enemies.length || targets.some((target) => target !== caster) ? effect.paidThrough : round
      cells.forEach((cell) => ice.add(cell))
      if (paidThrough === round) {
        targets.forEach((target) => slowedHeroes.add(target))
        enemies.forEach((target) => slowedEnemies.add(target))
      }
      return [{ ...effect, targets, enemies, ice: cells, paidThrough }]
    })
    if (spells.length) focus[caster] = spells
  }
  const effectsFor = (prior: GmTimedEffect[] = [], slowed: boolean) => slowed ? recordLeagueFreeze(prior, 'freeze-focus')
    : prior.filter(({ name }) => name !== 'freeze-focus')
  const effects = Object.fromEntries(heroes.map(({ id }) => [id, effectsFor(state.effects[id], slowedHeroes.has(id))]))
  const enemies = encounter.enemies.map((enemy) => {
    const next = enemy.effects || slowedEnemies.has(enemy.id)
      ? { ...enemy, effects: effectsFor(enemy.effects, slowedEnemies.has(enemy.id)) } : enemy
    // Each caster pays separately. Keep the condition until the last source ends.
    if (heldEnemies.has(enemy.id)) return recordLeagueRoundCondition(next, 'paralyzed', 'hold-focus')
    const held = next.effects?.find(effect => effect.name === 'hold-focus')
    return held ? gmFinishEffect(next, held, undefined, true) : next
  })
  const tokens = encounter.tokens.flatMap((token) => {
    if (!token.spellIce) return [token]
    if (ice.has(token.id)) return [{ ...token, spellIce: { ...token.spellIce, concentrated: true as const, untilRound: round } }]
    return token.spellIce.concentrated ? [] : [token]
  })
  return { ...state, focus: Object.keys(focus).length ? focus : undefined, effects, encounter: { ...encounter, enemies, tokens } }
}

export function activeLeagueWards(wards: LeagueWard[] | undefined, focus: LeagueFocus | undefined, round: number): LeagueWard[] {
  const maintained = leagueWardFocuses(focus).filter(({ paidThrough }) => paidThrough === round)
  return [...maintained, ...wards ?? []]
}

function canMaintainFocus(hero: PartyHero) {
  if (hero.fallen) return false
  const active = sheetConditionEffects(deriveCharacter(hero.choices), hero.choices.tracking).active
  return !active.has('dazed') && !active.has('berserk') && !active.has('incapacitated')
    && !active.has('paralyzed') && !active.has('unconscious')
}

export function planLeagueFocus(focus: LeagueFocus | undefined, hero: PartyHero, spell: string) {
  return supportsLeagueFocus(spell)
    ? planConcentration(deriveCharacter(hero.choices), focus?.[hero.id]?.map((entry) => entry.spell) ?? [], spell)
    : undefined
}

export function leagueFocusImmunities(focus: LeagueFocus | undefined, target: number) {
  return Object.values(focus ?? {}).flatMap((spells) => spells.flatMap(({ spell, targets }) =>
    targets.includes(target) ? leagueRestoration(spell) ?? [] : []))
}

export function retainLeagueFocus(focus: LeagueFocus | undefined, heroes: readonly PartyHero[], hit?: GmResolutionReceipt) {
  if (!focus) return
  const interrupted = hit?.target?.type === 'hero' && hit.defense === 'save' && hit.confirmedOutcome === 'fail'
    && hit.confirmedDamage > 0 && hit.roll !== undefined && hit.difficulty !== undefined
    && hit.difficulty - hit.roll - hit.modifier >= 5 ? hit.target.id : undefined
  let changed = false
  const remaining = Object.entries(focus).flatMap(([id, spells]) => {
    if (!heroes.some((hero) => hero.id === Number(id) && hero.id !== interrupted && canMaintainFocus(hero))) {
      changed = true
      return []
    }
    const active = spells.flatMap<ActiveFocus>((spell) => {
      if (spell.spell !== 'life' && spell.spell !== 'ward' && spell.spell !== 'blink') return [spell]
      const targets = spell.targets.filter((target) => heroes.some((hero) => hero.id === target && (spell.spell !== 'life'
        ? !hero.fallen : hero.fallen && (hero.choices.tracking?.fatigue ?? 0) < 5)))
      if (targets.length === spell.targets.length) return [spell]
      changed = true
      return targets.length ? [{ ...spell, targets }] : []
    })
    return active.length ? [[id, active] as const] : []
  })
  if (!remaining.length) return
  return changed ? Object.fromEntries(remaining) : focus
}

export function resolveLeagueLifeFocus(focus: LeagueFocus | undefined, heroes: PartyHero[]) {
  const revivals: Revival[] = []
  if (!focus) return { heroes, focus, revivals }
  const remaining: LeagueFocus = {}
  const party = new Map(heroes.map((hero) => [hero.id, hero]))
  for (const [id, spells] of Object.entries(focus)) {
    const ongoing = spells.filter((effect) => effect.spell !== 'life')
    if (ongoing.length) remaining[Number(id)] = ongoing
    for (const spell of spells) {
      if (spell.spell !== 'life') continue
      for (const target of spell.targets) {
        const hero = party.get(target)
        if (!hero) continue
        const result = resolveLeagueLife(hero, spell.healing)
        party.set(target, result.hero)
        if (result.revival) revivals.push(result.revival)
      }
    }
  }
  return { heroes: [...party.values()], focus: Object.keys(remaining).length ? remaining : undefined, revivals }
}
