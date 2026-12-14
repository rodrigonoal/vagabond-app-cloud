import { bodies, heads, insetEyes, type Head } from './fitting'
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
    const pad = brush.layer ? 96 : 0
    const top = Math.max(-pad, Math.floor(Math.min(...Y))),
      bottom = Math.min(96 + pad, Math.ceil(Math.max(...Y)))
    const left = Math.max(-pad, Math.floor(Math.min(...X))),
      right = Math.min(96 + pad, Math.ceil(Math.max(...X)))
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const a = ((i + 0.5 - ox) * cos + (j + 0.5 - oy) * sin) / w
        const b = ((j + 0.5 - oy) * cos - (i + 0.5 - ox) * sin) / h
        if (a < 0 || b < 0 || a >= 1 || b >= 1 || mask?.(a, b)) continue
        const row = tile[Math.floor(b * tile.length)]
        const value = row[Math.floor((flip ? 1 - a : a) * row.length)]
        if (colors[value]) {
          brush.index?.(value)
          brush.box(i, j, 1, 1, colors[value])
        }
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
      const mounted = p.ancestry === 'centaur'
      const shift = mounted ? -7 : Math.round(((l + r) / 2 - 48) * 0.4)
      if (mounted) y += 7
      draw(props[sleeve], 27 + shift, y - 5, 30, 14, -0.2)
      draw(props[sleeve], 56 + shift, y - 1, 31, 15, 0.15)
      if (item === 'bow') {
        draw(
          props[6],
          18 + shift,
          y - 5,
          mounted ? 23 : 33,
          mounted ? 38 : Math.min(Math.round(54 * reach), 2 * (99 - y)),
          0,
          0.25,
          0.5,
          true
        )
        draw(props[5], mounted ? 10 : 12 + shift, y - 5, 8, mounted ? 42 : 50, -Math.PI / 2, 0.5, 0.18)
      } else draw(tools[item][0], 41 + shift, y - 5, 59, 32, 0, 0.5, 0.5, true)
      fist(18 + shift, y - 5)
      fist(53 + shift, y - 4, true)
      return
    }
    const sword = item === 'sword',
      staff = item === 'staff' || item === 'spear'
    const forward = p.ancestry === 'centaur'
    const angle = staff ? 1.07 : forward ? 0.86 : -0.54
    const scale = Math.min(reach, staff ? 1 : 0.93)
    const u = staff
        ? (l + r) / 2 - 11
        : forward
        ? 31
        : p.ancestry === 'air-kindled'
        ? 42
        : Math.max(43, (l + r) / 2 - 1),
      v = Math.min(y + 6, 79)
    const offset = sword ? 12 : 19
    const dx = u + Math.sin(angle) * offset,
      dy = v - Math.cos(angle) * offset
    draw(props[sleeve], l + 10, y, 28, 14, 0.32, 0.5, 0.5, true)
    draw(props[sleeve], r - 9, y - 4, 27, 15, -0.2)
    draw(
      sword ? props[9] : tools[item][0],
      u,
      v,
      (staff ? 21 : sword ? 29 : 32) * scale,
      (staff ? 79 : 73) * scale,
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
    // The local pivot follows the mirrored tile. Reserve room for each rotated
    // corner separately, including off-center grips on ranged items.
    const pivot = flip ? 1 - u : u
    const theta = angle * side
    const xs: number[] = [],
      ys: number[] = []
    for (const a of [-pivot * w, (1 - pivot) * w])
      for (const b of [-v * h, (1 - v) * h]) {
        xs.push(reach * (a * Math.cos(theta) - b * Math.sin(theta)))
        ys.push(reach * (a * Math.sin(theta) + b * Math.cos(theta)))
      }
    const fit = (at: number, edges: number[]) =>
      Math.round(Math.max(1 - Math.min(...edges), Math.min(94 - Math.max(...edges), at)))
    const hand = fit(shield ? x - 4 * side : x + side * 3, xs)
    if (!shield) draw(props[sleeve], x - side * 4, y - 2, 21, 14, -side * 0.22, 0.5, 0.5, side === 1)
    const handY = fit(y - 2, ys)
    draw(tile, hand, handY, w * reach, h * reach, theta, pivot, v, flip)
    if (!shield && item !== 'fist') fist(hand, handY, side === 1)
  }
}

// Width and depth at the chin. The cheek line is independent of the iris.
const beardFits: Partial<Record<Origin, [number, number]>> = {
  human: [32, 23],
  dwarf: [44, 28],
  halfling: [28, 19],
  centaur: [26, 17],
  harpy: [28, 20],
  changeling: [26, 18],
  fiend: [30, 20],
}

function features(b: Brush, draw: Paint, a: Appearance, id: Origin, head: Head) {
  const [, , , , x, y, jawX, jawY, sideX, sideY] = head
  b.layer?.('eye')
  const eye = palette[a.eyes]
  if (!insetEyes.has(id)) b.stamp(x - 2, y - 2, '00000/01210/01110/.000.', [fixed[0], eye[1], eye[2]])
  const beard = beardFits[id]
  if (a.beard !== 'none' && beard) {
    b.layer?.('beard')
    const [width, height] = beard
    const [slot, w, h, top] = {
      full: [10, width, height, 4],
      trim: [9, width * 0.83, height * 0.59, 3],
      moustache: [8, width * 0.68, Math.round(height * 0.34), 3],
      stubble: [11, width * 0.59, Math.round(height * 0.38), 2],
    }[a.beard]
    draw(kit[slot], jawX, Math.max(y + 2, jawY - top), Math.round(w), Math.round(h), 0, 0.5, 0)
  }
  b.layer?.('detail')
  if (a.detail === 'sparks')
    b.stamp(x + 12, y - 11, '..1/..1/11*11/..1/..1/......1/.....1*1/......1', [fixed[0], fixed[15]])
  if (a.detail === 'spots') b.stamp(x + 4, y, '..00..11/.0000.11/.0000/...11/..111', [fixed[2], fixed[6]])
  if (a.detail === 'freckles') b.stamp(x + 3, y + 1, '11..1/1..11/..1', [fixed[0], fixed[5]])
  if (a.detail === 'scar') b.stamp(x + 5, y - 4, '....10/...10/..10/.10/.10/10/0', [fixed[5], fixed[19]])
  if (a.detail === 'paint') b.stamp(x + 3, y + 1, '11..11/111.11/.111.11/..11..1/..011', [fixed[0], fixed[10]])
  if (a.detail === 'jewel')
    b.stamp(x + 8, y - 10, '..0/.020/02*20/01110/.010/..0', [fixed[0], fixed[13], fixed[15]])
  if (a.detail === 'rings')
    b.stamp(sideX - 3, sideY - 3, '.0110/01..10/01..10/02..10/.0220/..00', [fixed[0], fixed[13], fixed[15]])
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
  const base = bodies[id][Number(feminine)]
  const [span, h, cx, gripY] = base
  const neckOffset = base[4 + (outfit % 4)]
  const w = span + Number(p.armor === 'heavy') * 6
  const keepFeet = ['lepus', 'golem', 'water-kindled', 'acid-kindled'].includes(id)
  const horse = id === 'centaur'
  const grip = gripY - Number(id === 'dwarf' && !!p.both) * 3
  const tail = ['fiend', 'draken', 'kobold', 'grimalkin'].includes(id)
  const bird = id === 'harpy'
  const spanBody = bird ? 53 : horse ? 44 : tail ? span * 0.77 : w
  b.layer?.('body')
  if (!headOnly && bird) {
    draw(tiles[outfit], 48 + neckOffset, 91, span, h, 0, 0.5, 1)
    if (armor >= 0) draw(body, 48, 91 - h + 5, 54, h, 0, 0.5, 0, false, (_, v) => v > 0.62)
  } else if (!headOnly && horse) {
    draw(
      tiles[outfit],
      49 + neckOffset,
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
      draw(
        tiles[outfit],
        cx + neckOffset + span * 0.115,
        91,
        span,
        h,
        0,
        0.5,
        1,
        false,
        (u, v) => u < 0.75 || (id === 'kobold' && v > 0.76) || (id === 'grimalkin' && v > 0.56)
      )
    if (keepFeet && armor >= 0) draw(tiles[outfit], cx, 91, span, h, 0, 0.5, 1, false, (_, v) => v < 0.65)
    if (tail && armor < 0 && !p.both) draw(body, cx + neckOffset + span * 0.115, 91, span, h, 0, 0.5, 1)
    else
      draw(
        body,
        cx + (armor < 0 ? neckOffset : 0),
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
  b.layer?.('head')
  if (helmet) draw(props[15], cx, 91 - h + 9, horse ? 46 : 60, horse ? 47 : 54, 0, 0.5, 1)
  else {
    const fit = heads[id][head]
    const [x, bottom, width, height] = fit
    draw(tiles[head], x, bottom, width, height, 0, 0.5, 1)
    features(b, draw, a, id, fit)
  }
  b.layer?.('equipment')
  const gripCenter = cx
  if (!headOnly)
    arms(draw, p, gripCenter - Math.round(0.39 * spanBody), gripCenter + Math.round(0.39 * spanBody), grip)
}

export function illustration(b: Brush, tile: Tile, wide: boolean) {
  painter(b, fixed)(tile, 48, wide ? 45 : 91, tile[0].length, wide ? 42 : tile.length, 0, 0.5, 1)
}
