import { creatureFinish } from '../art/creature-materials'
import type { GmSurface, GmToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { ReliefIndex } from '@vagabond/domain/gm-relief'
import type { CSSProperties } from 'react'

type Piece = { id?: number } & Pick<
  GmToken,
  'x' | 'y' | 'width' | 'height' | 'footprint' | 'movementMode' | 'surface' | 'terrain' | 'scenery' | 'spellIce'
> & { kind: string }
export type Contact = {
  material: string
  lip?: number
  depth: number
  flight: boolean
  reflection: number
  style: CSSProperties
}
const aquatic = /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/
const airborne = /^(will-o-wisp|ghost|specter|elemental-(lesser-|greater-)?air|bat|bat-giant|dethbat|firebat|flying-spellbook|wyvern|quetzalcoatlus|roc)$/
export function gmFlying(mode:string|undefined,profile?:string){
  return mode==='fly'||mode==='glide'||(!mode && airborne.test(profile??''))
}
const platforms = new Set([
  'bridge',
  'footbridge',
  'deck',
  'gangway',
  'wharf',
  'skiff',
  'stairs',
  'stoneSteps',
  'stage',
])
// A single reflected hue for the short stain and the longer cast.
export const shadowInks = {
  frost: '54 55 107', meadow: '28 57 42', timber: '68 32 28',
  river: '26 52 80', sand: '98 57 44', stone: '39 30 58',
}

export function shadowTone(surface?: string) {
  switch (surface) {
    case 'snow': case 'ice': case 'frost': return 'frost'
    case 'grass': case 'earth': return 'meadow'
    case 'timber': case 'wood': case 'bridge': case 'deck': case 'planks': return 'timber'
    case 'water': case 'shallow': case 'sea': return 'river'
    case 'sand': case 'dirt': case 'mud': return 'sand'
    default: return 'stone'
  }
}

export function materialField(tokens: Piece[], surface: GmSurface | undefined, at?: ReliefIndex) {
  const tiles = new Map<number, string>()
  const supports = new Map<number, string>()
  const floating = new Set<number>()
  for (const t of tokens) {
    if (t.kind !== 'object') continue
    const id = t.scenery
    const top = t.spellIce
      ? 'ice'
      : id && platforms.has(id)
        ? 'deck'
        : id === 'slush' || id === 'puddle'
          ? 'shallow'
          : id === 'tarn'
            ? 'ice'
            : id === 'ruts'
              ? 'mud'
              : undefined
    const soil = t.surface ?? (t.terrain === 'water' ? 'water' : undefined)
    if (!top && !soil && id !== 'floes') continue
    for (const p of gmFootprintCells(t)) {
      const key = p.x + p.y * 64
      if (top) supports.set(key, top)
      if (id === 'skiff' || id === 'floes') floating.add(key)
      if (soil) tiles.set(key, soil)
    }
  }
  return (x: number, y: number, film = false) => {
    const key = x + y * 64
    const top = supports.get(key)
    // A skiff supports feet but leaves water around its hull. Wet decals
    // already contain their own shoreline, unlike an actual shallow tile.
    if (film && floating.has(key)) return 'sea'
    if (film && top === 'shallow') return tiles.get(key) ?? surface
    const relief = at?.(x, y)
    return top ?? relief?.material ?? tiles.get(key) ?? surface
  }
}

export function submergedRemains(piece: Piece, terrain: ReturnType<typeof materialField>) {
  return gmFootprintCells(piece).every(({x, y}) => {
    const material = terrain(x, y)
    return material === 'water' || material === 'sea'
  })
}

export function waterBank(terrain: ReturnType<typeof materialField>, x:number, y:number, columns:number, rows:number) {
  const wet = (material:string|undefined) => material==='water' || material==='sea' || material==='shallow'
  const here = terrain(x,y)
  if (here!=='water' && here!=='sea') return
  const left = x>0 && !wet(terrain(x-1,y))
  const right = x+1<columns && !wet(terrain(x+1,y))
  const back = y>0 && !wet(terrain(x,y-1))
  const front = y+1<rows && !wet(terrain(x,y+1))
  return { left,right,back,front }
}

export function bodyContact(
  t: Piece,
  profile: string | undefined,
  materialAt: ReturnType<typeof materialField>,
  ground?: Pick<import('./GmRelief').Ground, 'base' | 'pitch' | 'shift'>,
): Contact | undefined {
  const parts = gmFootprintCells(t)
  const floors = parts.map((p) => materialAt(p.x, p.y))
  const wet = floors.every((f) => f === 'water' || f === 'sea' || f === 'shallow')
  const flight = gmFlying(t.movementMode,profile)
  const fish = aquatic.test(profile ?? '')
  const material = wet
    ? 'water'
    : floors.every((f) => f === 'snow')
      ? 'snow'
      : floors.every((f) => f === 'mud')
        ? 'mud'
        : floors.every((f) => f === 'ice')
          ? 'ice'
          : undefined
  if (!flight && ground && ground.pitch !== 1) {
    // At the front of a hollow the near lip hides the soles. Keep the
    // normal registration in its interior and across a straddling base.
    const level = ground.base(t, t)
    if (level <= 0) {
      const front = Math.max(...parts.map((p) => p.y))
      const next = Math.min(...parts.filter((p) => p.y === front).map((p) => ground.shift({ x: p.x, y: front + 1 })))
      // Behind a high ledge leave the head and shoulders identifiable.
      const lip = Math.min(0.42, (next - level) * ground.pitch)
      if (lip > 0)
        return {
          material: 'hollow',
          depth: 0,
          flight: false,
          reflection: 0,
          lip,
          style: { '--gm-lip': 'calc(var(--gm-cell) * ' + lip + ')' } as CSSProperties,
        }
    }
  }
  if (!material && !flight) return
  // Distances are in cell widths, so a large grounded monster loses a
  // smaller fraction of its height. An aquatic plate already straddles the surface.
  const large = parts.length > 1
  const depth =
    flight || !material || material === 'ice'
      ? 0
      : material === 'water'
        ? fish
          ? 0.1
          : floors.includes('shallow')
            ? 0.092
            : t.movementMode === 'swim'
              ? 0.32
              : large
                ? 0.143
                : 0.173
        : material === 'mud'
          ? 0.067
          : 0.034
  const reflection = material === 'water' ? (creatureFinish(profile)?.radius ? (flight ? 0.12 : 0.235) : flight ? 0.075 : fish ? 0.064 : 0.155) : material === 'ice' ? 0.079 : 0
  return {
    material: material ?? 'air',
    flight,
    depth,
    reflection,
    style: {
      '--gm-phase': -(((t.id ?? 0) * 0.71) % 3.35) + 's',
      '--gm-sink': 'calc(var(--gm-cell) * ' + depth + ')',
      '--gm-reflect': reflection,
    } as CSSProperties,
  }
}
