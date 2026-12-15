import type { GmEncounter, GmSurface, GmToken } from '@vagabond/domain/gm-table'

export const groundNames: Record<GmSurface, [string, string]> = {
  frost: ['Rua nevada', 'Snowy cobbles'], sea: ['Mar', 'Sea'],
  planks: ['Tábuas', 'Planks'], ice: ['Gelo', 'Ice'],
  grass: ['Grama', 'Grass'], dirt: ['Terra', 'Dirt'],
  sand: ['Areia', 'Sand'], snow: ['Neve', 'Snow'],
  wood: ['Madeira', 'Wood'], water: ['Água', 'Water'],
  stone: ['Pedra', 'Stone'], cobblestone: ['Calçamento', 'Cobblestone'],
}
export function groundStyle({ underlay, grid, surface }: Pick<GmEncounter, 'underlay' | 'grid' | 'surface'>) {
  if (!surface || grid?.mode === 'hex' || underlay) return
  return { backgroundImage: `url("/environment/${surface}.png")` }
}

// Keep the original marker order for keyboard traversal, stacks and pointer
// capture. Within each row reserve separate positions for props and figures.
export function sceneDepth(row: number, height: number, kind: GmToken['kind']) {
  return 5 + 2 * (row + height) + Number(kind !== 'object')
}

export type ScenePoint = { x: number; y: number; width?: number; height?: number }

export function coversFigure(prop: ScenePoint, art: { width: number; height: number }, actor: ScenePoint) {
  const x = prop.x + (prop.width ?? 1) / 2
  const y = prop.y + (prop.height ?? 1)
  return y > actor.y + (actor.height ?? 1) && y - .1 - art.height < actor.y + (actor.height ?? 1)
    && x + art.width / 2 > actor.x && x - art.width / 2 < actor.x + (actor.width ?? 1)
}
