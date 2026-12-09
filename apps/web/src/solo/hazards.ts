import { checkPassed, checkTotal } from './checks'
import type { CheckRoll } from './checks'
import type { CombatEffect } from './opposition'

export const hazardDice = [3, 4, 6, 8, 10, 12, 20] as const
export type HazardDie = typeof hazardDice[number]
export type HazardActor = { hero: string; hp: number; maxHp: number; luck: number; armor: number; reflex: number; autoFail?: true; hinder?: true; favor?: true; keepHighest?: true; ignoreHinder?: true; immuneToSickness?: true }
export type HazardSetup = { name: string; count: number; sides: HazardDie; avalanche?: true; actors: HazardActor[]; faces?: number[] }
export type Hazard = HazardSetup & { directHit?: true; poison?: true; announcedDamage?: true; saves: CheckRoll[]; review?: { key: string; survive: string[] } }
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const heroId = (value: unknown) => typeof value === 'string' && /^[a-z0-9-]{1,60}$/i.test(value)

export function isHazardSetup(value: unknown): value is HazardSetup {
  if (!value || typeof value !== 'object') return false
  const setup = value as Partial<HazardSetup>
  return typeof setup.name === 'string' && !!setup.name.trim() && setup.name.length <= 90
    && integer(setup.count, 1, 6) && hazardDice.includes(setup.sides as HazardDie)
    && (setup.avalanche === undefined || setup.avalanche === true && setup.count === 1 && setup.sides === 6)
    && (setup.faces === undefined || Array.isArray(setup.faces) && setup.faces.length === setup.count && setup.faces.every(face => integer(face, 1, setup.sides!)))
    && isHazardActors(setup.actors) && setup.actors.length > 0
}

export function isHazardActors(value: unknown): value is HazardActor[] {
  return Array.isArray(value) && value.length <= 12
    && value.every(actor => !!actor && heroId(actor.hero) && integer(actor.hp, 1, 100000)
      && integer(actor.maxHp, actor.hp, 100000) && integer(actor.luck, 0, 100000) && integer(actor.armor, 0, 1000)
      && integer(actor.reflex, -100, 1000) && (actor.autoFail === undefined || actor.autoFail === true)
      && (actor.hinder === undefined || actor.hinder === true) && (actor.favor === undefined || actor.favor === true)
      && (actor.immuneToSickness === undefined || actor.immuneToSickness === true)
      && (actor.keepHighest === undefined || actor.keepHighest === true) && (actor.ignoreHinder === undefined || actor.ignoreHinder === true))
    && new Set(value.map(actor => actor.hero)).size === value.length
}

export const nextHazardActor = (hazard: Hazard) => hazard.actors.find(actor => !actor.autoFail && !hazard.saves.some(roll => roll.actor === actor.hero))

export function hazardPassed(hazard: Hazard, actor: HazardActor) {
  if (actor.autoFail) return false
  const roll = hazard.saves.find(entry => entry.actor === actor.hero)
  return roll && checkPassed(roll)
}

export const hazardFailures = (hazard: Hazard) => hazard.actors.filter(actor => hazardPassed(hazard, actor) === false)
export const hazardReady = (hazard: Hazard) => !nextHazardActor(hazard) && (hazard.poison && !hazard.directHit || !hazardFailures(hazard).length || !!hazard.faces)

export function hazardSummary(hazard: Hazard) {
  const damage = hazard.faces?.reduce((total, face) => total + face, 0) ?? 0
  return hazard.actors.map(actor => {
    const passed = hazardPassed(hazard, actor)
    const harm = passed === false ? Math.max(0, damage - actor.armor) : 0
    const lethal = harm >= actor.hp
    const sickened = passed === false && hazard.poison === true && !actor.immuneToSickness
    return { ...actor, passed, harm, lethal, sickened, before: actor.hp, after: Math.max(0, actor.hp - harm),
      save: hazard.saves.find(roll => roll.actor === actor.hero) }
  })
}

export function hazardEffects(hazard: Hazard): CombatEffect[] {
  const review = hazard.review
  if (!review || !hazardReady(hazard)) return []
  return hazardSummary(hazard).flatMap((actor, index) => {
    if (!actor.harm && !actor.sickened) return []
    const survived = actor.lethal && review.survive.includes(actor.hero)
    const nextLuck = actor.luck - Number(survived)
    return [{ key: review.key + '-' + index, hero: actor.hero, hp: actor.hp, luck: actor.luck, nextLuck,
      nextHp: survived ? Math.min(actor.maxHp, nextLuck) : actor.after,
      ...(actor.sickened && { sickened: true as const }),
      loseFocus: actor.harm && (actor.autoFail && !hazard.directHit || actor.save && checkTotal(actor.save) <= actor.reflex - 5) ? true : undefined }]
  })
}

export function hazardJournal(hazard: Hazard) {
  const effects = hazardEffects(hazard)
  return hazardSummary(hazard).map(actor => ({
    hero: actor.hero, rolled: actor.save ? checkTotal(actor.save) : undefined, d20: actor.save?.d20, d20s: actor.save?.d20s,
    difficulty: actor.reflex, passed: actor.passed === true, harm: actor.harm,
    hp: actor.hp, nextHp: effects.find(effect => effect.hero === actor.hero)?.nextHp ?? actor.hp,
    plotArmor: hazard.review?.survive.includes(actor.hero) === true,
    ...(actor.sickened && { sickened: true as const }),
  }))
}
