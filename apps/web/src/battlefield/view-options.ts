import type { Atmosphere, SceneCue } from '@vagabond/domain/gm-atmosphere'

export const qualities = ['auto','low','balanced','high','off'] as const
export type ViewOptions = { quality: typeof qualities[number]; motion: boolean; contrast: boolean; flashes: boolean }
export const options: ViewOptions = { quality: 'auto', motion: true, contrast: false, flashes: false }
export type AtmosphereChange = { preview?: Atmosphere; cue?: SceneCue; preferences?: ViewOptions }

export function changeAtmosphere(detail: AtmosphereChange) {
  if (detail.preferences) Object.assign(options, detail.preferences)
  window.dispatchEvent(new CustomEvent('battlefield-atmosphere', { detail }))
}