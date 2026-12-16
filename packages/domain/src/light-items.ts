// Portable identifiers from gear.ts and magic.ts.
export const portableLights = [
  'torch-basic',
  'torch-frigidflame',
  'torch-repel-beast',
  'torch-sentry',
  'tindertwig',
  'lamp',
  'hooded-lantern',
  'bullseye-lantern',
  'candle',
  'candle-basic',
  'candle-calming',
  'candle-insectbane',
  'candle-restful',
  'sunrod',
] as const
export const lightIds = [...portableLights, 'fixture', 'moonlit-blade', 'oil-bladefire', 'light', 'moon'] as const
export type LightId = (typeof lightIds)[number]
export const isPortableLight = (id: string): id is (typeof portableLights)[number] =>
  portableLights.some((k) => k === id)
export const isLightId = (id: unknown): id is LightId => lightIds.some((k) => k === id)
export function lightBand(id: LightId) {
  if (id === 'fixture' || id === 'lamp' || id === 'candle') return
  return id.startsWith('candle-') ? 'close' : 'near'
}
export type HeldLight = { id: LightId; slot: 'left' | 'right' | 'gear' }
export type GmLightSource = {
  id: LightId
  squares?: number
  color?: string
  appearance?: 'orb' | 'flame' | 'none'
  slot?: HeldLight['slot']
  on: boolean
  band?: 'close' | 'near'
  beam?: 'cone' | 'line'
  direction?: 'north' | 'east' | 'south' | 'west'
}
// Preserve explicit ranges on older generic candle records.
export function sourceBand(s: GmLightSource) {
  return lightBand(s.id) ?? s.band ?? (s.id === 'candle' ? 'close' : undefined)
}
export function validSources(a: unknown): a is GmLightSource[] {
  return (
    Array.isArray(a) &&
    a.length <= 16 &&
    a.every(
      (s) =>
        s &&
        typeof s === 'object' &&
        Object.keys(s).every((k) =>
          ['id', 'slot', 'on', 'band', 'beam', 'direction', 'squares', 'color', 'appearance'].includes(k),
        ) &&
        isLightId(s.id) &&
        typeof s.on === 'boolean' &&
        (s.squares === undefined ||
          (s.id === 'fixture' &&
            s.band === undefined &&
            Number.isFinite(s.squares) &&
            s.squares > 0 &&
            s.squares <= 1000)) &&
        (s.color === undefined ||
          (s.id === 'fixture' && typeof s.color === 'string' && /^#[a-f0-9]{6}$/i.test(s.color))) &&
        (s.appearance === undefined || (s.id === 'fixture' && ['orb', 'flame', 'none'].includes(s.appearance))) &&
        (s.slot === undefined || ['left', 'right', 'gear'].includes(s.slot)) &&
        (s.band === undefined || (!lightBand(s.id) && ['close', 'near'].includes(s.band))) &&
        (s.beam === undefined ||
          ((!lightBand(s.id) || s.id === 'bullseye-lantern' || s.id === 'hooded-lantern') &&
            ['cone', 'line'].includes(s.beam))) &&
        (s.direction === undefined ||
          (s.id !== 'bullseye-lantern' && !!s.beam && ['north', 'east', 'south', 'west'].includes(s.direction))) &&
        (!s.on || ((sourceBand(s) || s.squares) && (s.id !== 'bullseye-lantern' || s.beam))),
    )
  )
}
