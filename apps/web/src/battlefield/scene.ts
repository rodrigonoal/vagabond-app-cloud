import type { PublicToken } from '@vagabond/domain/gm-presentation'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import type { SpellVisual } from '@vagabond/domain/gm-combat-effect'

export type Appearance = {
  turn?: boolean
  previewLayer?: 'actor' | 'down' | 'remains'
  form?: string
  noTransition?: true
  // 'arrival' also permits a reveal on a committed room change.
  entering?: boolean | 'arrival'
  burning?: boolean
  frostburn?: boolean
  warded?: boolean
  marked?: boolean
  hexed?: boolean
  focus?: SpellVisual[]
  auras?: PublicToken['auras']
  carry?: 'front' | 'grapple'
  attachment?: PublicToken['attachment']
  rage?: boolean
  hexCaster?: boolean
  breathReady?: boolean
  airborne?: boolean
  health?: number | null
  levitating?: number
  sprite?: PublicToken['sprite']
  remains?: PublicToken['remains']
  east?: boolean
  facing?: GmFacing
}

// Compare the authorized appearance of the same marker across revisions.
export function formOf(sprite: Appearance['sprite']) {
  if (sprite && 'id' in sprite) return sprite.id
  return sprite?.portrait.harbor === 'whiskers' ? 'whiskers' : undefined
}

type Bounds = { x: number; y: number; width: number; height: number }
export type ActorBox = Bounds & { hit?: { canvas: HTMLCanvasElement; z: number }; ink?: Bounds; grip?: { x: number; y: number; parent: number; held: boolean } }
// Shared with preview input only after the scene has finished binding its textures.
export const doorSprites = new WeakMap<HTMLElement, { id: number; sprite: import('./sprites').ProjectedSprite }[]>()
export const actorBounds = new WeakMap<HTMLElement, Map<number, ActorBox>>()
import type { useSceneArt } from '../sheet/GmSceneArt'
import type { useIllumination } from '../sheet/GmLighting'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { GmSurface } from '@vagabond/domain/gm-table'

export type BattlefieldHealth = {
  sceneId?: string
  revision?: number
  status: 'webgl' | '2d' | 'error'
  reason?: 'unavailable' | 'lost' | 'render' | 'safe'
}

// Only data supplied by this view. The public adapter never fetches a GM encounter.
export type BattlefieldScene = {
  sceneId?: string
  revision?: number
  atmosphere?: import('@vagabond/domain/gm-atmosphere').Atmosphere
  weather?: import('@vagabond/domain/gm-presentation').GmPublicScene['weather']
  hex: boolean
  columns: number
  rows: number
  pitch: number
  background?: import('@vagabond/domain/gm-presentation').GmPublicScene['background']
  surface?: GmSurface
  surroundings?: import('../sheet/gm-diorama-backdrop').Surroundings
  exterior: Parameters<typeof import('../sheet/GmMasonry').masonryLayout>[0]
  appearances: Map<number, Appearance>
  placement: ReturnType<typeof useSceneArt>['placement']
  contacts: ReturnType<typeof useSceneArt>['contacts']
  panes: ReturnType<typeof useSceneArt>['panes']
  light: ReturnType<typeof useIllumination>
  lighting?: GmLighting
  guides: import('./tactical').Guides
  lines?: { color?: string; opacity?: number }
}
