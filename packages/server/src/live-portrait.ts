import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { catalog, normalizeAppearance } from '@vagabond/domain/appearance'
import { elements } from '@vagabond/rulebook/character-rules'

const props = new Set<Prop>(['sword','axe','knife','spear','bow','crossbow','staff','shield','hammer','club','gun','fist','whip','sling','bottle','focus','instrument'])

// The controller gets only the public visual choices from the stored combat snapshot.
export function livePortrait(p?: Portrait): Portrait | undefined {
  if (!p || typeof p.ancestry !== 'string' || !p.appearance) return
  const { id, feminine } = catalog(p)
  if (id !== p.ancestry) return
  const portrait: Portrait = {
    ancestry: id, gender: feminine ? 'feminine' : 'masculine',
    appearance: normalizeAppearance(p),
  }
  if (p.left && props.has(p.left)) portrait.left = p.left
  if (p.right && props.has(p.right)) portrait.right = p.right
  if (p.both === true) portrait.both = true
  if (p.armor === 'light' || p.armor === 'medium' || p.armor === 'heavy') portrait.armor = p.armor
  if (id === 'draken' && typeof p.element === 'string' && Object.hasOwn(elements, p.element)) portrait.element = p.element
  return portrait
}
