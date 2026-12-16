// Source identifiers in gear.ts and magic.ts. The table uses torch range for both lanterns.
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
  slot?: HeldLight['slot']
  on: boolean
  band?: 'close' | 'near'
  beam?: 'cone' | 'line'
  direction?: 'north' | 'east' | 'south' | 'west'
}
export function validSources(a: unknown): a is GmLightSource[] {
  return (
    Array.isArray(a) &&
    a.length <= 16 &&
    a.every(
      (s) =>
        s &&
        typeof s === 'object' &&
        Object.keys(s).every((k) => ['id', 'slot', 'on', 'band', 'beam', 'direction'].includes(k)) &&
        isLightId(s.id) &&
        typeof s.on === 'boolean' &&
        (s.slot === undefined || ['left', 'right', 'gear'].includes(s.slot)) &&
        (s.band === undefined || (!lightBand(s.id) && ['close', 'near'].includes(s.band))) &&
        (s.beam === undefined ||
          ((!lightBand(s.id) || s.id === 'bullseye-lantern' || s.id === 'hooded-lantern') &&
            ['cone', 'line'].includes(s.beam))) &&
        (s.direction === undefined ||
          (s.id !== 'bullseye-lantern' && !!s.beam && ['north', 'east', 'south', 'west'].includes(s.direction))) &&
        (!s.on || ((lightBand(s.id) || s.band) && (s.id !== 'bullseye-lantern' || s.beam))),
    )
  )
}
