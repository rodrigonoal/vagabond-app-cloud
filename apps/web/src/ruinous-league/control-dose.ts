import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'

export const controlDrinks = ['potion-control-beast', 'potion-control-person', 'potion-control-monster'] as const
export type ControlDrink = typeof controlDrinks[number]
export const isControl = (id: unknown): id is ControlDrink => controlDrinks.some(p => p === id)

// Alpha p. 86 lists specific types. Use printed parenthetical types
// as well as the main entry. Hulking changes grapples, not type.
export function controlType(profile: string | undefined, potion: ControlDrink) {
  const type = gmReferenceProfileById.get(profile ?? '')?.type
  if (!type) return false
  if (potion === 'potion-control-person') return type === 'Humanlike' || profile === 'goblin' || profile === 'hobgoblin'
    || profile === 'bugbear' || profile === 'elf' || profile === 'dwarf'
  const types = type.split(/[ ()]+/)
  return potion === 'potion-control-beast' ? types.includes('Beast')
    : types.some(t => ['Plant', 'Giant', 'Undead', 'Wyrm'].includes(t))
}
