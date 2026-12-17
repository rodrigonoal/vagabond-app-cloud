import type { GmDruidDamageType } from '@vagabond/domain/gm-druid'
import type { Prop } from '@vagabond/domain/sprite'
import { fixed, weaponPlate } from './miniature'
import { pixels, portraitHeight, type Brush, type WeaponPlate } from './pixels'

export type WeaponHand = 'left' | 'right'
export type Imbuements = Partial<Record<WeaponHand, GmDruidDamageType>>

// Midtone and highlight. Keep the existing differences in value between
// the two facets of the blade, including when a surface is in shadow.
const hues = {
  acid: [0x82c845, 0xeeff9e],
  blunt: [0xcc884f, 0xffe6ad],
  cold: [0x4abde6, 0xd2fbff],
  fire: [0xf75726, 0xffdf62],
  magic: [0xbf5bde, 0xffdcff],
  pierce: [0x7f9ec6, 0xf4f8ff],
  poison: [0x34ad81, 0xadffc2],
  shock: [0x7867fe, 0xedeaff],
  slash: [0x86a9be, 0xecffff],
} as const

// These are local coordinates in the original carry plates. The braced
// illustrations have a different composition and their own grip positions.
export function weaponPixel({ item, braced }: WeaponPlate, x: number, y: number, v: number) {
  if (v === 255 || v <= 3 || v === 45) return false
  const steel = v >= 18 && v <= 24
  const gem = (v >= 26 && v <= 29) || v === 48
  switch (item) {
    case 'sword':
    case 'knife':
    case 'axe':
    case 'hammer':
    case 'spear':
    case 'club':
      // The spear butt and two braced pommels also have tiny steel studs.
      if (braced ? x > 33 : item === 'spear' && y > 25) return false
      return steel || (v === 35 && item === 'axe')
    case 'staff':
      return gem
    case 'bow':
      return braced ? x < 12 && steel : (y < 14 || y > 61) && v >= 13 && v <= 16
    case 'crossbow':
      return braced ? x < 10 && steel : x > 58 && steel
    case 'gun':
      return braced ? x < 15 && (steel || (v >= 13 && v <= 16)) : x >= 53 && (steel || v === 35)
    case 'shield':
      return x > 7 && x < 26 && y > 9 && y < 31 && v >= 13 && v <= 16
    case 'cards':
      // Only the gold star on the forward card receives the weapon effect.
      return v === 15 && x > 26 && x < 49 && y > 10 && y < 41
    case 'bottle':
      return y > 22 && (gem || v === 39 || v === 40)
    case 'fist':
      return x < 27 && (v === 5 || v === 6 || v === 7)
    case 'whip':
      return x > 27 && y < 30 && (v === 5 || v === 6 || v === 43)
    case 'sling':
      return braced ? x <= 16 && (v === 14 || v === 43) : x < 10 && (v === 5 || v === 6 || v === 42)
    default:
      return false
  }
}

function tint(element: GmDruidDamageType, original: number) {
  const [base, bright] = hues[element]
  const channel = (rgb: number, bit: number) => (rgb >> bit) & 255
  const shine = Math.max(0, (channel(original, 8) - 103) / 152)
  let out = 0
  for (let bit = 0; bit < 24; bit += 8) {
    const glow = channel(base, bit) * (1 - shine) + channel(bright, bit) * shine
    out |= Math.round(channel(original, bit) * 0.21 + glow * 0.79) << bit
  }
  return out
}

const palette = fixed.map((hex) => Number.parseInt(hex.slice(1), 16))
export const weaponGlow = (element: GmDruidDamageType) => '#' + hues[element][0].toString(16).padStart(6, '0')
export const canGlow = (item?: Prop) =>
  item && item !== 'fist' && item !== 'torch' && item !== 'lantern' && item !== 'instrument' && item !== 'focus' && item !== 'wand'

// A projectile uses the very same isolated illustration as a one-handed
// carry. Include the grip behind the fingers and the usual one-pixel contour.
export function weaponCanvas(
  item: Prop,
  element?: GmDruidDamageType,
  east = false,
): HTMLCanvasElement | undefined {
  if (!canGlow(item)) return
  const tile = weaponPlate(item)
  if (!tile) return
  const canvas = document.createElement('canvas')
  canvas.width = tile[0].length + 2
  canvas.height = tile.length + 2
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const brush = pixels(ctx)
  const plate = { item, right: true }
  tile.forEach((row, y) =>
    row.forEach((v, x) => {
      if (!fixed[v]) return
      const color =
        element && weaponPixel(plate, x, y, v)
          ? '#' + tint(element, palette[v]).toString(16).padStart(6, '0')
          : fixed[v]
      brush.box(x + 1, y + 1, 1, 1, color)
    }),
  )
  brush.finish(east)
  return canvas
}

// Observe the actual paint order, including a mirrored source tile,
// occlusion by the face, sleeves and fingers, then the final mirror.
export function traceWeapons(brush: Brush, width: number, east: boolean, active: Imbuements) {
  const owner = new Uint8Array(width * portraitHeight)
  const pigment = new Uint8Array(owner.length)
  const address = (x: number, y: number) =>
    (y + brush.rise) * width + (east ? width - 1 - x - brush.inset : x + brush.inset)
  const equipped: Brush = {
    ...brush,
    box(x, y, w, h, color) {
      owner[address(x, y)] = 0
      brush.box(x, y, w, h, color)
    },
    weapon(plate, x, y, tx, ty, value) {
      if (!active[plate.right ? 'right' : 'left'] || !weaponPixel(plate, tx, ty, value)) return
      const i = address(x, y)
      owner[i] = plate.right ? 2 : 1
      pigment[i] = value
    },
  }
  return { brush: equipped, owner, pigment, east }
}

// Keep a constant tint on the assembled miniature for still frames and
// reflections. Pulse just the transparent emission plane in the diorama.
export function paintWeapon(
  trace: ReturnType<typeof traceWeapons>,
  original: ImageData,
  hand: WeaponHand,
  element: GmDruidDamageType,
  mask: CanvasRenderingContext2D,
  glint: CanvasRenderingContext2D,
) {
  const { width, height, data } = original
  const light = mask.createImageData(width, height)
  const spark = glint.createImageData(width, height)
  const index = hand === 'right' ? 2 : 1
  let tip = -1
  for (let i = 0; i < trace.owner.length; i++) {
    if (trace.owner[i] !== index) continue
    const rgb = palette[trace.pigment[i]]
    const color = tint(element, rgb)
    const offset = i * 4
    for (let j = 0; j < 3; j++) {
      const c = (color >> (16 - 8 * j)) & 255
      data[offset + j] = Math.round(data[offset + j] * 0.42 + c * 0.58)
      light.data[offset + j] = c
    }
    light.data[offset + 3] = 255
    // Break ties in the original facing so the glint flips with the blade.
    const brightest = tip < 0 ? -1 : palette[trace.pigment[tip]]
    if (
      rgb > brightest ||
      (trace.east && rgb === brightest && Math.floor(i / width) === Math.floor(tip / width))
    )
      tip = i
  }
  // A single facet catches the light. Keep it inside the painted material.
  if (tip >= 0) {
    const highlight = hues[element][1]
    const glintColor = [highlight >> 16, (highlight >> 8) & 255, highlight & 255, 255]
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++) {
        if ((tip % width) + i < 0 || (tip % width) + i >= width) continue
        const loc = tip + j * width + i
        if (trace.owner[loc] !== index || i * i + j * j > 10) continue
        spark.data.set(glintColor, loc * 4)
      }
  }
  mask.putImageData(light, 0, 0)
  glint.putImageData(spark, 0, 0)
}
