import type { Appearance, Origin } from '@vagabond/domain/appearance'
import { catalog, collections, normalizeAppearance, palette } from '@vagabond/domain/appearance'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import type { Brush } from './pixels'
import elf from './atlas/elf.txt?raw'
import dwarf from './atlas/dwarf.txt?raw'
import goblin from './atlas/goblin.txt?raw'
import halfling from './atlas/halfling.txt?raw'
import orc from './atlas/orc.txt?raw'
import fiend from './atlas/fiend.txt?raw'
import draken from './atlas/draken.txt?raw'
import kobold from './atlas/kobold.txt?raw'
import grimalkin from './atlas/grimalkin.txt?raw'
import lepus from './atlas/lepus.txt?raw'
import centaur from './atlas/centaur.txt?raw'
import harpy from './atlas/harpy.txt?raw'
import changeling from './atlas/changeling.txt?raw'
import golem from './atlas/golem.txt?raw'
import flamekindled from './atlas/flame-kindled.txt?raw'
import waterkindled from './atlas/water-kindled.txt?raw'
import acidkindled from './atlas/acid-kindled.txt?raw'
import airkindled from './atlas/air-kindled.txt?raw'
import frostkindled from './atlas/frost-kindled.txt?raw'
import sparkkindled from './atlas/spark-kindled.txt?raw'
import human from './atlas/human.txt?raw'
import weapons from './atlas/props.txt?raw'
import equipment from './atlas/extras.txt?raw'

// Indexed raster plates. Each group of rows is a tightly trimmed component.
// Fixed pigments occupy 0..n. Higher letters are the three dye channels.
const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#'
const fixed =
  '10152f 20223f 383050 54415d 765570 6c3e42 a35b47 c7855e f6b576 ffd5a0 973044 d6484d ff815a ce691a f99c2d ffd460 fff0bb 655245 948576 dcc1aa fff9ea 494f73 717aa1 9ba6c8 ced1e9 253b54 315779 398491 61b4b1 98e3cf 344638 687840 9ca94e d4e77e 442f65 744891 a869ad f1aad7 324795 4770c0 81bdfa 583535 854b42 b67451 453053 212841 581f37 ad2935 b8edfa 369c64'
    .split(' ')
    .map((s) => '#' + s)
export function plate(raw: string) {
  return raw
    .trim()
    .split(/\r?\n\r?\n/)
    .map((tile) => tile.split(/\r?\n/).map((row) => Uint8Array.from(row, (c) => digits.indexOf(c))))
}
export type Tile = Uint8Array[]
const props = plate(weapons),
  kit = plate(equipment)
const plates: Record<Origin, Tile[]> = {
  dwarf: plate(dwarf),
  goblin: plate(goblin),
  halfling: plate(halfling),
  orc: plate(orc),
  fiend: plate(fiend),
  draken: plate(draken),
  kobold: plate(kobold),
  grimalkin: plate(grimalkin),
  lepus: plate(lepus),
  centaur: plate(centaur),
  harpy: plate(harpy),
  changeling: plate(changeling),
  golem: plate(golem),
  'flame-kindled': plate(flamekindled),
  'water-kindled': plate(waterkindled),
  'acid-kindled': plate(acidkindled),
  'air-kindled': plate(airkindled),
  'frost-kindled': plate(frostkindled),
  'spark-kindled': plate(sparkkindled),
  human: plate(human),
  elf: plate(elf),
}
// Shoulder span, torso height, head width, head height, eye and chin anchors.
type Fit = [number, number, number, number, number, number]
const fits: Record<Origin, [Fit, Fit]> = {
  dwarf: [
    [74, 37, 62, 47, 45, 46],
    [67, 40, 65, 47, 45, 45],
  ],
  goblin: [
    [53, 35, 74, 49, 46, 48],
    [50, 38, 72, 48, 46, 48],
  ],
  halfling: [
    [55, 34, 64, 52, 43, 50],
    [51, 36, 64, 50, 43, 48],
  ],
  orc: [
    [78, 45, 65, 46, 43, 38],
    [69, 47, 63, 46, 43, 37],
  ],
  fiend: [
    [70, 43, 72, 49, 43, 43],
    [67, 46, 70, 48, 42, 41],
  ],
  draken: [
    [72, 44, 69, 49, 43, 41],
    [70, 46, 68, 48, 42, 40],
  ],
  kobold: [
    [65, 36, 64, 48, 47, 48],
    [63, 37, 63, 48, 47, 48],
  ],
  grimalkin: [
    [72, 40, 61, 51, 48, 48],
    [70, 41, 60, 48, 48, 48],
  ],
  lepus: [
    [55, 36, 49, 60, 46, 53],
    [51, 38, 48, 59, 46, 52],
  ],
  centaur: [
    [80, 54, 51, 40, 33, 34],
    [78, 55, 49, 40, 33, 33],
  ],
  harpy: [
    [90, 46, 54, 46, 44, 40],
    [88, 47, 56, 46, 43, 39],
  ],
  changeling: [
    [59, 47, 63, 46, 43, 41],
    [54, 48, 61, 46, 42, 40],
  ],
  golem: [
    [80, 49, 59, 43, 43, 33],
    [73, 50, 54, 42, 43, 33],
  ],
  'flame-kindled': [
    [63, 42, 59, 55, 43, 45],
    [57, 44, 61, 53, 43, 43],
  ],
  'water-kindled': [
    [59, 42, 61, 52, 48, 47],
    [55, 44, 60, 50, 48, 45],
  ],
  'acid-kindled': [
    [67, 38, 58, 50, 48, 48],
    [63, 41, 58, 48, 47, 46],
  ],
  'air-kindled': [
    [65, 45, 68, 46, 41, 42],
    [62, 47, 67, 44, 40, 40],
  ],
  'frost-kindled': [
    [66, 44, 61, 51, 43, 43],
    [61, 46, 61, 49, 43, 41],
  ],
  'spark-kindled': [
    [67, 44, 72, 48, 42, 44],
    [61, 46, 71, 47, 43, 41],
  ],
  human: [
    [62, 44, 64, 51, 43, 41],
    [57, 47, 60, 51, 43, 40],
  ],
  elf: [
    [54, 49, 67, 45, 43, 38],
    [48, 52, 66, 44, 42, 37],
  ],
}
// The fringe and jaw move with the pose, so each head gets its own eye coordinates.
type HeadRow = [number, number, number, number, number, number, number, number]
const faceAnchors: Partial<Record<Origin, [HeadRow, HeadRow]>> = {
  'spark-kindled': [
    [43, 39, 37, 37, 41, 40, 38, 38],
    [47, 46, 46, 44, 46, 47, 45, 43],
  ],
  'frost-kindled': [
    [44, 42, 44, 43, 43, 40, 44, 44],
    [44, 44, 44, 44, 38, 38, 38, 37],
  ],
  'air-kindled': [
    [36, 33, 34, 32, 34, 32, 35, 31],
    [45, 45, 46, 46, 38, 38, 40, 41],
  ],
  'flame-kindled': [
    [44, 36, 43, 38, 43, 36, 42, 38],
    [47, 47, 47, 47, 45, 43, 45, 44],
  ],
  changeling: [
    [51, 48, 49, 41, 48, 48, 48, 43],
    [39, 39, 39, 39, 29, 32, 34, 32],
  ],
  harpy: [
    [44, 39, 42, 45, 43, 43, 42, 44],
    [42, 42, 43, 43, 41, 40, 39, 41],
  ],
  centaur: [
    [32, 28, 30, 32, 30, 30, 30, 31],
    [35, 35, 34, 35, 32, 33, 32, 35],
  ],
  human: [
    [44, 43, 42, 41, 43, 44, 43, 39],
    [41, 41, 41, 36, 41, 38, 39, 39],
  ],
  elf: [
    [44, 39, 41, 38, 44, 40, 41, 36],
    [39, 40, 40, 40, 37, 37, 39, 38],
  ],
  dwarf: [
    [44, 45, 46, 44, 46, 46, 44, 44],
    [41, 42, 45, 46, 43, 43, 43, 45],
  ],
  halfling: [
    [44, 43, 43, 45, 43, 44, 44, 42],
    [51, 50, 51, 50, 47, 46, 48, 41],
  ],
  draken: [
    [44, 39, 44, 43, 44, 43, 39, 42],
    [42, 42, 42, 42, 43, 39, 37, 40],
  ],
  fiend: [
    [44, 43, 43, 44, 43, 42, 42, 38],
    [42, 42, 42, 42, 38, 39, 35, 39],
  ],
}
export const nativeSize = (_p: Portrait) => 96

// The anchor is specified in source-local fractions. Inverse mapping keeps
// rotated equipment solid and preserves nearest-neighbour pixel edges.
function painter(brush: Brush, colors: string[]) {
  return (
    tile: Tile,
    x: number,
    y: number,
    w: number,
    h: number,
    angle = 0,
    u = 0.5,
    v = 0.5,
    flip = false,
    mask?: (x: number, y: number) => boolean
  ) => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    const ox = x - u * w * cos + v * h * sin,
      oy = y - u * w * sin - v * h * cos
    const X = [ox, ox + w * cos, ox - h * sin, ox + w * cos - h * sin]
    const Y = [oy, oy + w * sin, oy + h * cos, oy + w * sin + h * cos]
    const top = Math.max(0, Math.floor(Math.min(...Y))),
      bottom = Math.min(96, Math.ceil(Math.max(...Y)))
    const left = Math.max(0, Math.floor(Math.min(...X))),
      right = Math.min(96, Math.ceil(Math.max(...X)))
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const a = ((i + 0.5 - ox) * cos + (j + 0.5 - oy) * sin) / w
        const b = ((j + 0.5 - oy) * cos - (i + 0.5 - ox) * sin) / h
        if (a < 0 || b < 0 || a >= 1 || b >= 1 || mask?.(a, b)) continue
        const row = tile[Math.floor(b * tile.length)]
        const value = row[Math.floor((flip ? 1 - a : a) * row.length)]
        if (colors[value]) brush.box(i, j, 1, 1, colors[value])
      }
    }
  }
}
type Paint = ReturnType<typeof painter>
type Tool = [Tile, number, number, number, number, number]
const mitten = plate(
  '...000000...\n..0HH77760..\n.0H77776660.\n.0777766650.\n.0766666550.\n.0666555550.\n..05555550..\n...000000...'
)[0]
const stoneFist = plate(
  '..00000000..\n.0vvvvvvvu0.\n0vuu0uu0uut0\n0uuu0uu0uut0\n0uuutuututt0\n0uutt000ttt0\n.0tttttttt0.\n..00000000..'
)[0]
const tools: Record<Prop, Tool> = {
  sword: [props[0], 26, 56, 0.5, 0.81, 0.19],
  knife: [props[1], 16, 30, 0.5, 0.77, 0.48],
  axe: [props[2], 33, 47, 0.5, 0.79, 0.13],
  hammer: [props[3], 34, 46, 0.5, 0.78, 0.08],
  staff: [props[4], 26, 77, 0.5, 0.68, 0.04],
  spear: [props[5], 17, 79, 0.5, 0.7, 0.08],
  shield: [props[7], 36, 42, 0.5, 0.48, 0.12],
  club: [props[8], 23, 47, 0.5, 0.78, 0.15],
  crossbow: [props[10], 43, 30, 0.25, 0.6, 0],
  gun: [props[11], 38, 21, 0.18, 0.7, -0.1],
  fist: [props[12], 21, 16, 0.5, 0.5, 0],
  bow: [props[6], 26, 57, 0.76, 0.5, 0],
  focus: [kit[12], 24, 24, 0.5, 0.7, 0.1],
  instrument: [kit[13], 26, 35, 0.5, 0.7, 0.4],
  bottle: [kit[14], 17, 23, 0.5, 0.6, 0.1],
  whip: [kit[15], 30, 32, 0.16, 0.84, 0.15],
  sling: [kit[15], 20, 22, 0.16, 0.84, 0.25],
}

function arms(draw: Paint, p: Portrait, l: number, r: number, y: number) {
  const reach = Math.max(0.85, Math.min(1.09, (r - l) / 48))
  const sleeve = p.armor === 'heavy' ? 14 : 13
  const fist = (x: number, y: number, flip = false) =>
    p.ancestry === 'golem'
      ? draw(stoneFist, x, y, 17, 14, 0, 0.5, 0.5, flip)
      : draw(mitten, x, y, 15, 13, 0, 0.5, 0.5, flip)
  if (p.both && p.right && p.right !== 'shield') {
    const item = p.right
    if (item === 'bow' || item === 'crossbow' || item === 'gun') {
      draw(props[sleeve], 27, y - 5, 30, 14, -0.2)
      draw(props[sleeve], 56, y - 1, 31, 15, 0.15)
      if (item === 'bow') {
        draw(props[6], 18, y - 5, 33, Math.round(54 * reach), 0, 0.25, 0.5, true)
        draw(props[5], 12, y - 5, 8, 50, -Math.PI / 2, 0.5, 0.18)
      } else draw(tools[item][0], 41, y - 5, 59, 32, 0, 0.5, 0.5, true)
      fist(18, y - 5)
      fist(53, y - 4, true)
      return
    }
    const sword = item === 'sword',
      staff = item === 'staff' || item === 'spear'
    const angle = staff ? 0.75 : 0.81
    const u = staff ? 32 : 39,
      v = y + 6
    const offset = sword ? 12 : 19
    const dx = u + Math.sin(angle) * offset,
      dy = v - Math.cos(angle) * offset
    draw(props[sleeve], l + 10, y, 28, 14, 0.32, 0.5, 0.5, true)
    draw(props[sleeve], r - 9, y - 4, 27, 15, -0.2)
    draw(
      sword ? props[9] : tools[item][0],
      u,
      v,
      (staff ? 21 : sword ? 34 : 37) * reach,
      (staff ? 79 : 73) * reach,
      angle,
      0.5,
      staff ? 0.72 : 0.85
    )
    fist(u, v, true)
    fist(dx, dy)
    return
  }
  for (const [item, side] of [
    [p.right, -1],
    [p.left, 1],
  ] as const) {
    if (!item) continue
    const [tile, w, h, u, v, angle] = tools[item]
    const shield = item === 'shield'
    const x = side === -1 ? l : r
    const flip = ['crossbow', 'gun', 'sling', 'whip', 'bow'].includes(item) && side === -1
    const hand = shield ? x - 4 * side : Math.max(15, Math.min(81, x + side * 3))
    if (!shield) draw(props[sleeve], x - side * 4, y - 2, 21, 14, -side * 0.22, 0.5, 0.5, side === 1)
    draw(tile, hand, y - 2, w * reach, h * reach, angle * side, flip ? 1 - u : u, v, flip)
    if (!shield && item !== 'fist') fist(hand, y - 2, side === 1)
  }
}

function features(b: Brush, draw: Paint, a: Appearance, x: number, y: number, paintEye = true) {
  const eye = palette[a.eyes]
  if (paintEye) b.stamp(x - 2, y - 2, '00000/01210/01110/.000.', [fixed[0], eye[1], eye[2]])
  if (a.beard !== 'none') {
    const [slot, w, h] = { full: [10, 43, 33], trim: [9, 31, 18], moustache: [8, 27, 11], stubble: [11, 20, 11] }[
      a.beard
    ]
    draw(kit[slot], x + 1, y + 7, w, h, 0, 0.5, 0.12)
  }
  if (a.detail === 'sparks')
    b.stamp(x + 12, y - 11, '..1/..1/11*11/..1/..1/......1/.....1*1/......1', [fixed[0], fixed[15]])
  if (a.detail === 'spots') b.stamp(x + 4, y, '..00..11/.0000.11/.0000/...11/..111', [fixed[2], fixed[6]])
  if (a.detail === 'freckles') b.stamp(x + 3, y + 3, '11..1/1..11/..1', [fixed[0], fixed[5]])
  if (a.detail === 'scar') b.stamp(x + 5, y - 4, '....10/...10/..10/.10/.10/10/0', [fixed[5], fixed[19]])
  if (a.detail === 'paint') b.stamp(x + 3, y + 1, '11..11/111.11/.111.11/..11..1/..011', [fixed[0], fixed[10]])
  if (a.detail === 'jewel')
    b.stamp(x + 8, y - 10, '..0/.020/02*20/01110/.010/..0', [fixed[0], fixed[13], fixed[15]])
  if (a.detail === 'rings')
    b.stamp(x + 14, y - 3, '.0110/01..10/01..10/02..10/.0220/..00', [fixed[0], fixed[13], fixed[15]])
}
export function miniature(b: Brush, p: Portrait, helmet = false, headOnly = false) {
  const { id, feminine, options } = catalog(p)
  const tiles = plates[id],
    collection = collections[id]
  const a = normalizeAppearance(p)
  const cloth = palette[a.fabric],
    skin = palette[a.skin],
    hair = palette[a.dye]
  const fire = id === 'flame-kindled'
  const scales = p.element
    ? { acid: palette.lime, cold: palette.ice, fire: palette.copper, shock: palette.sun }[p.element]
    : undefined
  const draw = painter(b, [
    ...fixed,
    cloth[0],
    cloth[1],
    cloth[1],
    cloth[2],
    palette[a.eyes][1],
    ...skin,
    hair[0],
    fire ? hair[1] : hair[0],
    fire ? hair[2] : hair[1],
    fire ? fixed[16] : hair[2],
    ...(scales ?? palette.rose),
  ])
  const sex = feminine ? 4 : 0
  const head = sex + options.hair.indexOf(a.hair)
  const outfit = 8 + sex + collection.clothes.indexOf(a.outfit)
  const armor = p.armor ? { light: 0, medium: 1, heavy: 2 }[p.armor] + sex : -1
  const body =
    armor >= 0
      ? kit[id === 'goblin' && p.armor === 'heavy' ? 7 : id === 'dwarf' && armor === 2 ? 3 : armor]
      : tiles[outfit]
  const [span, h, headWidth, headHeight, ex, ey] = fits[id][Number(feminine)]
  const w = span + Number(p.armor === 'heavy') * 6
  const keepFeet = ['lepus', 'golem', 'water-kindled', 'acid-kindled'].includes(id)
  const horse = id === 'centaur'
  const grip = horse ? 58 : 91 - Math.round(h * 0.42) - Number(id === 'dwarf' && !!p.both) * 3
  const tail = ['fiend', 'draken', 'kobold', 'grimalkin'].includes(id)
  const bird = id === 'harpy'
  const spanBody = bird ? 53 : horse ? 44 : tail ? span * 0.77 : w
  const cx = horse ? 32 : tail ? 45 : 48
  if (!headOnly && bird) {
    draw(tiles[outfit], 48, 91, span, h, 0, 0.5, 1)
    if (armor >= 0) draw(body, 48, 91 - h + 5, 54, h, 0, 0.5, 0, false, (_, v) => v > 0.62)
  } else if (!headOnly && horse) {
    draw(
      tiles[outfit],
      49,
      91,
      span,
      h,
      0,
      0.5,
      1,
      false,
      (u, v) => !!p.both && v < 0.48 && u < 0.55 && (u < 0.19 || u > 0.4)
    )
    if (armor >= 0)
      draw(body, cx, 91 - h, 47, 45, 0, 0.5, 0, false, (u, v) => v > 0.64 || (!!p.both && (u < 0.2 || u > 0.78)))
  } else if (!headOnly) {
    // Retain outlying anatomy when the armored torso replaces the jacket.
    if (tail && (armor >= 0 || p.both))
      draw(tiles[outfit], cx + span * 0.115, 91, span, h, 0, 0.5, 1, false, (u) => u < 0.75)
    if (keepFeet && armor >= 0) draw(tiles[outfit], cx, 91, span, h, 0, 0.5, 1, false, (_, v) => v < 0.65)
    if (tail && armor < 0 && !p.both) draw(body, cx + span * 0.115, 91, span, h, 0, 0.5, 1)
    else
      draw(
        body,
        cx,
        91,
        tail && armor < 0 ? span : spanBody,
        h,
        0,
        tail && armor < 0 ? 0.385 : 0.5,
        1,
        false,
        (u, v) =>
          (keepFeet && armor >= 0 && v > 0.72) ||
          (!!p.both && (u < 0.22 || u > (tail && armor < 0 ? 0.55 : 0.78)) && v > 0.14 && v < 0.82)
      )
  }
  if (helmet) draw(props[15], horse ? 32 : 47, horse ? 25 : 32, horse ? 46 : 60, horse ? 47 : 59)
  else {
    const floppy = id === 'lepus' && head % 4 === 3
    const width = floppy
      ? 70
      : id === 'orc' && head === 3
      ? 52
      : id === 'dwarf'
      ? [61, 54, 60, 60, 66, 63, 64, 61][head]
      : id === 'human'
      ? [64, 63, 59, 48, 60, 63, 62, 70][head]
      : headWidth
    const braid =
      (id === 'spark-kindled' && feminine) ||
      (id === 'frost-kindled' && [4, 7].includes(head)) ||
      (id === 'elf' && head === 6) ||
      (bird && [4, 5, 6].includes(head))
    if (horse) draw(tiles[head], 35, head % 4 === 2 ? 54 : 46, width, head % 4 === 2 ? 49 : headHeight, 0, 0.5, 1)
    else
      draw(
        tiles[head],
        47,
        id === 'draken' && head === 4 ? 62 : braid ? 60 : id === 'goblin' ? 60 : 99 - h,
        width,
        floppy ? 40 : braid ? 54 : id === 'goblin' && head === 2 ? 39 : headHeight,
        0,
        0.5,
        1
      )
    const anchor = faceAnchors[id]
    // Other heads already contain indexed irises. Their fit anchors locate markings only.
    features(b, draw, a, anchor?.[0][head] ?? ex, anchor?.[1][head] ?? ey, !!anchor)
  }
  if (!headOnly) arms(draw, p, cx - Math.round(0.39 * spanBody), cx + Math.round(0.39 * spanBody), grip)
}

export function illustration(b: Brush, tile: Tile, wide: boolean) {
  painter(b, fixed)(tile, 48, wide ? 45 : 91, tile[0].length, wide ? 42 : tile.length, 0, 0.5, 1)
}
