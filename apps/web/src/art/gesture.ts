import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { miniature, nativeSize } from './miniature'
import { pixels, type Brush, type Layer } from './pixels'
import type { Pose } from './registration'
import type { WeaponHand } from './weapon-light'

type Point = { x: number; y: number }
type Source = Pick<Brush, 'handLight' | 'litHands'> & { portrait: Portrait; east: boolean }
export type GestureLayers = {
  base: HTMLCanvasElement
  arm: HTMLCanvasElement
  motion?: HTMLCanvasElement
  released: HTMLCanvasElement
  shoulder: Point
  grip: Point
  support?: Point
  tip: Point
  mouth: Point
  item: Prop
  both: boolean
  east: boolean
}

const poses = new WeakMap<HTMLCanvasElement, Source & { layers?: Map<string, GestureLayers> }>()

// Repainting the portrait invalidates its cache. A resting figure never allocates extra canvases.
export function registerGesture(canvas: HTMLCanvasElement, source?: Source) {
  if (source) poses.set(canvas, source)
  else poses.delete(canvas)
}

function plane({ width, height }: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx, brush: pixels(ctx) }
}

// Keep the original visible colors (including enchantments) and the original
// ownership of outline pixels where the two composited planes overlap.
function matchIdle(canvas: HTMLCanvasElement, base: CanvasRenderingContext2D,
  arm: CanvasRenderingContext2D, owner: Uint8Array) {
  const { width, height } = canvas
  const original = new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, width, height).data.buffer)
  const still = base.getImageData(0, 0, width, height)
  const moving = arm.getImageData(0, 0, width, height)
  const body = new Uint32Array(still.data.buffer)
  const hand = new Uint32Array(moving.data.buffer)
  for (let i = 0; i < owner.length; i++) {
    if (owner[i] === 1) hand[i] = 0
    if (hand[i]) hand[i] = original[i]
    else body[i] = original[i]
  }
  base.putImageData(still, 0, 0)
  arm.putImageData(moving, 0, 0)
}

// All coordinates are in the finished, mirrored canvas. Both arms of a braced
// loadout travel together. For single weapons the idle hand stays on the base.
export function gestureLayers(canvas: HTMLCanvasElement, hand: WeaponHand, bare = false, prop?: Prop): GestureLayers | undefined {
  const source = poses.get(canvas)
  if (!source) return
  const { east, handLight, litHands } = source
  // The committed loadout may have already spent the thrown item.
  const restore = !bare && prop && !source.portrait[hand]
  const portrait = restore ? { ...source.portrait, [hand]: prop, both: false } : source.portrait
  const both = !!(portrait.both && portrait.right && portrait.right !== 'fist' && !bare)
  if (both) hand = 'right'
  const empty = bare || !portrait[hand] || portrait[hand] === 'fist'
  const key = hand + (empty ? '-bare' : restore ? '-' + prop : '')
  const cached = source.layers?.get(key)
  if (cached) return cached

  const item = empty ? 'fist' : portrait[hand]!
  const model = empty
    ? { ...portrait, ...(portrait.both && { right: undefined, left: undefined }), both: false, [hand]: undefined }
    : portrait
  // Removing the last held prop would spread a Harpy's wings past the
  // standing canvas. Use the already free wrist and keep her planted pose.
  if (bare && nativeSize(model) > canvas.width && portrait[hand])
    return portrait.both ? gestureLayers(canvas, hand) : gestureLayers(canvas, hand === 'right' ? 'left' : 'right', true)
  const base = plane(canvas), arm = plane(canvas), released = empty ? arm : plane(canvas)
  const owner = new Uint8Array(canvas.width * canvas.height)
  let pose!: Pose
  let layer: Layer = 'body'
  let active = false, pigment = -1, concealed = false
  let wristMask: ((x: number, y: number, pigment: number) => boolean) | undefined
  let sockets: number[][] = []
  const { rise, inset } = base.brush
  const point = (x: number, y: number) => ({
    x: east ? canvas.width - x - inset - .5 : x + inset + .5,
    y: y + rise + .5,
  })
  let best = Infinity, sumX = 0, sumY = 0, count = 0
  const shot = item === 'bow' || item === 'crossbow' || item === 'gun'
  miniature({
    ...base.brush, handLight, litHands,
    bareHand: empty ? hand : undefined,
    wristMask(test) { wristMask = test },
    index(value) { pigment = value },
    pose(value) { pose = value },
    layer(value) { layer = value },
    onHand(right) { active = right === (hand === 'right') },
    grips(points) { if (active) sockets = points },
    box(x, y, w, h, color) {
      const selected = empty ? layer === 'body' && wristMask?.(x, y, pigment)
        : active && (layer === 'sleeve' || layer === 'equipment')
      if (selected) {
        arm.brush.box(x, y, w, h, color)
      }
      // Keep the sleeve's upper seam anchored when the fist advances.
      if (!selected || (empty && y < (hand === 'right' ? pose.near : pose.far).y - 4))
        base.brush.box(x, y, w, h, color)
      if (selected && layer === 'sleeve') released.brush.box(x, y, w, h, color)
      const col = x + inset
      if (col >= 0 && col < canvas.width)
        owner[(y + rise) * canvas.width + (east ? canvas.width - 1 - col : col)] = selected ? 2 : 1
    },
    concealedWeapon(x, y, color) {
      if (!active || empty) return
      // The face stays on the base. Keep the whole blade on the moving
      // plate so a hidden tip reappears when the blade swings clear.
      arm.brush.box(x, y, 1, 1, color)
      concealed = true
    },
    weapon(_, x, y, u, v, pigment) {
      if (!active) return
      // The leading edge of a launcher or the crown of the illustrated staff.
      if (item === 'staff' && !((pigment >= 26 && pigment <= 29) || pigment === 48)) return
      // The gold star on the spellbook uses the same plate in either grip.
      const d = item === 'focus' ? (u - 30) ** 2 + (v - 20) ** 2 : shot ? (hand === 'right' ? x : -x) : y
      if (d < best) {
        best = d
        sumX = sumY = count = 0
      }
      if (d === best) {
        sumX += x
        sumY += y
        count++
      }
    },
  }, model)
  const wrist = hand === 'right' ? pose.near : pose.far
  if (empty) sockets = [[wrist.x, wrist.y]]
  if (!sockets.length) return
  base.brush.finish(east)
  const bounds = arm.brush.finish(east)
  if (!empty) released.brush.finish(east)
  let motion: HTMLCanvasElement | undefined
  if (empty && !bounds.right) {
    // A concealed fist must not borrow the other hand (it may be busy).
    const punch = plane(canvas)
    miniature({
      ...punch.brush, punch: hand,
      layer(value) { layer = value },
      onHand(right) { active = right === (hand === 'right') },
      box(x, y, w, h, color) {
        if (active && layer === 'sleeve') punch.brush.box(x, y, w, h, color)
      },
    }, { ...model, [hand]: 'fist' })
    punch.brush.finish(east)
    motion = punch.canvas
  } else if (concealed) {
    const full = plane(canvas)
    full.ctx.drawImage(arm.canvas, 0, 0)
    motion = full.canvas
  }
  if (!restore && (!empty || !portrait[hand] || portrait[hand] === 'fist')) matchIdle(canvas, base.ctx, arm.ctx, owner)
  // Restore lighting and enchantments on the portion visible at rest.
  if (concealed) motion?.getContext('2d')!.drawImage(arm.canvas, 0, 0)
  const [grip, support] = sockets.map(([x, y]) => point(x, y))
  const shoulder = support ? point(pose.neck[0], wrist.sy) : point(wrist.sx, wrist.sy)
  const result = {
    base: base.canvas, arm: arm.canvas, motion, released: released.canvas,
    shoulder, grip, support, tip: count ? point(sumX / count, sumY / count) : grip,
    mouth: point(pose.face.mouthX, pose.face.mouthY),
    item, both, east,
  }
  source.layers ??= new Map()
  source.layers.set(key, result)
  return result
}
