import { additionalPlates, laurewindPlates, fitHead, hideCuff } from './additions'
import { harpyWardrobe, planted, type HarpyHead } from './harpy'
import { sideCarry, singleSlot, stances, uprightEquipment, wardrobe } from './carry'
import gestures from './atlas/gestures.txt?raw'
import { accented, hasAccent, registerAccent } from './garment-accents'
import { armorRoots, grimalkinRoots, raisedCuffs, drakenFaces, raijinPatch, raijinScars, infernalFaces, infernalMouth, earClearance, outerLocks, extraLocks, farCuff, habitCuffs, rearLocks } from './fitting'
import { registration, type Pose } from './registration'
import type { Appearance, Identity, Origin } from '@vagabond/domain/appearance'
import {
  armorStyles,
  beards,
  catalog,
  collections,
  earShapes,
  normalizeAppearance,
  palette,
  tailPalette,
} from '@vagabond/domain/appearance'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { bracedWidth, equipmentWidth, flightWidth, type Brush, type WeaponPlate } from './pixels'
import elf from './atlas/elf.txt?raw'
import dwarf from './atlas/dwarf.txt?raw'
import goblin from './atlas/goblin.txt?raw'
import halfling from './atlas/halfling.txt?raw'
import orc from './atlas/orc.txt?raw'
import fiend from './atlas/fiend.txt?raw'
import draken from './atlas/draken.txt?raw'
import kobold from './atlas/kobold.txt?raw'
import grimalkin from './atlas/grimalkin.txt?raw'
import ratman from './atlas/ratman.txt?raw'
import ratEarArt from './atlas/ratman-ears.json'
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
import cards from './atlas/cards.txt?raw'
import weapons from './atlas/props.txt?raw'
import { accessory, contrastingSkin } from './markings'
import tokens from './atlas/tokens.txt?raw'
import jewelry from './atlas/jewelry.json'
import patch from './atlas/eyepatch.txt?raw'
import journeyHeads from './atlas/journey-heads.txt?raw'
import journeyBodies from './atlas/journey-bodies.txt?raw'
import armorArt from './atlas/armored.txt?raw'
import whiskers from './atlas/beards.txt?raw'
import equipment from './atlas/extras.txt?raw'
import angledTorch from './atlas/angled-torch.txt?raw'

// Indexed raster plates. Each group of rows is a tightly trimmed component.
// Fixed pigments 0..49 include trim, leather and metal. The remaining slots
// carry fabric (50..53), iris (54), skin (55..57), hair or beard (58..61)
// tail scales (62..64), horns and shine (65..68), lightning (69) and spines (70..72).
// Slots 73..77 are garment accents and 78..80 are secondary fabric.
const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#%^&*~[]+'
export const fixed =
  '10152f 20223f 383050 54415d 765570 6c3e42 a35b47 c7855e f6b576 ffd5a0 973044 d6484d ff815a ce691a f99c2d ffd460 fff0bb 655245 948576 dcc1aa fff9ea 494f73 717aa1 9ba6c8 ced1e9 253b54 315779 398491 61b4b1 98e3cf 344638 687840 9ca94e d4e77e 442f65 744891 a869ad f1aad7 324795 4770c0 81bdfa 583535 854b42 b67451 453053 212841 581f37 ad2935 b8edfa 369c64'
    .split(' ')
    .map((s) => '#' + s)
export function plate(raw: string) {
  return raw
    .trim()
    .split(/\r?\n\r?\n/)
    .map((tile) => tile.split(/\r?\n/).map((row) => Uint8Array.from(row, pigment)))
}

// Only the atlas transparency key may become 255. An unknown pigment would
// otherwise wrap from -1 to 255 and silently punch a hole in the plate.
function pigment(key: string) {
  if (key === '.') return 255
  const index = digits.indexOf(key)
  if (index < 0) throw new Error('Invalid atlas pigment ' + key)
  return index
}
export type Tile = Uint8Array[]
const props = plate(weapons),
  kit = plate(equipment),
  facialHair = plate(whiskers)
// Each row has four native (unscaled) designs for one particular jaw.
// The 40x30 plates share a local mouth pivot at (14, 5).
const beardRows: Partial<Record<Origin, number>> = {
  halfling: 0,
  fiend: 4,
  centaur: 8,
  harpy: 12,
  changeling: 16,
  human: 20,
}
const ornaments = [...plate(tokens), ...plate(jewelry.hoop)]
const eyeCover = plate(patch)[0]
const ratEarTiles = plate(ratEarArt.plates)
const alternateHeads = plate(journeyHeads)
const alternateBodies = plate(journeyBodies)
// Native head extensions use the original face landmarks. Register the crop
// relative to the neck so that changing coats moves the entire silhouette.
const extensions: Partial<Record<Origin, [plate: number, face: number, dx: number, dy: number, coat: number]>> = {
  'elf': [4,5,-32,-47,5],
  'goblin': [3,0,-35,-47,1],
  'orc': [2,3,-29,-62,1],
  'draken': [1,5,-32,-53,5],
  'spark-kindled': [0, 4, -30, -57, 5],
}
const extensionSockets: Partial<Record<Origin, [number, number, number, number, number, number, number?]>> = {
  'spark-kindled': [28, 46, 33, 50, 44, 48, 12],
  draken: [32, 37, 33, 43, 48, 44],
  goblin: [37, 28, 42, 34, 57, 36],
  elf: [30, 36, 34, 41, 46, 38],
  orc: [24, 43, 35, 48, 44, 44],
}
// Native wrist centers measured on the indexed outfit. The seventh
// row, when present, belongs to the extra civilian outfit.
type Wrists = [leftX: number, leftY: number, rightX: number, rightY: number, farSleeve?: [x: number, y: number]]
const wrists: Partial<Record<Origin, Wrists[]>> = {
  harpy: [[32,61,62,63],[32,61,61,62],[32,61,62,63],[32,59,60,61],[34,59,61,61],[32,59,60,61]],
  'water-kindled': [[25,69,70,69],[25,69,70,69],[24,69,70,69],[27,64,67,65],[27,64,68,65],[26,64,68,65]],
  'acid-kindled': [[27,68,69,68],[26,68,70,68],[27,69,70,69],[30,64,66,64],[29,64,66,64],[29,64,66,64]],
  'lepus': [[24,73,65,71],[25,72,67,71],[25,72,68,72],[28,68,64,68],[29,68,67,68],[29,68,66,68]],
  'grimalkin': [[24,73,71,73],[24,73,71,73],[24,73,71,73],[26,66,67,66],[26,66,66,66],[25,66,67,66]],
  ratman: [[32,75,62,75],[32,75,63,75],[32,75,63,75],[35,69,60,70],[35,69,59,70],[34,70,60,70]],
  'kobold': [[27,72,66,73],[26,72,66,73],[26,72,66,73],[27,70,66,70],[27,70,67,70],[27,70,67,70]],
  'golem': [[18,68,73,67],[18,68,73,67],[18,69,74,69],[22,64,72,63],[21,63,72,63],[21,65,71,65]],
  'frost-kindled': [[22,73,70,73,[73,62]],[22,74,70,74],[21,74,70,73],[24,68,70,68],[23,69,70,69],[24,68,70,68]],
  'flame-kindled': [[22,72,71,72],[22,72,71,72],[22,72,71,72],[24,67,69,67],[24,67,70,67],[24,67,70,67]],
  'air-kindled': [[27,71,66,71],[27,71,68,72],[27,71,65,71],[29,62,65,63],[29,63,65,63],[29,63,64,63]],
  'human': [[23,70,69,69],[23,69,68,69],[23,69,71,69],[25,67,66,67],[24,68,68,68],[25,67,66,67]],
  'centaur': [[14,56,46,57],[14,56,45,57],[14,57,44,57],[16,55,46,55],[17,54,45,55],[17,54,45,55]],
  'changeling': [[24,70,69,70],[24,70,69,70],[24,70,69,70],[26,66,68,66],[26,66,67,66],[25,67,68,67]],
  'fiend': [[26,71,66,71],[26,71,67,71],[26,71,67,71],[28,67,65,67],[28,67,64,66],[27,67,64,67]],
  'halfling': [[26,75,66,75],[26,75,66,75],[26,75,67,75],[28,72,66,72],[28,72,66,72],[28,73,66,72]],
  'dwarf': [[20,73,71,72],[20,73,72,72],[19,73,72,73],[21,73,72,73],[20,73,71,73],[20,73,73,73]],
  'elf': [[27,68,68,68],[27,67,68,68],[27,68,69,68],[31,61,65,60],[29,61,65,60],[30,61,65,61],[32,63,65,63]],
  'goblin': [[26,75,66,75],[26,75,67,75],[26,75,67,75],[28,70,64,70],[28,70,64,71],[28,70,65,71],[27,74,63,73]],
  'orc': [[18,73,75,73],[17,73,75,73],[17,73,75,73],[21,66,71,66],[22,67,72,67],[21,67,72,67],[17,71,75,71]],
  'draken': [[22,69,66,69],[22,69,67,70],[22,69,67,69],[24,65,64,67],[23,65,64,68],[24,65,65,68],[23,65,65,67]],
  'spark-kindled': [[30,66,65,67],[30,67,65,66],[30,66,66,66],[31,66,64,65],[30,65,65,65],[30,64,65,64],[32,64,63,64]],
}
const armored = plate(armorArt)
// Complete, native-size bodies. Each ancestry has three outfits per base,
// registered to the corresponding neck and grip positions in coats.
// The first number is the start of its six plates, followed by pose slots.
const armorRows: Record<Origin, [number, number, number, number]> = {
  elf: [0, 1, 3, 2],
  dwarf: [6, 2, 1, 3],
  goblin: [12, 2, 0, 3],
  halfling: [18, 1, 3, 2],
  orc: [24, 0, 1, 3],
  fiend: [30, 1, 0, 3],
  draken: [36, 0, 1, 3],
  kobold: [42, 0, 2, 3],
  grimalkin: [48, 2, 0, 3],
  lepus: [54, 1, 0, 2],
  centaur: [60, 0, 1, 2],
  harpy: [66, 2, 0, 3],
  changeling: [72, 1, 2, 0],
  golem: [78, 0, 2, 3],
  'flame-kindled': [84, 2, 0, 3],
  'water-kindled': [90, 3, 0, 1],
  'acid-kindled': [96, 1, 0, 3],
  'air-kindled': [102, 2, 0, 3],
  'frost-kindled': [108, 3, 0, 2],
  'spark-kindled': [114, 1, 3, 0],
  human: [120, 1, 0, 3],
  ratman: [126, 1, 1, 2],
}
const plates: Record<Origin, Tile[]> = {
  dwarf: plate(dwarf),
  goblin: plate(goblin),
  halfling: plate(halfling),
  orc: plate(orc),
  fiend: plate(fiend),
  draken: plate(draken),
  kobold: plate(kobold),
  grimalkin: plate(grimalkin),
  ratman: plate(ratman),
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
const drakenHorns = plates.draken.slice(16, 34)
const withoutTail = plates.draken.slice(34, 49)
withoutTail.forEach((tile, slot) => registerAccent(tile, 'draken', slot, digits))

// Keep the original plates for portraits saved before garment colors were selectable.
for (const id of Object.keys(plates) as Origin[]) {
  for (const [slot, tile] of plates[id].slice(8, 16).entries()) registerAccent(tile, id, slot, digits)
  const first = armorRows[id][0]
  for (let i = 0; i < 6; i++) registerAccent(armored[first + i], id, 8 + i, digits)
  const extra = extensions[id]
  if (extra) registerAccent(alternateBodies[extra[0]], id, 14, digits)
  // A single Centaur saddle fold sits under every raised wrist. Its
  // painted teal stays fabric, independent of the selected garment trim.
  if (id === 'centaur') continue
  for (const [slot, cuff] of Object.entries(farCuff[id] ?? {}))
    if (cuff.lining) registerAccent(plates[id][cuff.lining[0]], id, Number(slot), digits)
}

const registerGarment = (id: Origin, slot: number, tile: Tile) => registerAccent(tile, id, slot, digits)
const additional = additionalPlates(plate, registerGarment)
const laurewind = laurewindPlates(plate, registerGarment)

export function hasTrim(identity: Identity, outfit: Appearance['outfit']) {
  const { id, feminine, options, additions } = catalog(identity)
  if (id === 'harpy') return options.outfit.includes(outfit)
  if (outfit === 'laurewind') return hasAccent(laurewind(id, feminine).tile)
  if (outfit === additions?.[2]) return hasAccent(additional(id)!.tiles[feminine ? 5 : 4])
  const slot = options.outfit.indexOf(outfit)
  if (slot < 0) return false
  if (slot < 4) return hasAccent(plates[id][8 + Number(feminine) * 4 + slot])
  if (slot < 7) return hasAccent(armored[armorRows[id][0] + Number(feminine) * 3 + slot - 4])
  const extra = extensions[id]
  return !!extra && hasAccent(alternateBodies[extra[0]])
}
// The coats include their tails. When a new hand covers the coat,
// retain the terminal contour and restore the short section behind the hip.
// Each row gives the source x boundary and the last row of the root.
const roots: Partial<Record<Origin, [number, number][]>> = {
  fiend: [
    [45, 41],
    [45, 37],
    [47, 37],
    [47, 39],
    [43, 43],
    [43, 41],
    [47, 41],
    [50, 42],
  ],
  draken: [
    [43, 38],
    [42, 41],
    [42, 40],
    [40, 40],
    [40, 39],
    [40, 41],
    [40, 38],
    [40, 38],
  ],
  kobold: [
    [49, 30],
    [49, 31],
    [49, 30],
    [50, 29],
    [46, 31],
    [47, 30],
    [45, 31],
    [45, 34],
  ],
}
function extractTail(id: Origin, slot: number): Tile {
  const [edge, end] = roots[id]![slot],
    src = plates[id][slot + 8]
  const devil = id === 'fiend',
    dragon = id === 'draken'
  const base = 62
  const depth = devil ? 5 : 8
  const raster = src.map((r) => new Uint8Array(r.length).fill(255))
  const isTail = (n: number) => n >= base && n <= base + 2
  for (let y = 0; y <= end; y++)
    for (let x = edge; x < src[y].length; x++) {
      const n = src[y][x]
      if (
        isTail(n) || (dragon && n >= 70 && n <= 72) ||
        (x >= 51 && y <= end && n < 50 && (devil || dragon || n <= 2))
      )
        raster[y][x] = n
    }
  const tip = devil ? 54 : 51
  for (let x = 32; x <= tip; x++) {
    const t = (x - 32) / (tip - 32)
    const bottom = end + Math.round(1 - 9 * (t - 0.44) ** 2)
    for (let y = bottom - depth; y <= bottom; y++) {
      if (isTail(raster[y][x]) || (dragon && raster[y][x] >= 70 && raster[y][x] <= 72)) continue
      if (y === bottom - depth && x > tip - 5) continue
      raster[y][x] = y === bottom - depth ? 0 : y < bottom - 2 ? base + 1 : base
    }
  }
  return raster
}
const tails = new Map(
  Object.keys(roots).map((key) => [
    key as Origin,
    Array.from({ length: 8 }, (_, slot) => extractTail(key as Origin, slot)),
  ]),
)

// Transparent wings and props share a margin. Body registration stays in
// 96-unit coordinates, including when a hand is emptied during an attack.
const wide = new Set<Prop>(['axe', 'hammer', 'club', 'sword', 'shield', 'spear', 'staff', 'gun', 'crossbow', 'bow', 'whip', 'sling', 'torch', 'lantern'])
const longHandles = new Set<Prop>(['axe', 'sword', 'hammer', 'club', 'spear', 'staff'])
export const longHandle = (portrait: Portrait) => !!(portrait.both && portrait.right && longHandles.has(portrait.right))
export const nativeSize = (p: Portrait, carrying = false) => {
  if (p.ancestry === 'harpy' && !planted(p)) return flightWidth
  if (!carrying && longHandle(p)) return bracedWidth
  if (!carrying && ((p.left && wide.has(p.left)) || (p.right && wide.has(p.right)))) return equipmentWidth
  return 96
}

// The anchor is specified in source-local fractions. Inverse mapping keeps
// rotated equipment solid and preserves nearest-neighbour pixel edges.
export function painter(brush: Brush, colors: Record<number, string>, skip?: (x: number, y: number, value: number) => boolean) {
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
    mask?: (x: number, y: number) => boolean,
    light?: { source: number; mask: Tile } | WeaponPlate,
  ) => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    const ox = x - u * w * cos + v * h * sin,
      oy = y - u * w * sin - v * h * cos
    const X = [ox, ox + w * cos, ox - h * sin, ox + w * cos - h * sin]
    const Y = [oy, oy + w * sin, oy + h * cos, oy + w * sin + h * cos]
    const pad = brush.layer ? 96 : 0
    const top = Math.max(-pad - (brush.rise ?? 0), Math.floor(Math.min(...Y))),
      bottom = Math.min(96 + pad, Math.ceil(Math.max(...Y)))
    const side = pad || brush.inset || 0
    const left = Math.max(-side, Math.floor(Math.min(...X))),
      right = Math.min(96 + side, Math.ceil(Math.max(...X)))
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const a = ((i + 0.5 - ox) * cos + (j + 0.5 - oy) * sin) / w
        const b = ((j + 0.5 - oy) * cos - (i + 0.5 - ox) * sin) / h
        if (a < 0 || b < 0 || a >= 1 || b >= 1 || mask?.(a, b)) continue
        const ty = Math.floor(b * tile.length)
        const tx = Math.floor((flip ? 1 - a : a) * tile[ty].length)
        const value = tile[ty][tx]
        if (colors[value] && skip?.(i, j, value)) {
          if (light && 'item' in light) brush.concealedWeapon?.(i, j, colors[value])
        } else if (colors[value]) {
          brush.index?.(value)
          brush.box(i, j, 1, 1, colors[value])
          if (light && 'item' in light) brush.weapon?.(light, i, j, tx, ty, value)
          else if (light?.mask[ty][tx]) brush.luminous?.(light.source, i, j)
        }
      }
    }
  }
}
const birds = harpyWardrobe(plate)
const arms = plate(gestures)
const upright = [...uprightEquipment(props, kit, arms, birds.lights), ...plate(cards)]
export const weaponPlate = (item: Prop) => upright[singleSlot(item)]
const carry = wardrobe(upright, arms, birds, plate(angledTorch), plate)
export type Paint = ReturnType<typeof painter>
// A complete illustrated body owns both grips. It sits between trailing hair
// and the face and bypasses the resting cuff masks and replacement sleeves.
export type BodyPose = {
  (brush: Brush, draw: Paint): () => void
  // A grounded wing pose may have its own illustrated face and collar fit.
  harpyHead?: HarpyHead
}
type Hand = Pose['near']

// Painted details are constrained to the selected cheek and its indexed
// skin pixels. Anatomical landmarks move with the complete fitted head.
function features(
  b: Brush,
  draw: Paint,
  a: Appearance,
  id: Origin,
  f: Pose['face'],
  tile: Tile,
  head: number,
  beard?: [number, number][],
  fittedMarks = false,
) {
  const { eyeX: x, eyeY: y } = f
  const exposed = (i: number, j: number) => {
    if (i < f.left || i >= f.right || j < f.top || j >= f.chin) return false
    const row = tile[Math.floor(((j + 0.5 - f.bottom + f.H) / f.H) * tile.length)]
    const value = row?.[Math.floor(((i + 0.5 - f.x + f.w / 2) / f.w) * row.length)]
    return value >= 55 && value <= 57
  }
  const allowed = (i: number, j: number) => (Math.abs(x - i) > 2 || Math.abs(y - j) > 2) && exposed(i, j)
  b.layer?.('detail')
  if (a.detail === 'eyepatch') {
    const fit = id === 'spark-kindled' ? raijinPatch[Number(head >= 4)][a.hair] : undefined
    const width = eyeCover[0].length
    if (fit) {
      const [left, top] = fit
      const height = eyeCover.length
      draw(eyeCover, f.x - f.w / 2 + left, f.bottom - f.H + top, width, height,
        0, 0, 0, true, (u, v) => {
          // Keep the strap behind locks, the white streak and the sparks.
          const value = tile[top + Math.floor(v * height)][left + Math.floor(u * width)]
          return value < 54 || value > 57
        })
    } else draw(eyeCover, x - 13, y - 8, width, eyeCover.length, 0, 0, 0)
  }
  if (a.detail === 'weathered') {
    // Both scars and the freckles come from the illustrated accessory sheet.
    // The brow ends in the ink above the iris, clear of the actual eye.
    const track = raijinScars[Number(head >= 4)][a.hair]
    if (!track) return
    const [bx, by, sx, sy, fx, fy] = track
    const drawMark = painter(b, { 5: a.skin === 'ebony' ? fixed[16] : a.skin === 'umber' ? fixed[8] : fixed[5] })
    const stamp = (index: number, left: number, top: number, w: number, h: number) =>
      drawMark(ornaments[index], left, top, w, h, 0, 0, 0, false,
        (u, v) => !exposed(left + Math.floor(u * w), top + Math.floor(v * h)))
    stamp(9, x + fx, y + fy, 6, 4)
    stamp(8, x + sx, y + sy, 5, 5)
    // Keep the brow nick perpendicular to the brow and clear of both irises.
    drawMark(ornaments[8], x + bx, y + by, 6, 9, 0, 0, 0, true,
      (u, v) => !exposed(x + bx + Math.floor(u * 6), y + by + Math.floor(v * 9)))
  }
  const mark = accessory(id, a, f, ornaments, head, tile, fittedMarks)
  const region = contrastingSkin(id, a, head, tile)
  const light = !(id === 'golem' && a.skin === 'stone') && parseInt(palette[a.skin][1].slice(3, 5), 16) >= 122
  const highContrast = a.detail === 'paint' || id === 'lepus' || id === 'golem'
  let shade = highContrast ? (light ? fixed[10] : fixed[16]) : (light ? fixed[5] : fixed[8])
  // The tabby pattern replaces the shadow (55), well below the stone midtone.
  if (a.detail === 'spots' && id === 'grimalkin' && a.skin === 'stone') shade = fixed[16]
  // Brow and muzzle scales always sit on the highlight (57).
  if (a.detail === 'spots' && id === 'kobold') shade = fixed[5]
  // These high ridges put the scar across a broad peach highlight.
  if (id === 'kobold' && a.detail === 'scar' && (a.skin === 'bronze' || a.skin === 'rose') &&
    (a.hair === 'sailfin' || a.hair === 'ramCurl' || a.hair === 'oryx' || a.hair === 'quills')) shade = fixed[5]
  // The gel hood recesses the entire cheek. Keep the motif a single
  // color even when a curl casts a shadow across just part of it.
  if (a.detail === 'spots' && id === 'acid-kindled' &&
    (a.hair === 'foam' || a.skin === 'teal' || a.skin === 'coral' || a.skin === 'amethyst'))
    shade = fixed[16]
  if (region) {
    const left = f.x - f.w / 2, top = f.bottom - f.H
    b.index?.(highContrast ? 10 : 5)
    for (let j = 0; j < f.H; j++) {
      const row = Math.floor((j + .5) * tile.length / f.H)
      for (let i = 0; i < f.w; i++) {
        const col = Math.floor((i + .5) * tile[row].length / f.w)
        const key = tile[row][col]
        if (region(col, row, key)) b.box(left + i, top + j, 1, 1, shade)
      }
    }
  } else if (mark?.painted) {
    const { tile, x, y, w, h } = mark
    painter(b, { 5: shade, 10: shade })(tile, x, y, w, h, 0, 0, 0, false,
      (u, v) => !allowed(x + Math.floor(u * w), y + Math.floor(v * h)))
  }
  if (a.beard !== 'none' && a.beard !== 'braided' && a.beard !== 'forked') {
    b.layer?.('beard')
    const row = beardRows[id]
    if (row !== undefined) {
      const column = { stubble: 0, trim: 1, full: 2, moustache: 3 }[a.beard]
      const [dx, dy] = beard?.[column] ?? [0, 0]
      draw(facialHair[(row + head) * 4 + column], f.mouthX + dx - 14, f.mouthY + dy - 5, 40, 30, 0, 0, 0)
    }
  }
  b.layer?.('detail')
  if (mark && !mark.painted) {
    // The usual sky-blue crystal disappears against ice. Deepen its blue facet.
    const ornament = mark.tile === ornaments[13] && a.skin === 'ice' ? painter(b, { 40: fixed[38] }) : draw
    ornament(mark.tile, mark.x, mark.y, mark.w, mark.h, 0, 0, 0, false, mark.behind)
    return mark
  }
}
export function miniature(b: Brush, p: Portrait, helmet = false, sample: boolean | 'outfit' = false, bodyPose?: BodyPose) {
  // Track only visible iris pigment. Patches, hair and equipment drawn later
  // can cover part or all of an eye, including on mirrored characters.
  if (b.eye) {
    const iris = new Map<number, [number, number]>()
    let pigment = -1
    miniature({
      ...b, eye: undefined,
      index(value) { pigment = value; b.index?.(value) },
      box(x, y, w, h, color) {
        const key = y * 256 + x
        if (pigment === 54) iris.set(key, [x, y])
        else if (iris.size) iris.delete(key)
        b.box(x, y, w, h, color)
      },
    }, p, helmet, sample, bodyPose)
    for (const [x, y] of iris.values()) b.eye(x, y)
    return
  }
  // The Brawl slot reserves equipment mechanically. Its artwork is the
  // hand already painted into the garment, including gloves and cuffs.
  if (!b.bestiary && !b.grapple && !b.punch && (p.left === 'fist' || p.right === 'fist'))
    p = { ...p, left: p.left === 'fist' ? undefined : p.left,
      right: p.right === 'fist' ? undefined : p.right, both: p.right === 'fist' ? false : p.both }
  const headOnly = sample === true
  const { id, feminine, options, additions } = catalog(p)
  // Use the ordinary greatshield stance. Only the shield plate will be replaced.
  if (b.shieldSlot) p = { ...p, both: true, left: undefined, right: 'shield' }
  // The wings are the Harpy's arms. Keep both mechanical slots untouched
  // on the saved portrait while drawing the airborne costume.
  if (id === 'harpy' && !planted(p)) p = { ...p, both: false, left: undefined, right: undefined }
  // A large item reserves both hands in the loadout. Keep the relaxed
  // off arm painted on the body while carrying it beside the torso.
  const loadout = p
  const resting = sideCarry(p, id)
  if (resting) p = { ...p, both: false, left: undefined }
  const tiles = plates[id],
    collection = collections[id]
  const a = normalizeAppearance(p)
  const trim = palette[a.trimColor ?? 'gold']
  const cloth = palette[a.fabric],
    skin = palette[a.skin],
    hair = palette[a.dye]
  const fire = id === 'flame-kindled'
  const tailColor =
    id === 'fiend' || id === 'kobold'
      ? a.skin
      : a.tailColor && a.tailColor !== 'element'
        ? a.tailColor
        : tailPalette(p.element)
  const horn = a.hornColor && a.hornColor !== 'ivory' ? palette[a.hornColor] : [fixed[7], fixed[8], fixed[9]]
  let bodyPass = false,
    equipmentPass = false
  const pigments = [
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
    ...palette[tailColor],
    ...horn,
    fixed[16],
    palette[a.lightningColor ?? 'gold'][2],
    ...(a.spineColor && a.spineColor !== 'ivory' ? palette[a.spineColor] : [fixed[7], fixed[8], fixed[9]]),
    ...trim,
    ...(a.trimColor === 'gold' ? [fixed[7], fixed[8]] : [trim[0], trim[1]]),
    ...palette[a.secondaryColor ?? 'indigo'],
  ]
  const occluded = (i: number, j: number, value: number) =>
    bodyPass ? hideHand(i, j, value) : equipmentPass && behindFace(i, j)
  const draw = painter(b, pigments, occluded)
  const sex = feminine ? 4 : 0
  const plait = id === 'orc' && !feminine && a.hair === 'braids'
  const base = feminine ? 'feminine' : 'masculine'
  const cut = collection.extraHair?.[base] === a.hair ? extensions[id] : undefined
  const clothes = collection.extraClothes?.[base] === a.outfit ? extensions[id] : undefined
  const extraCut = collection.moreHair?.[Number(feminine)].indexOf(a.hair) ?? -1
  const addedCut = extraCut >= 0 ? extraCut : additions?.[0] === a.hair ? 0 : additions?.[1] === a.hair ? 1 : -1
  const addedSuit = additions?.[2] === a.outfit
  const newCrest = (id === 'goblin' || id === 'fiend') && !feminine && a.hair === 'crest'
  const travel = a.outfit === 'laurewind' ? laurewind(id, feminine) : undefined
  const more = addedCut >= 0 || addedSuit || newCrest || travel?.suit.tail ? additional(id) : undefined
  const hornRow = id === 'fiend' || id === 'draken' ? options.hornShape!.findIndex(shape => shape === a.hornShape) : 0
  // Dwarf heads have two painted faces per beard after the four clean cuts.
  const beardRow = id === 'dwarf' ? beards.indexOf(a.beard) : 0
  const index = extraCut >= 0 ? 4 + (feminine ? collection.moreHair![0].length : 0) + extraCut
    : beardRow > 0 ? 2 + beardRow * 2 + addedCut
    : Number(feminine) * 2 + addedCut + Math.max(0, hornRow) * 4
  const avian = id === 'harpy' ? birds.select(a.outfit, feminine, p, options.hair.indexOf(a.hair), planted(p) ? bodyPose?.harpyHead : undefined) : undefined
  const style = avian?.fit ?? (addedCut >= 0 ? more?.heads[index] : undefined)
  const suit = addedSuit ? more?.suits[Number(feminine)] : travel?.suit
  const outfitTile = addedSuit ? more!.tiles[feminine ? 5 : 4] : travel?.tile
  const head = style?.base ?? (cut ? cut[1] : plait ? 1 : sex + options.hair.indexOf(a.hair))
  // Each dwarf beard is part of the complete illustrated face, registered by its iris.
  const variant = id === 'dwarf' && a.beard !== 'none' ? 16 + 4 * (beards.indexOf(a.beard) - 1) : 0
  const source = tiles[variant + head]
  const hornSet = a.hornShape === 'upright' ? head : a.hornShape === 'swept' ? head + 8 : undefined
  const crown = id === 'draken' && (a.hornShape === 'ram' || a.hornShape === 'forked')
    ? (a.hornShape === 'ram' ? 0 : 9) + (cut ? 8 : head)
    : undefined
  const headTile = avian?.head ?? (newCrest ? more!.tiles[id === 'fiend' ? 14 + hornRow : 6] : style ? more!.tiles[index >= 4 ? index + 2 : index] : crown !== undefined ? drakenHorns[crown] : hornSet !== undefined ? tiles[16 + hornSet]
    : cut ? alternateHeads[cut[0]] : plait ? tiles[16] : source)
  const weight = armorStyles.findIndex((style) => style === a.outfit)
  const row = armorRows[id]
  const slot = suit ? sex + suit.base : clothes ? clothes[4] : sex + (weight < 0 ? collection.clothes.indexOf(a.outfit) : row[weight + 1])
  const pose = registration(id, head, slot, source, avian?.lift, weight >= 0)
  if (!style && hornSet !== undefined) {
    const [ex, ey] = infernalFaces[hornSet]
    const w = headTile[0].length, H = headTile.length
    const f = pose.face
    const mouth = infernalMouth[hornSet]
    pose.face = {
      ...f, x: f.eyeX - ex + w / 2, bottom: f.eyeY - ey + H, w, H,
      ...(mouth && { mouthX: f.eyeX + mouth[0], mouthY: f.eyeY + mouth[1] }),
    }
  }
  const anchors: Wrists | undefined = suit?.wrists ?? wrists[id]?.[clothes ? 6 : weight < 0 ? -1 : Number(feminine) * 3 + weight]
  if (anchors) {
    const [l, ly, r, ry] = anchors
    const shoulder = (x: number) => Math.round(pose.neck[0] * 0.3 + x * 0.7)
    pose.near = { ...pose.near, x: l, y: ly, sx: shoulder(l) }
    pose.far = { ...pose.far, x: r, y: ry, sx: shoulder(r) }
    pose.reach = Math.min(1.05, Math.max(0.78, (r - l) / 47))
  }
  const extra = plait ? [2, 1, -28, -59] : cut
  if (extra) {
    const w = headTile[0].length, H = headTile.length
    const originX = pose.neck[0] + extra[2], originY = pose.neck[1] + extra[3]
    pose.face = { ...pose.face, w, H, x: originX + w / 2, bottom: originY + H }
    // Eye, cheek and earring sockets measured on the additional head crop.
    const sockets = plait ? [25, 40, 35, 45, 45, 43] : extensionSockets[id]
    if (sockets) {
      const [ex, ey, cx, cy, sx, sy] = sockets
      Object.assign(pose.face, {
        ...(id === 'spark-kindled' && { left: originX + 14, right: originX + 46, top: originY + 33 }),
        eyeX: originX + ex, eyeY: originY + ey,
        cheekX: originX + cx, cheekY: originY + cy,
        sideX: originX + sx, sideY: originY + sy,
      })
    }
  }
  if (!style && crown !== undefined) {
    const [ex, ey, earX, earY] = drakenFaces[crown]
    const w = headTile[0].length, H = headTile.length
    const left = pose.face.eyeX - ex, top = pose.face.eyeY - ey
    Object.assign(pose.face, {
      x: left + w / 2, bottom: top + H, w, H, sideX: left + earX, sideY: top + earY,
    })
  }
  if (style) fitHead(pose, style, headTile)
  const tailless = id === 'draken' && a.tailStyle === 'tailless'
  const {
    foot,
    frame: { horse, bird, tail, span, h, cx, offset: neckOffset },
  } = pose
  avian?.register(pose)
  const plume = avian && palette[a.wingColor ?? a.dye]
  const birdPaint = plume ? painter(b, { ...pigments, 58: plume[0], 59: plume[0], 60: plume[1], 61: plume[2] }, occluded) : draw
  b.pose?.(pose)
  const armorSlot = Number(feminine) * 3 + weight
  const cuffSlot = travel ? 17 + Number(feminine) : suit ? 15 + Number(feminine) : clothes ? 14 : weight < 0 ? slot : 8 + armorSlot
  const cuff = farCuff[id]?.[cuffSlot]
  const curve = raisedCuffs[id]?.[cuffSlot]
  const drapeX = cuff?.edge === undefined
    ? Infinity
    : clothes
      ? cuff.edge
      : cx + neckOffset + span * (cuff.edge / tiles[8 + slot][0].length - 0.5)
  const curl = !suit && id === 'grimalkin' && weight < 0 ? grimalkinRoots[slot] : undefined
  const root = weight >= 0 ? armorRoots[id]?.[armorSlot] : curl?.[0]
  const section = root && (p.both || p.left) ? tiles[curl?.[1] ?? (16 + armorSlot)] : undefined
  const center = (horse ? 49 : bird ? 48 : cx) + neckOffset + (tail ? span * 0.115 : 0)
  const hideHand = (i: number, j: number, value: number, hands = p) => {
    if (suit && outfitTile)
      return hideCuff(suit, outfitTile, i, j, !!(hands.both || hands.right), !!(hands.both || hands.left))
    if (id === 'human' && !(value >= 55 && value <= 57)) {
      if ((!feminine && a.outfit === 'scarf' && i >= 71 && j < 70) ||
          (!feminine && a.outfit === 'medium-armor' && i >= 72 && j < 67) ||
          (feminine && a.outfit === 'coat' && i >= 67 && j <= 64)) return false
    }
    if (a.outfit === 'habit') {
      const row = j - habitCuffs.top
      return (!!(hands.both || hands.right) && i <= habitCuffs.nearEnd[row]) ||
        (!!(hands.both || hands.left) && i >= habitCuffs.farStart[row])
    }
    if (root && section) {
      if (value >= 62 && value <= 64) return false
      if (root[2] !== undefined && j <= root[2] && i >= pose.far.x && value >= 55 && value <= 57) return false
      // Clear old cuff ink only where the painted tail continues underneath.
      const behind = section[j - root[1]]?.[i - root[0]]
      const base = root[2] === undefined ? 62 : 55
      if (i > pose.far.x && behind >= base && behind <= base + 2) return true
    }
    // The resting fist shares its outline with the inner tail curve.
    // Keep only source ink next to the scales, never the old fingers.
    if (id === 'draken' || (id === 'kobold' && !root)) {
      if (value >= 62 && value <= 72) return false
      if (id === 'draken' && !feminine && !clothes && weight < 0 && i > 50 && j >= 69) {
        // Inner edge of the loose vest and long coat below the gauntlet.
        if (slot === 0 && i <= (j < 75 ? 60 : 64)) return false
        if (slot === 1 && i <= (j < 74 ? 61 : 63)) return false
      }
      if (!tailless && (value <= 2 || value === 44) && i > 50 && (hands.both || hands.left)) {
        const panel = clothes ? alternateBodies[clothes[0]] : weight >= 0 ? armored[row[0] + armorSlot] : undefined
        const scale = (x: number, y: number) => {
          const base = tiles[8 + slot]
          const key = panel ? panel[y - 30]?.[x] : base[Math.floor(((y + 0.5 - foot + h) / h) * base.length)]?.[
            Math.floor(((x + 0.5 - center + span / 2) / span) * base[0].length)
          ]
          return (key >= 62 && key <= 64) || (key >= 70 && key <= 72)
        }
        for (let d = 1; d <= 2; d++)
          if (scale(i + d, j) || scale(i, j + d) || scale(i + d, j + 1)) return false
      }
    }
    if (curve && i >= 55 && (hands.both || hands.left)) {
      // The tip of the Silph's sash doubles back beside the gauntlet.
      if (id === 'air-kindled' && feminine && weight >= 0 && j >= 64 && i >= 70) return false
      const row = j - curve[0] + 1
      return row > 0 && row < curve.length && i >= curve[row]
    }
    // A wide fur cuff can extend above the old hand when the arm lifts.
    const sleeve = anchors?.[4]
    if (sleeve && (hands.both || hands.left) && i >= sleeve[0] && j >= sleeve[1] && j <= pose.far.y) return true
    // Preserve the scales, tail and feathers behind the old glove.
    if (
      i > pose.far.x &&
      tail &&
      ((value >= 62 && value <= 72) ||
        value === 10 ||
        value === 11)
    )
      return false
    const held = (hand: Hand) => {
      const outer = (i - hand.x) * (hand === pose.near ? -1 : 1)
      const edge = id === 'grimalkin' || tailless ? 96 : tail || horse ? 7 : 96
      const radius = id === 'golem' ? 11 : 8 * pose.reach
      const dy = Math.abs(j - hand.y)
      const bevel = Math.max(0, dy - radius * 0.52)
      return (
        outer >= -radius + bevel &&
        outer <= edge &&
        dy < radius &&
        (id === 'grimalkin' || outer <= radius + 1 || dy < radius * 0.67)
      )
    }
    const atCuff = i + 0.5 < drapeX && j >= (cuff?.topY ?? 0) && j < (cuff?.hemY ?? Infinity)
    return (!!(hands.both || hands.right) && held(pose.near)) || (!!(hands.both || hands.left) && atCuff && held(pose.far))
  }
  if (b.wristMask && b.bareHand) {
    // Reuse the exact region a prop would replace on this fitted garment.
    const wrist = { ...p, both: false, left: undefined, right: undefined, [b.bareHand]: 'fist' }
    const at = b.bareHand === 'right' ? pose.near : pose.far
    b.wristMask((i, j, value) => {
      // The Harpy paints her wrists over continuous primaries. Keep the
      // flight feathers on the body while moving the existing glove.
      if (avian) return Math.abs(i - at.x) <= 5 && Math.abs(j - at.y - (avian.lift ? 0 : 3)) <= 5 &&
        (value === 0 || (value >= 55 && value <= 57))
      // The stone knuckles extend past the standard cuff. Their own
      // equipment mask includes the full outer contour on both sides.
      return (id === 'golem' || Math.abs(i - at.x) <= 12) && hideHand(i, j, value, wrist)
    })
  }
  // Lay long locks behind the shoulders. Keep the fringe, jaw and ears
  // in front of the collar even on outfits with a higher neckline.
  const { x, bottom, w, H, chin } = pose.face
  const tucked = hornSet !== undefined ? infernalFaces[hornSet][2] : rearLocks[id]?.[head]
  const rear = crown !== undefined ? drakenFaces[crown][4] : tucked
  // The long section of the tied Draken ponytail turns inward below
  // the spiral. The adjacent lock begins outside its illustrated rim.
  const locks = style ? style.back : extra && crown === undefined ? extraLocks[id]?.[a.hair]
    : crown === 1 && rear ? [rear, [51, 43]] : rear && [rear]
  const longHair = !headOnly && !helmet && (avian?.lift || locks || (cut && id !== 'goblin'))
  const back = (u: number, v: number) => {
    if (locks) {
      for (const [left, top] of locks)
        if (u * headTile[0].length >= left && v * headTile.length >= top) return true
      return false
    }
    if (avian && !cut) return false
    const dx = x - w / 2 + u * w - pose.neck[0]
    return bottom - H + v * H >= chin + (Math.abs(dx) < (extensionSockets[id]?.[6] ?? 11) ? 3 : -2)
  }
  if (!headOnly && avian?.lift) {
    b.layer?.('body')
    b.flightParts?.(true)
    avian.flight(birdPaint)
    b.flightParts?.(false)
  }
  if (longHair) {
    b.layer?.('head')
    draw(headTile, x, bottom, w, H, 0, 0.5, 1, false, (u, v) => !back(u, v))
  }
  b.layer?.('body')
  const completePose = !headOnly && !avian?.lift && bodyPose?.(b, birdPaint)
  if (!completePose && !headOnly && avian) {
    // Flight feathers trail the forearm behind the legs. The cuffs and
    // fingers are painted over the coat, using the same two grip sockets.
    if (!avian.lift && sample !== 'outfit' && (p.left || p.right))
      carry(birdPaint, loadout, pose, b, a.outfit, id, stances[id], 'primaries')
    avian.draw(pose, birdPaint)
    if (sample === 'outfit') return
  }
  else if (!completePose && !headOnly) {
    // Ratman tails run behind the entire arm, including the resting cuff.
    if (id === 'ratman') {
      const tail = tiles[16 + slot % 4]
      draw(tail, feminine ? 49 : 51, feminine ? 74 : 79, tail[0].length, tail.length, 0, 0, 1)
    }
    if (suit?.lining && travel?.lining && (p.both || p.right)) {
      const lining = travel.lining
      draw(lining, suit.lining[0], suit.lining[1], lining[0].length, lining.length, 0, 0, 0)
    }
    if (suit?.tailRoot && travel?.tailRoot && (p.both || p.left)) {
      // The short tail root sits behind the workshop smock's resting cuff.
      const root = travel.tailRoot
      draw(root, suit.tailRoot[0], suit.tailRoot[1], root[0].length, root.length, 0, 0, 0)
    }
    if (suit?.tail && !tailless) {
      const plume = more!.tiles[feminine ? 15 : 14]
      draw(plume, suit.tail[0], suit.tail[1], plume[0].length, plume.length, 0, 0, 0)
    }
    if (!anchors && tail && !curl && !tailless && (p.left || p.both)) draw(tails.get(id)![slot], center, foot, span, h, 0, 0.5, 1)
    if (root && section) {
      draw(section, root[0], root[1], section[0].length, section.length, 0, 0, 0)
    }
    if (p.both) carry(draw, loadout, pose, b, a.outfit, id, stances[id], undefined, undefined, true)
    const garment = a.trimColor ? accented : (tile: Tile) => tile
    if (cuff?.lining && (p.both || p.left)) {
      const [panel, x, y] = cuff.lining
      const lining = garment(tiles[panel])
      draw(lining, x, y, lining[0].length, lining.length, 0, 0, 0)
    }
    bodyPass = true
    if (suit && outfitTile) {
      draw(garment(outfitTile), suit.x, foot, outfitTile[0].length, outfitTile.length, 0, 0, 1)
    } else if (!clothes && weight < 0) {
      if (id === 'acid-kindled') draw(garment(tiles[8 + slot]), 0, 30, 96, 62, 0, 0, 0)
      else draw(garment(tailless ? withoutTail[slot] : tiles[8 + slot]), center, foot, span, h, 0, 0.5, 1)
    } else {
      const body = tailless ? withoutTail[clothes ? 14 : 8 + armorSlot]
        : clothes ? alternateBodies[clothes[0]] : armored[row[0] + armorSlot]
      draw(garment(body), 0, 30, body[0].length, body.length, 0, 0, 0)
    }
  }
  bodyPass = false
  b.layer?.('head')
  let ornament: ReturnType<typeof features>
  if (helmet)
    draw(props[15], cx, foot - h + (id === 'golem' ? 15 : 9), horse ? 46 : 60, horse ? 47 : 54, 0, 0.5, 1)
  else {
    // Both ear contours are individually drawn. One emerges behind the
    // crown and one overlaps the temple, including the opening of a hood.
    const pair = id === 'ratman' ? earShapes.indexOf(a.earShape ?? 'round') * 2 : -1
    if (pair >= 0) {
      const ear = ratEarTiles[pair]
      draw(ear, pose.face.eyeX - 7, pose.face.sideY, ear[0].length, ear.length, 0, 1, 1)
    }
    draw(headTile, x, bottom, w, H, 0, 0.5, 1, false, longHair ? back : undefined)
    if (pair >= 0) {
      const ear = ratEarTiles[pair + 1]
      draw(ear, pose.face.sideX, pose.face.sideY, ear[0].length, ear.length, 0, 0, 1)
    }
    ornament = features(b, draw, a, id, pose.face, headTile, head, style?.beard, !!avian?.fit)
  }
  const loose = id === 'acid-kindled' && !feminine ? undefined : outerLocks[id]?.[a.hair]
  // Long props pass behind the face and fringe, but in front of trailing hair.
  function behindFace(i: number, j: number, extendedLight = false) {
    const f = pose.face
    // The ear is part of the foreground contour when it carries jewelry.
    if (ornament) {
      const { x, y, w, h, tile } = ornament
      if (i >= x && i < x + w && j >= y && j < y + h &&
        !ornament.behind?.((i-x+.5)/w, (j-y+.5)/h) &&
        tile[Math.floor((j - y + .5) * tile.length / h)][Math.floor((i - x + .5) * tile[0].length / w)] !== 255)
        return true
    }
    if (j > f.chin) return false
    if (loose !== undefined && i < f.noseX - loose) return false
    // An outstretched light sits in front of the ear tips and loose locks.
    // The central face and the visible piercing still occlude the item.
    if (extendedLight) {
      // Some bounds include braids and ears. Use the exposed face landmarks.
      // The Grimalkin's far eye reaches the edge of its muzzle.
      const front = Math.min(f.noseX - 6, f.eyeX - 6, f.mouthX - 6, id==='grimalkin' ? f.left : Infinity)
      const rear = Math.max(f.eyeX, f.cheekX) + 6
      if (i < front || i > rear) return false
    }
    // The tips of the ears extend beyond the cheeks. Trailing hair
    // still belongs behind the held item, just as it does behind the coat.
    if (earClearance[id]) {
      const curl = crown === undefined && cut && earClearance[id]?.curl
      if (curl && i >= x - w / 2 + curl[0] && j >= bottom - H + curl[1]) return false
      if (longHair && back((i + 0.5 - x) / w + 0.5, (j + 0.5 - bottom) / H + 1)) return false
    } else if (!resting && (i < f.left - 1 || i > f.right || j < f.top)) return false
    const tile = headTile
    const row = tile[Math.floor(((j + 0.5 - f.bottom + f.H) / f.H) * tile.length)]
    return (row?.[Math.floor(((i + 0.5 - f.x + f.w / 2) / f.w) * row.length)] ?? 255) !== 255
  }
  b.foreground?.(behindFace)
  equipmentPass = true
  if (completePose) {
    equipmentPass = false
    completePose()
  } else if (!headOnly && !avian?.lift) {
    const stance = stances[id]
    // An outboard weapon can pass in front of trailing locks or an ear
    // without covering the eyes, cheek or earrings.
    const lightPaint = (stance.lightReach || avian) && (p.left === 'torch' || p.right === 'torch') ||
      (p.both && p.right === 'staff') || (!p.both && [p.left, p.right].some(item => item && wide.has(item)))
      ? painter(b, pigments, (i, j) => behindFace(i, j, true))
      : undefined
    carry(birdPaint, loadout, pose, b, a.outfit, id, stance, avian ? 'grip' : undefined, lightPaint)
  }
}

export function illustration(b: Brush, tile: Tile) {
  painter(b, fixed)(tile, 48, Math.max(91, tile.length + 2), tile[0].length, tile.length, 0, 0.5, 1)
}
