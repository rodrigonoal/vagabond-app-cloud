import type { CombatEffect, SpellVisual } from '@vagabond/domain/gm-combat-effect'

export const palettes = {
  burn: [0xff4820, 0xffac29, 0xfff6ae], zap: [0x395cff, 0x58dcff, 0xf4ffff],
  missile: [0x8535ff, 0xf085ff, 0xfff6ff], cold: [0x267ad9, 0x66e6ff, 0xe4ffff],
  acid: [0x599d19, 0xb6f328, 0xffff97], poison: [0x59298e, 0xb15ad5, 0xf4bdff],
  blunt: [0x995331, 0xe59e58, 0xffebbc], pierce: [0x326883, 0x9fcad5, 0xfaffff],
  slash: [0xc62a51, 0xff7966, 0xfff2de], dawn: [0xa36632, 0xffdb71, 0xfffde4],
  grove: [0x237966, 0x80e7a0, 0xffefad], dusk: [0x241c39, 0x725588, 0xe4c8ff],
  wind: [0x457f91, 0xade0ec, 0xf9ffff],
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
  aqua: ['cold','pool','crest',8,-1], babble: ['missile','runes','wave',7,-1],
  beast: ['grove','sprout','pool',6,1], bless: ['dawn','helix','rays',5,1],
  blink: ['cold','gate','gate',2,-1], burn: ['burn','flame','flame',9,1],
  charm: ['slash','link','link',2,1], color: ['missile','fan','fan',7,1],
  confuse: ['missile','orbit','ticks',3,-1], cure: ['grove','helix','helix',3,1],
  morph: ['wind','veil','veil',4,-1], disintegrate: ['zap','web','break',8,1],
  dispel: ['wind','crescent','break',5,-1], doom: ['dusk','crescent','halo',3,-1],
  enchant: ['dawn','threads','orbit',4,1], enflesh: ['blunt','shards','veil',6,-1],
  erupt: ['burn','shards','shards',8,1], fade: ['dusk','veil','cloud',5,-1],
  fear: ['dusk','fan','break',7,1], fog: ['wind','cloud','cloud',9,-1],
  forge: ['burn','runes','seam',4,1], freeze: ['cold','crystal','crystal',6,-1],
  frostburn: ['cold','flame','flame',7,-1], gas: ['poison','cloud','cloud',6,1],
  goop: ['acid','pool','pool',5,1], guide: ['dawn','ticks','seam',4,-1],
  gust: ['wind','helix','crest',4,1], hand: ['missile','shards','hand',5,1],
  hold: ['pierce','cage','cage',4,-1], hymn: ['dawn','wave','wave',3,1],
  junk: ['blunt','runes','break',6,-1], kinesis: ['wind','rays','threads',5,1],
  knock: ['dawn','orbit','gate',3,1], leech: ['dusk','pool','spiral',5,-1],
  levitate: ['wind','spiral','rise',5,1], life: ['grove','halo','rays',8,1],
  light: ['dawn','shards','halo',8,1], mend: ['grove','shards','seam',7,-1],
  mirage: ['cold','veil','veil',3,1], missile: ['missile','bolt','bolt',3,1],
  moon: ['wind','crescent','crescent',2,1], mute: ['dusk','wave','seam',3,-1],
  polymorph: ['grove','orbit','veil',6,1], portal: ['missile','gate','gate',5,1],
  raise: ['dusk','threads','rise',7,-1], rust: ['blunt','shards','shards',5,-1],
  shade: ['dusk','crescent','pool',4,-1], shrink: ['wind','ticks','cage',6,-1],
  sleep: ['cold','crescent','crescent',3,-1], speak: ['wind','wave','link',2,1],
  sprout: ['grove','pool','sprout',5,1], tempo: ['dawn','ticks','ticks',9,1],
  terraform: ['blunt','wave','pool',5,1], truth: ['dawn','seam','ticks',5,-1],
  ward: ['cold','ward','ward',6,1], zap: ['zap','bind','bind',5,1],
} satisfies Record<SpellVisual, Signature>

export function expression(event: CombatEffect): Element {
  if (event.visual && event.mode !== 'damage' && event.mode !== 'both') return signatures[event.visual][0]
  return damageVisuals[event.damageType]
}