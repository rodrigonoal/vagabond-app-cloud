import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { damageDie } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import { skills } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/domain/choices'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionCellDistance, gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmOpposingTokens } from '@vagabond/domain/gm-size'
import { linkedToken, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter } from '@vagabond/domain/gm-table'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { contextualDamageTotal, edgedTotal, structuredAttackPool } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult, QuickDieConfig } from '@vagabond/domain/quick-roll'
import type { PartyHero } from './party-save'
import { leagueDice } from './league-dice'
import { changeCombatLuck, checkAccomplishment, rerollCombatDamage, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import type { CombatAccomplishment } from './expedition-xp'
import { damageLeagueIce, leagueIceArmor } from './spell-water'
import { damageLeagueDoor } from './doors'
import { splitLeagueJelly } from './enemy-division'
import { leagueCombatTerrain } from './enemy-antimagic'
import { corrodeLeagueWeapon, leagueCorrodesOnContact } from './combat-corrosion'
import type { CorrosionRoll } from './combat-corrosion'

type DamageSource = 'blunt' | 'pierce' | 'slash'
export type AttackRequest = { weapon: string; skill: Skill; target: number; source: DamageSource; ammunition?: string; ice?: true; door?: true; web?: true }
type AttackOutcome = 'pass' | 'fail' | 'critical'
type AttackBenefit = 'luck' | 'damage'

export type LeagueWeaponAttack = {
  encounter: GmEncounter; hero: PartyHero; request: AttackRequest; random: number
  reaction?: true
  check?: QuickDiceResult; damage?: QuickDiceResult; pool?: QuickDieConfig[]
  outcome?: AttackOutcome; benefit?: AttackBenefit; receipt?: { hpLost: number; defeated: boolean; mark?: CombatAccomplishment;
    ice?: true; door?: true; web?: true; split?: number; corrosion?: CorrosionRoll[] }
}

function attackProfile(encounter: GmEncounter, hero: PartyHero, request: AttackRequest, reaction?: true) {
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const attack = sheet.gear.attacks.find(({ id }) => id === request.weapon)
  const skill = attack?.skills.find(({ id }) => id === request.skill)
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  if (!attack || skill?.difficulty == null || !encounter.heroIds.includes(hero.id) || !reaction && encounter.acted?.heroIds.includes(hero.id)
    || hero.fallen || !currentResources(sheet, choices.tracking).hp || active.has('incapacitated') || active.has('charmed')
    || choices.tracking?.wildShape || attack.mechanics.damage.countdown || encounter.grid?.mode === 'hex') return
  const actor = linkedToken(encounter, { type: 'hero', id: hero.id })
  if ([request.ice, request.door, request.web].filter(Boolean).length > 1) return
  const terrain = leagueCombatTerrain(encounter)
  const attackObject = request.ice || request.door || request.web
  const object = attackObject ? terrain.tokens.find(({ id, spellIce, doorDurability, spiderWeb, publication }) =>
    id === request.target && (request.ice ? spellIce : request.door ? doorDurability : spiderWeb) && publication?.visible !== false) : undefined
  const durability = object?.spiderWeb ? { hp: object.spiderWeb.hp, armor: 1 }
    : object?.spellIce ? { hp: object.spellIce.hp, armor: leagueIceArmor } : object?.doorDurability
  const foe = attackObject ? object && durability && { id: object.id, ...durability, conditions: [], profileId: undefined }
    : encounter.enemies.find(({ id }) => id === request.target)
  const target = object ?? linkedToken(encounter, { type: 'creature', id: request.target })
  if (!actor || !foe || !target || foe.hp <= 0 || !object && !gmOpposingTokens(actor, target)) return

  const origins = gmFootprintCells(actor)
  const visible = gmSquareVisibility(request.door ? { ...terrain, tokens: terrain.tokens.filter((token) => token !== object) } : terrain, !!request.ice)
  const reach = attack.rangeFeet
  if (!gmFootprintCells(target).some((cell) => origins.some((origin) =>
    (reach === null || gmActionCellDistance([origin], cell) <= reach) && visible(origin, cell)))) return
  const close = gmActionDistance(actor, target) <= rangeLimits.close
  const ranged = skill.id === 'ranged'
  const conditions: readonly GmCondition[] = foe.conditions
  const favor = Number(conditions.some((id) => ['vulnerable', 'blinded', 'incapacitated', 'unconscious', 'restrained', 'paralyzed'].includes(id))
    || !ranged && conditions.includes('prone')) + Number(active.has('invisible'))
  const hinder = Number(active.has('vulnerable') || conditions.includes('invisible'))
    + Number(active.has('confused')) + Number(ranged && attack.closeHindered && close)

  const ammo = attack.mechanics.ammunition
  const ammunition = ammo && (request.ammunition
    ? ammo.find(({ item }) => item.id === request.ammunition)
    : ammo.find(({ item }) => item.ammunition?.container) ?? ammo[0])
  const spent = ammunition && !ammunition.item.ammunition?.container
    ? sheet.gear.lines.find(({ item, carried }) => item.id === ammunition.item.id && carried > 0) : undefined
  if (ammo && !ammunition || ammunition && !ammunition.item.ammunition?.container && !spent) return

  const weapon = sheet.gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === attack.id)?.line
  const defense = weaponDefense(foe.profileId, request.source, weapon?.metal?.id,
    !!weapon?.item.relic || attack.notes.some(({ id }) => id === 'weapon-bonus'),
    attack.notes.some(({ id }) => id === 'silver' || id === 'blessed-weapon'))
  if (!defense) return
  return { sheet, attack, foe, skill, active, spent, defense, edgeBalance: favor - hinder, meleeContact: close && !ranged,
    autoCritical: close && conditions.includes('unconscious') }
}

function weaponDefense(profileId: string | undefined, source: DamageSource, metal: string | undefined, relic: boolean, silvered: boolean) {
  const profile = gmReferenceProfileById.get(profileId ?? '')?.stats
  const matches = (entry: string) => {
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

export function beginLeagueWeaponAttack(encounter: GmEncounter, hero: PartyHero, request: AttackRequest, random: number, reaction?: true): LeagueWeaponAttack | undefined {
  if (!attackProfile(encounter, hero, request, reaction)) return
  return { encounter, hero, request, random: random || 1, reaction }
}

export function rollLeagueWeaponCheck(state: LeagueWeaponAttack, choice: CombatRollChoice): LeagueWeaponAttack | undefined {
  if (state.outcome || state.receipt) return
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction)
  if (!profile) return
  if (state.request.ice || state.request.door || state.request.web) return choice === 'roll' ? rollWeaponDamage({ ...state, outcome: 'pass' }, profile) : undefined
  const rolled = rollCombatCheck(state.hero, state.random, state.check, profile.edgeBalance, choice)
  return rolled && { ...state, ...rolled }
}

export function leagueWeaponCheckCritical(state: LeagueWeaponAttack) {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction)
  const face = state.check?.groups[0].dice[0][0]
  return !!profile && face !== undefined && (profile.autoCritical || face >= profile.attack.critic)
}

export function acceptLeagueWeaponCheck(state: LeagueWeaponAttack, benefit?: AttackBenefit): LeagueWeaponAttack | undefined {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction)
  const rolled = state.check?.groups[0]
  if (!profile || !rolled || state.outcome || state.receipt) return
  const { attack, skill, defense, autoCritical } = profile
  const face = rolled.dice[0][0]
  const passed = edgedTotal(rolled.dice[0], rolled.edge, 0) >= skill.difficulty!
  const critical = autoCritical || face >= attack.critic
  if (critical !== !!benefit) return
  const hero = benefit === 'luck' ? changeCombatLuck(state.hero, 1) : state.hero
  if (!hero) return
  const outcome = critical ? 'critical' : passed ? 'pass' : 'fail'
  // The Check still has to meet its difficulty unless the target is subject to automatic Close criticals.
  if ((!passed && !autoCritical) || defense.immune && !defense.weak) return { ...state, outcome, hero, benefit }

  return rollWeaponDamage({ ...state, hero, outcome, benefit }, profile)
}

function rollWeaponDamage(state: LeagueWeaponAttack, profile: NonNullable<ReturnType<typeof attackProfile>>): LeagueWeaponAttack {
  const { attack, sheet, skill, active, defense } = profile
  const critical = state.outcome === 'critical'
  const base = (critical && attack.criticalDamage) || attack.mechanics.damage
  const willRoll = damageDie(base).sides > 1 && (base.die || !!base.steps)
  const vicious = critical && !attack.criticalDamage && attack.properties.some(({ id, active }) => id === 'vicious' && active)
  const extra = Number(vicious) + Number(defense.weak)
  const stat = sheet.stats.find(({ id }) => id === skills[skill.id].stat)?.value ?? 0
  const bonus = (base.bonus ?? 0) + (state.benefit === 'damage' ? stat : 0) + (willRoll ? 0 : extra)
  const pool = structuredAttackPool({ ...base, bonus,
    ...(willRoll && { count: (base.count ?? 1) + extra, bonusPerDie: (base.bonusPerDie ?? 0) - (active.has('frightened') ? 2 : 0) }),
  }, { check: false })
  const dice = leagueDice(state.random)
  return { ...state, pool, damage: dice.roll(pool), random: dice.state }
}

export function rerollLeagueWeaponDamage(state: LeagueWeaponAttack, groupIndex: number, dieIndex: number, faceIndex: number): LeagueWeaponAttack | undefined {
  if (state.receipt) return
  const rolled = rerollCombatDamage(state.hero, state.random, state.damage, state.pool, groupIndex, dieIndex, faceIndex)
  return rolled && { ...state, ...rolled }
}

export function applyLeagueWeaponAttack(state: LeagueWeaponAttack): LeagueWeaponAttack | undefined {
  const profile = attackProfile(state.encounter, state.hero, state.request, state.reaction)
  if (!profile || !state.outcome || state.receipt) return
  const { sheet, attack, defense, foe, spent } = profile
  const { hero } = state
  const ammo = spent && planInventoryChange(hero.choices, sheet, { id: spent.item.id, quantity: spent.quantity - 1, carried: spent.carried - 1 })
  if (ammo && 'error' in ammo) return
  const rating = foe.armor ?? 0
  const armor = defense.weak ? 0 : rating - Math.min(Math.max(0, rating), attack.mechanics.damage.armorIgnored ?? 0)
  const damage = state.damage ? Math.max(0, (contextualDamageTotal(state.damage) ?? 0) - armor) : 0
  const hp = Math.max(0, foe.hp - damage)
  const check = state.check?.groups[0]
  const passed = check && (profile.autoCritical || edgedTotal(check.dice[0], check.edge, 0) >= profile.skill.difficulty!)
  const mark = check && checkAccomplishment(state.check, !!passed)
  const board = state.request.ice ? damageLeagueIce(state.encounter, new Map([[foe.id, damage]]))
    : state.request.door ? { ...state.encounter, tokens: state.encounter.tokens.map((token) => token.id === foe.id ? damageLeagueDoor(token, damage) : token) }
      : state.request.web ? { ...state.encounter, tokens: state.encounter.tokens.flatMap((token) => token.id !== foe.id || !token.spiderWeb
        ? [token] : hp > 0 ? [{ ...token, spiderWeb: { ...token.spiderWeb, hp } }] : []) }
      : patchGmEnemy(state.encounter, foe.id, (enemy) => ({ ...enemy, hp }))
  const split = passed && state.request.source === 'slash' && !state.request.door && !state.request.ice && !state.request.web
    ? splitLeagueJelly(board, foe.id) : undefined
  const encounter = split ?? board
  const updatedHero = ammo ? { ...hero, choices: { ...hero.choices, ...ammo.patch } } : hero
  const dice = leagueDice(state.random)
  const corrosion = passed && profile.meleeContact && leagueCorrodesOnContact(foe.profileId)
    ? corrodeLeagueWeapon(updatedHero, state.request.weapon, dice) : undefined
  return { ...state, hero: corrosion?.hero ?? updatedHero, random: dice.state,
    encounter: state.reaction ? encounter : { ...encounter, acted: {
      heroIds: [...encounter.acted?.heroIds ?? [], hero.id], enemyIds: encounter.acted?.enemyIds ?? [],
    } },
    receipt: { hpLost: foe.hp - hp, defeated: hp === 0, ...(mark && { mark }), ...(state.request.ice && { ice: true }),
      ...(state.request.door && { door: true }), ...(state.request.web && { web: true }), ...(split && { split: foe.id }),
      ...(corrosion?.rolls.length && { corrosion: corrosion.rolls }) } }
}
