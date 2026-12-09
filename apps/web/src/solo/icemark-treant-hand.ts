import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { Text } from './catalog'
import { icemarkCenter } from './icemark-geometry'
import { icemarkLocationHex } from './icemark-world'

// Trace of the contiguous northern woodland surrounding Thulad Deep on the colour map.
// The vertices are in PDF points. The T16 separately requires forest terrain.
const farornCanopy = [
  [610, 173], [621, 131], [683, 102], [722, 124], [771, 132], [800, 157],
  [825, 168], [821, 217], [780, 239], [761, 252], [704, 259], [689, 295],
  [686, 332], [664, 348], [663, 376], [647, 394], [651, 420], [635, 461],
  [608, 484], [573, 490], [544, 483], [516, 502], [489, 502], [467, 492],
  [479, 460], [480, 427], [483, 401], [472, 369], [464, 344], [454, 308],
  [449, 270], [456, 240], [474, 220], [520, 208], [550, 185], [587, 182],
] as const

export function isFarornForest(site?: string) {
  const hex = icemarkLocationHex(site)
  if (!hex) return false
  const { x, y } = icemarkCenter(hex)
  return farornCanopy.reduce((within, [ax, ay], index) => {
    const [bx, by] = farornCanopy[(index + 1) % farornCanopy.length]!
    return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !within : within
  }, false)
}

export const treantHandTitle: Text = ['A mão do Treant', 'The Treant’s Hand']
export const isTreantHand = (event?: number) => event === 102 || event === 115
export const fangrimTreant = 'treant-icemark-fangrim'
export const farornTreant = 'treant-icemark-farorn'
export const isIcemarkTreant = (profile?: string) => profile === fangrimTreant || profile === farornTreant
export const treantName = (farorn: boolean): Text =>
  farorn ? ['Ente de Farorn', 'Farorn Treant'] : ['Ente de Fangrim', 'Fangrim Treant']

export function leastAgileTraveler<T extends { saves?: { reflex: number | null } }>(travelers: readonly T[]) {
  return travelers.reduce<T | undefined>((least, traveler) => {
    const reflex = traveler.saves?.reflex
    return reflex != null && (!least || reflex > (least.saves?.reflex ?? -Infinity)) ? traveler : least
  }, undefined)
}

export function fallenIcemarkTreants(board?: GmEncounter) {
  return board?.enemies.filter(enemy => enemy.hp === 0 && isIcemarkTreant(enemy.profileId)).length ?? 0
}

export function icemarkTreantSpoils(faces: readonly number[]) {
  const resin = faces.filter(face => face <= 3).length
  const heartwood = faces.filter(face => face >= 8).length
  return [
    { name: ['Resina de ente', 'Treant Bark Resin'] as Text, note: ['Alquimia e armas · Icemark p. 412', 'Alchemy and weapons · Icemark p. 412'] as Text, quantity: resin },
    { name: ['Lascas de cerne de ente', 'Treant Heartwood Chips'] as Text, note: ['Bebidas · Icemark p. 412', 'Brewing · Icemark p. 412'] as Text, quantity: faces.length - resin - heartwood },
    { name: ['Cerne de ente', 'Treant Heartwood'] as Text, note: ['Bebidas e armas · Icemark p. 412', 'Brewing and weapons · Icemark p. 412'] as Text, quantity: heartwood },
  ].filter(material => material.quantity > 0)
}
