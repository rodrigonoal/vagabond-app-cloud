import { gmDruidDamageTypes, type GmDruidDamageType } from './gm-druid'
import type { GmPublicScene } from './gm-presentation'
import type { GmResolutionDraft, gmResolutionPreview } from './gm-resolution'

export const impactResults = ['damage', 'miss', 'resist', 'weak', 'immune', 'absorb', 'contact'] as const
export type CombatEffect = {
  attacker: number
  targets: number[]
  damageType: GmDruidDamageType | 'untyped'
  result: typeof impactResults[number]
}
export type CombatMessage = CombatEffect & { type: 'impact'; sequence: number; revision: number }

// Only confirmed consequences choose an outcome. A zero entered by hand
// carries no information about a defense or the creature's vulnerabilities.
export function confirmedImpact(draft: GmResolutionDraft, review: ReturnType<typeof gmResolutionPreview>): CombatEffect['result'] {
  if (draft.damage !== undefined) return draft.damage > 0 ? 'damage' : 'contact'
  if (draft.defense !== 'manual' && !review.damageDue) return 'miss'
  if (review.damageDue && review.damageDefense?.immune && !review.damageDefense.weak) return 'immune'
  if (review.damageDue && review.damageDefense?.weak && draft.weakRoll !== undefined) return 'weak'
  if (review.damageDue && draft.rawDamage && (review.ancestryHalf || review.damageDefense?.reduction || review.halfDamage)) return 'resist'
  return review.damage ? 'damage' : 'contact'
}

// Whitelist the wire fields. A hidden actor cancels the entire event.
// Do not include private ids, rolls, totals, names or omitted target counts.
export function projectImpact(effect: CombatEffect, scene: GmPublicScene): CombatEffect | undefined {
  const { attacker, result, damageType } = effect
  // The committed scene already contains the remains when the lethal hit arrives.
  if (!scene.tokens.some(t => t.id === attacker && t.kind !== 'object' && !t.remains)) return
  const lethal = result === 'damage' || result === 'weak' || result === 'resist'
  const visible = new Set(scene.tokens.filter(t => t.kind !== 'object' && (!t.remains || lethal)).map(t => t.id))
  const targets = [...new Set(effect.targets.filter(id => visible.has(id)))]
  if (targets.length) return { attacker, result, damageType, targets }
}

export function acceptsImpact(value: unknown, scene: GmPublicScene, revision: number, last: number): value is CombatMessage {
  if (!value || typeof value !== 'object') return false
  const event = value as CombatMessage
  return event.type === 'impact' && event.revision === revision && Number.isSafeInteger(event.sequence) && event.sequence > last &&
    (event.damageType === 'untyped' || gmDruidDamageTypes.includes(event.damageType)) && impactResults.includes(event.result) &&
    Array.isArray(event.targets) && event.targets.length > 0 && event.targets.length <= scene.tokens.length &&
    projectImpact(event, scene)?.targets.length === event.targets.length
}
