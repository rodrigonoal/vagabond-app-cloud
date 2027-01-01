import { isControl, type ControlDrink } from './control-dose'
import { isSight, type Sight } from './hero-senses'
import { gmLimits, nextGmId } from '@vagabond/domain/gm-table'
import { recordGuise, type Disguise } from './spell-morph'
import { voiceSpell, type VoiceSpell } from './spell-speech'
import { rustPlan, type RustFocus } from './spell-rust'
import { fieldOccupants, isSpellField, type FieldFocus } from './spell-field'
import { recordDoom } from './spell-doom'
import { isGlow, syncGlow, type GlowFocus } from './spell-radiance'
import { syncTempo } from './spell-tempo'
import { syncCharms, conditionFocus, focusedConditions, isFocusedCondition, type Affliction } from './spell-affliction'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { GmHero, GmEnemy } from '@vagabond/domain/gm-table'
import { focusCost, paragonDiscount } from '@vagabond/domain/spell-calculator'
import { deriveCharacter } from '@vagabond/domain/character'
import { planConcentration } from '@vagabond/domain/concentration'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmRecipientImmune, type GmResolutionReceipt } from '@vagabond/domain/gm-resolution'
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
import { syncFrostburn, recordLeagueFreeze, recordLeagueRoundCondition } from './combat-conditions'

type ProtectionFocus = { spell: 'beast' | 'raise' | 'hand' | 'animate' | 'forge' | 'enchant' | 'polymorph' | 'bless' | 'cure' | 'hymn' | 'fade'; targets: number[]; paidThrough?: number; aura?: boolean }
export type LifeFocus = { spell: 'life'; targets: number[]; healing?: QuickDiceResult }
export type WardFocus = { spell: 'ward'; aura?: boolean; source: number; targets: number[]; paidThrough: number }
export type FreezeFocus = { spell: 'freeze'; source: number; targets: number[]; enemies: number[]; ice: number[]; paidThrough: number; damage?: true }
type EnemyFocus = { fearOf?: number; spell: VoiceSpell | 'guide' | 'hold' | Affliction; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: never }
type BlinkFocus = { spell: 'blink'; targets: number[] }
type ShockFocus = { spell: 'zap'; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: true; paralysis?: true }
type FrostburnFocus = { spell: 'frostburn'; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: true; intense?: true }
type LeechFocus = { spell: 'leech'; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: true }
type EnemyFormFocus = { spell: 'polymorph'; source: number; enemies: number[]; targets: number[]; paidThrough: number; aura?: boolean; damage?: never }
type TempoFocus = { spell: 'tempo'; source: number; enemies: number[]; targets: number[]; paidThrough: number; feet: number; aura?: boolean; damage?: never }
type DoomFocus = { spell: 'doom'; source: number; enemies: number[]; targets: number[]; paidThrough: number; vulnerable?: true; damage?: never }
type LiftFocus = Omit<TempoFocus, 'spell'> & { spell: 'levitate' }
type ShrinkFocus = Omit<TempoFocus, 'spell' | 'feet'> & { spell: 'shrink' }
type MorphFocus = Omit<ShrinkFocus, 'spell'> & { spell: 'morph'; disguises: Disguise[] }
export const steadyAim = 'ability-sharpshooter'
type AbilityFocus = { spell: typeof steadyAim | Sight | ControlDrink; targets: number[] }
function isAbilityFocus(effect: ActiveFocus): effect is AbilityFocus {
  return effect.spell === steadyAim || isControl(effect.spell) || isSight(effect.spell)
}
type ActiveFocus = AbilityFocus | MorphFocus | RustFocus | import('./spell-earth').EarthFocus | ShrinkFocus | LiftFocus | GlowFocus | FieldFocus | DoomFocus | EnemyFormFocus | TempoFocus | LeechFocus | FrostburnFocus | ShockFocus | BlinkFocus | ProtectionFocus | LifeFocus | WardFocus | FreezeFocus | EnemyFocus

export const supportsLeagueFocus = (spell: string): spell is ActiveFocus['spell'] =>
  isControl(spell) || isSight(spell) || spell === steadyAim || voiceSpell(spell) || spell === 'rust' || spell === 'beast' || spell === 'raise' || spell === 'animate' || spell === 'hand' || spell === 'forge' || spell === 'enchant' || spell === 'terraform' || spell === 'morph' || spell === 'shrink' || spell === 'levitate' || isGlow(spell) || isSpellField(spell) || spell === 'polymorph' || spell === 'bless' || spell === 'blink' || spell === 'fade' || spell === 'cure' || spell === 'hymn' || spell === 'life' || spell === 'ward' || spell === 'freeze' || spell === 'tempo' || spell === 'doom' || spell === 'leech' || spell === 'guide' || conditionFocus(spell)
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
    : paidThrough !== undefined ? [{ ...effect, paidThrough, ...('zone' in effect && { waiting: undefined }) }] : [])
  if (effects.length) updated[caster] = effects
  else delete updated[caster]
  return Object.keys(updated).length ? updated : undefined
}

function leagueWardFocuses(focus: LeagueFocus | undefined) {
  return Object.entries(focus ?? {}).flatMap(([id, spells]) => spells.flatMap((effect) =>
    effect.spell === 'ward' ? [{ ...effect, caster: Number(id) }] : []))
}

export function protectionUpkeepCost(effect: ProtectionFocus | WardFocus | TempoFocus, caster: PartyHero) {
  const sheet = deriveCharacter(caster.choices)
  return focusCost(effect.spell, effect.targets.length, false,
    effect.aura ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0)
}

export function leagueWardUpkeep(focus: LeagueFocus | undefined, round: number) {
  // Keep the existing upkeep prompt and save format for all per-target effects.
  for (const [caster, entries] of Object.entries(focus ?? {})) {
    for (const effect of entries) {
      if (effect.spell === 'tempo' && !effect.enemies.length && effect.targets.length > 1 && effect.paidThrough < round)
        return { ...effect, caster: Number(caster) }
      if ('enemies' in effect || effect.spell === 'terraform' || effect.spell === 'life' || effect.spell === 'blink' || isAbilityFocus(effect)) continue
      if ((effect.spell === 'ward' || effect.spell === 'polymorph' && effect.paidThrough !== undefined || effect.targets.length > 1) && (effect.paidThrough ?? 0) < round) return { ...effect, caster: Number(caster) }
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
      if ('zone' in effect && effect.waiting && (effect.enemies.length || effect.targets.some(id => id !== Number(caster))))
        return { ...effect, caster: Number(caster), damage: undefined }
      if ('enemies' in effect && ((effect.spell !== 'tempo' && effect.spell !== 'rust') || effect.enemies.length) && effect.paidThrough < round) return { ...effect, caster: Number(caster) }
    }
  }
}

export function hostileMana(effect: NonNullable<ReturnType<typeof hostileUpkeep>>, caster: PartyHero) {
  if (effect.spell !== 'tempo' && effect.spell !== 'polymorph') return 1
  const sheet = deriveCharacter(caster.choices)
  return focusCost(effect.spell, effect.enemies.length + effect.targets.length, true,
    effect.aura ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0)
}

export function protectedFromAffliction(state: LeagueBattle, target: number, condition: string) {
  return leagueFocusImmunities(state.focus, target).some(id => id === condition) ||
    state.effects[target]?.some(effect => effect.immunities?.some(id => id === condition))
}

export function syncHostileFocus(state: LeagueBattle): LeagueBattle {
  const { encounter, heroes } = state
  const { round } = encounter.time
  const focused = leagueFreezeFocuses(state.focus)
  if (!focused.length && !Object.values(state.focus ?? {}).some(entries => entries.some(effect => 'enemies' in effect))
    && !encounter.tokens.some(({ spellIce }) => spellIce?.concentrated)
    && !encounter.enemies.some(({ effects }) => effects?.some(effect => effect.name === 'mute-focus' || effect.name === 'freeze-focus' || effect.name.startsWith('morph-focus:') || effect.name.startsWith('glow-focus:') || effect.name.startsWith('levitate-focus:') || effect.name.startsWith('tempo-focus:') || isFocusedCondition(effect)))
    && !Object.values(state.effects).some((effects) => effects.some(effect => effect.name === 'freeze-focus' || effect.name.startsWith('morph-focus:') || effect.name.startsWith('glow-focus:') || effect.name.startsWith('levitate-focus:') || effect.name.startsWith('tempo-focus:') || isFocusedCondition(effect)))) return state
  const iceIds = new Set(encounter.tokens.filter(({ spellIce }) => spellIce).map(({ id }) => id))
  const liveHeroes = new Set(heroes.filter(({ fallen }) => !fallen).map(({ id }) => id))
  const liveEnemies = new Set(encounter.enemies.filter(({ hp }) => hp > 0).map(({ id }) => id))
  const ice = new Set<number>()
  const afflictions = new Set<string>()
  const charms = new Map<string, Set<number>>()
  function maintainCharm(key: string, caster: number) {
    if (!charms.has(key)) charms.set(key, new Set())
    charms.get(key)!.add(caster)
  }
  const cold = new Map<string, Map<number, 4 | 6>>()
  function chill(key: string, caster: number, die: 4 | 6) {
    if (!cold.has(key)) cold.set(key, new Map())
    cold.get(key)!.set(caster, die)
  }
  const silent = new Set<number>()
  const slowedHeroes = new Set<number>()
  const slowedEnemies = new Set<number>()
  const focus: LeagueFocus = {}
  for (const [id, entries] of Object.entries(state.focus ?? {})) {
    const caster = Number(id)
    const spells = entries.flatMap<ActiveFocus>((effect) => {
      if ('enemies' in effect && effect.spell !== 'freeze') {
        if ('zone' in effect) {
          const zone = encounter.spellZones?.find(z => z.id === effect.zone && z.caster === caster && z.kind === effect.spell)
          if (!zone) return []
          const occupants = fieldOccupants(encounter, zone, liveHeroes, effect.damage)
          const unwilling = occupants.enemies.length || occupants.targets.some(target => target !== caster)
          // A vacant round costs nothing. Keep the first entry Check armed
          // until an unwilling occupant has been covered this round.
          const waiting = effect.paidThrough < round ? !unwilling : effect.waiting
          return [{ ...effect, ...occupants, waiting: waiting || undefined, paidThrough: unwilling ? effect.paidThrough : round }]
        }
        const enemies = effect.enemies.filter(id => liveEnemies.has(id))
        if (effect.spell === 'mute' && effect.paidThrough === round) enemies.forEach(id => silent.add(id))
        if (voiceSpell(effect.spell)) return enemies.length ? [{ ...effect, enemies }] : []
        if (effect.spell === 'rust') {
          const plan = rustPlan(encounter, heroes, effect)
          return plan ? [{ ...effect, ...plan.selection, paidThrough: plan.weapons.length ? effect.paidThrough : round }] : []
        }
        if (effect.spell === 'polymorph') {
          const targets = effect.targets.filter(id => liveHeroes.has(id))
          return enemies.length ? [{ ...effect, enemies, targets }]
            : targets.length ? [{ spell: 'polymorph', targets, paidThrough: effect.paidThrough, aura: effect.aura }] : []
        }
        if (effect.spell === 'doom') {
          const targets = effect.targets.filter(id => liveHeroes.has(id))
          if (effect.paidThrough === round) {
            for (const key of [...targets.map(id => 'hero:' + id), ...enemies.map(id => 'enemy:' + id)]) {
              afflictions.add(key + ':doom')
              if (effect.vulnerable) afflictions.add(key + ':doom-critical')
            }
          }
          return enemies.length || targets.length ? [{ ...effect, enemies, targets }] : []
        }
        if (effect.spell === 'morph' || effect.spell === 'shrink' || effect.spell === 'tempo' || effect.spell === 'levitate') {
          const targets = effect.targets.filter(id => liveHeroes.has(id))
          const paidThrough = !enemies.length && (effect.spell !== 'tempo' || targets.length === 1) ? round : effect.paidThrough
          return enemies.length || targets.length ? [{ ...effect, enemies, targets, paidThrough }] : []
        }
        if (effect.spell === 'light' || effect.spell === 'moon' || effect.spell === 'shade') {
          const targets = effect.targets.filter(id => liveHeroes.has(id))
          return enemies.length || targets.length ? [{ ...effect, enemies, targets, paidThrough: !enemies.length && !effect.damage ? round : effect.paidThrough }] : []
        }
        const condition = effect.spell === 'guide' || effect.spell === 'leech' || effect.spell === 'frostburn' ? undefined : focusedConditions[effect.spell]
        const targets = effect.targets.filter(id => liveHeroes.has(id) && !(condition && protectedFromAffliction(state, id, condition)))
        // A willing ally doesn't impose a hostile upkeep Check.
        const paidThrough = effect.spell === 'apoplex' && !enemies.length ? round : effect.paidThrough
        if (effect.spell === 'frostburn' && paidThrough === round) {
          enemies.forEach(id => chill('enemy:' + id, caster, effect.intense ? 6 : 4))
          targets.forEach(id => chill('hero:' + id, caster, effect.intense ? 6 : 4))
        } else if (effect.spell === 'charm' && paidThrough === round) {
          enemies.forEach(id => maintainCharm('enemy:' + id, caster))
          targets.forEach(id => maintainCharm('hero:' + id, caster))
        } else if (effect.spell !== 'guide' && effect.spell !== 'leech' && paidThrough === round) {
          const kind = effect.spell === 'zap' && effect.paralysis ? 'zap-critical' : effect.spell
          enemies.forEach(id => afflictions.add(`enemy:${id}:${kind}`))
          targets.forEach(id => afflictions.add(`hero:${id}:${kind}`))
        }
        return enemies.length || targets.length ? [{ ...effect, enemies, targets, paidThrough }] : []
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
  const activeEffects = (prior: GmTimedEffect[] | undefined, side: 'hero' | 'enemy', id: number, slowed: boolean) => {
    let active = syncGlow(syncTempo(effectsFor(prior, slowed), focus, round, side, id), focus, round, side, id)
      .filter(e => !e.name.startsWith('morph-focus:'))
    for (const [source, entries] of Object.entries(focus)) {
      for (const entry of entries) {
        if (entry.spell !== 'morph' || entry.paidThrough !== round || !(side === 'hero' ? entry.targets : entry.enemies).includes(id)) continue
        const mask = entry.disguises.find(m => m.kind === side && m.target === id)
        if (mask) active = recordGuise(active, Number(source), mask.profile, 'focus')
      }
    }
    return afflictions.has(side + ':' + id + ':doom') ? recordDoom(active, 'doom-focus') : active.filter(e => e.name !== 'doom-focus')
  }
  const effects = Object.fromEntries(heroes.map(({ id }) =>
    [id, activeEffects(state.effects[id], 'hero', id, slowedHeroes.has(id))]))
  // Each caster pays separately. Release a condition only when no source maintains it.
  function reconcile<T extends GmHero | GmEnemy>(actor: T, side: 'hero' | 'enemy') {
    for (const [spell, condition] of Object.entries(focusedConditions)) {
      const name = spell + '-focus'
      const effect = actor.effects?.find(entry => entry.name === name)
      const maintained = afflictions.has(`${side}:${actor.id}:${spell}`)
      if (maintained && !gmRecipientImmune({ id: actor.id, type: side === 'hero' ? 'hero' : 'creature', participant: actor,
        name: actor.name, form: side === 'hero' ? gmHeroForm(encounter, actor.id) : undefined }, condition)) {
        actor = recordLeagueRoundCondition(actor, condition, name)
      }
      else if (effect) actor = gmFinishEffect(actor, effect, undefined, true)
    }
    const key = side + ':' + actor.id
    return syncFrostburn(syncCharms(actor, charms.get(key)), cold.get(key))
  }
  const party = heroes.map(hero => {
    if (!effects[hero.id].some(isFocusedCondition) && !afflictions.size && !charms.size && !cold.has('hero:' + hero.id)) return hero
    const actor = leagueCombatHero(hero, effects[hero.id])
    const next = reconcile(actor, 'hero')
    if (next === actor) return hero
    effects[hero.id] = next.effects ?? []
    return recordLeagueCombatHero(hero, next, actor.effects)
  })
  const enemies = encounter.enemies.map((enemy) => {
    const active = activeEffects(enemy.effects, 'enemy', enemy.id, slowedEnemies.has(enemy.id)).filter(e => e.name !== 'mute-focus')
    if (silent.has(enemy.id) && active.length < gmLimits.counters)
      active.push({ id: nextGmId(active), name: 'mute-focus', timing: 'round', remaining: 1 })
    const next = enemy.effects || active.length ? { ...enemy, effects: active } : enemy
    return reconcile(next, 'enemy')
  })
  const tokens = encounter.tokens.flatMap((token) => {
    if (!token.spellIce) return [token]
    if (ice.has(token.id)) return [{ ...token, spellIce: { ...token.spellIce, concentrated: true as const, untilRound: round } }]
    return token.spellIce.concentrated ? [] : [token]
  })
  return { ...state, heroes: party, focus: Object.keys(focus).length ? focus : undefined, effects, encounter: { ...encounter, enemies, tokens } }
}

export function activeLeagueWards(wards: LeagueWard[] | undefined, focus: LeagueFocus | undefined, round: number): LeagueWard[] {
  const maintained = leagueWardFocuses(focus).filter(({ paidThrough }) => paidThrough === round)
  return [...maintained, ...wards ?? []]
}

export function canMaintainFocus(hero: PartyHero) {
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
      if ((spell.spell === 'potion-esp' || isControl(spell.spell)) && !heroes.find(h => h.id === Number(id))?.potions?.some(p => p.id === spell.spell)) {
        changed = true
        return []
      }
      if ('enemies' in spell || spell.spell !== 'life' && spell.spell !== 'ward' && spell.spell !== 'blink' && spell.spell !== 'bless' && spell.spell !== 'forge' && spell.spell !== 'enchant' && spell.spell !== 'polymorph') return [spell]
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
