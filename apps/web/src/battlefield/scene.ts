import type { useSceneArt } from '../sheet/GmSceneArt'
import type { useIllumination } from '../sheet/GmLighting'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { GmSurface } from '@vagabond/domain/gm-table'

// Only data supplied by this view. The public adapter never fetches a GM encounter.
export type BattlefieldScene = {
  columns:number
  rows:number
  pitch:number
  surface?:GmSurface
  placement:ReturnType<typeof useSceneArt>['placement']
  contacts:ReturnType<typeof useSceneArt>['contacts']
  panes:ReturnType<typeof useSceneArt>['panes']
  light:ReturnType<typeof useIllumination>
  lighting?:GmLighting
  lines?:{color?:string; opacity?:number}
}
