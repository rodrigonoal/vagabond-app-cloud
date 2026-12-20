// The generated fits are the same inputs used to publish the SVG guides.
// This development library never resolves a character or changes a save.
import library from '../../../../docs/marionette/guides/fits.json'
import { dimensions, type Coordinate, type Dimensions } from './body'
import { profiles, type Anatomy, type Profile } from './proportions'
import type { Mounts, Extra } from './volumes'
import type { Action } from './solve'

export type Fit = Mounts & {
  proportions: Dimensions
  targets: Record<string,Coordinate>
  armAction?: Action
  heavy?: boolean
  extras?: Extra[]
}
export type Entry = {
  name: string
  profile: Profile
  graph: Anatomy
  fluid?: 'acid'|'water'
  fit?: Fit
}

export const shared:Entry[] = [
  ...profiles.map(profile=>({name:profile,profile,graph:'biped' as const})),
  {name:'harpy',profile:'standard',graph:'wing'},
  {name:'centaur',profile:'standard',graph:'centaur'},
  {name:'acid',profile:'standard',graph:'biped',fluid:'acid'},
  {name:'water',profile:'standard',graph:'biped',fluid:'water'},
]
// JSON widens each coordinate tuple to number[]. The generator and
// the round-trip suite check these against the corresponding rig.
const fits=library.fits as unknown as Record<string,{profile:Profile;graph:Anatomy;study:Fit}>
export const entries:Entry[] = [
  ...shared,
  ...Object.entries(fits).map(([name,{profile,graph,study}])=>({name,profile,graph,fit:study})),
]
export const cast=['standard','elf/feminine','orc/masculine','dwarf/masculine','harpy/feminine','centaur/masculine']
export function lookup(name:string) {
  const match=entries.find(entry=>entry.name===name)
  if(!match)throw Error('Missing study '+name)
  return match
}
export function startingPose(entry:Entry):Fit {
  return entry.fit ? structuredClone(entry.fit) : {proportions:{...dimensions[entry.profile]},targets:{}}
}
