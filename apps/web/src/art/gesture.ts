import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { miniature, nativeSize } from './miniature'
import { pixels, type Brush, type Layer } from './pixels'
import type { Pose } from './registration'
import { paintWeapon, traceWeapons, type Imbuements, type WeaponHand } from './weapon-light'

type Point = { x: number; y: number }
type Source = Pick<Brush, 'handLight' | 'litHands'> & { portrait: Portrait; east: boolean }
export type GestureLayers = {
  base: HTMLCanvasElement
  arm: HTMLCanvasElement
  motion?: HTMLCanvasElement
  aimedLight?: HTMLCanvasElement
  foreground?: HTMLCanvasElement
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

function plane({ width, height }: Pick<HTMLCanvasElement, 'width' | 'height'>) {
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
    if (owner[i] === 1 || owner[i] === 3) hand[i] = 0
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
  // A spent projectile can already be absent from the committed, narrower
  // portrait. Give its temporary arm the width of the loaded pose. Body,
  // eye masks and all registration coordinates stay in the resting frame.
  const base = plane(canvas)
  const arm = plane(restore ? { width: Math.max(canvas.width, nativeSize(model)), height: canvas.height } : canvas)
  const released = empty ? arm : plane(arm.canvas)
  const owner = new Uint8Array(canvas.width * canvas.height)
  let pose!: Pose
  let layer: Layer = 'body'
  let active = false, pigment = -1
  let concealed: ReturnType<typeof plane> | undefined
  let inFront: ((x: number, y: number) => boolean) | undefined
  let wristMask: ((x: number, y: number, pigment: number) => boolean) | undefined
  let sockets: number[][] = []
  const { rise, inset } = base.brush
  const point = (x: number, y: number) => ({
    x: east ? canvas.width - x - inset - .5 : x + inset + .5,
    y: y + rise + .5,
  })
  let best = Infinity, sumX = 0, sumY = 0, count = 0
  const shot = item === 'bow' || item === 'crossbow' || item === 'gun'
  const aim = hand === 'left' && (item === 'gun' || item === 'crossbow')
  const tip = (x: number, y: number, d: number) => {
    if (d < best) {
      best = d
      sumX = sumY = count = 0
    }
    if (d === best) {
      sumX += x
      sumY += y
      count++
    }
  }
  miniature({
    ...base.brush, handLight, litHands,
    bareHand: empty ? hand : undefined,
    wristMask(test) { wristMask = test },
    index(value) { pigment = value },
    pose(value) { pose = value },
    layer(value) { layer = value },
    foreground(test) { inFront = test },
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
      if (col >= 0 && col < canvas.width) {
        const head = layer === 'head' || layer === 'detail' || layer === 'eye' || layer === 'beard'
        owner[(y + rise) * canvas.width + (east ? canvas.width - 1 - col : col)] = selected ? 2 : head ? 3 : 1
      }
    },
    concealedWeapon(x, y, color) {
      if (!active || empty) return
      // The face stays on the base. Keep the whole blade on the moving
      // plate so a hidden tip reappears when the blade swings clear.
      concealed ??= plane(arm.canvas)
      concealed.brush.box(x, y, 1, 1, color)
    },
    weapon(_, x, y, u, v, pigment) {
      if (!active || aim) return
      // The leading edge of a launcher or the crown of the illustrated staff.
      if (item === 'staff' && !((pigment >= 26 && pigment <= 29) || pigment === 48)) return
      // The gold star on the spellbook uses the same plate in either grip.
      tip(x, y, item === 'focus' ? (u - 30) ** 2 + (v - 20) ** 2 : shot ? x : y)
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
    // Reveal only the hidden steel. A sleeve behind the torso stays there.
    concealed.brush.finish(east)
    motion = concealed.canvas
  }
  if (!restore && (!empty || !portrait[hand] || portrait[hand] === 'fist')) matchIdle(canvas, base.ctx, arm.ctx, owner)
  // Restore lighting and enchantments on the portion visible at rest.
  if (concealed) motion?.getContext('2d')!.drawImage(arm.canvas, 0, 0)
  const [grip, support] = sockets.map(([x, y]) => point(x, y))
  const shoulder = support ? point(pose.neck[0], wrist.sy) : point(wrist.sx, wrist.sy)
  let aimedLight: HTMLCanvasElement | undefined
  if (aim) {
    // At rest the far gun points away from the torso. At contact only its
    // plate turns forward. The illustrated fingers still close on its grip.
    const aiming = plane(canvas)
    const element = canvas.parentElement?.querySelector<HTMLElement>('[data-imbued-hand="left"]')?.dataset.element as Imbuements['left']
    const trace = element && traceWeapons(aiming.brush, canvas.width, east, { left: element })
    const ink = trace ? trace.brush : aiming.brush
    miniature({
      ...aiming.brush, aimLeft: true,
      layer(value) { layer = value },
      onHand(right) { active = !right },
      box(x, y, w, h, color) {
        if (active && (layer === 'sleeve' || layer === 'equipment')) ink.box(x, y, w, h, color)
      },
      weapon(plate, x, y, u, v, value) {
        if (!active) return
        if (trace) trace.brush.weapon?.(plate, x, y, u, v, value)
        tip(x, y, x)
      },
    }, model)
    aiming.brush.finish(east)
    if (trace && element) {
      const mask = plane(canvas)
      const image = aiming.ctx.getImageData(0, 0, canvas.width, canvas.height)
      paintWeapon(trace, image, hand, element, mask.ctx, plane(canvas).ctx)
      aiming.ctx.putImageData(image, 0, 0)
      aimedLight = mask.canvas
    }
    motion = aiming.canvas
  }
  // Retain the compositor's original depth order when the arm rotates.
  // The fringe and jaw that were in front of a resting weapon stay in front
  // through the wind-up. The moving blade itself is still complete.
  let foreground: HTMLCanvasElement | undefined
  if (!empty && inFront) {
    const { width, height } = canvas
    const image = base.ctx.getImageData(0, 0, width, height)
    const colors = new Uint32Array(image.data.buffer)
    for (let i = 0; i < owner.length; i++) {
      const x = i % width
      if (owner[i] !== 3 || !inFront((east ? width - 1 - x : x) - inset, Math.floor(i / width) - rise)) colors[i] = 0
    }
    const top = plane(canvas)
    top.ctx.putImageData(image, 0, 0)
    foreground = top.canvas
  }
  const result = {
    base: base.canvas, arm: arm.canvas, motion, aimedLight, foreground, released: released.canvas,
    shoulder, grip, support, tip: count ? point(sumX / count, sumY / count) : grip,
    mouth: point(pose.face.mouthX, pose.face.mouthY),
    item, both, east,
  }
  source.layers ??= new Map()
  source.layers.set(key, result)
  return result
}
