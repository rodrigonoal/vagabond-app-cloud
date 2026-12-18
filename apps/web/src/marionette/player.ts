import { catalog, normalizeAppearance } from '@vagabond/domain/appearance'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { fixed, longHandle, miniature } from '../art/miniature'
import { flightWidth, headroom, pixels, portraitHeight, type Brush } from '../art/pixels'
import { watchAnatomy } from '../art/idle-frames'
import { harpyBeat, type HarpyPosition } from '../art/harpy-beats'
import { harpyStroke } from '../art/idle-profile'
import { weaponPixel, type traceWeapons, type WeaponHand } from '../art/weapon-light'
import type { HandSurface } from '../art/light-surface'
import { handleFit, initial, loadSkin, projectPose, render, width, type PlayerKit } from './skin'
import { add, grips, hafts, rotate, sub, type Pose } from './rig'
import { clips, type Loadout, type Motion, type Point } from './motion'

type Carry = 'front' | 'grapple'
type Lights = Pick<Brush, 'handLight' | 'litHands'>
type Item = { image: HTMLCanvasElement; pivot: Point; socket: Point; tip: Point; span?: Point }
const hands = ['right', 'left'] as const
const skins = new Map<string, { skin: ReturnType<typeof loadSkin>; project: ReturnType<typeof initial> }>()
const loadouts = new Map<string, ReturnType<typeof equipment>>()
const flights = new Map<string, ReturnType<typeof flightArt>>()
function cached<Value>(cache: Map<string, Value>, key: string, create: () => Value) {
  let value = cache.get(key)
  if (value !== undefined) cache.delete(key)
  else {
    value = create()
    if (cache.size >= 24) cache.delete(cache.keys().next().value!)
  }
  cache.set(key, value)
  return value
}
const palette = fixed.map(color => parseInt(color.slice(1), 16))
const ranged = (prop?: Prop): prop is 'bow' | 'crossbow' | 'gun' => prop === 'bow' || prop === 'crossbow' || prop === 'gun'

function fitHandle(item: Item, span: Point) {
  if (!item.span) return
  const [across, down] = item.span
  const [length, drop] = span
  const [left] = item.pivot
  const source = item.image
  const image = Object.assign(document.createElement('canvas'), { width: source.width, height: source.height })
  const ctx = image.getContext('2d')!
  ctx.drawImage(source, 0, 0, left, source.height, 0, 0, left, source.height)
  for (let column = 0; column < length; column++) {
    const sample = Math.round(column * across / length)
    const shift = Math.round(column * drop / length) - Math.round(sample * down / across)
    ctx.drawImage(source, left + sample, 0, 1, source.height, left + column, shift, 1, source.height)
  }
  const tail = source.width - left - across
  ctx.drawImage(source, left + across, 0, tail, source.height, left + length, drop - down, tail, source.height)
  item.image = image
  item.span = span
}

function equipment(look: Portrait, lights: Lights, aimLeft = false, span?: Point) {
  const items: Partial<Record<WeaponHand, Item>> = {}
  if (!look.right && !look.left) return items
  const planes = hands.map(() => {
    const image = Object.assign(document.createElement('canvas'), { width, height: portraitHeight })
    return { image, brush: pixels(image.getContext('2d')!, undefined, { top: headroom }), sockets: [] as number[][] }
  })
  let current = planes[0], equipped = false
  let gemX = 0, gemY = 0, gemCount = 0
  miniature({ ...current.brush, ...lights, aimLeft,
    onHand(right) { current = planes[Number(!right)] },
    layer(name) { equipped = name === 'equipment' },
    grips(points) { current.sockets = points },
    weapon(plate, left, row, tileX, tileY, pigment) {
      if (plate.item !== 'staff' || !plate.braced || !weaponPixel(plate, tileX, tileY, pigment)) return
      gemX += left + .5
      gemY += row + .5
      gemCount++
    },
    concealedWeapon(left, row, color) { current.brush.box(left, row, 1, 1, color) },
    box(left, row, wide, high, color) { if (equipped) current.brush.box(left, row, wide, high, color) },
  }, look)
  for (const [index, hand] of hands.entries()) {
    const { image, brush, sockets } = planes[index]
    const [first, second] = sockets
    if (!first) continue
    const bounds = brush.finish()
    if (!bounds.right) continue
    const socket: Point = [first[0], first[1]]
    const pivot: Point = [first[0] + brush.inset, first[1] + headroom]
    if (look.both && look[hand] === 'shield') {
      const inset = Math.round((bounds.right - bounds.left) / 4)
      pivot[0] -= inset
      items[hand] = { image, pivot, socket, tip: [inset, bounds.top - pivot[1]], span: [2 * inset, 0] }
      continue
    }
    const tip: Point = gemCount && look[hand] === 'staff' ? sub([gemX / gemCount, gemY / gemCount], socket)
      : ranged(look[hand]) ? [bounds.left - pivot[0], (bounds.top + bounds.bottom) / 2 - pivot[1]]
      : [(bounds.left + bounds.right) / 2 - pivot[0], bounds.top - pivot[1]]
    items[hand] = { image, pivot, socket, tip, span: second && [second[0] - first[0], second[1] - first[1]] }
  }
  if (span && items.right) fitHandle(items.right, span)
  return items
}

function flightArt(portrait: Portrait, east: boolean) {
  const image = Object.assign(document.createElement('canvas'), { width: flightWidth, height: portraitHeight })
  const ctx = image.getContext('2d')!
  const { brush, anatomy } = watchAnatomy(pixels(ctx), flightWidth, portraitHeight, east, true)
  miniature(brush, portrait)
  brush.finish(east)
  const base = ctx.getImageData(0, 0, flightWidth, portraitHeight)
  return (position: HarpyPosition) => harpyBeat(base, east, position, anatomy.wings!)
}

export function playerRig(portrait: Portrait, east: boolean, carry?: Carry, lights: Lights = {}) {
  const { id: actor, feminine } = catalog(portrait)
  const gender = feminine ? 'feminine' : 'masculine'
  const appearance = normalizeAppearance(portrait)
  const key = JSON.stringify([actor, gender, appearance, portrait.element])
  const { skin, project: template } = cached(skins, key, () => ({
    skin: loadSkin(appearance, actor, gender, portrait.element), project: initial(actor, gender, appearance.outfit),
  }))
  const flight = actor === 'harpy' && portrait.airborne
    ? cached(flights, JSON.stringify([portrait, east]), () => flightArt(portrait, east)) : undefined
  const look = carry || flight ? { ...portrait, left: undefined, right: undefined, both: false } : portrait
  const axe = look.both && look.right === 'axe'
  const haft = !axe && longHandle(look)
  const span = haft ? add(grips.axe.second!, hafts[handleFit(template)]) : undefined
  const mounted = (aimLeft: boolean) => cached(loadouts, JSON.stringify([look, lights.handLight, lights.litHands, aimLeft, span]),
    () => equipment(look, lights, aimLeft, span))
  const items = look.left || look.right ? mounted(false) : {}
  const { right, left } = items
  const braced = !!right?.span && !!look.both
  const gear: Loadout = axe || haft ? 'axe' : braced && ranged(look.right) ? look.right :
    left ? look.left === 'shield' ? 'guard' : 'dual' : right ? look.right === 'sword' && !look.both ? 'sword' :
      look.right === 'knife' ? 'knife' : 'torch' : 'empty'
  const kit: PlayerKit = { native: true, carry, right: axe ? undefined : right, left, shieldGrip: braced && look.right === 'shield',
    rightRanged: ranged(look.right) ? look.right : undefined, leftRanged: ranged(look.left) ? look.left : undefined }
  let aimed: Item | undefined
  const near = skin.original.hand.position, far = skin.original.offHand.position
  if (carry) {
    kit.rightOffset = carry === 'front' ? [20 - near[0], -8] : [-5, -9]
    if (carry === 'front') kit.span = [Math.max(21, far[0] - 36), 4]
    else kit.leftOffset = [-9, -5]
  } else if (haft) {
    kit.span = span
  } else if (braced && !axe) {
    kit.span = right!.span
    kit.rightOffset = kit.shieldGrip ? [0, -6] : sub(right!.socket, near)
  } else {
    if (!axe) kit.rightOffset = right ? sub(right.socket, near) : [0, 0]
    if (left) kit.leftOffset = sub(left.socket, far)
  }
  const project = { ...template, appearance, slots: {
    ...template.slots,
    weapon: { ...template.slots.weapon, hidden: !right && !axe },
    support: { ...template.slots.support, hidden: !left },
  } }
  const images = new Map<string, HTMLImageElement>()
  function frame(motion: Motion, time: number, hand: WeaponHand = 'right') {
    const leftAction = !braced && !axe && carry !== 'front' && (motion === 'Block' ? hand === 'right' : hand === 'left')
    const mounts = { ...kit, leftAction }
    if (leftAction && (motion === 'Firearm' || motion === 'Crossbow')) {
      aimed ??= mounted(true).left
      if (aimed) mounts.left = aimed
    }
    return { rig: projectPose(project, motion, gear, time, 'snapped', false, mounts), mounts }
  }
  const resting = frame('Rest', 0)
  function paint(ctx: CanvasRenderingContext2D, motion: Motion, time: number, hand: WeaponHand = 'right', plane?: 'body' | 'front',
    sampled = motion === 'Rest' ? resting : frame(motion, time, hand)) {
    const { rig, mounts } = sampled
    if (flight) {
      const [across, down] = sub(rig.world.torso.position, skin.original.torso.position)
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.putImageData(flight(motion === 'Walk' ? harpyStroke(time).pose : 2), east ? -across : across, down)
      return rig
    }
    render(ctx, project, skin, images, rig, gear, motion, 'snapped', east, false, false, 'hand', false, { ...mounts, plane })
    return rig
  }
  function grip(rig: Pose, hand: WeaponHand, tip = false): Point {
    const point = hand === 'right' ? rig.sockets.primary : rig.sockets.secondary
    const item = hand === 'left' && aimed ? aimed : items[hand]
    if (!tip || !item) return point
    const angle = hand === 'right' ? rig.angle - grips[gear].angle : rig.guard
    return add(point, rotate(item.tip, angle))
  }
  const rest = resting.rig
  function displacement(hand: WeaponHand): Point {
    const item = items[hand]
    if (!item) return [0, 0]
    const [across, down] = sub(grip(rest, hand), item.socket)
    return [Math.round(across) * (east ? -1 : 1), Math.round(down)]
  }
  function registerMaterial(image: ImageData, trace: ReturnType<typeof traceWeapons>) {
    const { width, height, data: pixels } = image
    const owners = trace.owner.slice(), pigments = trace.pigment.slice()
    trace.owner.fill(0)
    const rgb = (index: number) => pixels[index * 4] << 16 | pixels[index * 4 + 1] << 8 | pixels[index * 4 + 2]
    if (axe || haft) {
      const front = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')!
      paint(front, 'Rest', 0, 'right', 'front')
      const art = front.getImageData(0, 0, width, height).data
      for (let index = 0; index < owners.length; index++) {
        if (!art[index * 4 + 3]) continue
        const value = palette.indexOf(rgb(index))
        const across = (index % width - width / 2) * (east ? -1 : 1) - (rest.sockets.primary[0] - 48)
        if (across > 3 || !weaponPixel({ item: look.right!, right: true, braced: true }, 0, 0, value)) continue
        trace.owner[index] = 2
        trace.pigment[index] = value
      }
      return
    }
    for (const hand of hands) {
      const code = hand === 'right' ? 2 : 1
      const [across, down] = displacement(hand)
      for (let index = 0; index < owners.length; index++) {
        if (owners[index] !== code) continue
        const next = index + across + down * width
        if (rgb(next) !== palette[pigments[index]]) continue
        trace.owner[next] = code
        trace.pigment[next] = pigments[index]
      }
    }
  }
  function registerSurface(surface: HandSurface, width: number) {
    const mask = new Uint8Array(surface.mask.length)
    const sources = surface.sources.map(source => {
      const hand = hands.find(side => {
        const socket = items[side]?.socket
        return socket && (look[side] === 'torch' || look[side] === 'lantern') &&
          Math.abs(source.grip.x - width / 2 - (socket[0] - 48) * (east ? -1 : 1)) < 2
      })
      const [across, down] = hand ? displacement(hand) : [0, 0]
      for (let index = 0; index < mask.length; index++)
        if (surface.mask[index] === source.index + 1) mask[index + across + down * width] = source.index + 1
      return { ...source, x: source.x + across, y: source.y + down, grip: { x: source.grip.x + across, y: source.grip.y + down } }
    })
    return { ...surface, sources, mask }
  }
  return { paint, frame, grip, rest, carry, flight, gear, east, portrait, lights, registerMaterial, registerSurface }
}

export type PlayerRig = ReturnType<typeof playerRig>
export const players = new WeakMap<HTMLCanvasElement, PlayerRig>()
const performing = new WeakMap<HTMLCanvasElement, () => void>()

export function stopMotion(canvas: HTMLCanvasElement) {
  performing.get(canvas)?.()
}

export function playMotion(marker: HTMLElement, scale: number, trip?: Animation) {
  const canvas = marker.querySelector<HTMLCanvasElement>('canvas[data-marionette]')
  const actor = canvas && players.get(canvas)
  const ctx = canvas?.getContext('2d')
  if (!canvas || !actor || !ctx || marker.dataset.gesture || marker.dataset.heldBy ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return
  stopMotion(canvas)
  const motion = trip ? 'Walk' : marker.dataset.zeroHp === 'true' ? 'Defeat' : 'Hit'
  const original = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const duration = clips[motion].duration * scale
  const start = performance.now()
  let request = 0, last = -1
  const done = () => {
    cancelAnimationFrame(request)
    trip?.removeEventListener('cancel', done)
    trip?.removeEventListener('finish', done)
    if (players.get(canvas) === actor) ctx.putImageData(original, 0, 0)
    delete canvas.dataset.motion
    performing.delete(canvas)
  }
  const tick = (now: number) => {
    if (!canvas.isConnected || players.get(canvas) !== actor || marker.dataset.gesture || trip?.playState === 'idle') return done()
    const elapsed = trip ? Number(trip.currentTime) : Math.max(0, now - start)
    if (!trip && elapsed >= duration) return done()
    const time = Math.floor((elapsed % duration) / duration * 12) / 12
    if (time !== last) {
      actor.paint(ctx, motion, time)
      last = time
    }
    request = requestAnimationFrame(tick)
  }
  performing.set(canvas, done)
  canvas.dataset.motion = motion
  trip?.addEventListener('cancel', done)
  trip?.addEventListener('finish', done)
  request = requestAnimationFrame(tick)
}

export function paintedBounds({ width, height, data }: ImageData) {
  let left = width, right = 0, top = height, bottom = 0
  for (let index = 0; index < width * height; index++) {
    if (!data[index * 4 + 3]) continue
    const column = index % width, row = Math.floor(index / width)
    left = Math.min(left, column)
    right = Math.max(right, column + 1)
    top = Math.min(top, row)
    bottom = Math.max(bottom, row + 1)
  }
  return { left, right, top, bottom }
}