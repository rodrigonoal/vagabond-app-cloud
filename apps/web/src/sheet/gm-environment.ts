import type { GmEncounter, GmSurface, GmToken } from '@vagabond/domain/gm-table'

export const groundNames: Record<GmSurface, [string, string]> = {
  grass: ['Grama', 'Grass'], dirt: ['Terra', 'Dirt'],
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
