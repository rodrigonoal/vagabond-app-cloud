import type { GearItem } from '@vagabond/rulebook/gear'
import { namedRelicBase } from './relic-equipment'
import { handLoadout } from './gear-actions'
import type { Decisions } from './choices'
import type { deriveGear } from './gear'
import type { Identity } from './appearance'

const groups = {
  torch: 'torch torch-basic torch-frigidflame torch-repel-beast torch-sentry',
  lantern: 'lamp lantern bullseye-lantern hooded-lantern',
  sword: 'longsword shortsword greatsword rapier league-longsword-plus-one',
  axe: 'battleaxe handaxe greataxe',
  knife: 'dagger katar',
  spear: 'spear lance javelin poleblade pike lucerne league-halberd',
  bow: 'shortbow longbow',
  crossbow: 'crossbow light-crossbow arbalest league-hand-crossbow',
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
// Equipment identity survives translation and custom display names.
export function heldProp(item: GearItem, kind: 'weapon' | 'instrument' | 'focus' | 'light', hands = 1): Prop {
  const prop = props.get(namedRelicBase(item.id) ?? item.id)
  if (prop) return prop
  // Smaller handheld flames and sunrods share the upright grip.
  if (kind === 'light') return 'torch'
  if (kind !== 'weapon') return kind
  const w = item.weapon
  if (w?.ammo === 'bolts') return 'crossbow'
  if (w?.ammo === 'arrows') return 'bow'
  if (w?.ammo === 'sling-stones') return 'sling'
  if (w?.ammo || w?.skills.includes('ranged')) return 'gun'
  if (w?.properties.includes('long')) return 'spear'
  if (w?.properties.includes('defense')) return 'shield'
  if (w?.skills.includes('brawl')) return hands === 2 ? 'club' : 'fist'
  if (w?.skills.includes('finesse') && hands === 1) return 'knife'
  return 'sword'
}
export type Loadout = { left?: Prop; right?: Prop; both?: boolean; armor?: 'light' | 'medium' | 'heavy' }
export type Portrait = Identity & Loadout & { element?: Decisions['resistance'] }
export function characterSprite(state: Decisions, gear: ReturnType<typeof deriveGear>): Portrait {
  const { left, right } = handLoadout(state, gear)
  const prop = (item: typeof left) =>
    item && heldProp(item.line.item, item.kind, item.hands)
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
