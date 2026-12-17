import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import type { CombatEffect, Gesture } from '@vagabond/domain/gm-combat-effect'
import type { GmHero } from '@vagabond/domain/gm-table'
import { heldKey } from '@vagabond/domain/weapon-magic'

// Whitelist only the gesture and hand. Keep inventory keys, roll data and names off the presentation wire.
export function gestureCue(action: Pick<GmTacticalAction, 'kind'|'names'|'id'|'weapon'>, combat?: GmHero['combat']): Pick<CombatEffect,'hand'|'gesture'> {
  const name = action.names[1]
  const left = !!action.weapon && heldKey(combat?.loadout?.left) === action.weapon
  const unarmed = /unarmed|punch|desarmado/i.test(name) || action.weapon === 'unarmed'
  const freeLeft = unarmed && combat?.sprite?.right && !combat.sprite.left && !combat.sprite.both
  const hand = left || freeLeft ? 'left' : 'right'
  const item = combat?.sprite?.[hand]
  const cue = (gesture: Gesture) => ({ gesture, hand } as const)
  if (action.id.startsWith('bully-')) return cue('bully')
  if (/breath|sopro/i.test(name)) return cue('breath')
  if (/\b(cards?|cartas?|deck|tarot|baralho)\b/i.test(name + ' ' + action.weapon)) return cue('card')
  if (action.kind === 'cast') return cue(/missile|firebolt|ray|magic arrow/i.test(name) ? 'missile' : 'cast')
  if (action.id.startsWith('throw-') || /throw|hurl/i.test(name)) return cue('throw')
  if (/shield|buckler|escudo/i.test(name) || item === 'shield' && action.weapon) return cue('bash')
  if (unarmed || item === 'fist') return cue('fist')
  if (/crossbow|arbalest|bolt/i.test(name) || item === 'crossbow') return cue('bolt')
  if (/gun|pistol|rifle|musket/i.test(name) || item === 'gun') return cue('bullet')
  if (/bow|arrow/i.test(name) || item === 'bow') return cue('bow')
  if (action.kind === 'ranged') return cue(/spear|knife|dagger|axe|javelin|rock/i.test(name) ? 'throw' : 'bow')
  return cue(combat?.sprite?.both ? 'two' : 'swing')
}
