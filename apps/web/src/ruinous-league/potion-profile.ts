import { potionBeastForms } from '@vagabond/domain/item-use'
import { acceptsProfile, needsProfile, polymorphPotion, shapeDose } from './potion-time'
import { leagueBattleHeroes } from './combat-round'
import { syncForms } from './spell-form'
import type { PartySave } from './party-save'

// The d66 is already paid and saved. Some animals have no single stat block
// in the book. Use the player's selection without spending or rolling again.
export function settlePotionProfile(party: PartySave, form: string, variant = 0): PartySave | undefined {
  const who = party.heroes.find(needsProfile)
  if (!who || !acceptsProfile(shapeDose(who)!.face!, form) || !potionBeastForms.some(p => p.id === form) || variant !== 0 && !(form === 'dog' && variant === 1)) return
  const heroes = party.heroes.map(h => h === who ? { ...h,
    choices: { ...h.choices, tracking: { ...h.choices.tracking, potionForm: form } },
    potions: h.potions?.map(p => p.id === polymorphPotion ? { ...p, variant: variant || undefined } : p),
  } : h)
  const updated = { ...party, heroes }
  if (!party.battle) return updated
  const battle = syncForms({ ...party.battle, heroes })
  const { pending } = battle
  if (pending?.kind === 'defense') {
    battle.pending = { ...pending, exchange: { ...pending.exchange, encounter: battle.encounter, heroes: leagueBattleHeroes(battle) } }
  }
  return { ...updated, battle }
}
