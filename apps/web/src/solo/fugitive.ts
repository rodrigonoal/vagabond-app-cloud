import type { Text } from './catalog'
import { icemarkMountainBySettlement, wolfHillBySettlement, woodForestFrom } from './icemark-world'

export const fugitiveTitle: Text = ['Prender o fugitivo', 'Apprehend the fugitive']
export const fugitiveName: Text = ['Fugitivo · Chefe Bandido', 'Fugitive · Bandit Chief']

export function fugitiveTerrain(face: number) {
  return face <= 4 ? 'forest' as const : face <= 7 ? 'hill' as const : 'mountain' as const
}

export function fugitiveSite(issuer: string, face: number) {
  const terrain = fugitiveTerrain(face)
  return terrain === 'forest' ? woodForestFrom(issuer)
    : terrain === 'hill' ? wolfHillBySettlement.get(issuer) : icemarkMountainBySettlement.get(issuer)
}

export const fugitiveTerrainNames: Record<ReturnType<typeof fugitiveTerrain>, Text> = {
  forest: ['Floresta', 'Forest'], hill: ['Colina', 'Hill'], mountain: ['Montanha', 'Mountain'],
}
