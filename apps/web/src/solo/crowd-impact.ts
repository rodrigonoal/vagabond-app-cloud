import { damageDie } from '@vagabond/domain/attack-dice'
import { changeEnemyHp, gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { quickDiceExplosionLimit } from '@vagabond/domain/quick-roll'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { damageCombatWeb, combatWebArmor } from './combat-web'
import { bullyDamageRelation, isAttackKey, rollDamageDice } from './hero-attack'
import type { WeaponOption } from './hero-attack'

type ImpactHero = { actor: number; hp: number; armor: number; name?: string }
type ImpactWeapon = { id: string; sides: number; bonus: number; perDie: number; explosionFrom?: number }
export type CrowdImpact = ImpactWeapon & { key: string; faces: number[]; weak?: number[]; heroes: ImpactHero[] }

export function crowdImpactWeapons(options?: readonly WeaponOption[]) {
  const eligible = (options ?? []).filter(weapon => !weapon.rangedWeapon && !weapon.alternate && !weapon.thrown && !weapon.ammo && weapon.bully === undefined)
  const equipped = eligible.filter(weapon => weapon.id !== 'unarmed')
  return equipped.length ? equipped : eligible
}

function impactWeapon(option: WeaponOption): ImpactWeapon {
  const { base, bonus = 0, bonusPerDie = 0, die, steps, exploding } = option.roll
  const { sides, overflow } = die || steps ? damageDie(option.roll) : { sides: 1, overflow: base - 1 }
  return { id: option.id, sides, bonus: bonus + overflow, perDie: bonusPerDie,
    explosionFrom: option.explosionFrom ?? (exploding && sides > 1 ? sides : undefined) }
}

export function crowdImpactTokens(board: GmEncounter, target: number, occupants: readonly number[]) {
  const marker = linkedToken(board, { id: target, type: 'creature' })
  return marker ? [marker, ...board.tokens.filter(token => occupants.includes(token.id))] : []
}

const impactRelation = (enemy: GmEnemy, weapon: string) => {
  if (weapon === 'unarmed' || /^(?:(?:tower-)?shield|club|mace|maul|quarterstaff)(?:@[^-]+)?-\d+$/.test(weapon)) return bullyDamageRelation(enemy)
  const stats = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats
  return /\bPhysical\b/i.test(stats?.Immune ?? '') ? 'immune' : /\bPhysical\b/i.test(stats?.Weak ?? '') ? 'weak' : 'ordinary'
}

function needsWeakDie(board: GmEncounter, target: number, occupants: readonly number[], weapon: string) {
  return crowdImpactTokens(board, target, occupants).some(token => {
    const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
    return enemy && impactRelation(enemy, weapon) === 'weak'
  })
}

export function rollCrowdImpact(board: GmEncounter, target: number, occupants: readonly number[], key: string, option: WeaponOption, heroes: ImpactHero[]): CrowdImpact {
  const weapon = impactWeapon(option)
  const roll = () => rollDamageDice(1, weapon.sides, weapon.explosionFrom)[0]!
  return { ...weapon, key, faces: roll(), weak: needsWeakDie(board, target, occupants, weapon.id) ? roll() : undefined, heroes }
}

function validFaces(value: unknown, sides: number, explosionFrom?: number) {
  if (!Array.isArray(value) || !value.length || value.length > quickDiceExplosionLimit + 1) return false
  return value.every((face, index) => Number.isInteger(face) && face >= 1 && face <= sides
    && (index < value.length - 1 ? explosionFrom !== undefined && face >= explosionFrom
      : explosionFrom === undefined || face < explosionFrom || value.length > quickDiceExplosionLimit))
}

export function isCrowdImpact(value: unknown): value is CrowdImpact {
  if (!value || typeof value !== 'object') return false
  const { id, key, sides, bonus, perDie, explosionFrom, faces, weak, heroes } = value as CrowdImpact
  return isAttackKey(key) && typeof id === 'string' && /^[a-z0-9@-]{1,120}$/i.test(id) && [1, 3, 4, 6, 8, 10, 12].includes(sides)
    && Number.isInteger(bonus) && bonus >= -100 && bonus <= 1000
    && Number.isInteger(perDie) && perDie >= -100 && perDie <= 1000
    && (explosionFrom === undefined || Number.isInteger(explosionFrom) && explosionFrom >= 2 && explosionFrom <= sides)
    && validFaces(faces, sides, explosionFrom) && (weak === undefined || validFaces(weak, sides, explosionFrom))
    && Array.isArray(heroes) && heroes.length <= gmLimits.heroes && heroes.every(hero => hero && Number.isInteger(hero.actor) && hero.actor > 0
      && hero.actor <= gmLimits.heroes && Number.isInteger(hero.hp) && hero.hp >= 0 && hero.hp <= gmLimits.number
      && Number.isInteger(hero.armor) && hero.armor >= 0 && hero.armor <= gmLimits.number
      && (hero.name === undefined || typeof hero.name === 'string' && hero.name.length <= gmLimits.name))
    && new Set(heroes.map(hero => hero.actor)).size === heroes.length
}

const impactTotal = (impact: CrowdImpact) => impact.faces.reduce((total, face) => total + face, 0) + impact.bonus + impact.perDie

export function crowdImpactHeroDamage(impact: CrowdImpact) {
  const raw = impactTotal(impact)
  return impact.heroes.map(hero => ({ ...hero, after: Math.max(0, hero.hp - Math.max(0, raw - hero.armor)) }))
}

export function applyCrowdImpact(board: GmEncounter, target: number, occupants: readonly number[], impact: CrowdImpact, warded?: ReadonlySet<number>) {
  const tokens = crowdImpactTokens(board, target, occupants)
  if (tokens.length < 2 || needsWeakDie(board, target, occupants, impact.id) !== !!impact.weak) return
  const heroes = tokens.flatMap(token => token.heroId === undefined ? [] : [token.heroId])
  if (heroes.length !== impact.heroes.length || !impact.heroes.every(hero => heroes.includes(hero.actor))) return
  const raw = impactTotal(impact)
  const heroDamage = crowdImpactHeroDamage(impact)
  const damaged = tokens.reduce((current, token) => {
    if (token.web) return damageCombatWeb(current, token, Math.max(0, raw - combatWebArmor)).board
    const enemy = current.enemies.find(enemy => enemy.id === token.enemyId)
    if (!enemy) return current
    const relation = impactRelation(enemy, impact.id)
    if (relation === 'immune') return current
    const damage = relation === 'weak' ? Math.max(0, raw + impact.perDie + impact.weak!.reduce((total, face) => total + face, 0))
      : Math.max(0, raw - (enemy.armor ?? 0) - Number(warded?.has(enemy.id) ?? false))
    return damage ? changeEnemyHp(current, enemy.id, -(enemy.profileId === 'mistblood' ? Math.ceil(damage / 2) : damage)) : current
  }, board)
  const names = tokens.map(token => token.name || board.enemies.find(enemy => enemy.id === token.enemyId)?.name
    || impact.heroes.find(hero => hero.actor === token.heroId)?.name).filter(Boolean).join(', ')
  return { board: damaged, heroDamage, raw: Math.max(0, raw), names }
}
