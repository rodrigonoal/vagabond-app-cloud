import { gaseous } from './potion-time'
import { castSense, type Perception } from './hero-senses'
import { mirageBlock, observers } from './spell-mirage'
import { validMirage, type GmMirage } from '@vagabond/domain/gm-table'
import { soundSpell, voiceSpell, type VoiceSpell } from './spell-speech'
import { beastArea, frostAttack, gasAttack, isBeastArea, shockAttack } from './beast-area'
import { formLevel, planEnemyForms, planForms } from './spell-form'
import { existingSpellFire } from './combat-conditions'
import { rollBlessedSave } from './spell-bless'
import { fearSources } from './spell-fear'
import { gmBreath } from '@vagabond/domain/gm-breath'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { castBeing, summonsBeing, summonPlan, type SummonReceipt } from './spell-summon'
import { portalPlan, type PortalAim } from './spell-portal'
import { castField, fieldFootprint, disperseGas, fogHindersCast, isSpellField, isHazardousGround, type FieldReceipt } from './spell-field'
import { doomActive } from './spell-doom'
import { isGlow, type GlowReceipt } from './spell-radiance'
import { dispelPlan, type DispelTarget } from './spell-dispel'
import { disintegrableWeapon, rustObjects, rustPlan, type RustReceipt } from './spell-rust'
import { planEarth, earthArea, type EarthChange, type EarthCommand } from './spell-earth'
import { gearSpell, planGearSpell, type GearResult } from './spell-items'
import { validGuise, assignGuise, type Disguise } from './spell-morph'
import { fitsDelivery } from './spell-shrink'
import { tempoFeet, liftFeet } from './spell-tempo'
import type { LeagueBattle } from './combat-round'
import { lethalPrecision } from './hero-features'
import { leechActive } from './spell-leech'
import { recordLeagueTravel } from './league-travel'
import { afflictions, sustainedDamage, elementalCondition, isAffliction } from './spell-affliction'
import { planHitDice, usesHitDice } from './spell-hd'
import { sleepRounds, wakeSleeper } from './spell-sleep'
import { guided } from './spell-guide'
import { damageSummary, type DamageSummary } from './damage-summary'
import { resolveEnemyDeath } from '@vagabond/domain/gm-remains'
import { focusCost, paragonDiscount } from '@vagabond/domain/spell-calculator'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { deriveCharacter } from '@vagabond/domain/character'
import { skills } from '@vagabond/domain/choices'
import { gmVerticalSeparation, gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { splitLeagueJelly } from './enemy-division'
import { leagueCombatTerrain, leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmFootprintCenter, gmMovementDistance } from '@vagabond/domain/gm-path'
import { gmPotionResistance, gmHeroDamageDefense, gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmOpposingTokens, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { contextualDamageTotal, spellDamageDicePool } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult, QuickDieConfig } from '@vagabond/domain/quick-roll'
import { currentResources, modifierTotal, sheetConditionEffects, tapResourcePatch } from '@vagabond/domain/sheet-tracking'
import { leagueLeylineFavor } from './combat-leyline'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { SpellMode } from '@vagabond/domain/spell-calculator'
import { rangeLimits } from '@vagabond/domain/gear'
import { criticalCast, awardCritical, checkAccomplishment, rerollCombatDamage } from './combat-dice'
import { displacedTarget, rollTargetCheck, targetTotal, type TargetRoll } from './displacement'
import type { CombatAccomplishment } from './expedition-xp'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'
import type { CastGeometry } from './spell-area'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { isLeagueEnfleshEffect, isLeagueSupportSpell, leagueRestoration, leagueRestorationCandidates } from './spell-restoration'
import { supportsLeagueFocus } from './spell-focus'
import type { FreezeFocus, LifeFocus } from './spell-focus'
import { resolveLeagueLife } from './revival'
import { leagueWardReduction } from './spell-ward'
import type { WardReduction } from './spell-ward'
import { launching, planLaunch, resolveLaunch, type Launch } from './spell-kinesis'
import { isLeaguePushSpell, leaguePushDestination, pushSizeLimit } from './spell-push'
import type { SpellPush } from './spell-push'
import { feetPerSquare } from '@vagabond/domain/distance'
import { damageLeagueIce, isLeagueWaterOperation, leagueIceArmor, planLeagueWater } from './spell-water'
import type { WaterChange } from './spell-water'

export type Breath = { save: 'fortitude' | 'will'; cost: 'action' | 'move' }
export type CastRequest = CastGeometry & { quickening?: true; mirage?: GmMirage; guise?: string[]; counter?: true; partyMagic?: true; magic?: string[]; summons?: string[]; destination?: GmPoint; gear?: { owner: number; items: string[]; floor?: GmPoint; powers?: GearResult['powers'] }; earth?: EarthCommand; portal?: PortalAim; beast?: string; variant?: number; hostile?: true; breath?: Breath; spell: string; targets: number[]; bolts?: number[]; source: number; damageSteps: number; effectSteps?: number; healingSteps?: number; tap: number;
  focus?: true; willing?: true; faster?: true; fearOf?: number; mode?: SpellMode; pushSizeSteps?: number; pushDistanceSteps?: number; pushLength?: number; pushAllies?: true; temporaryWater?: true; iceTargets?: number[] }
type CastOutcome = 'pass' | 'fail' | 'critical'
type CastBenefit = 'luck' | 'damage' | 'effect'
type SpellRecipient = { target: number; kind: 'hero' | 'enemy' }
type SpellCondition = SpellRecipient &
  ({ condition: 'vulnerable' | 'berserk' | 'dazed' | 'paralyzed' | 'unconscious' | 'blinded' | 'charmed' | 'frightened' | 'confused' } | { condition: 'burning'; die: 4 | 6; frostburn?: true })
export type SpellReceipt = { quickening?: true; beastArea?: string; forms?: number[]; enemyForms?: number[]; enemyBeast?: string; hex?: number; breath?: Breath; damageSummary?: DamageSummary[]; mana: number; hp: number; refund: number; damage: { target: number; kind?: 'hero'; hpLost: number; drained?: number; aged?: number; woke?: true; brokeCharm?: true; immune?: true; defeated?: true }[];
  disguises?: Disguise[]; counter?: { enemy: number; stopped: boolean }; dispelled?: string[]; ashes?: { enemy: number; item: string }[]; speakers?: number[]; voice?: VoiceSpell; summons?: SummonReceipt; rust?: RustReceipt; launch?: Launch; gear?: GearResult; earth?: EarthChange; glow?: GlowReceipt; cloud?: FieldReceipt; dispersed?: true; shrunk?: SpellRecipient[]; shrinkCountdown?: true; doomed?: SpellRecipient[]; tempo?: { feet: number; levitate?: true; recipients: SpellRecipient[] }; continual?: true; blessed?: number[]; blink?: number[]; asleep?: number[]; guided?: number[]; guideRounds?: number; faded?: number[]; restored?: { target: number; hp: number }[]; revived?: number[]; depetrified?: number[]; focusMana?: number; mark?: CombatAccomplishment;
  wards?: WardReduction[]; conditions?: SpellCondition[]; slowed?: SpellRecipient[]; pushed?: SpellPush[]; water?: WaterChange;
  iceDamage?: { target: number; hpLost: number; broken: boolean }[]; concentrated?: true; splits?: number[]; antimagic?: true }
export type LeagueSpellCast = {
  removedMagic?: DispelTarget[]
  encounter: GmEncounter; hero: PartyHero; request: CastRequest; random: number; reaction?: true
  displacement?: number
  blessed?: true; blessing?: number
  sight?: Perception
  valor?: true
  allies?: PartyHero[]
  deaths?: number[]
  petrified?: number[]
  wardedAllies?: number[]
  scheduledLife?: LifeFocus
  ward?: { caster: number; source: number; targets: number[] }
  maintenance?: Pick<FreezeFocus, 'targets' | 'enemies'>
  check?: QuickDiceResult; damage?: QuickDiceResult; pool?: QuickDieConfig[]; outcome?: CastOutcome; benefit?: CastBenefit; receipt?: SpellReceipt
}

export function combatSpellPath(spell: { id: string; damageBase?: unknown }) {
  if (gearSpell(spell.id, 'effect')) return spell.id === 'disintegrate' ? 'Damage and destroy gear' : 'Inventory'
  if (spell.id === 'rust') return 'Damage and metal corrosion'
  if (spell.id === 'kinesis') return 'Launch and collision'
  if (spell.id === 'terraform') return 'Damage and terrain'
  if (summonsBeing(spell.id)) return 'Command allies'
  if (spell.id === 'mirage') return 'Stationary lure'
  if (spell.id === 'portal') return 'Linked portals'
  if (spell.id === 'shade') return 'Mobile darkness'
  if (supportsLeagueSpellModes(spell.id)) return 'Mode selector'
  if (spell.id === 'polymorph') return 'Polymorph (willing or unwilling)'
  if (isLeagueSupportSpell(spell.id)) return 'Support'
  if (isLeaguePushSpell(spell.id)) return spell.id === 'gust' ? 'Push' : 'Push and water'
  if (usesHitDice(spell.id)) return spell.id === 'sleep' ? 'Sleep' : 'Hold (creatures)'
  if (isAffliction(spell.id)) return 'Condition (creatures)'
  if (spell.id === 'dispel') return 'Break magic'
  if (voiceSpell(spell.id)) return 'Communication'
  if (spell.id === 'doom') return 'Prevent healing (creatures)'
  if (spell.id === 'morph') return 'Illusory appearance'
  if (spell.id === 'shrink') return 'Shrink (beings)'
  if (spell.id === 'levitate') return 'Levitate (beings)'
  if (spell.id === 'tempo') return 'Speed (willing or unwilling)'
  if (spell.id === 'guide') return 'Guide'
  if (spell.damageBase) return 'Damage only'
}

export const leagueSpellHasCriticalEffect = (spell: string) => soundSpell(spell) || spell === 'morph' || spell === 'shrink' || spell === 'light' || elementalCondition(spell) || spell === 'adhere' || isHazardousGround(spell) || spell === 'gas' || spell === 'doom' || spell === 'burn' || spell === 'guide' || spell === 'sleep' || isAffliction(spell)
export const isLeagueMissile = (spell: unknown, mode: unknown) => spell === 'missile' && mode === 'both'
export const supportsLeagueSpellModes = (spell: string) => spell === 'hand' || spell === 'rust' || spell === 'kinesis' || spell === 'disintegrate' || spell === 'terraform' || spell === 'missile' || spell === 'freeze' || spell === 'enflesh' || sustainedDamage(spell) || spell === 'burn'
export const supportsLeagueSpellMode = (spell: string, mode: unknown) => supportsLeagueSpellModes(spell)
  && (mode === 'damage' || mode === 'effect' && spell !== 'missile' || mode === 'both' && spell !== 'enflesh')
export const leagueCastDamagesIce = (spell: unknown, mode: unknown) =>
  typeof spell === 'string' && gmSpellDamageType(spell) === 'fire' && mode !== 'effect'
export const combinesLeagueFreezeDamage = (spell: unknown, water: unknown, mode: unknown) =>
  spell === 'freeze' && water === 'freeze' && mode === 'both'

type SpellTarget = { id: number; kind: 'enemy' | 'hero' | 'ice'; hp: number; armor: number; immune: boolean; weak: boolean;
  ward: number; invisible: boolean; resistant?: boolean; reduction: number; half: boolean }

// Preview and resolution use the same pair of footprint cells for sight and range.
export function leagueSpellReach(terrain: GmEncounter, actor: GmToken, touch: boolean, ice = false) {
  const origins = gmFootprintCells(actor)
  const visible = gmSquareVisibility(terrain)
  const surface = ice ? gmSquareVisibility(terrain, true) : visible
  return (token: GmToken) => {
    const sees = token.spellIce ? surface : visible
    let blocked = true
    for (const cell of gmFootprintCells(token)) {
      for (const origin of origins) {
        if (!sees(origin, cell)) continue
        if (!touch || gmActionCellDistance([origin], cell, undefined, gmVerticalSeparation(actor, token)) <= rangeLimits.close) return 'reachable'
        blocked = false
      }
    }
    return blocked ? 'blocked' : 'distant'
  }
}

function spellTargets(encounter: GmEncounter, hero: PartyHero, request: CastRequest, allies: readonly PartyHero[], wardedAllies: readonly number[]) {
  const { targets, delivery, iceTargets = [] } = request
  const area = isAreaDelivery(delivery)
  const selective = launching(request.spell, request.mode) || !area || delivery === 'aura' || usesHitDice(request.spell) || isLeagueMissile(request.spell, request.mode)
  const count = targets.length + iceTargets.length
  if (count > 20 || new Set(targets).size !== targets.length || new Set(iceTargets).size !== iceTargets.length
    || delivery === 'touch' && count !== 1 || delivery !== 'touch' && delivery !== 'remote' && !area
    || !selective && count) return
  const actor = linkedToken(encounter, { type: 'hero', id: hero.id })
  if (!actor) return
  const terrain = leagueCombatTerrain(encounter)
  const damageType = gmSpellDamageType(request.spell)
  const pushing = isLeaguePushSpell(request.spell)
  const includeIce = leagueCastDamagesIce(request.spell, request.mode)
  if (iceTargets.length && !includeIce) return
  if (!damageType && request.spell !== 'dispel' && !voiceSpell(request.spell) && request.spell !== 'morph' && request.spell !== 'shrink' && request.spell !== 'shade' && request.spell !== 'levitate' && !pushing && request.spell !== 'guide' && request.spell !== 'doom' && request.spell !== 'tempo' && !request.hostile && !isAffliction(request.spell) && !usesHitDice(request.spell)) return
  const shape = area ? leagueSpellArea(encounter, hero.id, request, includeIce) : undefined
  if (area && !shape || !area && (request.aim || request.areaSteps || request.lineWidthSteps || request.lineHeightSteps)) return
  const reach = leagueSpellReach(terrain, actor, delivery === 'touch', includeIce && !!iceTargets.length)
  const tokens = shape ? shape.tokens : terrain.tokens.filter(token => reach(token) === 'reachable')
  const selected = tokens.filter((token) => {
    if (token.spellIce) return includeIce && token.publication?.visible !== false && (!selective || iceTargets.includes(token.id))
    if (pushing && token.heroId === hero.id) return false
    return !selective || !(token.publication?.visible === false || (request.pushAllies || request.partyMagic
      ? token.heroId === undefined || !targets.includes(token.heroId)
      : !gmOpposingTokens(actor, token) || token.enemyId === undefined || !targets.includes(token.enemyId)))
  })
  if (shape && (request.spell === 'shrink' || request.spell === 'morph') && selected.some(t => t.publication?.visible !== false && !fitsDelivery(t, shape.cells))) return
  const results = spellTokenTargets(encounter, hero, selected, damageType, allies, wardedAllies, pushing ? pushSizeLimit(request) : undefined)
  if (shape?.cells.length && !selective && request.spell === 'dispel') return results
  if (shape?.cells.length && !selective && request.spell === 'gust' && !leagueHeroInAntimagic(encounter, hero.id)
    && disperseGas(terrain, shape.cells) !== terrain) return results
  if (shape?.cells.length && !selective && (request.spell === 'rust' || isSpellField(request.spell) || request.spell === 'terraform') && request.mode === 'effect') return results
  return results.length && (!selective || results.length === count) ? results : undefined
}

function spellTokenTargets(encounter: GmEncounter, hero: PartyHero, tokens: readonly GmToken[], damageType: ReturnType<typeof gmSpellDamageType>,
  allies: readonly PartyHero[], wardedAllies: readonly number[], largest?: number) {
  return tokens.flatMap((token): SpellTarget[] => {
    if (token.spellIce) return [{ id: token.id, kind: 'ice', hp: token.spellIce.hp, armor: leagueIceArmor, immune: false, weak: true,
      ward: 0, invisible: false, reduction: 0, half: false }]
    if (token.heroId !== undefined) {
      const ally = token.heroId === hero.id ? hero : allies.find(({ id }) => id === token.heroId)
      const viewed = ally && leagueCombatHero(ally, [], [], wardedAllies.includes(ally.id))
      if (!viewed || viewed.hp == null || viewed.hp <= 0) return []
      if (largest !== undefined && gmTokenSize(token, encounter.enemies, [viewed]) > largest) return []
      const form = gmHeroForm(encounter, viewed.id)
      const { defense, half } = gmHeroDamageDefense(viewed, form, damageType)
      return [{ id: viewed.id, kind: 'hero', hp: viewed.hp, armor: viewed.armor ?? 0,
        weak: defense.weak, immune: defense.immune, ward: 0,
        invisible: viewed.conditions.includes('invisible'), resistant: gmPotionResistance(viewed, damageType), half, reduction: defense.reduction }]
    }
    const enemy = encounter.enemies.find(({ id }) => id === token.enemyId)
    if (!enemy || enemy.hp <= 0) return []
    if (largest !== undefined && gmTokenSize(token, encounter.enemies, []) > largest) return []
    const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
    const matches = (entry?: string) => !!damageType && (entry?.toLowerCase().split(/[,;]\s*/).includes(damageType) ?? false)
    const ward = /\bMagic Ward [IVX]+:.*?difficulty by (\d+)/i.exec(profile?.actions.join(' ') ?? '')
    return [{ id: enemy.id, kind: 'enemy', hp: enemy.hp, armor: enemy.armor ?? 0,
      weak: matches(profile?.stats.Weak), immune: !!enemy.raisedBy && damageType === 'poison' || matches(profile?.stats.Immune), ward: ward ? Number(ward[1]) : 0,
      invisible: enemy.conditions.includes('invisible'), reduction: 0, half: false }]
  })
}

export function leagueSpellProfile(encounter: GmEncounter, hero: PartyHero, request: CastRequest, reaction?: true,
  allies: readonly PartyHero[] = [], deaths?: readonly number[], wardedAllies: readonly number[] = [], petrified?: readonly number[], sight?: Perception) {
  const { choices } = hero
  const tracking = choices.tracking
  if (gaseous(hero) || request.breath || isBeastArea(request.spell) || hero.fallen || !encounter.heroIds.includes(hero.id) || !reaction && !request.quickening && encounter.acted?.heroIds.includes(hero.id)
    || request.quickening && (reaction || request.counter)
    || tracking?.wildShape || encounter.grid?.mode === 'hex' || !Number.isSafeInteger(request.source) || request.source < 0) return
  const sheet = deriveCharacter(choices)
  const { active } = sheetConditionEffects(sheet, tracking)
  const resources = currentResources(sheet, tracking)
  const castingEdge = leagueLeylineFavor(encounter, hero.id) - Number(active.has('confused'))
  const known = spellForCalculator(sheet, request.spell)
  const source = known?.casts[request.source]
  const pushing = isLeaguePushSpell(request.spell)
  const { pushSizeSteps, pushDistanceSteps, pushLength, pushAllies } = request
  if (request.spell === 'fear' ? !fearSources(encounter).some(token => token.id === request.fearOf) : request.fearOf !== undefined) return
  const summoning = castBeing(request.spell, request.mode)
  const summonOnly = summoning && request.mode !== 'both'
  if (request.spell === 'hand' && request.focus && !summoning) return
  if (summoning !== !!request.summons) return
  const throwing = launching(request.spell, request.mode)
  if (throwing ? !request.destination || request.targets.length !== 1 : request.destination !== undefined) return
  if (request.spell !== 'dispel' && (request.partyMagic !== undefined || request.magic !== undefined)) return
  const disarm = request.spell === 'disintegrate' && (request.mode === 'both' || request.mode === 'effect' && request.hostile)
  const itemSpell = disarm ? undefined : gearSpell(request.spell, request.mode)
  if (!!request.gear !== !!itemSpell) return
  if (request.spell === 'mirage' ? !validMirage(request.mirage) || request.targets.length ||
    mirageBlock(encounter, hero.id, request) : request.mirage !== undefined) return
  if (request.spell === 'morph' ? !validGuise(request.guise) : request.guise !== undefined) return
  const morph = request.spell === 'polymorph'
  if (request.hostile !== undefined && (!morph && !disarm || request.hostile !== true || request.willing)) return
  if (request.variant !== undefined && (!morph || !Number.isSafeInteger(request.variant) || request.variant < 0)) return
  if (morph ? typeof request.beast !== 'string' || !request.beast : request.beast !== undefined) return
  const tempo = request.spell === 'tempo' || request.spell === 'levitate'
  if (request.faster !== undefined && (request.spell !== 'tempo' || request.faster !== true)) return
  if (request.effectSteps !== undefined && (!summoning && !throwing && !itemSpell && request.spell !== 'dispel' && !disarm && !tempo && !morph && (request.spell !== 'adhere' || !request.mode || request.mode === 'damage') && !usesHitDice(request.spell) || !Number.isSafeInteger(request.effectSteps)
    || request.effectSteps < 0 || request.effectSteps > 18)) return
  if (request.bolts !== undefined && !isLeagueMissile(request.spell, request.mode)) return
  if (!known || source?.difficulty == null || !resources.hp || request.mode !== undefined && !supportsLeagueSpellMode(request.spell, request.mode)
    || request.focus && (!supportsLeagueFocus(request.spell) || active.has('dazed'))) return
  if (request.focus && (request.spell === 'freeze' || sustainedDamage(request.spell)) && !request.water && (!request.mode || request.mode === 'damage')) return
  if (request.iceTargets && (request.water || !leagueCastDamagesIce(request.spell, request.mode))) return
  const rusting = request.spell === 'rust' && (request.mode === 'both' || request.mode === 'effect')
  if (request.spell === 'rust' && (rusting !== !!request.focus || rusting && leagueHeroInAntimagic(encounter, hero.id))) return
  if (request.willing && !(rusting && request.mode === 'effect') && request.spell !== 'morph' && request.spell !== 'shrink' && request.spell !== 'shade' && !tempo && request.spell !== 'apoplex' && !(isGlow(request.spell) && request.mode === 'effect')) return
  if (request.temporaryWater && request.water !== 'fill' || request.water && !isLeagueWaterOperation(request.spell, request.water)) return
  const combined = combinesLeagueFreezeDamage(request.spell, request.water, request.mode)
  let icePlan: ReturnType<typeof planLeagueWater>
  if (combined) {
    if (request.delivery === 'touch' || request.delivery === 'remote' && request.targets.length >= 20
      || request.delivery === 'aura' && request.aim) return
    icePlan = planLeagueWater(encounter, hero, request, allies)
    if (!icePlan) return
  } else if (request.water) {
    if (request.targets.length || request.damageSteps || request.healingSteps || request.focus && request.spell !== 'freeze' || request.mode && request.mode !== 'effect'
      || [pushSizeSteps, pushDistanceSteps, pushLength, pushAllies].some((value) => value !== undefined)
      || !isAreaDelivery(request.delivery) && (request.areaSteps || request.lineWidthSteps || request.lineHeightSteps)
      || request.delivery === 'aura' && request.aim) return
    const water = planLeagueWater(encounter, hero, request, allies, request.temporaryWater)
    const estimate = estimateSpell(sheet, { quickening: request.quickening, spellId: request.spell, delivery: request.delivery, mode: 'effect',
      deliverySteps: request.areaSteps, lineWidthSteps: request.lineWidthSteps, lineHeightSteps: request.lineHeightSteps,
      hpPayment: request.tap, elvenDiscount: !!source.discount,
    }, { currentMana: resources.mana, maximumMana: resources.maxMana, currentHp: resources.hp,
      castMaxModifier: modifierTotal(tracking, 'cast-max'), conditionIds: [...active] })
    if (!water || !estimate) return
    const { cast: cost, handsReady, prohibitingConditions } = estimate
    return { kind: 'water' as const, sheet, known, source, resources, cost, water,
      antimagic: water.occupied && leagueHeroInAntimagic(encounter, hero.id),
      edgeBalance: castingEdge - Number(active.has('blinded')),
      handsReady, prohibitingConditions, available: handsReady && !prohibitingConditions.length && !cost.exceedsLimit && !cost.exceedsPool && !cost.missingMana && !cost.missingHp }
  }
  if (!pushing && [pushSizeSteps, pushDistanceSteps, pushLength, pushAllies].some((value) => value !== undefined)) return
  if (pushing && (request.damageSteps || request.spell === 'gust' && pushSizeSteps !== undefined)) return
  if (pushing && (![pushSizeSteps ?? 0, pushDistanceSteps ?? 0].every((steps) => Number.isSafeInteger(steps) && steps >= 0 && steps <= 18)
    || pushSizeSteps !== undefined && pushSizeSteps > 5
    || pushLength !== undefined && (!Number.isSafeInteger(pushLength) || pushLength < 1 || pushLength > 1 + (pushDistanceSteps ?? 0))
    || pushAllies && isAreaDelivery(request.delivery) && request.delivery !== 'aura')) return
  if (request.willing || !request.hostile && isLeagueSupportSpell(request.spell, request.mode)) {
    const gear = itemSpell && planGearSpell(encounter, hero, allies, request)
    if (itemSpell && !gear) return
    const restoration = leagueRestoration(request.spell) ?? []
    const fade = request.spell === 'fade'
    const bless = request.spell === 'bless'
    const blink = request.spell === 'blink'
    if ((morph || bless || blink || fade || request.willing) && leagueHeroInAntimagic(encounter, hero.id)) return
    const ward = request.spell === 'ward'
    const life = request.spell === 'life'
    const enflesh = isLeagueEnfleshEffect(request.spell, request.mode)
    if (life && !deaths?.length) return
    if (enflesh && !petrified?.length) return
    const selectable = !isAreaDelivery(request.delivery) || request.delivery === 'aura'
    const ids = request.targets
    const healing = request.healingSteps ?? 0
    if (request.damageSteps || healing > 18 || !life && healing || ids.length > 20 || new Set(ids).size !== ids.length
      || (selectable ? !ids.length : ids.length > 0) || request.delivery === 'touch' && ids.length !== 1) return
    const eligible = gear?.receipt.floor ? [{ id: hero.id, name: hero.choices.name, kind: 'hero' as const }]
      : leagueRestorationCandidates(encounter, hero, request, allies, life ? deaths : undefined, enflesh ? petrified : undefined)
    const targets = eligible?.filter(({ id }) => (!selectable || ids.includes(id)) && (!gear || gear.owner.id === id))
    if (!targets?.length || selectable && targets.length !== ids.length) return
    const rust = rusting && rustPlan(encounter, [hero, ...allies.filter(h => h.id !== hero.id)], {
      targets: targets.map(h => h.id), enemies: [], objects: [] })
    if (rusting && !rust) return
    if (request.guise && assignGuise(encounter, [hero, ...allies], request.guise, targets).length !== targets.length) return
    if ((request.spell === 'morph' || request.spell === 'shrink') && isAreaDelivery(request.delivery)) {
      const area = leagueSpellArea(encounter, hero.id, request, false)
      if (!area || area.tokens.some(t => targets.some(h => h.id === t.heroId) && !fitsDelivery(t, area.cells))) return
    }
    if (request.willing && request.spell === 'apoplex' && targets.some(({ id }) => {
      const member = allies.find(other => other.id === id)
      return id === hero.id || !member || gmRecipientImmune({ id, name: '', type: 'hero', participant: leagueCombatHero(member),
        form: gmHeroForm(encounter, id) }, 'berserk')
    })) return
    if ((morph || bless || blink || request.willing) && targets.some(target => leagueHeroInAntimagic(encounter, target.id))) return
    const estimate = estimateSpell(sheet, { quickening: request.quickening, spellId: request.spell, delivery: request.delivery, mode: 'effect',
      deliverySteps: request.delivery === 'remote' ? targets.length - 1 : request.areaSteps,
      lineWidthSteps: request.lineWidthSteps, lineHeightSteps: request.lineHeightSteps,
      effectSteps: itemSpell || tempo || morph ? request.effectSteps : healing, hpPayment: request.tap, elvenDiscount: !!source.discount,
    }, { currentMana: resources.mana, maximumMana: resources.maxMana, currentHp: resources.hp,
      castMaxModifier: modifierTotal(tracking, 'cast-max'), conditionIds: [...active] })
    if (!estimate) return
    const { cast: cost, handsReady, prohibitingConditions } = estimate
    const discount = request.delivery === 'aura' ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0
    const forms = morph && planForms(encounter, [hero, ...allies], targets.map(target => target.id), request.beast!, formLevel(sheet, request.effectSteps), request.variant)
    if (morph && !forms) return
    const selfShape = morph && targets.length === 1 && targets[0].id === hero.id && sheet.countPerk('shapechanger') > 0
    const focusMana = request.focus && !selfShape ? focusCost(request.spell, targets.length, false, discount) : 0
    return { kind: 'restoration' as const, rust, gear, sheet, targets, known, source, resources, cost, restoration, healing, life, ward, enflesh, fade, blink, bless, forms, focusMana,
      handsReady, prohibitingConditions, available: handsReady && !prohibitingConditions.length && !cost.exceedsLimit && !cost.exceedsPool && !cost.missingMana && !cost.missingHp
        && cost.mana + focusMana <= (resources.mana ?? 0) }
  }
  const shaping = request.spell === 'terraform' && (request.mode === 'both' || request.mode === 'effect')
  if (shaping !== !!request.earth || request.spell === 'terraform' && !shaping && request.focus) return
  const earth = request.earth && planEarth(encounter, hero.id, earthArea(encounter, hero.id, request), request.earth)
  if (shaping && !earth) return
  const emptyGround = !!earth && !isAreaDelivery(request.delivery) && !request.targets.length && request.mode === 'effect'
  if (emptyGround && (request.areaSteps || request.lineWidthSteps || request.lineHeightSteps
    || encounter.tokens.some(t => t.enemyId && t.publication?.visible !== false
      && gmFootprintCells(t).some(p => p.x === request.aim?.x && p.y === request.aim?.y)))) return
  const portal = request.spell === 'portal' ? portalPlan(encounter, hero, request) : undefined
  if (request.spell === 'portal' ? !portal : request.portal !== undefined) return
  const summons = summoning ? summonPlan(encounter, hero.id, request, sheet.level, source.difficulty) : undefined
  if (summoning && !summons) return
  const effectOnly = !!request.mirage || request.spell === 'dispel' || voiceSpell(request.spell) || summonOnly || request.spell === 'morph' || request.spell === 'shrink' || request.spell === 'shade' || !!portal || morph || tempo || request.spell === 'doom' || request.spell === 'guide' || isAffliction(request.spell) || usesHitDice(request.spell)
  if (request.healingSteps || (effectOnly || request.mode === 'effect') && request.damageSteps) return
  if (usesHitDice(request.spell) && !planHitDice(request.spell, encounter, request.targets, sheet.level + (request.effectSteps ?? 0), sheet.level >= 2 ? hero.id : undefined).valid) return
  const damageRequest = combined && request.delivery === 'remote' ? { ...request, aim: undefined } : request
  if (isSpellField(request.spell) && request.mode && request.mode !== 'damage' &&
    (leagueHeroInAntimagic(encounter, hero.id) || (encounter.spellZones?.length ?? 0) >= gmLimits.overlays || !fieldFootprint(encounter, hero.id, request).length)) return
  const targets = request.mirage ? spellTokenTargets(encounter, hero, observers(encounter, request.aim!, request.mirage), undefined, allies, wardedAllies)
    : summonOnly || portal || emptyGround ? [] : spellTargets(encounter, hero, damageRequest, allies, wardedAllies)
  if (!targets || active.has('charmed') && (!pushing || targets.some(({ kind }) => kind === 'enemy'))) return
  if (request.guise && assignGuise(encounter, [hero, ...allies], request.guise, targets).length !== targets.length) return
  if (voiceSpell(request.spell)) {
    const foes = targets.filter(t => t.kind === 'enemy')
    if (!foes.length || foes.some(t => encounter.enemies.some(e => e.id === t.id && (request.spell === 'speak' && e.grantedSpeech || e.profileId === 'dungeonheart')))) return
  }
  const weapons = disarm ? encounter.enemies.flatMap(enemy => {
    if (!targets.some(t => t.kind === 'enemy' && t.id === enemy.id) || leagueEnemyInAntimagic(encounter, enemy.id)) return []
    const weapon = disintegrableWeapon(enemy)
    return weapon && weapon.slots <= 1 + (request.effectSteps ?? 0) ? [weapon] : []
  }) : undefined
  if (disarm && !weapons?.length) return
  const rust = rusting && rustPlan(encounter, [hero, ...allies.filter(h => h.id !== hero.id)], {
    targets: targets.filter(t => t.kind === 'hero').map(t => t.id), enemies: targets.filter(t => t.kind === 'enemy').map(t => t.id),
    objects: rustObjects(encounter, hero.id, request) })
  if (rusting && !rust) return
  const launch = throwing && request.destination ? planLaunch(encounter, request.targets[0], request.destination, sheet.level,
    request.effectSteps ?? 0, new Set(allies.filter(h => h.fallen).map(h => h.id))) : undefined
  if (throwing && (!launch || targets.length !== 1 || targets[0].kind !== 'enemy')) return
  if (launch?.hit && (launch.hit.enemyId || launch.hit.heroId || launch.hit.spellIce)) {
    const collision = spellTokenTargets(encounter, hero, [launch.hit], gmSpellDamageType('kinesis'), allies, wardedAllies)
    if (collision.length !== 1) return
    targets.push(...collision)
  }
  if (morph) {
    const ids = targets.filter(t => t.kind === 'enemy').map(t => t.id)
    const friends = targets.filter(t => t.kind === 'hero').map(t => t.id)
    const limit = formLevel(sheet, request.effectSteps)
    if (!ids.length || ids.some(id => leagueEnemyInAntimagic(encounter, id)) ||
      friends.some(id => leagueHeroInAntimagic(encounter, id))) return
    const board = planEnemyForms(encounter, ids, request.beast!, limit, request.variant)
    if (!board || !planForms(board, [hero, ...allies], friends, request.beast!, limit, request.variant)) return
  }
  const mode = pushing || effectOnly ? 'effect' : request.mode ?? 'damage'
  const estimate = estimateSpell(sheet, { quickening: request.quickening, spellId: request.spell, delivery: request.delivery, mode,
    deliverySteps: request.delivery === 'remote' ? launch || request.mirage ? 0 : targets.length - Number(!summonOnly && !combined && !portal && !emptyGround) : request.areaSteps,
    lineWidthSteps: request.lineWidthSteps, lineHeightSteps: request.lineHeightSteps,
    damageSteps: request.damageSteps, hpPayment: request.tap, elvenDiscount: !!source.discount,
    ...(request.spell === 'gust' ? { effectSteps: pushDistanceSteps } : { effectSteps: request.effectSteps ?? pushSizeSteps, pushDistanceSteps }),
  }, { currentMana: resources.mana, maximumMana: resources.maxMana, currentHp: resources.hp,
    castMaxModifier: modifierTotal(tracking, 'cast-max'), conditionIds: [...active] })
  if (!estimate || (estimate.damageDice?.count ?? 0) > 19) return
  const { cast, handsReady, prohibitingConditions } = estimate
  const extra = (request.spell === 'tempo' || morph) && request.focus ? focusCost(request.spell, targets.length, morph,
    request.delivery === 'aura' ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0) : 0
  const cost = extra ? { ...cast, mana: cast.mana + extra,
    missingMana: Math.max(0, cast.mana + extra - (resources.mana ?? 0)) } : cast
  let bolts: number[] | undefined
  if (isLeagueMissile(request.spell, mode)) {
    const count = estimate.damageDice?.count ?? 0
    const allocation = request.bolts ?? (targets.length === 1 ? [count] : targets.map(() => 1))
    if (!count || !Array.isArray(allocation) || allocation.length !== targets.length
      || allocation.some(value => !Number.isSafeInteger(value) || value < 1)
      || allocation.reduce((sum, value) => sum + value, 0) !== count) return
    // The map orders targets by token. Preserve the player's allocation by ID.
    bolts = targets.map(({ id }) => allocation[request.targets.indexOf(id)])
  }
  // Kinesis itself deals base damage on impact. Both also deals the
  // selected damage to the primary target when there is no collision.
  const damage = launch?.hit && mode === 'effect'
    ? estimateSpell(sheet, { spellId: 'kinesis', delivery: 'touch', mode: 'damage' })?.damageDice : estimate.damageDice
  const sensed = castSense(encounter, hero.id, targets, sight, active.has('blinded'))
  const throughFog = sensed && castSense(encounter, hero.id, targets, sight, active.has('blinded'), true)
  const sightFavor = !!targets.length && !active.has('blinded') && targets.every(target => target.kind === 'enemy' && guided(encounter, target.id))
  return { kind: 'damage' as const, sheet, targets, known, source, resources, cost, ...(weapons && { weapons }), ...(rust && { rust }), ...(earth && { earth }), ...(summons && { summons }), ...(portal && { portal }), ...(launch && { launch }), damage, mode, ...(bolts && { bolts }),
    icePlan,
    antimagic: (request.spell === 'dispel' || !targets.every(({ kind }) => kind === (pushing ? 'hero' : 'ice'))) && leagueHeroInAntimagic(encounter, hero.id),
    ...(pushing && { push: (pushLength ?? 1 + (pushDistanceSteps ?? 0)) * feetPerSquare }),
    edgeBalance: castingEdge + Number(sightFavor) - Number(!throughFog && fogHindersCast(encounter, hero.id, targets)) - Number(!throughFog && active.has('blinded')
      || !sensed && !isAreaDelivery(request.delivery) && targets.some(({ invisible }) => invisible)),
    frightened: active.has('frightened'),
    handsReady, prohibitingConditions, available: handsReady && !prohibitingConditions.length && !cost.exceedsLimit && !cost.exceedsPool && !cost.missingMana && !cost.missingHp,
  }
}

export function beginLeagueSpellCast(encounter: GmEncounter, hero: PartyHero, request: CastRequest, random: number, reaction?: true,
  allies: PartyHero[] = [], deaths?: number[], wardedAllies?: number[], petrified?: number[], bonuses?: { sight?: Perception; valor?: boolean; inspiration?: boolean }): LeagueSpellCast | undefined {
  const profile = leagueSpellProfile(encounter, hero, request, reaction, allies, deaths, wardedAllies, petrified, bonuses?.sight)
  if (!profile?.available) return
  const cast: LeagueSpellCast = { encounter, hero, request, random: (random >>> 0) || 1, reaction,
    ...(bonuses?.sight && { sight: bonuses.sight }),
    ...(bonuses?.valor && { valor: true }),
    ...((isAreaDelivery(request.delivery) || request.destination || request.partyMagic || request.hostile || request.water || profile.kind === 'restoration' || isLeaguePushSpell(request.spell)) && { allies }),
    ...(request.spell === 'life' && { deaths }), ...(profile.kind === 'restoration' && profile.enflesh && { petrified }),
    ...((request.destination || isAreaDelivery(request.delivery)) && profile.kind === 'damage' && wardedAllies?.length && { wardedAllies }) }
  if (profile.kind === 'damage') {
    if (profile.bolts) return profile.antimagic ? { ...cast, outcome: 'fail' }
      : rollLeagueSpellDamage({ ...cast, outcome: 'pass' }, profile, Infinity)
    if (!profile.targets.length && (summonsBeing(request.spell) || request.spell === 'rust' || isSpellField(request.spell) || request.spell === 'terraform')) return { ...cast, outcome: 'pass' }
    if (profile.targets.length && profile.targets.every(({ kind }) => kind === 'ice')) return rollLeagueSpellDamage({ ...cast, outcome: 'pass' }, profile, 0)
    return profile.push && profile.targets.every(({ kind }) => kind === 'hero') ? { ...cast, outcome: 'pass' } : cast
  }
  if (profile.kind === 'water') return profile.water.occupied ? cast : { ...cast, outcome: 'pass' }
  if (!profile.healing) return { ...cast, outcome: 'pass' }
  const assured = profile.sheet.countPerk('assured-healer') > 0
  const radiant = profile.sheet.features.some(({ id }) => id === 'radiant-healer')
  const pool: QuickDieConfig[] = [{ count: profile.healing, sides: 6, damage: { fixed: 0, perDie: 0, healing: true },
    ...(assured ? { explosion: { from: 1, to: 1, ...(radiant && { also: 6 }) } } : radiant && { explosion: { from: 6, to: 6 } }) }]
  if (bonuses?.inspiration) pool.push({ count: 1, sides: 6, damage: { fixed: 0, perDie: 0, healing: true } })
  const dice = leagueDice(random)
  return { ...cast, outcome: 'pass', pool, damage: dice.roll(pool), random: dice.state }
}

export function displacedCast(board: GmEncounter, request: CastRequest) {
  return request.spell !== 'dispel' && !isAreaDelivery(request.delivery) && !request.pushAllies && !request.willing && (request.hostile || !isLeagueSupportSpell(request.spell, request.mode))
    && !isLeagueMissile(request.spell, request.mode) && request.targets.some(id => displacedTarget(board, id))
}

export function rollLeagueSpellCheck(state: LeagueSpellCast, choice: TargetRoll): LeagueSpellCast | undefined {
  if (state.outcome || state.receipt) return
  const profile = leagueSpellResolutionProfile(state)
  if (profile && state.request.breath && profile.kind === 'damage') {
    const rolled = rollBlessedSave(state.random, state.hero, state.check, profile.edgeBalance, choice, !!state.blessed, state.blessing)
    return rolled && { ...state, ...rolled }
  }
  const rolled = profile && profile.kind !== 'restoration' && profile.available && (!profile.antimagic || choice === 'roll')
    && rollTargetCheck(state, profile.edgeBalance + Number(!!state.valor), choice, displacedCast(state.encounter, state.request))
  return rolled ? { ...state, ...rolled } : undefined
}

// A breath is a natural attack. Share area, per-recipient damage, Ward,
// Luck and pending-roll handling without treating it as a learned spell.
export function leagueBreathProfile({ encounter, hero, request, allies, wardedAllies, maintenance, reaction }: LeagueSpellCast) {
  const { breath } = request
  if (!breath || request.spell !== 'draken-breath' || maintenance || reaction || hero.fallen || hero.choices.tracking?.wildShape
    || request.delivery !== 'cone' || request.targets.length || request.source || request.tap || request.damageSteps
    || Object.keys(request).some(key => !['spell', 'breath', 'aim', 'delivery', 'targets', 'source', 'tap', 'damageSteps'].includes(key))
    || !['fortitude', 'will'].includes(breath.save) || !['action', 'move'].includes(breath.cost)
    || breath.cost === 'action' && encounter.acted?.heroIds.includes(hero.id)) return
  const actor = leagueCombatHero(hero)
  const attack = gmBreath(actor)
  const difficulty = actor.saves[breath.save]
  if (!attack || !actor.hp || difficulty == null || gmImmobile(actor.conditions) || actor.conditions.includes('charmed')) return
  const sheet = deriveCharacter(hero.choices)
  const element = sheet.draconicElement
  const area = leagueSpellArea(encounter, hero.id, request, element === 'fire')
  if (!element || !area) return
  const targets = spellTokenTargets(encounter, hero, area.tokens, element, allies ?? [], wardedAllies ?? [])
  if (!targets.length) return
  // Magic Ward and antimagic only apply to magic.
  for (const target of targets) target.ward = 0
  const damage = { count: 2, sides: 6, bonus: 0 }
  return { kind: 'damage' as const, sheet, targets, known: undefined, source: { id: breath.save, difficulty },
    resources: currentResources(sheet, hero.choices.tracking), cost: { mana: 0, hp: 0 }, damage, mode: 'damage' as const,
    icePlan: undefined, bolts: undefined, push: undefined, antimagic: false, available: true,
    edgeBalance: -Number(actor.conditions.includes('confused')), frightened: actor.conditions.includes('frightened') }
}

export function leagueBeastProfile({ encounter, hero, request, allies, wardedAllies, maintenance, reaction }: LeagueSpellCast) {
  if (!isBeastArea(request.spell) || maintenance || hero.fallen || leagueHeroInAntimagic(encounter, hero.id)
    || request.targets.length || request.source || request.tap || request.damageSteps
    || Object.keys(request).some(k => !['spell', 'aim', 'delivery', 'targets', 'source', 'tap', 'damageSteps'].includes(k))
    || !reaction && encounter.acted?.heroIds.includes(hero.id)) return
  const actor = leagueCombatHero(hero)
  if (!actor.hp || gmImmobile(actor.conditions)) return
  const sheet = deriveCharacter(hero.choices)
  const move = beastArea(encounter, hero, sheet)
  if (!move || move.id !== request.spell || request.delivery !== move.delivery || request.delivery === 'aura' && request.aim) return
  const area = leagueSpellArea(encounter, hero.id, request, false, move)
  if (!area) return
  const targets = spellTokenTargets(encounter, hero, area.tokens, move.element, allies ?? [], wardedAllies ?? [])
  if (!targets.length) return
  if (move.id !== frostAttack) for (const target of targets) target.ward = 0
  return { kind: 'damage' as const, sheet, targets, known: undefined, source: move.source, move,
    resources: currentResources(sheet, hero.choices.tracking), cost: { mana: 0, hp: 0 }, damage: move.damage, mode: 'damage' as const,
    icePlan: undefined, bolts: undefined, push: undefined, antimagic: false, available: true,
    edgeBalance: -Number(actor.conditions.includes('confused')), frightened: actor.conditions.includes('frightened') }
}

export function leagueSpellResolutionProfile(state: LeagueSpellCast): CastProfile | undefined {
  if (state.request.breath) return leagueBreathProfile(state)
  if (isBeastArea(state.request.spell)) return leagueBeastProfile(state)
  const { encounter, hero, request, reaction, allies = [], wardedAllies = [], maintenance } = state
  if (!maintenance) {
    const profile = leagueSpellProfile(encounter, hero, request, reaction, allies, state.deaths, wardedAllies, state.petrified, state.sight)
    // A shared roll can reach several recipients. Penalize only the displaced recipient.
    if (profile?.kind === 'damage' && state.displacement && !allTargetsDisplaced(state)) {
      for (const target of profile.targets) {
        if (target.kind === 'enemy' && displacedTarget(encounter, target.id)) target.ward += state.displacement
      }
    }
    return profile
  }
  const sheet = deriveCharacter(hero.choices)
  const resources = currentResources(sheet, hero.choices.tracking)
  const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
  if (request.spell !== 'freeze' && !sustainedDamage(request.spell)) return
  const known = spellForCalculator(sheet, request.spell)
  const source = known?.casts[request.source]
  const estimate = estimateSpell(sheet, { spellId: request.spell, delivery: 'touch', mode: 'damage', damageSteps: request.damageSteps })
  if (!known || source?.difficulty == null || !estimate?.damageDice || !resources.hp) return
  const tokens = encounter.tokens.filter(({ heroId, enemyId }) => heroId !== undefined ? maintenance.targets.includes(heroId)
    : enemyId !== undefined && maintenance.enemies.includes(enemyId))
  const targets = spellTokenTargets(encounter, hero, tokens, gmSpellDamageType(request.spell), allies, wardedAllies)
  return { kind: 'damage', sheet, targets, known, source, resources, cost: { ...estimate.cast, mana: 0, hp: 0 }, icePlan: undefined,
    damage: estimate.damageDice, mode: 'damage', edgeBalance: 0, frightened: active.has('frightened'), available: true,
    handsReady: estimate.handsReady, prohibitingConditions: estimate.prohibitingConditions,
    antimagic: leagueHeroInAntimagic(encounter, hero.id) }
}

export function allTargetsDisplaced({ encounter, request }: LeagueSpellCast) {
  return !request.iceTargets?.length && request.targets.every(id => displacedTarget(encounter, id))
}

export function checkTotal(state: LeagueSpellCast) {
  return targetTotal(state.displacement && !allTargetsDisplaced(state) ? { check: state.check } : state) + (state.blessing ?? 0)
}

export function leagueSpellCritical(state: LeagueSpellCast) {
  const face = state.check?.groups[0].dice[0][0]
  if (state.request.breath) return face === 20
  if (leagueHeroInAntimagic(state.encounter, state.hero.id)) return false
  return isBeastArea(state.request.spell) ? face === 20 : criticalCast(state.hero, face)
}

export function acceptLeagueSpellCheck(state: LeagueSpellCast, benefit?: CastBenefit): LeagueSpellCast | undefined {
  const profile = leagueSpellResolutionProfile(state)
  if (!profile || profile.kind === 'restoration' || !profile.available || !state.check || state.outcome || state.receipt
    || leagueSpellCritical(state) !== !!benefit) return
  if (benefit === 'effect' && !(state.maintenance && (state.request.spell === 'light' || elementalCondition(state.request.spell) || state.request.spell === 'adhere' || isHazardousGround(state.request.spell) || state.request.spell === 'gas')) && (profile.kind !== 'damage' || profile.mode === 'damage' || !leagueSpellHasCriticalEffect(state.request.spell))
    || benefit === 'damage' && (profile.kind !== 'damage' || !profile.damage)) return
  const hero = awardCritical(state.hero, !!benefit, benefit === 'luck')
  if (!hero) return
  const margin = checkTotal(state) - profile.source.difficulty!
  const outcome = profile.antimagic || margin < 0 ? 'fail' : benefit ? 'critical' : 'pass'
  const accepted = { ...state, hero, outcome, benefit } satisfies LeagueSpellCast
  return profile.kind === 'water' ? accepted : rollLeagueSpellDamage(accepted, profile, margin)
}

type DamageProfile = Extract<CastProfile, { kind: 'damage' }>

function spellDamageConnects(profile: DamageProfile, margin: number) {
  if ('launch' in profile && profile.launch && margin < profile.targets[0].ward) return false
  return profile.targets.some(({ immune, weak, ward }) => (weak || !immune) && margin >= ward)
}

function damageStat(profile: DamageProfile) {
  const source = profile.source.id
  const score = (stat: string) => profile.sheet.stats.find(({ id }) => id === stat)?.value ?? 0
  if (source === 'fortitude') return score('might')
  if (source === 'will') return Math.max(score('reason'), score('presence'))
  return score(skills[source].stat)
}

export function leagueSpellCriticalBonus(state: LeagueSpellCast, profile: DamageProfile) {
  const margin = checkTotal(state) - profile.source.difficulty!
  return margin >= 0 && spellDamageConnects(profile, margin) ? damageStat(profile) : 0
}

function rollLeagueSpellDamage(state: LeagueSpellCast, profile: DamageProfile, margin: number) {
  const { damage, frightened, targets } = profile
  const partial = gasHalfDamage(state)
  if (!damage || !partial && (state.outcome === 'fail' || !spellDamageConnects(profile, margin))) return state
  const stat = damageStat(profile)
  const shared = { ...damage, bonus: (damage.bonus ?? 0) + (state.benefit === 'damage' ? stat : 0), bonusPerDie: frightened ? -2 : 0 }
  const pool = [...spellDamageDicePool(shared), ...targets.some(({ weak, ward }) => weak && (partial || margin >= ward))
    ? spellDamageDicePool({ ...shared, count: 1, bonus: 0 }) : []]
  const dice = leagueDice(state.random)
  if (state.request.breath) for (const group of pool) group.explosion = { from: 6, to: 6 }
  return { ...state, pool, damage: dice.roll(pool), random: dice.state }
}

export function rerollLeagueSpellDamage(state: LeagueSpellCast, group: number, die: number, face: number): LeagueSpellCast | undefined {
  if (state.receipt) return
  const rolled = rerollCombatDamage(state.hero, state.random, state.damage, state.pool, group, die, face)
  return rolled && { ...state, ...rolled }
}

// The default enemy pass (p. 4) is not a critical pass.
export function gasHalfDamage(state: LeagueSpellCast) {
  return state.request.spell === gasAttack && state.outcome === 'fail'
}

function spellImpacts(state: LeagueSpellCast, profile: Extract<CastProfile, { kind: 'damage' }>) {
  const margin = checkTotal(state) - profile.source.difficulty!
  const base = state.damage ? contextualDamageTotal({ ...state.damage, groups: state.damage.groups.slice(0, 1) }) ?? 0 : 0
  const weakness = state.damage ? contextualDamageTotal({ ...state.damage, groups: state.damage.groups.slice(1) }) ?? 0 : 0
  let offset = 0
  return profile.targets.map(({ id, kind, hp, weak, immune, ward, armor, reduction, half, resistant }, index) => {
    let assigned = base
    if (profile.bolts && state.damage) {
      const group = state.damage.groups[0]
      const end = offset + profile.bolts[index]
      assigned = contextualDamageTotal({ ...state.damage, groups: [{ ...group, dice: group.dice.slice(offset, end) }] }) ?? 0
      offset = end
    }
    const effectiveHp = kind === 'hero' && id === state.hero.id ? Math.max(0, hp - profile.cost.hp) : hp
    const automatic = state.outcome === 'pass' && !state.check && (!!profile.bolts || kind === 'ice' || !!profile.push && kind === 'hero')
    const partial = gasHalfDamage(state)
    const reached = partial || state.outcome !== 'fail' && (margin >= ward || automatic)
      && (!('launch' in profile && profile.launch) || margin >= profile.targets[0].ward)
    const affected = reached && (!immune || weak)
    // Alpha 6 p. 4 applies multipliers before flat Armor.
    const scaled = Math.floor((assigned + (weak ? weakness : 0)) / (half ? 2 : 1) / (partial ? 2 : 1))
    const resisted = resistant && state.damage ? (profile.bolts?.[index] ?? state.damage.groups[0].dice.length) + Number(weak) : 0
    const damage = !state.damage || !affected ? 0 : Math.max(0, scaled - (weak ? 0 : armor) - reduction - resisted)
    return { target: id, kind, hp: effectiveHp, damage, reached, affected, immune,
      rolled: assigned + (weak ? weakness : 0), scaled, armor: weak || !affected ? 0 : Math.min(Math.max(0, scaled), armor) }
  })
}

export function leagueSpellWardImpacts(state: LeagueSpellCast) {
  if (!state.outcome || !state.damage || !state.wardedAllies?.length) return
  const profile = leagueSpellResolutionProfile(state)
  if (profile?.kind !== 'damage' || !profile.available) return
  return { cost: profile.cost, hp: profile.resources.hp, hits: spellImpacts(state, profile).filter(({ target, kind, hp, damage }) =>
    kind === 'hero' && hp > 0 && damage > 0 && state.wardedAllies?.includes(target)) }
}

export function previewPush(encounter: GmEncounter, hero: PartyHero, allies: PartyHero[], profile: CastProfile) {
  if (profile.kind !== 'damage' || !profile.push) return
  const visible = { ...encounter, tokens: encounter.tokens.filter(token => token.publication?.visible !== false) }
  return pushSpellTargets({ encounter: visible, hero, allies }, profile.targets.map(({ kind, id }) =>
    ({ target: id, kind, affected: true })), profile.push).pushed
}

function pushSpellTargets(state: Pick<LeagueSpellCast, 'encounter' | 'hero' | 'allies'>,
  targets: Pick<ReturnType<typeof spellImpacts>[number], 'target' | 'kind' | 'affected'>[], maximum: number) {
  let encounter = state.encounter
  const pushed: SpellPush[] = []
  const origin = linkedToken(encounter, { type: 'hero', id: state.hero.id })
  if (!origin) return { encounter, pushed }
  const center = gmFootprintCenter(origin)
  const fallen = new Set(state.allies?.filter(({ fallen }) => fallen).map(({ id }) => id))
  const affected = targets.flatMap(({ target, kind, affected }) => {
    if (kind === 'ice') return []
    const token = affected && linkedToken(encounter, { type: kind === 'hero' ? 'hero' : 'creature', id: target })
    return token ? [{ target, kind, token, distance: gmMovementDistance(center, gmFootprintCenter(token)) }] : []
  }).sort((a, b) => b.distance - a.distance || a.token.id - b.token.id)
  // Move the farthest targets first so the same wave can push a line of creatures.
  for (const { target, kind, token } of affected) {
    const destination = leaguePushDestination(encounter, origin, token, maximum, fallen)
    if (!destination) continue
    pushed.push({ target, kind, ...destination })
    encounter = { ...encounter, tokens: encounter.tokens.map((entry) => entry.id === token.id ? { ...entry, ...destination.to } : entry) }
  }
  return { encounter, pushed }
}

export function applyLeagueSpellCast(state: LeagueSpellCast, wards: readonly WardReduction[] = [], battle?: LeagueBattle): LeagueSpellCast | undefined {
  const profile = leagueSpellResolutionProfile(state)
  if (!profile?.available || !state.outcome || state.receipt) return
  if (profile.kind === 'restoration') return applyRestoration(state, profile)
  if (profile.antimagic && state.outcome !== 'fail') return
  if (profile.kind === 'water') {
    const success = state.outcome !== 'fail'
    const mark = checkAccomplishment(state.check, success)
    const refund = !success && profile.sheet.countPerk('quality-assurance') > 0 ? Math.floor(profile.cost.mana / 2) : 0
    const encounter = success ? { ...state.encounter, tokens: profile.water.tokens } : state.encounter
    return { ...state, encounter: spendCastAction(state, encounter), hero: paySpellCost(state.hero, profile.resources, profile.cost, refund),
      receipt: { mana: profile.cost.mana, hp: profile.cost.hp, refund, damage: [], ...(success && { water: profile.water.change }),
        ...(profile.antimagic && { antimagic: true }), ...(mark && { mark }) } }
  }
  const { resources, sheet, cost } = profile
  const icePlan = state.outcome === 'fail' ? undefined : profile.icePlan
  const mark = checkAccomplishment(state.check, state.outcome !== 'fail')
  const successful = wards.filter(({ reduction }) => !!reduction)
  const conditions: SpellCondition[] = []
  const slowed: SpellRecipient[] = []
  const impacts = spellImpacts(state, profile)
  const guide = state.request.spell === 'guide'
  const limited = usesHitDice(state.request.spell)
    ? planHitDice(state.request.spell, state.encounter, state.request.targets, sheet.level + (state.request.effectSteps ?? 0), sheet.level >= 2 ? state.hero.id : undefined)
      .affected(state.benefit === 'effect', impacts.filter(hit => hit.affected).map(hit => hit.target))
    : undefined
  const asleep = state.request.spell === 'sleep' ? limited : undefined
  const recipients = impacts.flatMap(({ target, kind, affected }) => affected && kind !== 'ice' ? [{ target, kind }] : [])
  const counter = state.request.counter ? { enemy: state.request.targets[0], stopped: recipients.length > 0 } : undefined
  const dispelled = !counter && state.request.spell === 'dispel' && state.outcome !== 'fail' && battle
    ? dispelPlan(battle, state.hero.id, state.request, profile.targets, sheet.level + (state.request.effectSteps ?? 0))
      .filter(o => !o.host || recipients.some(r => r.kind === o.host?.kind && r.target === o.host.id)) : []
  const rust = 'rust' in profile && profile.rust && state.outcome !== 'fail' ? {
    targets: profile.rust.selection.targets.filter(id => recipients.some(r => r.kind === 'hero' && r.target === id)),
    enemies: profile.rust.selection.enemies.filter(id => recipients.some(r => r.kind === 'enemy' && r.target === id)),
    objects: profile.rust.selection.objects,
  } : undefined
  const glow = isGlow(state.request.spell) && profile.mode !== 'damage' && recipients.length ? { spell: state.request.spell, recipients } : undefined
  const tempo = state.request.spell === 'levitate' ? { levitate: true as const, feet: liftFeet(state.request), recipients }
    : state.request.spell === 'tempo' ? { feet: tempoFeet(state.request), recipients } : undefined
  const disguises = state.request.guise && assignGuise(state.encounter, [state.hero, ...state.allies ?? []], state.request.guise,
    recipients.map(({ target, kind }) => ({ id: target, kind })))
  const shrunk = state.request.spell === 'shrink' ? recipients : undefined
  const voice = voiceSpell(state.request.spell) ? state.request.spell : undefined
  const speakers = voice ? recipients.filter(r => r.kind === 'enemy').map(r => r.target) : undefined
  const doomed = state.request.spell === 'doom' ? recipients : undefined
  const guidedTargets = guide ? impacts.filter(hit => hit.affected && hit.kind === 'enemy').map(hit => hit.target) : []
  const launched = 'launch' in profile && profile.launch && impacts[0]?.reached
    ? resolveLaunch(state.encounter, profile.launch, impacts[0].rolled) : undefined
  const moved = profile.push ? pushSpellTargets(state, impacts, profile.push) : undefined
  for (const { target, kind, to } of moved?.pushed ?? []) {
    const participant = { id: target, type: kind === 'hero' ? 'hero' as const : 'creature' as const }
    const before = linkedToken(state.encounter, participant)
    const after = linkedToken(moved!.encounter, participant)
    if (before && after) recordLeagueTravel(before, after, [to])
  }
  const iceDamage = impacts.flatMap(({ target, kind, hp, damage }) => kind === 'ice' && damage > 0
    ? [{ target, hpLost: Math.min(hp, damage), broken: damage >= hp }] : [])
  const summaries: DamageSummary[] = []
  const dice = leagueDice(state.random)
  const hits: SpellReceipt['damage'] = impacts.flatMap(({ target, kind, hp, damage, affected, immune, reached, rolled, scaled, armor }) => {
    if (kind === 'ice') return []
    const reduction = kind === 'hero' ? leagueWardReduction(successful.find((ward) => ward.target === target)?.reduction) : 0
    const baseDamage = Math.max(0, damage - reduction)
    const precision = battle && kind === 'enemy' && baseDamage ? lethalPrecision(battle, target) : 0
    const dealt = baseDamage + precision
    const hpLost = Math.min(hp, dealt)
    if (state.damage) summaries.push({ ...damageSummary(rolled, armor, dealt, !reached), ...(precision && { precision }), ...(scaled !== rolled && { scaled }) })
    if (affected && !immune && hp > hpLost && profile.mode !== 'damage' && state.request.spell === 'freeze' && !icePlan) slowed.push({ target, kind })
    if (kind === 'enemy' && limited?.includes(target)) conditions.push({ target, kind, condition: asleep ? 'unconscious' : 'paralyzed' })
    const shock = state.request.spell === shockAttack && checkTotal(state) - profile.source.difficulty! >= 5
    const status = isAffliction(state.request.spell) || elementalCondition(state.request.spell) || state.request.spell === 'burn'
      || (doomed || state.request.spell === 'light') && state.benefit === 'effect'
    if (affected && !immune && hp > hpLost && (shock || status && (profile.mode !== 'damage' || state.maintenance && state.request.spell === 'light'))) {
      const criticalEffect = shock || state.benefit === 'effect'
      const condition = state.request.spell === 'light' ? 'blinded' : doomed ? 'vulnerable' : isAffliction(state.request.spell) ? afflictions[state.request.spell]
        : state.request.spell === 'burn' || state.request.spell === 'frostburn' ? 'burning' : criticalEffect ? 'paralyzed' : 'dazed'
      const hero = state.hero.id === target ? state.hero : state.allies?.find(({ id }) => id === target)
      const recipient = kind === 'hero'
        ? { type: 'hero' as const, id: target, name: '', participant: hero && leagueCombatHero(hero), form: gmHeroForm(state.encounter, target) }
        : { type: 'creature' as const, id: target, name: '', participant: state.encounter.enemies.find(({ id }) => id === target) }
      if (!gmRecipientImmune(recipient, condition)) {
        const strongFire = kind === 'enemy' && state.request.spell === 'burn' &&
          existingSpellFire(state.encounter, target, state.hero.id)?.die === 6
        conditions.push(condition === 'burning' ? { target, kind, condition, die: criticalEffect || strongFire ? 6 : 4,
          ...(state.request.spell === 'frostburn' && { frostburn: true }) } : { target, kind, condition })
      }
    }
    const woke = kind === 'enemy' && hpLost > 0 && hpLost < hp && sleepRounds(state.encounter.enemies.find(enemy => enemy.id === target))
    const drain = state.request.spell === 'leech' && affected && (profile.mode !== 'damage' || !!state.maintenance
      || battle && leechActive(battle, state.hero.id, target, kind === 'hero'))
    const aged = drain && hpLost ? hpLost + dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0] : undefined
    return [{ target, hpLost, ...(drain && { drained: 0, aged }), ...(woke && { woke: true as const }), ...(kind === 'enemy' && hpLost > 0 && hpLost === hp && { defeated: true as const }), ...(reached && immune && !affected && { immune: true as const }), ...(kind === 'hero' && { kind }) }]
  })
  const ashes = 'weapons' in profile && profile.weapons?.flatMap(({ enemy, item }) =>
    recipients.some(r => r.kind === 'enemy' && r.target === enemy) ? [{ enemy, item }] : [])
  const changed = state.request.spell === 'polymorph' && state.request.hostile ? impacts.filter(hit => hit.affected) : []
  const enemyForms = changed.filter(hit => hit.kind === 'enemy').map(hit => hit.target)
  const forms = changed.filter(hit => hit.kind === 'hero').map(hit => hit.target)
  let board = icePlan ? { ...state.encounter, tokens: icePlan.tokens } : launched?.encounter ?? moved?.encounter ?? state.encounter
  if (ashes && ashes.length) board = { ...board, enemies: board.enemies.map(enemy => {
    const weapon = ashes.find(w => w.enemy === enemy.id)
    return weapon ? { ...enemy, brokenWeapon: weapon.item } : enemy
  }) }
  if (changed.length) {
    const { beast, variant, effectSteps } = state.request
    const limit = formLevel(sheet, effectSteps)
    const foes = planEnemyForms(board, enemyForms, beast!, limit, variant)
    const transformed = foes && planForms(foes, [state.hero, ...state.allies ?? []], forms, beast!, limit, variant)
    if (!transformed) return
    board = transformed
  }
  const cloud = ('portal' in profile && profile.portal) || (isSpellField(state.request.spell) && profile.mode !== 'damage' && state.outcome !== 'fail'
    ? castField(board, state.hero.id, state.request.spell, fieldFootprint(state.encounter, state.hero.id, state.request),
      !!state.request.focus, state.benefit === 'effect', state.request.source, sheet.level + (state.request.effectSteps ?? 0),
      state.request.mirage && { ...state.request.mirage, witnesses: recipients.map(r => r.target) }) : undefined)
  const earth = 'earth' in profile && profile.earth && state.outcome !== 'fail' ? profile.earth : undefined
  if (earth) board = { ...board, tokens: earth.tokens, relief: earth.relief }
  const dispersed = state.request.spell === 'gust' && state.outcome !== 'fail'
    ? disperseGas(board, fieldFootprint(state.encounter, state.hero.id, state.request)) : board
  const cleared = dispersed !== board
  const summons = 'summons' in profile && profile.summons && state.outcome !== 'fail' ? profile.summons : undefined
  board = summons?.encounter ?? cloud?.encounter ?? dispersed
  const element = 'move' in profile ? profile.move.element : state.request.breath ? sheet.draconicElement || undefined : gmSpellDamageType(state.request.spell)
  let encounter = hits.reduce((current, { target, hpLost, kind }) => kind === 'hero' ? current
    : patchGmEnemy(current, target, (enemy) => resolveEnemyDeath(enemy, { ...(hpLost ? wakeSleeper(enemy) : enemy), hp: enemy.hp - hpLost }, state.request.spell === 'disintegrate' ? 'fire' : element)), board)
  if (hits.some(hit => hit.kind !== 'hero' && hit.hpLost && encounter.enemies.some(e => e.id === hit.target && e.conjured?.spell === 'beast'))) {
    encounter = { ...encounter, enemies: encounter.enemies.map(e => e.conjured?.spell === 'beast' &&
      hits.some(hit => hit.kind !== 'hero' && hit.target === e.id && hit.hpLost) ? { ...e, hp: 0 } : e) }
  }
  const splits: number[] = []
  if (state.outcome !== 'fail' && profile.damage && element === 'shock') {
    for (const { target, kind, reached } of impacts) {
      if (kind !== 'enemy' || !reached) continue
      const split = splitLeagueJelly(encounter, target)
      if (!split) continue
      encounter = split
      splits.push(target)
    }
  }
  const refund = !state.maintenance && sheet.countPerk('quality-assurance') > 0 && !icePlan && !iceDamage.length && !conditions.length
    && !counter?.stopped && !dispelled.length && !(ashes && ashes.length) && !summons && !rust && !launched && !earth && !glow && !cloud && !cleared && !changed.length && !disguises?.length && !shrunk?.length && !speakers?.length && !doomed?.length && !tempo?.recipients.length && !guidedTargets.length && !slowed.length && !moved?.pushed.length && !splits.length && hits.every(({ hpLost, drained }) => hpLost === 0 && drained === undefined) ? Math.floor(cost.mana / 2) : 0
  const paid = state.request.breath || 'move' in profile ? state.hero : paySpellCost(state.hero, resources, cost, refund)
  const takeDamage = (ally: PartyHero) => {
    const hit = hits.find(({ kind, target }) => kind === 'hero' && target === ally.id)
    if (!hit?.hpLost) return ally
    const target = leagueCombatHero(ally)
    return recordLeagueCombatHero(ally, { ...target, hp: Math.max(0, (target.hp ?? 0) - hit.hpLost) })
  }
  let hero = takeDamage(paid)
  if (!hero.fallen && !(battle && doomActive(battle, hero.id)) && hits.some(hit => hit.drained !== undefined)) {
    // Tap reduces the ceiling first. Round down separately for each recipient.
    const { hp, maxHp } = currentResources(sheet, hero.choices.tracking)
    let recovered = 0
    for (const hit of hits) {
      if (hit.drained === undefined || hp == null || maxHp == null) continue
      hit.drained = Math.min(Math.floor(hit.hpLost / 2), Math.max(0, maxHp - hp - recovered))
      recovered += hit.drained
    }
    if (recovered && hp) hero = { ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, hp: hp + recovered } } }
  }
  return { ...state, random: dice.state, hero, removedMagic: dispelled.length ? dispelled : undefined, allies: state.allies?.filter(({ id }) => id !== state.hero.id).map(takeDamage),
    encounter: spendCastAction(state, damageLeagueIce(encounter, new Map(iceDamage.map(({ target, hpLost }) => [target, hpLost])))),
    receipt: { mana: state.maintenance ? 1 + state.request.damageSteps : cost.mana, hp: cost.hp, refund, damage: hits,
      ...(state.request.breath && { breath: state.request.breath }),
      ...('move' in profile && { beastArea: profile.move.id }),
      ...(summons && { summons: summons.receipt }), ...(cloud && { cloud: cloud.receipt }), ...(cleared && { dispersed: true as const }),
      ...(rust && { rust }), ...(launched && { launch: launched.receipt }), ...(earth && { earth: earth.change }),
      ...(disguises?.length && { disguises, ...(state.benefit === 'effect' && { continual: true as const }) }),
      ...(shrunk && { shrunk, ...(state.benefit === 'effect' && { shrinkCountdown: true as const }) }),
      ...(counter && { counter }), ...(dispelled.length && { dispelled: dispelled.map(o => o.spell) }), ...(ashes && ashes.length && { ashes }), ...(speakers?.length && { speakers, voice, ...(soundSpell(voice) && state.benefit === 'effect' && { continual: true as const }) }), ...(glow && { glow }), ...(doomed && { doomed }), ...(tempo && { tempo }),
      ...(enemyForms.length && { enemyForms, enemyBeast: state.request.beast }), ...(forms.length && { forms }),
      ...(asleep && { asleep }),
      ...(isAffliction(state.request.spell) && state.benefit === 'effect' && conditions.length && { continual: true as const }),
      ...(guide && { guided: guidedTargets, guideRounds: state.benefit === 'effect' ? 6 : 1 }),
      ...(summaries.length && { damageSummary: summaries }), ...(iceDamage.length && { iceDamage }),
      ...(mark && { mark }), ...(profile.antimagic && { antimagic: true }), ...(successful.length && { wards: successful }), ...(icePlan && { water: icePlan.change }),
    ...(conditions.length && { conditions }), ...(slowed.length && { slowed }), ...(moved && { pushed: moved.pushed }),
    ...(splits.length && { splits }) } }
}

type CastProfile = NonNullable<ReturnType<typeof leagueSpellProfile> | ReturnType<typeof leagueBreathProfile> | ReturnType<typeof leagueBeastProfile>>

function spendCastAction(state: LeagueSpellCast, encounter: GmEncounter) {
  return state.reaction || state.maintenance || state.request.quickening || state.request.breath?.cost === 'move' ? encounter : { ...encounter, acted: {
    heroIds: [...encounter.acted?.heroIds ?? [], state.hero.id], enemyIds: encounter.acted?.enemyIds ?? [],
  } }
}

function paySpellCost(hero: PartyHero, resources: CastProfile['resources'], cost: CastProfile['cost'], refund: number): PartyHero {
  const tracking = { ...hero.choices.tracking, ...(cost.hp > 0 && resources.hp !== null && tapResourcePatch(resources.hp, hero.choices.tracking, cost.hp)),
    ...(cost.mana > 0 && resources.mana !== null && { mana: resources.mana - cost.mana + refund }) }
  return { ...hero, choices: { ...hero.choices, tracking }, ...(tracking.hp === 0 && { fallen: true as const }) }
}

function applyRestoration(state: LeagueSpellCast, profile: Extract<CastProfile, { kind: 'restoration' }>): LeagueSpellCast | undefined {
  if (state.outcome !== 'pass' || !!profile.healing !== !!state.damage) return
  const { targets, restoration, cost, resources, life, ward, enflesh, fade, blink, bless, forms, focusMana } = profile
  if (profile.gear) {
    const paid = paySpellCost(state.hero, resources, cost, 0)
    const result = planGearSpell(state.encounter, paid, state.allies ?? [], state.request)
    if (!result) return
    const mutate = (member: PartyHero) => member.id === result.owner.id ? result.owner : member
    return { ...state, hero: mutate(paid), allies: state.allies?.filter(h => h.id !== paid.id).map(mutate),
      encounter: spendCastAction(state, result.encounter), receipt: { gear: result.receipt,
        ...(result.receipt.animated && { summons: { spell: 'animate' as const, ids: result.receipt.animated } }), mana: cost.mana, hp: cost.hp, refund: 0, damage: [] } }
  }
  const scheduledLife: LifeFocus | undefined = life && state.request.focus
    ? { spell: 'life', targets: targets.map(({ id }) => id), healing: state.damage } : undefined
  const healed: NonNullable<SpellReceipt['restored']> = []
  const revived: number[] = []
  const restore = (hero: PartyHero) => {
    if (forms || state.request.willing || bless || blink || fade || ward || enflesh || !!hero.fallen !== life || !targets.some(({ id }) => id === hero.id)) return hero
    if (life) {
      if (scheduledLife) return hero
      const result = resolveLeagueLife(hero, state.damage)
      if (result.revival) {
        healed.push(result.revival)
        revived.push(hero.id)
      }
      return result.hero
    }
    const sheet = deriveCharacter(hero.choices)
    const tracker = hero.choices.tracking
    const paralysisFromPoison = restoration.includes('sickened') && hero.sickness?.some(({ sicknessDamage }) => sicknessDamage?.paralysis === true)
    const tracking = { ...tracker, conditions: tracker?.conditions?.filter(({ id }) => !restoration.includes(id) && !(paralysisFromPoison && id === 'paralyzed')) }
    const { hp, maxHp } = currentResources(sheet, tracking)
    if (maxHp === null || !hp) return hero
    healed.push({ target: hero.id, hp: 0 })
    return { ...hero, choices: { ...hero.choices, tracking },
      ...(restoration.includes('sickened') && { sickness: undefined }) }
  }
  return { ...state, scheduledLife,
    ...(ward && { ward: { caster: state.hero.id, source: state.request.source, targets: targets.map(({ id }) => id) } }),
    hero: restore(paySpellCost(state.hero, resources, { ...cost, mana: cost.mana + focusMana }, 0)),
    allies: state.allies?.filter(({ id }) => id !== state.hero.id).map(restore),
    encounter: spendCastAction(state, forms || state.encounter), receipt: { mana: cost.mana + focusMana, hp: cost.hp, refund: 0, damage: [],
      ...(profile.rust ? { rust: profile.rust.selection } : isGlow(state.request.spell) ? { glow: { spell: state.request.spell,
        recipients: targets.map(({ id }) => ({ kind: 'hero' as const, target: id })) } }
        : state.request.guise ? { disguises: assignGuise(state.encounter, [state.hero, ...state.allies ?? []], state.request.guise, targets) }
        : state.request.spell === 'shrink' ? { shrunk: targets.map(({ id }) => ({ kind: 'hero' as const, target: id })) }
        : state.request.spell === 'tempo' || state.request.spell === 'levitate' ? { tempo: {
        ...(state.request.spell === 'levitate' ? { levitate: true as const, feet: liftFeet(state.request) } : { feet: tempoFeet(state.request) }),
        recipients: targets.map(({ id }) => ({ kind: 'hero' as const, target: id })) } }
        : state.request.willing ? { conditions: targets.map(({ id }) => ({ kind: 'hero' as const, target: id, condition: 'berserk' as const })) }
        : forms ? { forms: targets.map(({ id }) => id) } : bless ? { blessed: targets.map(({ id }) => id) } : blink ? { blink: targets.map(({ id }) => id) } : fade ? { faded: targets.map(({ id }) => id) } : enflesh ? { depetrified: targets.map(({ id }) => id) } : { restored: healed }),
      ...(focusMana > 0 && { focusMana }), ...(life && { revived }) } }
}
