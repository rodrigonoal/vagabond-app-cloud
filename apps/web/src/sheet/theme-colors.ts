export type ColorMode = 'light' | 'dark'

export const colorModeKey = 'vagabond-color-mode'
export const legacyGmColorModeKey = 'vagabond-gm-color-mode'

const light = {
  background: '#e5e7e8', paper: '#eef0f1', ink: '#293b4b', secondary: '#465a6a', muted: '#4b5c6b',
  evergreen: '#293b4b', olive: '#465e40', accent: '#435b71', border: '#6c7884', rule: '#cbd2d8',
  panel: '#e3e8ec', recess: '#e0e4e7', warm: '#e0e6ea', warning: '#765517', error: '#963944',
  cover: '#e9ecee', coverInk: '#293b4b', focus: '#385773',
  input: '#e9edf0', action: '#d1dce4', actionInk: '#293f52', elevation: '#edf0f2',
  dialogHeader: '#e0e6eb', selection: '#ccd7e0', hover: '#dce3e9', overlay: 'rgba(28, 41, 54, .52)',
  disabledInk: '#596671', disabledSurface: '#dfe3e7', shadow: 'rgba(27, 43, 61, .15)',
  success: '#386346', info: '#345d7e', mapSurface: '#dde4e8', mapGrid: '#738391',
  markerMagic: '#753f91', markerSocial: '#755317', markerFinesse: '#315b94',
  markerAcid: '#405f21', markerShock: '#6f5118', markerFire: '#973e2c',
  markerPoison: '#813d68', markerHealing: '#205f56', markerMediumArmor: '#536474',
  metricHp: '#923945', metricMana: '#315b94', metricStudy: '#753f91',
  condIncapacitated: '#ad2a40', condBerserk: '#a83a22', condBurning: '#9c4a0d', condVulnerable: '#845406',
  condProne: '#665b2e', condDazed: '#6b5c06', condSickened: '#486513', condInvisible: '#176a5d',
  condSuffocating: '#19627f', condParalyzed: '#2c55aa', condRestrained: '#435b78', condFrightened: '#5547b8',
  condUnconscious: '#5d5288', condConfused: '#753aa2', condCharmed: '#9e3572', condBlinded: '#525d67',
  condFatigued: '#66553b',
}

export type SheetPalette = typeof light

const dark: SheetPalette = {
  background: '#061522', paper: '#0c2030', ink: '#c5d3df', secondary: '#a8bbcc', muted: '#94aabd',
  evergreen: '#c5d3df', olive: '#b3c09d', accent: '#a3b8ce', border: '#647a8f', rule: '#223949',
  panel: '#132939', recess: '#091a28', warm: '#152b3c', warning: '#dec08b', error: '#e38d91',
  cover: '#0a1a28', coverInk: '#c5d3df', focus: '#9db9d3',
  input: '#091927', action: '#2b4155', actionInk: '#c5d3df', elevation: '#192f42',
  dialogHeader: '#1d3447', selection: '#25384a', hover: '#182f42', overlay: 'rgba(3, 10, 18, .72)',
  disabledInk: '#8398a9', disabledSurface: '#142634', shadow: 'rgba(2, 8, 15, .32)',
  success: '#adcc95', info: '#98beda', mapSurface: '#102432', mapGrid: '#596f7f',
  markerMagic: '#c39ade', markerSocial: '#dec08b', markerFinesse: '#92b2ea',
  markerAcid: '#b5d58b', markerShock: '#debe81', markerFire: '#e69a83',
  markerPoison: '#dca1c6', markerHealing: '#84cabc', markerMediumArmor: '#a5b7c7',
  metricHp: '#e38d91', metricMana: '#92b2ea', metricStudy: '#c39ade',
  condIncapacitated: '#ff7488', condBerserk: '#ff8d70', condBurning: '#ffa75a', condVulnerable: '#efb45c',
  condProne: '#d3c084', condDazed: '#e8d66a', condSickened: '#c5e478', condInvisible: '#7fdbca',
  condSuffocating: '#88cdea', condParalyzed: '#82aaff', condRestrained: '#9db2cf', condFrightened: '#aca4ff',
  condUnconscious: '#bcb3df', condConfused: '#c792ea', condCharmed: '#f598c9', condBlinded: '#b7c2cc',
  condFatigued: '#c2ad92',
}

export const paletteByMode = { light, dark }

// Keep the game’s resource and effect colors distinct from the printed page.
export const nightRpgPalette: SheetPalette = {
  ...paletteByMode.dark,
  background: '#1d2020', paper: '#272b2a', elevation: '#272b2a', panel: '#1e2423', recess: '#1b211f',
  rule: '#49514d', border: '#838e86', input: '#191f1e', disabledSurface: '#272c2a',
  ink: '#fff4db', secondary: '#d2cebe', muted: '#bebbb0', disabledInk: '#aaa99e',
  accent: '#92dfbd', evergreen: '#fff4db', coverInk: '#fff4db', cover: '#141918', warm: '#323531',
  dialogHeader: '#2c3330', action: '#30463f', actionInk: '#f3f5e9', hover: '#343e39', selection: '#28463c',
  focus: '#98e4d4', overlay: 'rgba(9, 12, 12, .76)', shadow: 'rgba(0, 0, 0, .29)',
  mapSurface: '#0b2030', mapGrid: '#3b5264',
  success: '#92dfbd', warning: '#ecc48d', error: '#f2818b', info: '#82aaff',
  metricHp: '#E38D91', metricMana: '#82AAFF', metricStudy: '#92B5E5',
  markerMagic: '#c792ea', markerFinesse: '#82aaff', markerFire: '#f78c6c', markerAcid: '#c5e478',
  markerShock: '#ecc48d', markerPoison: '#e59cc9', markerHealing: '#7fdbca', markerSocial: '#e8c483',
}

// Warm paper, dark ink and a cool focus ring for the light edition.
export const nightRpgLightPalette: SheetPalette = {
  ...paletteByMode.light,
  background: '#f6f0e2', paper: '#fffaf0', elevation: '#fffaf0', panel: '#f1ecdf', recess: '#ebe5d7',
  rule: '#ccc1ac', border: '#807868', input: '#fffcf5', disabledSurface: '#e8e3d8',
  ink: '#24211d', secondary: '#514d42', muted: '#635c51', disabledInk: '#655f54',
  accent: '#10604f', success: '#10604f', focus: '#126363',
  evergreen: '#263d35', coverInk: '#24211d', cover: '#f7f2e7', warm: '#efe8d8',
  dialogHeader: '#f1ebdc', action: '#dceae1', actionInk: '#193d33', hover: '#e9e5d7', selection: '#d9e8df',
  shadow: 'rgba(54, 42, 23, .12)', overlay: 'rgba(32, 29, 23, .52)',
  metricHp: '#A72E3A', metricMana: '#1D54B8', metricStudy: '#375D8E',
}
