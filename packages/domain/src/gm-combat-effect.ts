import type { GmPoint } from './gm-grid'
import type { Prop } from './sprite'
import type { GmOverlay } from './gm-table'
import { gmDruidDamageTypes, type GmDruidDamageType } from './gm-druid'
import type { GmPublicScene } from './gm-presentation'
import type { GmResolutionDraft, gmResolutionPreview } from './gm-resolution'

export const impactResults = ['damage', 'miss', 'resist', 'weak', 'immune', 'absorb', 'contact'] as const
export type WeaponFlight = { prop:Prop; hand:'left'|'right'; element?:GmDruidDamageType; returning:boolean }
export type SpatialEffect = { shape:GmOverlay['tool']|'wall'; origin:GmPoint; cells:GmPoint[] }
export const gestures = ['swing', 'two', 'bash', 'fist', 'bow', 'bolt', 'bullet', 'cast', 'missile', 'throw', 'card', 'bully', 'breath'] as const
export type Gesture = typeof gestures[number]
export const spellVisuals = ['frostburn','cure','leech','gas','ward','raise','aqua','polymorph'] as const
export type CombatEffect = {
  visual?: typeof spellVisuals[number]
  gesture?: Gesture
  hand?: 'left' | 'right'
  guard?: true
  attacker: number
  flight?:WeaponFlight
  field?:SpatialEffect
  delivery?:'touch'|'remote'|'wave'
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
  const manual=attacker===0 && !!effect.field && !effect.targets.length
  if (!manual && !scene.tokens.some(t => t.id === attacker && t.kind !== 'object' && !t.remains)) return
  const lethal = result === 'damage' || result === 'weak' || result === 'resist'
  const visible = new Set(scene.tokens.filter(t => t.kind !== 'object' && (!t.remains || lethal)).map(t => t.id))
  const targets = [...new Set(effect.targets.filter(id => visible.has(id)))]
  if(!targets.length&&!effect.field)return
  const projected:CombatEffect={attacker,result,damageType,targets}
  if (effect.visual !== undefined) {
    if (!spellVisuals.includes(effect.visual)) return
    projected.visual = effect.visual
  }
  if (effect.gesture !== undefined) {
    if (!gestures.includes(effect.gesture)) return
    projected.gesture = effect.gesture
  }
  if (effect.hand !== undefined) {
    if (effect.hand !== 'left' && effect.hand !== 'right') return
    projected.hand = effect.hand
  }
  if (effect.guard !== undefined) {
    if (effect.guard !== true) return
    projected.guard = true
  }
  if(effect.delivery) {
    if(!['touch','remote','wave'].includes(effect.delivery))return
    projected.delivery=effect.delivery
  }
  if(effect.field){
    const {shape,origin,cells}=effect.field
    const {columns,rows,hex}=scene.grid
    const valid=(p:GmPoint)=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<columns&&p.y>=0&&p.y<rows
    if(hex||!['wall','aura','sphere','cone','line','cube','glyph'].includes(shape)||!valid(origin)||
      !Array.isArray(cells)||!cells.length||cells.length>columns*rows||!cells.every(valid))return
    projected.field={shape,origin:{x:origin.x,y:origin.y},cells:cells.map(({x,y})=>({x,y}))}
  }
  if(effect.flight){
    const {hand,prop,element,returning}=effect.flight
    if(!targets.length||targets[0]!==effect.targets[0]||!['left','right'].includes(hand)||
      !['knife','axe','spear','sword','club','hammer','shield','bottle','staff','sling','whip','fist'].includes(prop)||
      typeof returning!=='boolean'||(element!==undefined&&!gmDruidDamageTypes.includes(element)))return
    projected.flight={hand,prop,returning,...element&&{element}}
  }
  return projected
}

export function acceptsImpact(value: unknown, scene: GmPublicScene, revision: number, last: number): value is CombatMessage {
  if (!value || typeof value !== 'object') return false
  const event = value as CombatMessage
  return event.type === 'impact' && event.revision === revision && Number.isSafeInteger(event.sequence) && event.sequence > last &&
    (event.damageType === 'untyped' || gmDruidDamageTypes.includes(event.damageType)) && impactResults.includes(event.result) &&
    Array.isArray(event.targets) && (event.targets.length > 0 || !!event.field) && event.targets.length <= scene.tokens.length &&
    projectImpact(event, scene)?.targets.length === event.targets.length
}
