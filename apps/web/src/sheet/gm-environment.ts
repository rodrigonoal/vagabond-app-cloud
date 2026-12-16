import type { GmEncounter, GmSurface, GmToken } from '@vagabond/domain/gm-table'

export const groundNames: Record<GmSurface, [string, string]> = {
  frost: ['Rua nevada', 'Snowy cobbles'], sea: ['Mar', 'Sea'],
  planks: ['Tábuas', 'Planks'], ice: ['Gelo', 'Ice'],
  grass: ['Grama', 'Grass'], dirt: ['Terra', 'Dirt'],
  sand: ['Areia', 'Sand'], snow: ['Neve', 'Snow'],
  wood: ['Madeira', 'Wood'], water: ['Água', 'Water'],
  stone: ['Pedra', 'Stone'], cobblestone: ['Calçamento', 'Cobblestone'],
}
// Match the midtone of each material so lights and shadows converge gently.
export const washes: Record<GmSurface, string> = {
  frost: '#c4c6cf47', snow:'#d7dbe252', ice:'#aecbdc4d',
  wood:'#ba937a57', planks:'#b7988052', dirt:'#b1977a4d',
  grass:'#929f7259', sand:'#d4bd9742', water:'#73a7b445',
  sea:'#648aa438', stone:'#a09ca457', cobblestone:'#a19b9652',
}
export function groundStyle({ underlay, grid, surface }: Pick<GmEncounter, 'underlay' | 'grid' | 'surface'>) {
  if (!surface || grid?.mode === 'hex' || underlay) return
  const wash = washes[surface]
  return { backgroundImage: `linear-gradient(${wash},${wash}),url("/environment/${surface}.png")` }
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
