import { weaponGrips } from '@vagabond/domain/gear'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { castingOptions, estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { CastingResources, SpellMode } from '@vagabond/domain/spell-calculator'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'
import { spells } from '@vagabond/rulebook/magic'
import type { DamageBase } from '@vagabond/rulebook/magic'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { attackLineClear } from './hero-attack'
import type { AttackRelation } from './hero-attack'
import type { CombatMovement, SwordSorceryUse } from './combat-movement'
import type { SoloState } from './engine'
import { canControlEnemy, cleansedConditions, debuffCondition, enemyHitDice, isTempoDirection } from './spell-effects'

import type { TempoDirection } from './spell-effects'
import { tacticalSpells } from './tactical-spells'

export type WeaponImbue = { key: string; caster: string; wielder: string; weapon: string; spell: string; round: number; continual?: true }
export type ImbuePreparation = { type: 'imbuePrepare'; imbue: WeaponImbue; move?: true; swordSorcery?: SwordSorceryUse; respectsWalls?: true }
export type ImbueOptions = {
  mode: SpellMode; damage: number; effect: number; push: number; hpPayment: number
  surge?: true; discount?: true; relation?: AttackRelation; tempo?: TempoDirection; fearSource?: number
}
export type ImbueSelection = { source: string; release?: ImbueOptions; esoteric?: true }
type MagicDice = { count: number; sides: 6 | 8; explodesOnOne: boolean }
export type AttackImbue = {
  source: string; spell: string; converted?: DamageBase
  release?: { mode: SpellMode; effect: number; push: number; damage?: MagicDice; relation: AttackRelation
    mana: number; hp: number; price: number; hpPayment: number; surge?: true; frightened?: true; tracksWard?: true; tracksBlink?: true; tracksZap?: true; tracksFreeze?: true; tracksDebuff?: true; tracksCleanse?: true; tempo?: TempoDirection; fearSource?: number; holdLimit?: number; sleepLimit?: number; controlLevel?: number }
}
export type ImbueDamage = { dice: number[][]; weak?: number[] }

export const imbueSpell = (spell: string) => tacticalSpells.get(spell)
const modes = ['damage', 'effect', 'both']
const damageTypes = { Ácido: 'Acid', Choque: 'Shock', Contusão: 'Blunt', Fogo: 'Fire', Frio: 'Cold', Magia: 'Magic', Veneno: 'Poison' }

export function imbueBearerInSight(board: GmEncounter, actor: number, bearer: number, motion?: CombatMovement) {
  if (actor === bearer) return true
  const source = linkedToken(board, { id: actor, type: 'hero' })
  const target = linkedToken(board, { id: bearer, type: 'hero' })
  return !!source && !!target && attackLineClear(board, motion, source, target)
}

export function activeImbues(state: SoloState) {
  const pending = state.pending
  const round = pending?.tactical?.time.round
  return [...state.continualImbues ?? [], ...(pending?.roundImbues ?? []).filter(entry => entry.round === round)]
    .filter(entry => state.party.includes(entry.caster) && state.party.includes(entry.wielder))
}

export function usedArcaneSurge(state: SoloState, caster: string) {
  return !!state.pending?.attacks?.some(entry => entry.round === state.pending?.tactical?.time.round && entry.arcaneSurge === caster)
}

export function imbueWeapons(sheet: Character) {
  return sheet.gear.lines.flatMap(line => {
    if (!weaponGrips(line.item).length) return []
    const copies = new Set([...Array.from({ length: Math.min(line.carried, 2) }, (_, index) => index + 1),
      ...sheet.gear.equipped.filter(entry => entry.line === line).map(entry => entry.copy)])
    return [...copies].map(copy => ({ id: line.key + '-' + copy, name: [line.item.name, line.item.original] as const,
      equipped: sheet.gear.equipped.some(entry => entry.line === line && entry.copy === copy) }))
  })
}

export function imbueSpells(sheet: Character) {
  return sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? spells : sheet.spells.map(({ entry }) => entry)
}

export function imbueStats(sheet: Character, spell: string, resources: CastingResources, input?: ImbueOptions) {
  return estimateSpell(sheet, { spellId: spell, delivery: 'imbue', mode: input?.mode ?? 'effect',
    damageSteps: input?.damage, effectSteps: (input?.effect ?? 0) + (spell === 'gust' ? input?.push ?? 0 : 0),
    pushDistanceSteps: spell === 'gust' ? 0 : input?.push, hpPayment: input?.hpPayment,
    arcaneSurge: input?.surge, elvenDiscount: input?.discount }, resources)
}

export function canPrepareImbue(sheet: Character, spell: string, resources: CastingResources) {
  const quote = imbueStats(sheet, spell, resources)
  return !!quote?.prep && quote.handsReady && !quote.prohibitingConditions.length && (resources.currentHp ?? 0) > 0
    && !quote.prep.exceedsLimit && !quote.prep.missingMana && !quote.prep.missingHp
}

export function canKeepImbue(sheet: Character, spell: string) {
  return castingOptions(sheet, spell, 'imbue', 'effect').imbueContinuously
}

export function canChangeImbueWithMove(sheet: Character, previous: WeaponImbue | undefined, imbue: Pick<WeaponImbue, 'wielder' | 'weapon' | 'spell'>) {
  return sheet.heroClass?.id === 'magus' && !!previous?.continual && previous.wielder === imbue.wielder
    && previous.weapon === imbue.weapon && previous.spell !== imbue.spell
}

export function damageImmunities(enemy: GmEnemy, bypassNonRelic = false) {
  const printed = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats.Immune ?? ''
  return bypassNonRelic ? printed.split(/[,;]\s*/).filter(clause => !/\bfrom non-Relics\b/i.test(clause)).join('; ') : printed
}

export function magicDamageRelation(enemy: GmEnemy, type?: DamageBase | null, bypassNonRelic = false): AttackRelation | 'guided' {
  if (!type) return 'ordinary'
  const stats = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats
  const word = new RegExp('\\b' + damageTypes[type] + '\\b', 'i')
  if (word.test(stats?.Weak ?? '')) return 'weak'
  const dragon = enemy.profileId === 'dragon-hatchling'
  const knownDragon = dragon && /(?:negr[oa]|black|vermelh[oa]|red)/i.test(enemy.name)
  if (word.test(damageImmunities(enemy, bypassNonRelic)) || knownDragon && (type === 'Ácido' && /(?:negr[oa]|black)/i.test(enemy.name)
    || type === 'Fogo' && /(?:vermelh[oa]|red)/i.test(enemy.name))) return 'immune'
  return !knownDragon && (stats?.Resistant || stats?.Immune?.includes('See table')) ? 'guided' : 'ordinary'
}

export function planImbue(prepared: WeaponImbue, input: ImbueSelection, caster: Character,
  resources: CastingResources, target: GmEnemy, surgeUsed: boolean): AttackImbue | undefined {
  const spell = spellForCalculator(caster, prepared.spell)?.entry
  if (!spell || (resources.currentHp ?? 0) <= 0 || !input.release && !input.esoteric) return
  if (input.esoteric && (caster.heroClass?.id !== 'magus' || caster.level < 6
    || prepared.caster !== prepared.wielder || !spell.damageBase)) return
  const converted = input.esoteric ? spell.damageBase ?? undefined : undefined
  const result = { source: prepared.key, spell: prepared.spell, converted }
  if (!input.release) return result
  if (input.release.tempo !== undefined && (spell.id !== 'tempo' || !isTempoDirection(input.release.tempo))) return
  const fearSource = input.release.fearSource
  if (spell.id === 'fear' ? !integer(fearSource, 1, gmLimits.number) || resources.conditionIds?.includes('blinded') : fearSource !== undefined) return
  const quote = imbueStats(caster, prepared.spell, resources, input.release)
  if (!quote || quote.prohibitingConditions.length || quote.cast.exceedsLimit || quote.cast.exceedsPool
    || quote.cast.missingMana || quote.cast.hp >= resources.currentHp! || input.release.surge && surgeUsed) return
  const knownDefense = magicDamageRelation(target, spell.damageBase)
  const relation = knownDefense === 'guided' ? input.release.relation : knownDefense
  if (!relation) return
  const holdLimit = spell.id === 'hold' ? caster.level + input.release.effect : undefined
  const sleepLimit = spell.id === 'sleep' ? 1 + caster.level + input.release.effect : undefined
  const controlLevel = spell.id === 'control' ? caster.level + input.release.effect : undefined
  if (holdLimit !== undefined && (enemyHitDice(target) ?? 0) > holdLimit) return
  if (sleepLimit !== undefined && (enemyHitDice(target) ?? 0) > sleepLimit) return
  if (controlLevel !== undefined && !canControlEnemy(target, controlLevel)) return
  return { ...result, release: {
    mode: input.release.mode, effect: input.release.effect, push: input.release.push,
    damage: quote.damageDice && { ...quote.damageDice, sides: quote.damageDice.sides === 8 ? 8 : 6 },
    relation, mana: quote.currentMana, hp: resources.currentHp!,
    price: quote.cast.mana, hpPayment: quote.cast.hp, surge: input.release.surge,
    tracksWard: spell.id === 'ward' ? true : undefined,
    tracksBlink: spell.id === 'blink' ? true : undefined,
    tracksZap: spell.id === 'zap' ? true : undefined,
    tracksDebuff: debuffCondition(spell.id) ? true : undefined,
    tracksCleanse: cleansedConditions(spell.id) ? true : undefined,
    tracksFreeze: spell.id === 'freeze' ? true : undefined,
    tempo: spell.id === 'tempo' ? input.release.tempo ?? 'faster' : undefined,
    holdLimit, sleepLimit, controlLevel, fearSource,
    frightened: resources.conditionIds?.includes('frightened') ? true : undefined,
  } }
}

export function rollImbueDamage(imbue: AttackImbue): ImbueDamage {
  const release = imbue.release
  const pool = release?.damage
  if (!pool || release.relation === 'immune') return { dice: [] }
  const roll = (count: number) => rollQuickDice([{ sides: pool.sides, count,
    explosion: pool.explodesOnOne ? { from: 1, to: 1 } : undefined }]).groups[0]!.dice
  return { dice: roll(pool.count), weak: release.relation === 'weak' ? roll(1)[0] : undefined }
}

const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
export const isImbueKey = (value: unknown): value is string => typeof value === 'string' && /^imbue-[a-z0-9-]{1,54}$/i.test(value)
export const isImbueSpell = (value: unknown): value is string => typeof value === 'string' && tacticalSpells.has(value)
export const isImbueWeapon = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9-]+(?:@[a-z0-9-]+)?(?::[0-9]+)?-[0-9]+$/i.test(value) && value.length <= 120

export function isAttackImbue(value: unknown): value is AttackImbue {
  if (!record(value) || !isImbueKey(value.source) || !isImbueSpell(value.spell)
    || value.converted !== undefined && (!value.converted || value.converted !== imbueSpell(value.spell)?.damageBase)) return false
  const { release } = value
  if (release === undefined) return value.converted !== undefined
  if (!record(release) || !modes.includes(String(release.mode)) || !['ordinary', 'weak', 'immune'].includes(String(release.relation))
    || !integer(release.effect, 0, 30) || !integer(release.push, 0, 30)
    || !integer(release.mana, 0, 9999) || !integer(release.hp, 1, 9999) || !integer(release.price, 0, release.mana)
    || !integer(release.hpPayment, 0, release.hp - 1) || release.surge !== undefined && release.surge !== true
    || release.tracksWard !== undefined && (release.tracksWard !== true || value.spell !== 'ward' || release.mode !== 'effect')
    || release.tracksBlink !== undefined && (release.tracksBlink !== true || value.spell !== 'blink' || release.mode !== 'effect')
    || release.tracksZap !== undefined && (release.tracksZap !== true || value.spell !== 'zap')
    || release.tracksCleanse !== undefined && (release.tracksCleanse !== true || !cleansedConditions(value.spell) || release.mode !== 'effect')
    || release.tracksDebuff !== undefined && (release.tracksDebuff !== true || !debuffCondition(value.spell) || release.mode !== 'effect')
    || release.tracksFreeze !== undefined && (release.tracksFreeze !== true || value.spell !== 'freeze')
    || release.tempo !== undefined && (!isTempoDirection(release.tempo) || value.spell !== 'tempo' || release.mode !== 'effect')
    || release.sleepLimit !== undefined && (value.spell !== 'sleep' || release.mode !== 'effect' || !integer(release.sleepLimit, 2, 41))
    || release.controlLevel !== undefined && (value.spell !== 'control' || release.mode !== 'effect' || !integer(release.controlLevel, 1, 40))
    || release.fearSource !== undefined && (value.spell !== 'fear' || release.tracksDebuff !== true || !integer(release.fearSource, 1, gmLimits.number))
    || value.spell === 'fear' && release.tracksDebuff === true && release.fearSource === undefined
    || release.holdLimit !== undefined && (value.spell !== 'hold' || release.mode !== 'effect' || !integer(release.holdLimit, 1, 40))
    || release.frightened !== undefined && release.frightened !== true) return false
  const pool = release.damage
  return release.mode === 'effect' ? pool === undefined : !!imbueSpell(value.spell)?.damageBase && record(pool)
    && integer(pool.count, 1, 31) && (pool.sides === 6 || pool.sides === 8) && typeof pool.explodesOnOne === 'boolean'
}

export function validImbueDamage(imbue: AttackImbue | undefined, damage: ImbueDamage | undefined) {
  const release = imbue?.release
  if (!release) return damage === undefined
  if (!damage) return false
  const pool = release.damage
  if (!pool || release.relation === 'immune') return !damage.dice.length && damage.weak === undefined
  const chainValid = (chain: number[]) => chain.length > 0 && chain.length <= quickDiceExplosionLimit + 1
    && chain.every((face, index) => integer(face, 1, pool.sides) && (!pool.explodesOnOne ? chain.length === 1
      : index < chain.length - 1 ? face === 1 : face !== 1 || chain.length === quickDiceExplosionLimit + 1))
  return damage.dice.length === pool.count && damage.dice.every(chainValid)
    && (release.relation === 'weak' ? !!damage.weak && chainValid(damage.weak) : damage.weak === undefined)
}

export function payImbue(choices: Decisions, sheet: Character, release: NonNullable<AttackImbue['release']>, key: string) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const { hp, mana } = currentResources(sheet, tracking)
  if (hp !== release.hp || (mana ?? 0) !== release.mana) return
  return { ...choices, tracking: { ...tracking,
    hp: hp - release.hpPayment, mana: mana === null ? undefined : mana - release.price,
    ...(release.hpPayment && { castingHpSpent: (tracking?.castingHpSpent ?? 0) + release.hpPayment }),
    soloCombatReceipts: [...tracking?.soloCombatReceipts ?? [], key].slice(-4096),
  } }
}
