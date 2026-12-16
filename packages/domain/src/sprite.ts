import { handLoadout } from './gear-actions'
import type { Decisions } from './choices'
import type { deriveGear } from './gear'
import type { Identity } from './appearance'

const groups = {
  sword: 'longsword shortsword greatsword rapier',
  axe: 'battleaxe handaxe greataxe',
  knife: 'dagger katar',
  spear: 'spear lance javelin poleblade pike lucerne',
  bow: 'shortbow longbow',
  crossbow: 'crossbow light-crossbow arbalest',
  staff: 'staff',
  shield: 'shield greatshield spiked-shield',
  hammer: 'warhammer maul light-hammer',
  club: 'club greatclub mace morningstar flail',
  gun: 'handgun rifle shotgun sawn-off-shotgun',
  fist: 'caestus',
  whip: 'chain-whip leather-whip',
  sling: 'sling',
  bottle: 'glass-bottle',
}
export type Prop = keyof typeof groups | 'focus' | 'instrument'
const props = new Map(
  Object.entries(groups).flatMap(([key, ids]) => ids.split(' ').map((id) => [id, key as Prop] as const))
)
export type Loadout = { left?: Prop; right?: Prop; both?: boolean; armor?: 'light' | 'medium' | 'heavy' }
export type Portrait = Identity & Loadout & { element?: Decisions['resistance'] }
export function characterSprite(state: Decisions, gear: ReturnType<typeof deriveGear>): Portrait {
  const { left, right } = handLoadout(state, gear)
  const prop = (item: typeof left) =>
    item && (props.get(item.line.item.id) ?? (item.kind === 'weapon'||item.kind==='light' ? undefined : item.kind))
  const armor = gear.wornArmor?.item
  const both = left?.hands === 2
  return {
    ancestry: state.ancestry,
    gender: state.gender,
    appearance: state.appearance,
    element: state.ancestry === 'draken' ? state.resistance : undefined,
    left: both ? undefined : prop(left),
    right: prop(right),
    both,
    armor:
      armor?.armorWeight ??
      (armor?.id === 'heavy-armor'
        ? 'heavy'
        : armor?.id === 'medium-armor'
        ? 'medium'
        : armor?.id === 'light-armor'
        ? 'light'
        : undefined),
  }
}
