import { paletteByMode } from './theme-colors'
import type { SheetPalette } from './theme-colors'

export function getOdysseyCandidate(search: string) {
  const value = new URLSearchParams(search).get('odyssey')
  return value === 'baseline' || value === 'headers' || value === 'surfaces' || value === 'bold' || value === 'night' ? value : null
}

export type OdysseyCandidate = Exclude<ReturnType<typeof getOdysseyCandidate>, 'baseline' | null>

// Night Owl RPG: midnight-blue structure; color is reserved for mechanics, resources, conditions and active effects.
export const nightRpgPalette: SheetPalette = {
  ...paletteByMode.dark,
  // Surfaces: the original Night Owl midnight blues (canvas < card < header), recessed panels below the card.
  // The interactive border is a step lighter than #405b71 so fields keep 3:1.
  background: '#011627', paper: '#0d2132', elevation: '#112638', panel: '#091c2d', recess: '#091c2d',
  rule: '#31495d', border: '#52708a', input: '#081827', disabledSurface: '#0f2232',
  ink: '#d6deeb', secondary: '#b6c8d7', muted: '#a3b7c8', disabledInk: '#8196a8',
  accent: '#b4c8dc', evergreen: '#d6deeb', coverInk: '#d6deeb', cover: '#061b2c', warm: '#12293b',
  dialogHeader: '#172d42', action: '#1f3c58', actionInk: '#e3eaf4', hover: '#15293b', selection: '#1c3a56',
  focus: '#9cc4ff', overlay: 'rgba(1, 9, 18, .76)', shadow: 'rgba(0, 6, 14, .38)',
  mapSurface: '#0b2030', mapGrid: '#3b5264',
  success: '#addb67', warning: '#ecc48d', error: '#f2818b', info: '#82aaff',
  metricHp: '#E38D91', metricMana: '#82AAFF', metricStudy: '#92B5E5',
  markerMagic: '#c792ea', markerFinesse: '#82aaff', markerFire: '#f78c6c', markerAcid: '#c5e478',
  markerShock: '#ecc48d', markerPoison: '#e59cc9', markerHealing: '#7fdbca', markerSocial: '#e8c483',
}

// Light Night, "overcast daylight": lower-luminance structure to cut glare, same order as dark
// (canvas < nested < card, header band between). Text stays >= 5:1 on every surface; borders on fields >= 3:1.
export const nightRpgLightPalette: SheetPalette = {
  ...paletteByMode.light,
  background: '#c8ced2', paper: '#e2e5e7', elevation: '#e6e8ea', panel: '#d6dbdf', recess: '#d6dbdf',
  rule: '#adb6bd', border: '#5f6b79', input: '#e8ebed', disabledSurface: '#d3d7da',
  ink: '#203342', secondary: '#415363', muted: '#415363', disabledInk: '#506070',
  evergreen: '#203342', coverInk: '#203342', cover: '#d6dbdf', warm: '#d9dde0',
  dialogHeader: '#d0d6da', hover: '#d5dade', selection: '#c1cad1',
  metricHp: '#A72E3A', metricMana: '#1D54B8', metricStudy: '#375D8E',
}

export const odysseyPalette: SheetPalette = {
  ...paletteByMode.dark,
  background: '#10171b', paper: '#172329', elevation: '#213037', panel: '#1e2b31', recess: '#121d22',
  rule: '#374a52', border: '#637984', input: '#142026', disabledSurface: '#202b30',
  ink: '#e0e5e7', secondary: '#aebfc6', muted: '#9dafb8', disabledInk: '#93a4ad',
  accent: '#b5c3cb', evergreen: '#e0e5e7', coverInk: '#e0e5e7', cover: '#131d22', warm: '#202d32',
  dialogHeader: '#26353c', action: '#344750', actionInk: '#e0e5e7', hover: '#293940', selection: '#354750',
  focus: '#c4ddf0', overlay: 'rgba(7, 11, 14, .74)', shadow: 'rgba(3, 7, 9, .34)',
  mapSurface: '#17262b', mapGrid: '#647a82',
}
