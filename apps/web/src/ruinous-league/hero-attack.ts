import type { RecoveredCopy } from './recovered-gear'
import { gaseous } from './potion-time'
import { potionInvisible } from './potion-time'
import { landTar } from './tar'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { beastSizeAllows, landBeastMove, requiresHold, type BeastResult } from './beast-strike'
import { formAttacks } from './spell-form'
import { damageSummary, type DamageSummary } from './damage-summary'
import { sleepRounds, wakeSleeper } from './spell-sleep'
import { resolveEnemyDeath } from '@vagabond/domain/gm-remains'
import { leagueSensesInvisible } from './enemy-perception'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { BlastHit } from './flask-area'
import { flaskItem, flaskContact, flaskSource, holyTarget, physicalSource, type Flask, type FlaskSource } from './alchemy-flask'
import { planStudy } from '@vagabond/domain/sheet-study'
import { damageDie, damageRollText, potencyBonus } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import { skills } from '@vagabond/domain/choices'
import type { Purchase, Skill } from '@vagabond/domain/choices'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { equipInHand, handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'
import { gmVerticalSeparation, gmActionCellDistance, gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { sensesBeing, type Perception } from './hero-senses'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmFlankers, gmOpposingTokens } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { contextualDamageTotal, spellDamageDicePool, structuredAttackPool } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult, QuickDieConfig } from '@vagabond/domain/quick-roll'
import type { PartyHero } from './party-save'
import { leagueDice } from './league-dice'
import { awardCritical, checkAccomplishment, rerollCombatDamage } from './combat-dice'
import { displacedTarget, rollTargetCheck, targetTotal, type TargetRoll } from './displacement'
import type { CombatAccomplishment } from './expedition-xp'
import { damageLeagueIce, leagueIceArmor } from './spell-water'
import { damageLeagueDoor } from './doors'
import { splitLeagueJelly } from './enemy-division'
import { inFog } from './spell-field'
import { leagueCombatHero } from './combat-hero'
import { leagueCombatTerrain, leagueDifficultFooting, leagueHeroInAntimagic } from './enemy-antimagic'
import { forgeToken } from './spell-forge'
import { leaveBrokenGear, corrodeLeagueWeapon, leagueCorrodesOnContact } from './combat-corrosion'
import type { CorrosionRoll } from './combat-corrosion'
import { validExpeditionStock } from './expedition-stock'
import { guided } from './spell-guide'
import { leagueReadyImbue } from './hero-imbue'
import { recordLeagueRoundCondition } from './combat-conditions'

type DamageSource = FlaskSource | 'blunt' | 'pierce' | 'slash'
export type AttackRequest = { weapon: string; skill: Skill; target: number; source: DamageSource; ammunition?: string; ice?: true; door?: true; web?: true; thrown?: true;
  mark?: true; rage?: true; imbue?: true; dustedKnuckle?: true }
type AttackOutcome = 'pass' | 'fail' | 'critical'
type AttackBenefit = 'luck' | 'damage'
export type ThrownWeapon = { shed?: true; preserved?: RecoveredCopy; item: Purchase; x: number; y: number }

export type LeagueWeaponAttack = {
  encounter: GmEncounter; hero: PartyHero; request: AttackRequest; random: number
  comboBonus?: 'bite' | 'rend' | 'claws'
  reaction?: true
  sneakUnavailable?: true
  marked?: true
  displacement?: number
  flanked?: true
  steady?: true
  sight?: Perception
  valor?: true
  ungarmax?: true
  check?: QuickDiceResult; damage?: QuickDiceResult; pool?: QuickDieConfig[]
  outcome?: AttackOutcome; benefit?: AttackBenefit; receipt?: {
    dice?: { check: QuickDiceResult; difficulty: number; displacement?: number; damage?: QuickDiceResult; critical?: true }
    beast?: BeastResult; woke?: true; brokeCharm?: true; damageSummary?: DamageSummary; strike?: { hero: number; target: number; hit: boolean; immune: boolean; source?: DamageSource }; hpLost: number; defeated: boolean; mark?: CombatAccomplishment;
    ice?: true; door?: true; web?: true; split?: number; corrosion?: CorrosionRoll[]; sneak?: number; thrown?: ThrownWeapon;
    imbue?: { spell: string; mana: number; passed: boolean }; flanked?: true; haymaker?: true; flask?: Flask; bound?: true; eureka?: true; blast?: BlastHit[] }
}

export function leagueEquippedWeapons(hero: PartyHero, includeTwoHanded = false) {
  return deriveCharacter(hero.choices).gear.equipped.filter(({ grip }) => includeTwoHanded || grip === '1h')
    .map(({ line, copy }) => `${line.key}-${copy}`)
}

export function leagueSecondWeapon(before: PartyHero, after: PartyHero, request: AttackRequest) {
  const weapons = leagueEquippedWeapons(before)
  if (weapons.length !== 2 || !weapons.includes(request.weapon)) return
  const remaining = leagueEquippedWeapons(after)
  // Throwing copy 1 renumbers copy 2 in the inventory.
  if (request.thrown && remaining.length === 1) return remaining[0]
  return remaining.find((id) => id !== request.weapon && weapons.includes(id))
}

export function leagueThrowableWeapons(hero: PartyHero, sheet = deriveCharacter(hero.choices)) {
  const { choices } = hero
  const { gear } = sheet
  const throwable = (line: typeof gear.lines[number]) => flaskItem(line.item.id) || !!itemById.get(line.item.id)?.weapon && !line.item.consumable
    && validExpeditionStock([{ id: line.item.id, metal: line.metal?.id, quantity: 1 }])
  const held = gear.equipped.flatMap(({ line, copy }) => {
    if (!throwable(line) || gear.ritualDagger?.line === line && gear.ritualDagger.copy === copy) return []
    const attack = gear.attacks.find(({ id }) => id === `${line.key}-${copy}`)
    return attack?.properties.some(({ id, active }) => id === 'thrown' && active) ? [{ attack, line, copy, drawnChoices: undefined }] : []
  })
  const loadout = handLoadout(choices, gear)
  const free = handIds.find((hand) => !loadout[hand])
  if (!free) return held
  const carried = gear.lines.flatMap((line) => {
    if (!line.carried || !line.item.weapon?.properties.includes('thrown') || held.some((entry) => entry.line === line) || !throwable(line)) return []
    const option = handChoices(gear, loadout, free, line.key).find((choice) => choice.kind === 'weapon' && choice.hands === 1
      && !(gear.ritualDagger?.line === line && gear.ritualDagger.copy === choice.copy))
    if (option?.kind !== 'weapon') return []
    const drawnChoices = { ...choices, ...equipInHand(loadout, free, option) }
    const drawn = deriveCharacter(drawnChoices).gear
    const attack = drawn.attacks.find(({ id }) => id === `${line.key}-${option.copy}`)
    return attack?.properties.some(({ id, active }) => id === 'thrown' && active) ? [{ attack, line, copy: option.copy, drawnChoices }] : []
  })
  return [...held, ...carried]
}

// Resolve a temporary draw for shared GM animation without equipping it in the save.
export function leagueThrowAppearance(hero: PartyHero, weapon: string): PartyHero {
  const option = leagueThrowableWeapons(hero).find(({ attack }) => attack.id === weapon)
  return option?.drawnChoices ? { ...hero, choices: option.drawnChoices } : hero
}

export function leagueShotBlock(terrain: GmEncounter, actor: GmToken, target: GmToken, reach: number | null, ice = false) {
  const origins = gmFootprintCells(actor)
  const visible = gmSquareVisibility(terrain, ice)
  let inRange = false
  for (const cell of gmFootprintCells(target)) {
    for (const origin of origins) {
      if (reach !== null && gmActionCellDistance([origin], cell, undefined, gmVerticalSeparation(actor, target)) > reach) continue
      inRange = true
      if (visible(origin, cell)) return
    }
  }
  return inRange ? 'blocked' : 'range'
}


export function leagueThrowBand(terrain: GmEncounter, actor: GmToken, target: GmToken, attack: { notes: readonly { id: string }[] }, ice = false) {
  if (!leagueShotBlock(terrain, actor, target, rangeLimits.near, ice)) return 'near'
  return attack.notes.some(({ id }) => id === 'knife-juggler') ? 'far' : 'hindered'
}

function attackProfile(encounter: GmEncounter, hero: PartyHero, request: AttackRequest, reaction?: true, flanked?: true, steady?: boolean, sense?: Perception) {
  // Derive the bonus through the sheet's weapon pipeline. Imported sheet
  // Focus is independent of paying to aim in this encounter.
  const source = hero.choices
  const id = 'ability-sharpshooter'
  const concentration = source.tracking?.concentration ?? []
  const choices = !!steady === concentration.includes(id) ? source : { ...source, tracking: { ...source.tracking,
    concentration: steady ? [...concentration, id] : concentration.filter(c => c !== id) } }
  const sheet = deriveCharacter(choices)
  const thrown = request.thrown ? leagueThrowableWeapons(hero, sheet).find(({ attack }) => attack.id === request.weapon) : undefined
  const beast = request.weapon.startsWith('beast-')
  if (beast && (request.thrown || request.imbue || request.ammunition || request.dustedKnuckle || leagueHeroInAntimagic(encounter, hero.id))) return
  const form = gmHeroForm(encounter, hero.id)
  if (form && !beast && !form.profileId.startsWith('ape') && !leagueHeroInAntimagic(encounter, hero.id)) return
  const natural = beast ? formAttacks(encounter, hero, sheet).find(a => a.id === request.weapon) : undefined
  const move = natural?.move
  const attack = request.thrown ? thrown?.attack : beast ? natural : sheet.gear.attacks.find(({ id }) => id === request.weapon)
  const skill = attack?.skills.find(({ id }) => id === request.skill)
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  if (!attack || skill?.difficulty == null || !encounter.heroIds.includes(hero.id) || !reaction && encounter.acted?.heroIds.includes(hero.id)
    || hero.fallen || !currentResources(sheet, choices.tracking).hp || active.has('incapacitated') || active.has('charmed')
    || choices.tracking?.wildShape || attack.mechanics.damage.countdown || encounter.grid?.mode === 'hex') return
  const printed = request.dustedKnuckle ? attack.mechanics.alternative : attack.mechanics.damage
  if (!printed || request.dustedKnuckle && skill.id !== 'brawl') return
  const actor = linkedToken(encounter, { type: 'hero', id: hero.id })
  if ([request.ice, request.door, request.web].filter(Boolean).length > 1) return
  const terrain = leagueCombatTerrain(encounter)
  const attackObject = request.ice || request.door || request.web
  if (request.imbue && (attackObject || !leagueReadyImbue(hero, request.weapon))) return
  const object = attackObject ? terrain.tokens.find(({ id, spellIce, doorDurability, spiderWeb, publication }) =>
    id === request.target && (request.ice ? spellIce : request.door ? doorDurability : spiderWeb) && publication?.visible !== false) : undefined
  const durability = object?.spiderWeb ? { hp: object.spiderWeb.hp, armor: 1 }
    : object?.spellIce ? { hp: object.spellIce.hp, armor: leagueIceArmor } : object?.doorDurability
  const foe = attackObject ? object && durability && { id: object.id, ...durability, conditions: [], profileId: undefined }
    : encounter.enemies.find(({ id }) => id === request.target)
  const target = object ?? linkedToken(encounter, { type: 'creature', id: request.target })
  if (!actor || !foe || !target || foe.hp <= 0 || !object && !gmOpposingTokens(actor, target)) return

  const reduce = (roll: typeof printed) => actor.shrunk && !actor.shrunk.compressed && (roll.die || roll.steps)
    ? { ...roll, steps: (roll.steps ?? 0) - 1 } : roll
  const damage = reduce(printed)
  const criticalDamage = attack.criticalDamage && reduce(attack.criticalDamage)
  const sight = request.door ? { ...terrain, tokens: terrain.tokens.filter((token) => token !== object) } : terrain
  if (leagueShotBlock(sight, actor, target, thrown ? null : attack.rangeFeet, !!request.ice)) return
  const close = gmActionDistance(actor, target) <= rangeLimits.close
  const ranged = !!thrown || beast && attack.closeHindered || skill.id === 'ranged' || !!attack.mechanics.ammunition
  const throwBand = thrown && leagueThrowBand(sight, actor, target, attack, !!request.ice)
  const conditions: readonly GmCondition[] = foe.conditions
  const equipped = sheet.gear.equipped.find(({ line, copy }) => line.key + '-' + copy === attack.id)
  const weapon = thrown?.line ?? equipped?.line
  const flask = flaskItem(weapon?.item.id) ? weapon.item.id : undefined
  if (flask ? request.source !== flaskSource(flask) : !physicalSource(request.source)) return
  if (flask === 'levin-shell' && (attackObject || request.imbue)) return
  const noDamage = flask === 'tanglefoot-bag' || flask === 'thunderstone' || flask === 'dwarfblind-stone' || !!natural && !natural.mechanics.damage.base
  if (attackObject && noDamage || requiresHold(move) && !conditions.includes('restrained')
    || move === 'web' && (encounter.tokens.length >= gmLimits.tokens || 'effects' in foe && foe.effects?.some(e => e.webSource !== undefined))
    || move === 'tongue' && !beastSizeAllows(encounter, actor, target, move)) return
  const perceived = sensesBeing(encounter, hero.id, target, sense, active.has('blinded'))
  const fog = inFog(encounter, actor, target)
  const throughFog = fog && perceived && sensesBeing(encounter, hero.id, target, sense, active.has('blinded'), true)
  const guidance = !attackObject && !active.has('blinded') && guided(encounter, foe.id)
  const participant = leagueCombatHero(hero)
  const actorTerrain = leagueDifficultFooting(terrain, actor, participant)
  const targetTerrain = leagueDifficultFooting(terrain, target)
  const favor = Number(guidance) + Number(flanked || targetTerrain || conditions.some((id) => ['vulnerable', 'blinded', 'incapacitated', 'unconscious', 'restrained', 'paralyzed'].includes(id))
    || !ranged && conditions.includes('prone')) + Number((active.has('invisible') || potionInvisible(hero)) && !leagueSensesInvisible(foe, target, actor))
  const exposed = !sheet.countPerk('situational-awareness') && !attack.properties.some(p => p.id === 'cleave' && p.active)
    && gmFlankers(encounter, actor, [participant]).length > 0
  const hinder = Number(exposed || actorTerrain || active.has('vulnerable') || conditions.includes('invisible') && !perceived)
    + Number(active.has('confused')) + Number(ranged && attack.closeHindered && close)
    + Number(throwBand === 'hindered') + Number(fog && !throughFog)

  const ammo = attack.mechanics.ammunition
  const ammunition = ammo && (request.ammunition
    ? ammo.find(({ item }) => item.id === request.ammunition)
    : ammo.find(({ item }) => item.ammunition?.container) ?? ammo[0])
  const spent = flask ? weapon : thrown?.line ?? (ammunition && !ammunition.item.ammunition?.container
    ? sheet.gear.lines.find(({ item, carried }) => item.id === ammunition.item.id && carried > 0) : undefined)
  if (ammo && !ammunition || ammunition && !ammunition.item.ammunition?.container && !spent) return

  const defense = flask === 'holy-water' && !holyTarget(encounter.enemies.find(e => !attackObject && e.id === foe.id))
    ? { weak: false, immune: true } : noDamage ? { weak: false, immune: false } : weaponDefense(foe.profileId, request.source, weapon?.metal?.id,
    !!weapon?.item.relic || sheet.gear.enchantments.has(attack.id) || beast && sheet.features.some(f => f.id === 'druid-savagery') || attack.notes.some(({ id }) => id === 'weapon-bonus'),
    attack.notes.some(({ id }) => id === 'silver' || id === 'blessed-weapon'))
  if (!defense) return
  const sneak = !attackObject && attack.id !== 'unarmed' && (attack.skills.some(({ id }) => id === 'finesse' || id === 'ranged')
    || attack.properties.some(({ id, active }) => id === 'keen' && active)) ? sheet.sneakAttackDice : undefined
  return { sheet, attack, move, flask, equipped, noDamage, damage, criticalDamage, foe, skill, active, spent, thrown, target, sneak, defense, actorTerrain, targetTerrain, fog, throughFog, edgeBalance: favor - hinder, meleeContact: close && !ranged,
    autoCritical: !thrown && close && conditions.includes('unconscious') }
}

function weaponDefense(profileId: string | undefined, source: DamageSource, metal: string | undefined, relic: boolean, silvered: boolean) {
  const profile = gmReferenceProfileById.get(profileId ?? '')?.stats
  const matches = (entry: string) => {
    if (!physicalSource(source)) return entry === source
    if (entry === source || entry === 'physical') return true
    if (entry === 'physical from non-relics') return !relic
    if (entry === 'silvered weapons') return metal === 'silver' || silvered
    if (entry === 'adamant weapons') return metal === 'adamant'
    if (['blunt', 'pierce', 'slash'].includes(entry)) return false
    return /\b(?:physical|weapons?|blunt|pierce|slash)\b/.test(entry) ? undefined : false
  }
  const flags = (text?: string) => (text ?? '').toLowerCase().split(/[,;]\s*/).map((entry) => matches(entry.trim()))
  const weak = flags(profile?.Weak)
  const immune = flags(profile?.Immune)
  if (weak.includes(undefined) || immune.includes(undefined)) return
  return { weak: weak.includes(true), immune: immune.includes(true) }
}

export function beginLeagueWeaponAttack(encounter: GmEncounter, hero: PartyHero, request: AttackRequest, random: number, reaction?: true,
  sneakUnavailable?: true, bonuses?: { sight?: Perception; steady?: boolean; comboBonus?: LeagueWeaponAttack['comboBonus']; marked?: boolean; valor?: boolean; flanked?: boolean; ungarmax?: boolean }): LeagueWeaponAttack | undefined {
  if (gaseous(hero) || !attackProfile(encounter, hero, request, reaction)) return
  return { encounter, hero, request, random: random || 1, reaction, sneakUnavailable,
    ...(bonuses?.sight && { sight: bonuses.sight }), ...(bonuses?.steady && { steady: true }), ...(bonuses?.comboBonus && { comboBonus: bonuses.comboBonus }), ...(bonuses?.ungarmax && { ungarmax: true }), ...(bonuses?.flanked && { flanked: true }), ...(bonuses?.marked && { marked: true }), ...(bonuses?.valor && { valor: true }) }
}

function criticalStat({ sheet, skill }: NonNullable<ReturnType<typeof attackProfile>>) {
  return sheet.stats.find(({ id }) => id === skills[skill.id].stat)?.value ?? 0
}

export function leagueWeaponPreview(state: LeagueWeaponAttack) {
  if (state.request.ice || state.request.door || state.request.web) return
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction, state.flanked, state.steady, state.sight)
  const difficulty = profile?.skill.difficulty
  if (!profile || difficulty == null) return
  const roll = state.check?.groups[0]
  const passed = state.comboBonus === 'bite' ? state.outcome === 'pass' || undefined : roll && (profile.autoCritical || targetTotal(state) >= difficulty)
  // Only a connecting blow reveals this defense, even when choosing a critical benefit.
  const immune = !!passed && profile.defense.immune && !profile.defense.weak
  const damage = damageRollText({ ...profile.damage, bonus: (profile.damage.bonus ?? 0) + (state.flanked ? 2 : 0),
    bonusPerDie: (profile.damage.bonusPerDie ?? 0) - (profile.active.has('frightened') ? 2 : 0) })
  const weapon = profile.thrown?.line.item ?? profile.sheet.gear.equipped.find(({ line, copy }) =>
    line.key + '-' + copy === profile.attack.id)?.line.item
  const edge = profile.edgeBalance + Number(!!state.valor)
  const enchantment = profile.sheet.gear.enchantments.has(profile.attack.id)
    ? state.hero.choices.tracking?.localSpellEffects?.enchant : undefined
  return { difficulty, damage, weapon, enchantment,
    fog: profile.fog ? !profile.throughFog ? 'hinder' : typeof state.sight === 'object' ? 'borrowed' : 'telepathy' : undefined,
    ammunition: !profile.flask && !profile.thrown ? profile.spent : undefined, actorTerrain: profile.actorTerrain, targetTerrain: profile.targetTerrain,
    move: profile.move, noDamage: profile.noDamage, comboBonus: state.comboBonus, ungarmax: state.ungarmax, possibleSneak: !roll && !state.sneakUnavailable ? profile.sneak : undefined, ...criticalRule(profile, state.marked), displaced: displacedTarget(state.encounter, state.request.target), edge, passed, immune, weak: !!passed && profile.defense.weak,
    fixed: !rollsWeaponDie((passed && profile.criticalDamage && leagueWeaponCheckCritical(state) && profile.criticalDamage) || profile.damage),
    stat: passed && !immune && !profile.noDamage ? criticalStat(profile) : 0,
    sneak: passed && !immune && !state.sneakUnavailable && roll?.edge?.kind === 'favor' ? profile.sneak : undefined }
}

const sneakAttack = (state: LeagueWeaponAttack, profile: NonNullable<ReturnType<typeof attackProfile>>) =>
  !state.sneakUnavailable && state.damage !== undefined && state.check?.groups[0].edge?.kind === 'favor' ? profile.sneak : undefined

export function rollLeagueWeaponCheck(state: LeagueWeaponAttack, choice: TargetRoll): LeagueWeaponAttack | undefined {
  if (state.outcome || state.receipt) return
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction, state.flanked, state.steady, state.sight)
  if (!profile) return
  if (state.comboBonus === 'bite' || state.request.ice || state.request.door || state.request.web) return choice === 'roll' ? rollWeaponDamage({ ...state, outcome: 'pass' }, profile) : undefined
  const rolled = rollTargetCheck(state, profile.edgeBalance + Number(!!state.valor), choice, displacedTarget(state.encounter, state.request.target))
  return rolled && { ...state, ...rolled }
}

function criticalRule(profile: NonNullable<ReturnType<typeof attackProfile>>, marked?: boolean) {
  const keen = profile.attack.properties.some(({ id, active }) => id === 'keen' && active)
  const vicious = profile.attack.properties.some(({ id, active }) => id === 'vicious' && active)
  return { critical: profile.attack.critic - Number(!!marked && vicious && !keen),
    favorCounts: !!marked && (keen || vicious), automatic: profile.autoCritical }
}

export function leagueWeaponCheckCritical(state: LeagueWeaponAttack) {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction, state.flanked, state.steady, state.sight)
  const group = state.check?.groups[0]
  if (!profile || !group) return false
  const { critical, favorCounts, automatic } = criticalRule(profile, state.marked)
  return automatic || group.dice[0][0] >= critical || favorCounts && group.edge?.kind === 'favor'
    && targetTotal(state) >= critical
}

export function acceptLeagueWeaponCheck(state: LeagueWeaponAttack, benefit?: AttackBenefit): LeagueWeaponAttack | undefined {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction, state.flanked, state.steady, state.sight)
  const rolled = state.check?.groups[0]
  if (!profile || !rolled || state.outcome || state.receipt) return
  const { skill, defense, autoCritical } = profile
  const passed = targetTotal(state) >= skill.difficulty!
  const critical = leagueWeaponCheckCritical(state)
  if (critical !== !!benefit || profile.noDamage && benefit === 'damage') return
  const hero = awardCritical(state.hero, !!benefit, benefit === 'luck')
  if (!hero) return
  const outcome = critical ? 'critical' : passed ? 'pass' : 'fail'
  // The Check still has to meet its difficulty unless the target is subject to automatic Close criticals.
  if (profile.noDamage || (!passed && !autoCritical) || defense.immune && !defense.weak && !state.request.imbue && profile.flask !== 'levin-shell') return { ...state, outcome, hero, benefit }

  return rollWeaponDamage({ ...state, hero, outcome, benefit }, profile)
}

function triggeredImbue(state: LeagueWeaponAttack, profile: NonNullable<ReturnType<typeof attackProfile>>) {
  const check = state.check?.groups[0]
  if (!state.request.imbue || !check) return
  const total = targetTotal(state)
  if (total < profile.skill.difficulty! && !profile.autoCritical) return
  const prepared = leagueReadyImbue(state.hero, state.request.weapon)
  if (!prepared) return
  const foe = gmReferenceProfileById.get(profile.foe.profileId ?? '')
  const ward = Number(/\bMagic Ward [IVX]+:.*?difficulty by (\d+)/i.exec(foe?.actions.join(' ') ?? '')?.[1] ?? 0)
  const passed = !leagueHeroInAntimagic(state.encounter, state.hero.id) && total >= prepared.difficulty + ward
  const matches = (entry?: string) => entry?.toLowerCase().split(/[,;]\s*/).includes(prepared.type!) ?? false
  const weak = matches(foe?.stats.Weak)
  const dice = passed && (weak || !matches(foe?.stats.Immune)) ? spellDamageDicePool({
    ...prepared.damageDice, count: prepared.damageDice.count + Number(weak),
  }) : []
  return { ...prepared, passed, dice, weak }
}

function rollsWeaponDie(base: NonNullable<ReturnType<typeof attackProfile>>['damage']) {
  return damageDie(base).sides > 1 && (base.die || !!base.steps)
}

function rollWeaponDamage(state: LeagueWeaponAttack, profile: NonNullable<ReturnType<typeof attackProfile>>): LeagueWeaponAttack {
  const { attack, sheet, active, defense } = profile
  const critical = state.outcome === 'critical'
  const base = (critical && profile.criticalDamage) || profile.damage
  const willRoll = rollsWeaponDie(base)
  const vicious = critical && !attack.criticalDamage && attack.properties.some(({ id, active }) => active && (id === 'vicious' || state.marked && id === 'keen'))
  const extra = Number(vicious) + Number(defense.weak)
  const stat = criticalStat(profile)
  const bonus = (base.bonus ?? 0) + (state.flanked ? 2 : 0) + (state.benefit === 'damage' ? stat : 0) + (willRoll ? 0 : extra)
  const weaponPool = defense.immune && !defense.weak && profile.flask !== 'levin-shell' ? [] : structuredAttackPool({ ...base, bonus,
    ...(willRoll && { count: (base.count ?? 1) + extra, bonusPerDie: (base.bonusPerDie ?? 0) - (active.has('frightened') ? 2 : 0) }),
  }, { check: false, extra: !state.sneakUnavailable && profile.sneak && state.check?.groups[0].edge?.kind === 'favor'
    ? [{ base: 4, die: true, count: profile.sneak, exploding: sheet.features.some(({ id }) => id === 'rogue-lethal-weapon') }] : [] })
  const rend = state.comboBonus === 'rend' && weaponPool.length
    ? structuredAttackPool({ die: true, base: 8, count: 2, bonusPerDie: active.has('frightened') ? -2 : 0 }, { check: false }) : []
  const dicePool = [...weaponPool, ...rend, ...triggeredImbue(state, profile)?.dice ?? []]
  const pool = !state.ungarmax ? dicePool : dicePool.map(die => die.count && die.damage
    ? { ...die, damage: { ...die.damage, perDie: die.damage.perDie + 1 } } : die)
  if (!pool.length) return state
  const dice = leagueDice(state.random)
  return { ...state, pool, damage: dice.roll(pool), random: dice.state }
}

export function rerollLeagueWeaponDamage(state: LeagueWeaponAttack, groupIndex: number, dieIndex: number, faceIndex: number): LeagueWeaponAttack | undefined {
  if (state.receipt) return
  const rolled = rerollCombatDamage(state.hero, state.random, state.damage, state.pool, groupIndex, dieIndex, faceIndex)
  return rolled && { ...state, ...rolled }
}

export function applyLeagueWeaponAttack(state: LeagueWeaponAttack, doomed = false, markBonus?: number): LeagueWeaponAttack | undefined {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction, state.flanked, state.steady, state.sight)
  if (!profile || !state.outcome || state.receipt) return
  const { sheet, defense, foe, spent, thrown, target, flask } = profile
  const { hero } = state
  const ammo = spent && planInventoryChange(hero.choices, sheet, { id: spent.item.id, quantity: spent.quantity - 1, carried: spent.carried - 1,
    ...((thrown || flask) && { metal: spent.metal?.id, removeCopy: thrown?.copy ?? profile.equipped?.copy }) })
  if (ammo && 'error' in ammo) return
  const rating = foe.armor ?? 0
  const sneak = defense.immune && !defense.weak ? undefined : sneakAttack(state, profile)
  const imbue = triggeredImbue(state, profile)
  const armor = defense.weak ? 0 : rating - Math.min(Math.max(0, rating), (profile.damage.armorIgnored ?? 0) + (sneak ?? 0))
  const total = state.damage ? contextualDamageTotal(state.damage) ?? 0 : 0
  const unarmoredSpell = imbue?.weak && imbue.dice.length && state.damage
    ? contextualDamageTotal({ ...state.damage, groups: state.damage.groups.slice(-imbue.dice.length) }) ?? 0 : 0
  const dealt = defense.immune && !defense.weak && profile.flask === 'levin-shell' ? 0 : Math.max(0, total - unarmoredSpell - armor) + unarmoredSpell
  const precision = dealt && !state.request.door && !state.request.ice && !state.request.web
    ? markBonus ?? (state.marked && !state.reaction && sheet.heroClass?.id === 'hunter' ? Math.floor(sheet.level / 4) : 0) : 0
  const damage = dealt + precision
  const hp = Math.max(0, foe.hp - damage)
  const check = state.check?.groups[0]
  const margin = check && targetTotal(state) - profile.skill.difficulty!
  const passed = state.comboBonus === 'bite' || margin !== undefined && (profile.autoCritical || margin >= 0)
  const mark = check && checkAccomplishment(state.check, !!passed)
  const haymaker = sheet.features.find(({ id }) => id === 'pugilist-haymaker')
  const dazed = haymaker && profile.skill.id === 'brawl' && hp > 0 && margin !== undefined
    && margin >= 10 - Math.floor((haymaker.level - 2) / 4) && !state.request.ice && !state.request.door && !state.request.web
  const board = state.request.ice ? damageLeagueIce(state.encounter, new Map([[foe.id, damage]]))
    : state.request.door ? { ...state.encounter, tokens: state.encounter.tokens.map((token) => token.id === foe.id ? damageLeagueDoor(token, damage) : token) }
      : state.request.web ? { ...state.encounter, tokens: state.encounter.tokens.flatMap((token) => token.id !== foe.id || !token.spiderWeb
        ? [token] : hp > 0 ? [{ ...token, spiderWeb: { ...token.spiderWeb, hp } }] : []) }
      : patchGmEnemy(state.encounter, foe.id, (enemy) => {
        const updated = resolveEnemyDeath(enemy, { ...(hp < enemy.hp ? wakeSleeper(enemy) : enemy), hp }, state.request.source)
        if (flask === 'tanglefoot-bag' && passed) return landTar(state.encounter, updated, hero.id, profile.skill.id)
        if (flask && passed) return flaskContact(updated, flask, defense.immune && !defense.weak, hero.id, potencyBonus(sheet.heroClass?.id, sheet.level))
        return dazed && !gmRecipientImmune({ type: 'creature', id: enemy.id, name: enemy.name, participant: enemy }, 'dazed')
          ? recordLeagueRoundCondition(updated, 'dazed', 'haymaker') : updated
      })
  const haymakerApplied = dazed && board.enemies.some(({ id, effects }) => id === foe.id && effects?.some(({ name }) => name === 'haymaker'))
  const split = passed && state.request.source === 'slash' && !state.request.door && !state.request.ice && !state.request.web
    ? splitLeagueJelly(board, foe.id) : undefined
  const move = profile.move
  const landed = !split && passed && hp && move && (move !== 'two-claws' || state.comboBonus === 'claws')
    && !state.request.ice && !state.request.door && !state.request.web
    ? landBeastMove(board, hero.id, foe.id, move, profile.attack.rangeFeet ?? 5, margin ?? 0) : undefined
  let encounter = landed?.board ?? split ?? board
  let beast = landed?.result
  let updatedHero = ammo ? { ...hero, choices: { ...hero.choices, ...ammo.patch } } : hero
  if (passed && !doomed && move === 'leech' && foe.hp > hp) {
    const { hp: current, maxHp } = currentResources(sheet, hero.choices.tracking)
    const healed = Math.min((maxHp ?? 0) - (current ?? 0), foe.hp - hp)
    if (current != null && healed > 0) {
      beast = { healed }
      updatedHero = { ...updatedHero, choices: { ...updatedHero.choices, tracking: { ...updatedHero.choices.tracking, hp: current + healed } } }
    }
  }
  if (imbue) {
    const tracking = updatedHero.choices.tracking
    const details = { ...tracking?.details }
    if (!imbue.continual || thrown) {
      delete details['imbued-weapon']
      delete details['imbued-spell']
      delete details['league-imbue-steps']
    }
    updatedHero = { ...updatedHero, choices: { ...updatedHero.choices,
      tracking: { ...tracking, details, mana: imbue.mana - imbue.cast.mana } } }
  }
  const dice = leagueDice(state.random)
  const eureka = profile.skill.id === 'craft' && margin !== undefined && margin >= 10
    && planStudy(updatedHero.choices, sheet, { method: 'dice', id: 'eureka' })
  if (eureka) updatedHero = { ...updatedHero, choices: { ...updatedHero.choices, ...eureka } }
  const corrosion = !flask && passed && profile.meleeContact && leagueCorrodesOnContact(foe.profileId)
    ? corrodeLeagueWeapon(updatedHero, state.request.weapon, dice) : undefined
  const forged = thrown && hero.choices.tracking?.equipmentState?.find(e => e.item === thrown.line.key && e.copy === thrown.copy)?.forged
  if (thrown && !flask && forged) encounter = forgeToken(encounter, thrown.line.key, forged, target) ?? encounter
  if (corrosion) encounter = leaveBrokenGear(encounter, hero.id, corrosion.rolls)
  return { ...state, hero: corrosion?.hero ?? updatedHero, random: dice.state,
    encounter: state.reaction ? encounter : { ...encounter, acted: {
      heroIds: [...encounter.acted?.heroIds ?? [], hero.id], enemyIds: encounter.acted?.enemyIds ?? [],
    } },
    receipt: { hpLost: foe.hp - hp, ...(beast && { beast }), defeated: hp === 0,
      ...(state.damage && { damageSummary: { ...damageSummary(total, total - dealt, damage), ...(precision && { precision }),
        ...(state.damage.groups.every(group => !group.dice.length) && { fixed: true as const }) } }), ...(mark && { mark }), ...(state.request.ice && { ice: true }),
      ...(!state.request.door && !state.request.ice && !state.request.web && {
        ...(state.check && { dice: { check: state.check, difficulty: profile.skill.difficulty!, displacement: state.displacement,
          damage: state.damage, ...(state.outcome === 'critical' && { critical: true as const }) } }),
        ...(hp > 0 && hp < foe.hp && sleepRounds(state.encounter.enemies.find(enemy => enemy.id === foe.id)) && { woke: true as const }),
        strike: { hero: hero.id, target: foe.id, hit: passed, immune: !!defense.immune && !defense.weak,
          ...(passed && defense.immune && !defense.weak && { source: state.request.source }) },
      }),
      ...(state.request.door && { door: true }), ...(state.request.web && { web: true }), ...(split && { split: foe.id }),
      ...(sneak && { sneak }), ...(eureka && { eureka: true }), ...(flask && { flask }),
      ...(flask === 'tanglefoot-bag' && passed && board.enemies.find(e => e.id === foe.id)?.effects?.some(e =>
        e.name === 'tar:' + hero.id + ':' + profile.skill.id) && { bound: true }),
      ...(thrown && !flask && !forged && { thrown: { item: { id: thrown.line.item.id, metal: thrown.line.metal?.id, quantity: 1 }, x: target.x, y: target.y } }),
      ...(imbue && { imbue: { spell: imbue.spell, mana: imbue.cast.mana, passed: imbue.passed } }),
      ...(state.flanked && state.damage && (!defense.immune || defense.weak) && { flanked: true as const }),
      ...(haymakerApplied && { haymaker: true as const }),
      ...(corrosion?.rolls.length && { corrosion: corrosion.rolls }) } }
}
