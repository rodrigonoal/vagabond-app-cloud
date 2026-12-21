import type { Atmosphere, SceneCue } from '@vagabond/domain/gm-atmosphere'

export const qualities = ['auto','low','balanced','high','off'] as const
export type ViewOptions = { quality: typeof qualities[number]; motion: boolean; contrast: boolean; flashes: boolean }

export function spellPreviewMode() {
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'league-test') return
  return new URLSearchParams(location.search).get('spellfx') === '3d'
}
const preferenceKey = 'vagabond-fx:' + (typeof location === 'undefined' ? '' : location.pathname)
function readOptions(): ViewOptions {
  const defaults: ViewOptions = { quality: 'auto', motion: true, contrast: false, flashes: false }
  try {
    const saved = JSON.parse(sessionStorage.getItem(preferenceKey) ?? 'null')
    if (saved && qualities.includes(saved.quality) && typeof saved.motion === 'boolean' &&
        typeof saved.contrast === 'boolean' && typeof saved.flashes === 'boolean') {
      const { quality, motion, contrast, flashes } = saved
      return { quality, motion, contrast, flashes }
    }
  } catch {
    return defaults
  }
  return defaults
}
export const options = readOptions()
export type AtmosphereChange = { preview?: Atmosphere; cue?: SceneCue; time?: number; preferences?: ViewOptions }

export function changeAtmosphere(detail: AtmosphereChange) {
  if (detail.preferences) {
    Object.assign(options, detail.preferences)
    try {
      sessionStorage.setItem(preferenceKey, JSON.stringify(options))
    } catch {}
  }
  window.dispatchEvent(new CustomEvent('battlefield-atmosphere', { detail }))
}