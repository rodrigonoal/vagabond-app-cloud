import type { GmEncounter, GmLink } from '@vagabond/domain/gm-table'
import { applyAttackToBoard, attackHits } from './hero-attack'
import type { AttackCheck } from './hero-attack'
import { castEnemyHarm, castHarm } from './spell-cast'
import type { TacticalCast } from './spell-cast'
import { wardedCombatants } from './spell-focus'
import type { FocusSpell, RoundWards } from './spell-focus'
import type { CombatMovement } from './combat-movement'
import type { HeroLink } from './PlayArea'
import type { wardReactionChoices, WardHit } from './ward-reaction'
import type { WeaponImbue } from './weapon-imbue'
import { beastAreaEnemyDamage, beastAreaHeroDamage } from './beast-area'
import type { BeastAreaCheck } from './beast-area'

type DamageReview = { attack?: AttackCheck; spellCast?: TacticalCast; beastArea?: BeastAreaCheck }
type CombatReview = DamageReview & { roundWards?: RoundWards; focusedSpells?: readonly FocusSpell[]; movement?: CombatMovement }
export type WardOptionsForHit = (hit: WardHit) => ReturnType<typeof wardReactionChoices>

export function wardHitTarget(board: GmEncounter, combat: CombatReview, hit: WardHit, nativeTrolls = false,
  heroes?: readonly (HeroLink | undefined)[]): GmLink | undefined {
  if (hit.type === 'attack') {
    const attack = combat.attack
    if (!attack?.damage || attack.ward || !attackHits(attack) || attack.key !== hit.key || attack.plan.target !== hit.target) return
    const target = board.enemies.find(enemy => enemy.id === hit.target)
    if (!target?.hp) return
    const outcome = applyAttackToBoard(board, attack, false, hit.sunlight ? 'sunlight' : 'protect', nativeTrolls)
    if (outcome.enemies.some(enemy => enemy.id === target.id && enemy.hp < target.hp)) return { type: 'creature', id: target.id }
    return
  }
  if (hit.type === 'beast') {
    const area = combat.beastArea
    if (!area || area.key !== hit.key || area.wards?.some(ward => ward.target === hit.target)
      || (area.check?.d20 === 20) !== !!hit.critical || area.wards?.length && area.wardCritical !== hit.critical) return
    const token = board.tokens.find(token => token.id === hit.target)
    if (token?.heroId !== undefined && beastAreaHeroDamage(area, area.saves.find(save => save.token === hit.target), hit.critical).damage > 0)
      return { type: 'hero', id: token.heroId }
    const enemy = board.enemies.find(enemy => enemy.id === token?.enemyId)
    if (enemy?.hp && area.creatures.includes(hit.target) && beastAreaEnemyDamage(area, enemy,
      (enemy.armor ?? 0) + Number(wardedCombatants(board, combat).enemies.has(enemy.id)), hit.critical, hit.target) > 0)
      return { type: 'creature', id: enemy.id }
    return
  }
  const cast = combat.spellCast
  const target = cast?.plan.targets.find(target => target.token === hit.target)
  if (!cast || cast.key !== hit.key || !target || cast.wards?.some(ward => ward.target === hit.target)) return
  const token = board.tokens.find(token => token.id === target.token)
  if (token?.heroId !== undefined) {
    const hero = heroes?.[token.heroId - 1]
    if (heroes && !hero?.hp) return
    if (castHarm(cast, target, hero?.armor ?? 0, hero?.draconicElement, hero) > 0) return { type: 'hero', id: token.heroId }
  }
  const enemy = board.enemies.find(enemy => enemy.id === token?.enemyId)
  if (enemy?.hp && castEnemyHarm(enemy, cast, target, Number(wardedCombatants(board, combat).enemies.has(enemy.id))) > 0)
    return { type: 'creature', id: enemy.id }
}

export function stagedWardReactions({ attack, spellCast, beastArea }: DamageReview) {
  return (spellCast?.wards ?? beastArea?.wards)?.map(ward => ward.reaction) ?? (attack?.ward ? [attack.ward] : [])
}

export function imbueManaActor(combat: DamageReview, party: readonly string[], imbues: readonly WeaponImbue[]) {
  const release = combat.attack?.plan.imbue
  const caster = release?.release && imbues.find(imbue => imbue.key === release.source)?.caster
  return caster ? party.indexOf(caster) + 1 : undefined
}

export function mainSpellMana({ attack, spellCast }: DamageReview, imbueCaster?: number) {
  if (spellCast) return new Map([[spellCast.plan.actor, spellCast.plan.price]])
  const price = attack?.plan.imbue?.release?.price
  return new Map(imbueCaster && price ? [[imbueCaster, price]] : [])
}

export function reservedWardMana(combat: DamageReview, imbueCaster?: number) {
  const mana = mainSpellMana(combat, imbueCaster)
  for (const reaction of stagedWardReactions(combat)) mana.set(reaction.actor, (mana.get(reaction.actor) ?? 0) + reaction.amount)
  return mana
}
