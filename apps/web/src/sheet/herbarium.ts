import { nightRpgLightPalette } from './odyssey-preview'
import type { SheetPalette } from './theme-colors'

export const herbariumPalette: SheetPalette = {
  ...nightRpgLightPalette,
  background: '#c9c1b3', paper: '#e3ddd0', elevation: '#e9e2d5', panel: '#d9d2c4', recess: '#d9d2c4',
  dialogHeader: '#d5ccba', input: '#eae5da', rule: '#afa596', border: '#706351',
  ink: '#332f29', secondary: '#4d453a', muted: '#4d453a', evergreen: '#332f29',
  accent: '#783e29', focus: '#7d422a', action: '#83472f', actionInk: '#fff5e9',
  cover: '#d5d0bf', coverInk: '#332f29', olive: '#4d5938', warm: '#ded3be',
  selection: '#cdb09d', hover: '#dcd0bf', disabledSurface: '#d5cdbc', disabledInk: '#635a4d',
  overlay: 'rgba(36, 27, 21, .58)', shadow: 'rgba(53, 38, 29, .20)',
  mapSurface: '#d2c9b9', mapGrid: '#756957',
  error: '#8f2f43', warning: '#68480f',
  // Preserve hue families while restoring contrast on the tinted warm surfaces.
  markerMagic: '#693680', markerAcid: '#3a571d', markerShock: '#654817', markerSocial: '#65450f', markerFinesse: '#274c80', markerFire: '#853422', markerMediumArmor: '#424f5c',
  metricHp: '#94232f', metricMana: '#18479e', metricStudy: '#2c4f7c',
  condIncapacitated: '#96273a', condBerserk: '#90311c', condBurning: '#82400b', condVulnerable: '#72470a',
  condProne: '#584f27', condDazed: '#5e5008', condSickened: '#3d5610', condInvisible: '#135950',
  condSuffocating: '#155371', condParalyzed: '#254993', condRestrained: '#384f69', condFrightened: '#4739a3',
  condUnconscious: '#514576', condConfused: '#693390', condCharmed: '#8a2e64', condBlinded: '#46505a', condFatigued: '#5d4c32',
}

const parchment: SheetPalette = {
  ...herbariumPalette,
  background: '#d9cdb5', paper: '#eee3cc', elevation: '#f0e5d1', panel: '#e3d6bc', recess: '#e3d6bc',
  dialogHeader: '#e1d0ad', input: '#f2e9d7', rule: '#b2a185', border: '#7a674c',
  accent: '#80512c', focus: '#80512c', action: '#80512c', warm: '#e5d3ac',
  cover: '#e7dabf', selection: '#d8bc99', hover: '#e4d5ba', mapSurface: '#e2d4b8', mapGrid: '#8a7658',
}

const earth: SheetPalette = {
  ...herbariumPalette,
  background: '#b1a498', paper: '#d3c7b9', elevation: '#ddd0c2', panel: '#c8bcae', recess: '#c8bcae',
  dialogHeader: '#c6b5a5', input: '#e0d4c6', rule: '#a49585', border: '#66574c',
  accent: '#653722', focus: '#653722', action: '#74412d', warm: '#cbb89c',
  cover: '#c0b3a5', selection: '#bc9b86', hover: '#cbbbaf', mapSurface: '#c4b5a8', mapGrid: '#756657',
}

// Only development entry points expose the comparison palettes.
export function herbariumPreviewPalette(search: string): SheetPalette {
  const candidate = new URLSearchParams(search).get('herbarium')
  return candidate === 'parchment' ? parchment : candidate === 'earth' ? earth : herbariumPalette
}
