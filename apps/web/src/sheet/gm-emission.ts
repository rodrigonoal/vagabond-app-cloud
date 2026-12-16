import type { GmLighting } from '@vagabond/domain/gm-relief'
import { naturalFlames, type LightCarrier } from '@vagabond/domain/gm-lights'

// Inclusive bounds on the original plates. Colour keys inside each region
// preserve the lead, mullions, bars and outlines. Each pane is independent.
type Box = readonly [number, number, number, number]
export const facades: Record<string, Box[]> = {
  cottage: [[59, 74, 89, 101]],
  lodge: [
    [22, 86, 40, 104],
    [45, 86, 64, 104],
    [83, 44, 101, 62],
  ],
  bakery: [
    [32, 80, 71, 99],
    [66, 30, 82, 47],
  ],
  townhouse: [
    [41, 66, 56, 86],
    [83, 66, 97, 88],
    [125, 66, 139, 86],
    [41, 118, 56, 142],
    [125, 118, 139, 142],
    [86, 33, 95, 43],
  ],
  station: [
    [35, 109, 54, 143],
    [84, 106, 108, 134],
    [141, 109, 160, 143],
  ],
  warehouse: [[68, 29, 83, 44]],
  lighthouse: [[50, 74, 141, 116]],
  stern: [
    [18, 59, 43, 86],
    [49, 59, 74, 86],
    [79, 59, 104, 86],
  ],
  vardo: [
    [81, 59, 104, 79],
    [5, 68, 14, 78],
  ],
  engine: [[148, 45, 177, 71]],
}
export const glazing: Record<string, Box[]> = {
  'oak-window': [[48, 26, 66, 47]],
  lancet: [[49, 28, 69, 55]],
  carWindow: [
    [17, 23, 43, 51],
    [57, 23, 83, 51],
  ],
}
const fixtures: Record<string, Box[]> = {
  fireplace: [[32, 33, 57, 59]],
  fire: [[12, 3, 48, 38]],
  cookpot: [[21, 46, 42, 52]],
  grainHearth: [[22, 6, 56, 45]],
  altar: [[40, 0, 50, 12]],
  beacon: [[12, 23, 67, 75]],
  streetlamp: [[34, 30, 43, 40]],
  pierLamp: [[14, 17, 26, 27]],
  sconce: [[5, 26, 14, 37]],
  lantern: [[31, 15, 37, 22]],
  retort: [[58, 52, 71, 62]],
  boiler: [[30, 67, 46, 79]],
  crystal: [[4, 3, 70, 62]],
  amethyst: [[6, 2, 63, 46]],
  monolith: [[50, 14, 92, 122]],
  stormShard: [[29, 6, 51, 59]],
  orrery: [[17, 58, 39, 66]],
  starOwl: [[26, 26, 64, 39]],
}
export const magical = new Set(['monolith', 'amethyst', 'crystal', 'stormShard', 'starOwl', 'orrery'])
export const lamps: Record<string, string> = {
  streetlamp: '#ffb95a',
  pierLamp: '#ffd875',
  grainHearth: '#ffbe5e',
  retort: '#ffaa54',
  boiler: '#ff993f',
  beacon: '#ffcf69',
}
export const masks = { ...facades, ...glazing, ...fixtures }
export const beacon = (id?: string) => id === 'beacon' || id === 'lighthouse'
export const hasWindow = (t: Pick<LightCarrier, 'scenery' | 'symbol' | 'terrain'>) =>
  t.scenery
    ? !!(facades[t.scenery] || glazing[t.scenery] || t.scenery === 'beacon')
    : t.symbol === 'wall' || t.terrain === 'wall'

export type PaneLight = 'warm' | 'day' | 'dim' | 'closed' | 'magic'
export type Emission = {
  soft: boolean
  panes: PaneLight[]
  lamp: PaneLight
}
export function emissionFor(
  t: LightCarrier & { controlled?: boolean },
  lighting: GmLighting,
  powered: boolean,
): Emission {
  const name = t.scenery ?? 'lancet'
  const manual = t.controlled ?? t.lights !== undefined
  const windows = t.windowLight ?? (lighting.windows === undefined ? undefined : lighting.windows === 'on')
  const interior = glazing[name]
  const panes: PaneLight[] = []
  // Stable across cameras, ambient changes and public filtering. A vacant
  // house has no spill. Larger occupied buildings can also have dark rooms.
  const key = Math.imul(t.id * 37 + t.x * 113 + t.y * 271, 2654435761) >>> 0
  for (let i = 0; i < (masks[name]?.length ?? 0); i++) {
    let mode: PaneLight = 'warm'
    if (((manual && !powered) || (!powered && naturalFlames.has(name))) && !magical.has(name)) mode = 'closed'
    else if (facades[name] || interior || name === 'beacon') {
      if (powered) mode = 'warm'
      else if (windows !== undefined) mode = windows ? 'warm' : 'closed'
      else if (interior) mode = lighting.ambient === 'dark' ? 'closed' : lighting.ambient === 'dim' ? 'dim' : 'day'
      else if (!beacon(name) && name !== 'station' && (key % 5 === 0 || (i > 0 && (key + i * 7) % 4 === 0)))
        mode = 'closed'
    } else if (!manual && t.windowLight === false && lamps[name]) mode = 'closed'
    else if (magical.has(name)) {
      if (!powered) continue
      mode = 'magic'
    }
    panes.push(mode)
  }
  return { soft: lighting.level === 'soft', panes, lamp: (manual ? !powered : windows === false) ? 'closed' : 'warm' }
}

// Produce a transparent, native resolution layer. No ambient colour is
// baked into the underlying plate, and no global brightness filter is used.
export function maskPixels(id: string, modes: PaneLight[], width: number, source: Uint8ClampedArray) {
  const out = new Uint8ClampedArray(source.length)
  masks[id].forEach(([x0, y0, x1, y1], index) => {
    const mode = modes[index] ?? modes[0]
    const magic = magical.has(id) && id !== 'orrery'
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = 4 * (y * width + x)
        const r = source[i],
          g = source[i + 1],
          b = source[i + 2]
        if (!source[i + 3]) continue
        // The small dormer was painted in shadow. Key its muted glass
        // separately so its crossbars stay dark even when occupied.
        const dormer = id === 'townhouse' && y <= 43
        if (
          dormer
            ? r < 73 || g < 75
            : magic
              ? b < 185 || g < 141 || (id !== 'starOwl' && b < r + 6)
              : r < 209 || g < 98 || r < b + 18 || g < b + 8
        )
          continue
        const f = g / 255
        const rgb =
          mode === 'closed'
            ? [24 + 25 * f, 28 + 30 * f, 50 + 34 * f]
            : mode === 'day'
              ? [120 + 122 * f, 177 + 78 * f, 255]
              : mode === 'dim'
                ? [64 + 94 * f, 99 + 99 * f, 150 + 82 * f]
                : mode === 'magic'
                  ? [r + 28, g + 35, b + 42]
                  : [255, 104 + g * 0.72, 12 + f * f * 207]
        out.set([...rgb, source[i + 3]], i)
      }
  })
  return out
}
