import type { CombatEffect, SpellVisual } from '@vagabond/domain/gm-combat-effect'

export const palettes = {
  burn: [0xff4820, 0xffac29, 0xfff6ae], zap: [0x395cff, 0x58dcff, 0xf4ffff],
  missile: [0x8535ff, 0xf085ff, 0xfff6ff], cold: [0x267ad9, 0x66e6ff, 0xe4ffff],
  acid: [0x599d19, 0xb6f328, 0xffff97], poison: [0x59298e, 0xb15ad5, 0xf4bdff],
  blunt: [0x995331, 0xe59e58, 0xffebbc], pierce: [0x326883, 0x9fcad5, 0xfaffff],
  slash: [0xc62a51, 0xff7966, 0xfff2de], dawn: [0xa36632, 0xffdb71, 0xfffde4],
  grove: [0x237966, 0x80e7a0, 0xffefad], dusk: [0x241c39, 0x725588, 0xe4c8ff],
  wind: [0x457f91, 0xade0ec, 0xf9ffff],
  frostfire: [0x5530de, 0x39dfff, 0xeeffff], magma: [0x491f28, 0xf8511b, 0xffde67],
  water: [0x115779, 0x31c5ca, 0xd6fff1], earth: [0x422d2c, 0xaa7449, 0xedc788],
  mist: [0x677a84, 0xb8c7ca, 0xeef4eb], miasma: [0x435129, 0xa0c643, 0xf0ed87],
  silver: [0x47508b, 0xa8c3fa, 0xfffce4], ember: [0x723123, 0xe78343, 0xffdb86],
  dream: [0x464080, 0xaca0ed, 0xffedca], root: [0x523727, 0x84bd48, 0xe4ee89],
  abyss: [0x130f28, 0x483b72, 0x998ccf], blood: [0x4e183e, 0xc94065, 0xffbc9f],
}
export type Element = keyof typeof palettes
export const damageVisuals = {
  fire: 'burn', shock: 'zap', magic: 'missile', cold: 'cold', acid: 'acid', poison: 'poison',
  blunt: 'blunt', pierce: 'pierce', slash: 'slash', untyped: 'blunt',
} as const

type Motif = 'web' | 'wave' | 'threads' | 'shards' | 'crest' | 'runes' | 'sprout' | 'rays' | 'gate' | 'flame' |
  'link' | 'fan' | 'orbit' | 'helix' | 'veil' | 'break' | 'halo' | 'cloud' | 'crystal' | 'hand' | 'cage' |
  'seam' | 'crescent' | 'rise' | 'ward' | 'bind' | 'spiral' | 'bolt' | 'pool' | 'ticks'
type Signature = [Element, Motif, Motif, number, number]

export const signatures = {
  adhere: ['acid','threads','web',5,1], amplify: ['wind','wave','wave',4,1],
  animate: ['wind','threads','threads',6,-1], apoplex: ['slash','shards','rays',7,1],
  aqua: ['water','pool','crest',8,-1], babble: ['missile','runes','wave',7,-1],
  beast: ['grove','sprout','pool',6,1], bless: ['dawn','helix','rays',5,1],
  blink: ['silver','gate','gate',2,-1], burn: ['burn','flame','flame',9,1],
  charm: ['slash','link','link',2,1], color: ['missile','fan','fan',7,1],
  confuse: ['missile','orbit','ticks',3,-1], cure: ['grove','helix','helix',3,1],
  morph: ['wind','veil','veil',4,-1], disintegrate: ['silver','web','break',8,1],
  dispel: ['wind','crescent','break',5,-1], doom: ['dusk','crescent','halo',3,-1],
  enchant: ['dawn','threads','orbit',4,1], enflesh: ['blunt','shards','veil',6,-1],
  erupt: ['magma','shards','shards',8,1], fade: ['dusk','veil','cloud',5,-1],
  fear: ['dusk','fan','break',7,1], fog: ['mist','cloud','cloud',9,-1],
  forge: ['ember','runes','seam',4,1], freeze: ['cold','crystal','crystal',6,-1],
  frostburn: ['frostfire','flame','flame',7,-1], gas: ['miasma','cloud','cloud',6,1],
  goop: ['acid','pool','pool',5,1], guide: ['dawn','ticks','seam',4,-1],
  gust: ['wind','helix','crest',4,1], hand: ['missile','shards','hand',5,1],
  hold: ['pierce','cage','cage',4,-1], hymn: ['dawn','wave','wave',3,1],
  junk: ['blunt','runes','break',6,-1], kinesis: ['wind','rays','threads',5,1],
  knock: ['dawn','orbit','gate',3,1], leech: ['blood','pool','spiral',5,-1],
  levitate: ['wind','spiral','rise',5,1], life: ['grove','halo','rays',8,1],
  light: ['dawn','shards','halo',8,1], mend: ['grove','shards','seam',7,-1],
  mirage: ['dream','veil','veil',3,1], missile: ['missile','bolt','bolt',3,1],
  moon: ['silver','crescent','crescent',2,1], mute: ['dusk','wave','seam',3,-1],
  polymorph: ['grove','orbit','veil',6,1], portal: ['missile','gate','gate',5,1],
  raise: ['dusk','threads','rise',7,-1], rust: ['ember','shards','shards',5,-1],
  shade: ['abyss','crescent','pool',4,-1], shrink: ['wind','ticks','cage',6,-1],
  sleep: ['dream','crescent','crescent',3,-1], speak: ['wind','wave','link',2,1],
  sprout: ['root','pool','sprout',5,1], tempo: ['dawn','ticks','ticks',9,1],
  terraform: ['earth','wave','shards',5,1], truth: ['dawn','seam','ticks',5,-1],
  ward: ['cold','ward','ward',6,1], zap: ['zap','bind','bind',5,1],
} satisfies Record<SpellVisual, Signature>

export function expression(event: CombatEffect): Element {
  if (event.visual==='frostburn' && event.damageType==='cold' || event.visual==='erupt' && event.damageType==='fire' ||
      event.visual==='terraform' && event.damageType==='blunt') return signatures[event.visual][0]
  if (event.visual && event.mode !== 'damage' && event.mode !== 'both') return signatures[event.visual][0]
  return damageVisuals[event.damageType]
}