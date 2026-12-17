import type { GmSurface } from '@vagabond/domain/gm-table'

// Only data supplied by this view. The public adapter never fetches a GM encounter.
export type BattlefieldScene = {
  columns:number
  rows:number
  pitch:number
  surface?:GmSurface
  lines?:{color?:string; opacity?:number}
}
