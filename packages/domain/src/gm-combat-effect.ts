import type { GmPoint } from './gm-grid'
import { deliveryIds, type DeliveryId, type SpellMode } from './spell-calculator'
import type { Prop } from './sprite'
import type { GmOverlay } from './gm-table'
import { gmDruidDamageTypes, type GmDruidDamageType } from './gm-druid'
import type { GmPublicScene } from './gm-presentation'
import type { GmResolutionDraft, gmResolutionPreview } from './gm-resolution'

export const impactResults = ['damage', 'miss', 'resist', 'weak', 'immune', 'absorb', 'contact'] as const
export type WeaponFlight = { prop:Prop; hand:'left'|'right'; element?:GmDruidDamageType; returning:boolean }
export type SpatialEffect = { shape:GmOverlay['tool']|'wall'; origin:GmPoint; cells:GmPoint[]; cone?: { aim:GmPoint; length:number; width:number } }
export const gestures = ['swing', 'two', 'bash', 'fist', 'bow', 'bolt', 'bullet', 'cast', 'missile', 'throw', 'card', 'bully', 'breath'] as const
export type Gesture = typeof gestures[number]
export const spellVisuals = [
  'adhere','amplify','animate','apoplex','aqua','babble','beast','bless','blink','burn',
  'charm','color','confuse','cure','morph','disintegrate','dispel','doom','enchant','enflesh',
  'erupt','fade','fear','fog','forge','freeze','frostburn','gas','goop','guide',
  'gust','hand','hold','hymn','junk','kinesis','knock','leech','levitate','life',
  'light','mend','mirage','missile','moon','mute','polymorph','portal','raise','rust',
  'shade','shrink','sleep','speak','sprout','tempo','terraform','truth','ward','zap',
] as const
export type SpellVisual = typeof spellVisuals[number]
export const narrativeSpells = new Set<SpellVisual>(['amplify','babble','speak','truth'])
export const combatCues = ['heal','condition','cleanse','armor','save','defeat','down','flank','tap','breath','cardistry','bully',
  'sneak-attack','hunters-mark','precision','inspiration','resolve','valor','step-up','revelator-lay-on-hands','feral-shift','hex','magus-arcane-surge','sorcerer-quickening'] as const
export type CombatCue = typeof combatCues[number]
export function spellVisual(id: string | undefined) {
  return spellVisuals.find(key => key === id)
}
const patterns = ['rush','guard','rally','strike','aim','bind','craft','pulse'] as const
export type Flourish = { pattern:typeof patterns[number]; tone:SpellVisual; sprite?:true }
export type CombatEffect = {
  flourish?: Flourish
  cues?: CombatCue[]
  recovered?: number
  followup?: true
  stamp?: { time: number; seed: number; sceneId?: string; eventId?: number }
  drain?: 'loss' | 'return'
  bolts?: number
  mode?: SpellMode
  method?: DeliveryId
  critical?: true
  visual?: typeof spellVisuals[number]
  gesture?: Gesture
  hand?: 'left' | 'right'
  guard?: true
  attacker: number
  flight?:WeaponFlight
  field?:SpatialEffect
  delivery?:'touch'|'remote'|'wave'
  targets: number[]
  hurt?: number[]
  damageType: GmDruidDamageType | 'untyped'
  result: typeof impactResults[number]
}
export type CombatMessage = CombatEffect & { type: 'impact'; sequence: number; revision: number }

export function impactStamp(revision: number, sequence: number, time: number, sceneId?: string) {
  return { time, seed: (Math.imul(revision, 0x9e3779b1) ^ Math.imul(sequence, 0x85ebca6b)) >>> 0,
    ...(sceneId && { sceneId, eventId: sequence }) }
}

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
  if (!manual && !scene.tokens.some(t => t.id === attacker && t.kind !== 'object' && !t.remains && !t.conditions?.includes('invisible'))) return
  const lethal = result === 'damage' || result === 'weak' || result === 'resist'
  const visible = new Set(scene.tokens.filter(t => t.kind !== 'object' && !t.conditions?.includes('invisible') && (!t.remains || lethal)).map(t => t.id))
  const targets = [...new Set(effect.targets.filter(id => visible.has(id)))]
  if(!targets.length&&!effect.field)return
  const projected:CombatEffect={attacker,result,damageType,targets}
  if (effect.hurt !== undefined) {
    if (!lethal || !Array.isArray(effect.hurt) || effect.hurt.length > effect.targets.length) return
    projected.hurt = targets.filter(id => effect.hurt!.includes(id))
  }
  if (effect.flourish!==undefined) {
    const {pattern,tone}=effect.flourish??{}
    if (!targets.length || manual || result!=='contact' || !patterns.includes(pattern) ||
        !spellVisuals.includes(tone) || narrativeSpells.has(tone)) return
    if (effect.flourish.sprite!==undefined && effect.flourish.sprite!==true) return
    projected.flourish={pattern,tone,...(effect.flourish.sprite && {sprite:true as const})}
  }
  if (effect.followup === true) projected.followup = true
  if (effect.cues !== undefined) {
    if (!Array.isArray(effect.cues) || effect.cues.length > combatCues.length || !effect.cues.every(cue => combatCues.includes(cue))) return
    const recipients = scene.tokens.filter(token => targets.includes(token.id))
    const cues = effect.cues.filter(cue => {
      if (cue === 'tap' || cue === 'sorcerer-quickening') return !!effect.visual && !manual && result !== 'miss' &&
        (cue !== 'tap' || !!scene.tokens.find(token => token.id === attacker)?.health)
      if (!targets.length || result === 'miss') return false
      if (cue === 'defeat') return recipients.every(token => token.remains)
      if (cue === 'down' || cue === 'heal' || cue === 'revelator-lay-on-hands') return recipients.every(token => token.health)
      if (cue === 'hunters-mark' || cue === 'precision') return recipients.every(token => token.marked)
      if (cue === 'hex') return recipients.every(token => token.hexed)
      if (cue === 'condition' || cue === 'cleanse') return recipients.every(token => token.conditions)
      if (['inspiration','resolve','valor','step-up'].includes(cue)) return recipients.every(token => token.effects?.some(item => item.sourceFeature === cue))
      return true
    })
    if (cues.length) projected.cues = [...new Set(cues)]
    if (!cues.length && !effect.visual && result === 'contact' && effect.cues.length) return
    if (cues.includes('heal') && recipients.every(token => token.health?.points) &&
      Number.isSafeInteger(effect.recovered) && effect.recovered! > 0) projected.recovered = effect.recovered
  }
  if (effect.stamp !== undefined) {
    const stamp = effect.stamp
    if (!stamp || !Number.isSafeInteger(stamp.time) || stamp.time < 0 || stamp.seed !== (stamp.seed >>> 0)) return
    if (stamp.sceneId !== scene.sceneId || (stamp.sceneId === undefined ? stamp.eventId !== undefined :
      !Number.isSafeInteger(stamp.eventId) || stamp.eventId! <= 0)) return
    projected.stamp = { time: stamp.time, seed: stamp.seed, ...(stamp.sceneId && {sceneId:stamp.sceneId,eventId:stamp.eventId}) }
  }
  if (effect.visual !== undefined) {
    if (!spellVisuals.includes(effect.visual) || narrativeSpells.has(effect.visual)) return
    projected.visual = effect.visual
  }
  if (effect.mode !== undefined) {
    if (!effect.visual || !['damage','effect','both'].includes(effect.mode)) return
    projected.mode = effect.mode
  }
  if (effect.method !== undefined) {
    if (!effect.visual || !deliveryIds.includes(effect.method)) return
    projected.method = effect.method
  }
  if (effect.drain !== undefined) {
    if (effect.visual !== 'leech' || !lethal || !targets.length || effect.mode === 'damage' ||
        (effect.drain !== 'loss' && effect.drain !== 'return')) return
    projected.drain = effect.drain
  }
  if (effect.bolts !== undefined) {
    if (effect.visual !== 'missile' || !targets.length || effect.mode === 'damage' ||
        !Number.isSafeInteger(effect.bolts) || effect.bolts < 1 || effect.bolts * targets.length > 10_000) return
    projected.bolts = effect.bolts
  }
  if (effect.critical !== undefined) {
    if (effect.critical !== true || result === 'miss') return
    projected.critical = true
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
    const {shape,origin,cells,cone}=effect.field
    const {columns,rows,hex}=scene.grid
    const valid=(p:GmPoint)=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<columns&&p.y>=0&&p.y<rows
    if(hex||!['wall','aura','sphere','cone','line','cube','glyph'].includes(shape)||!valid(origin)||
      !Array.isArray(cells)||!cells.length||cells.length>columns*rows||!cells.every(valid))return
    projected.field={shape,origin:{x:origin.x,y:origin.y},cells:cells.map(({x,y})=>({x,y}))}
    if (cone) {
      const {aim,length,width} = cone
      if (shape !== 'cone' || !valid(aim) || !(length > 0 && length <= 1024 && width > 0 && width <= 1024) ||
        !Number.isFinite(length) || !Number.isFinite(width)) return
      projected.field.cone = {aim:{x:aim.x,y:aim.y},length,width}
    }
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

export function acceptsImpact(value: unknown, scene: GmPublicScene, revision: number, last: number, now = Date.now()): value is CombatMessage {
  if (!value || typeof value !== 'object') return false
  const event = value as CombatMessage
  const valid = event.type === 'impact' && event.revision === revision && Number.isSafeInteger(event.sequence) && event.sequence > last &&
    (event.stamp === undefined ? scene.sceneId === undefined : !!event.stamp && (!scene.sceneId || event.stamp.eventId === event.sequence) &&
      event.stamp.time <= now + 100 && now - event.stamp.time < 1500 &&
      event.stamp.seed === impactStamp(revision,event.sequence,event.stamp.time).seed) &&
    (event.damageType === 'untyped' || gmDruidDamageTypes.includes(event.damageType)) && impactResults.includes(event.result) &&
    Array.isArray(event.targets) && (event.targets.length > 0 || !!event.field) && event.targets.length <= scene.tokens.length
  if (!valid) return false
  const projected = projectImpact(event, scene)
  return !!projected && projected.targets.length === event.targets.length && projected.hurt?.length === event.hurt?.length && projected.recovered === event.recovered &&
    projected.cues?.length === event.cues?.length && projected.followup === event.followup
}
