import { normalizeAppearance, palette, type Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { miniature, fixed, painter, plate, weaponPlate, type Tile } from '../art/miniature'
import { pixels } from '../art/pixels'
import { sleeve } from '../art/carry'
import arms from '../art/atlas/arms.json'
import pilot from '../art/atlas/pose-human.json'
import gestures from '../art/atlas/gestures.txt?raw'
import { bind, human, joints, radians, sub, type Joint, type Pose, type Definition } from './rig'
import type { Loadout, Point, Motion, Sampling } from './motion'

export const width = 192, height = 128, inset = 48, top = 32
export const layers = ['offHip', 'offKnee', 'offFoot', 'hip', 'knee', 'foot', 'pelvis', 'outfit', 'torso', 'head',
  'offShoulder', 'offElbow', 'offHand', 'shoulder', 'elbow', 'hand', 'weapon', 'support', 'fingers'] as const
export type Layer = typeof layers[number]
export type Attachment = { pivot: Point; rotation: number; hidden: boolean; png?: string; keys: Partial<Record<Motion, string>> }
export type Project = { version: 1; skeleton: Definition; appearance: Appearance; order: Layer[]; slots: Record<Layer, Attachment> }
export function initial(): Project {
  const slots = Object.fromEntries(layers.map(name => [name, { pivot: [0, 0], rotation: 0, hidden: false, keys: {} }])) as Project['slots']
  return { version: 1, skeleton: structuredClone(human), appearance: normalizeAppearance(pilot.look as Portrait), order: [...layers], slots }
}

const outfits: Record<Loadout, Partial<Portrait>> = {
  empty: {}, sword: { right: 'sword' }, guard: { right: 'sword', left: 'shield' }, dual: { right: 'sword', left: 'sword' },
  axe: { right: 'axe', both: true }, bow: { right: 'bow', both: true }, crossbow: { right: 'crossbow', both: true },
  gun: { right: 'gun', both: true }, knife: { right: 'knife' }, torch: { right: 'torch' },
}
export const portrait = (appearance: Appearance, gear: Loadout): Portrait => ({ ancestry: 'human', gender: 'masculine', appearance, ...outfits[gear] })
const original = bind(human)
const sleeves = plate(arms.human.plates)
const tools = plate(gestures)
type Art = { image: CanvasImageSource; pivot: Point }
const equipment: Record<Exclude<Loadout, 'empty'> | 'shield', [Tile, number, Point]> = {
  sword: [weaponPlate('sword'), 28, [.69, .77]], guard: [weaponPlate('sword'), 28, [.69, .77]],
  dual: [weaponPlate('sword'), 28, [.69, .77]], shield: [weaponPlate('shield'), 31, [.5, .46]],
  knife: [weaponPlate('knife'), 17, [.64, .74]], torch: [weaponPlate('torch'), 17, [.48, .77]],
  axe: [tools[17], 65, [29 / 65, 23 / 41]], bow: [tools[22], 59, [16 / 59, .5]],
  crossbow: [tools[23], 57, [19 / 57, 19 / 35]], gun: [tools[24], 57, [18 / 57, 12 / 21]],
}

function raster(paint: (brush: ReturnType<typeof pixels>) => void, pivot: Point): Art {
  const image = document.createElement('canvas')
  image.width = 96
  image.height = 120
  const brush = pixels(image.getContext('2d')!)
  paint(brush)
  brush.finish()
  return { image, pivot: [pivot[0], pivot[1] + 24] }
}

export function loadSkin(appearance: Appearance) {
  const look = portrait(appearance, 'empty')
  const head = raster(brush => miniature(brush, look, false, true), original.head.position)
  const outfit = raster(brush => {
    let clothing = false
    miniature({ ...brush, layer(name) { clothing = name === 'body' }, box(left, row, wide, high, color) {
      if (clothing) brush.box(left, row, wide, high, color)
    } }, portrait(appearance, 'guard'), false, 'outfit')
  }, original.pelvis.position)
  const fabric = palette[appearance.fabric]
  const pigments = [...fixed, fabric[0], fabric[1], fabric[1], fabric[2], '', ...palette[appearance.skin]]
  const hands = sleeves.map((tile, index) => {
    const socket = arms.human.sockets[index]
    const { back, fingers } = sleeve(tile, [50, 50, 52], socket)
    const part = (image: Tile) => raster(brush => painter(brush, pigments)(image, 12, 12, tile[0].length, tile.length, 0, 0, 0),
      [12 + socket[0], 12 + socket[1]])
    return { back: part(back), fingers: part(fingers), angle: Math.atan2(5 - socket[1], (index % 2 ? 5 : tile[0].length - 5) - socket[0]) / radians }
  })
  return { head, outfit, hands }
}

const props = new Map<string, Art>()
function prop(item: keyof typeof equipment) {
  if (!props.has(item)) {
    const [tile, wide, socket] = equipment[item]
    const high = Math.round(wide * tile.length / tile[0].length)
    props.set(item, raster(brush => painter(brush, fixed)(tile, 8, 0, wide, high, 0, 0, 0), [8 + wide * socket[0], high * socket[1]]))
  }
  return props.get(item)!
}

export function render(ctx: CanvasRenderingContext2D, project: Project, skin: ReturnType<typeof loadSkin>,
  images: Map<string, HTMLImageElement>, rig: Pose, gear: Loadout, motion: Motion, mode: Sampling,
  east: boolean, bones: boolean, sockets: boolean, selected: Joint, keyPose: boolean) {
  const { world } = rig
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.save()
  ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height)
  ctx.imageSmoothingEnabled = false
  ctx.translate(east ? width - inset : inset, top)
  ctx.scale(east ? -1 : 1, 1)
  function draw(art: Art, at: Point, angle: number, slot: Attachment, flip = false) {
    ctx.save()
    ctx.translate(...at)
    ctx.rotate((angle + slot.rotation) * radians)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(art.image, -art.pivot[0] - slot.pivot[0], -art.pivot[1] - slot.pivot[1])
    ctx.restore()
  }
  function arm(other: boolean, fingers: boolean, slot: Attachment) {
    const wrist = world[other ? 'offHand' : 'hand'].position
    const delta = sub(world[other ? 'offShoulder' : 'shoulder'].position, wrist)
    const part = skin.hands[Number(delta[0] < 0) + (delta[1] < -6 ? 2 : 0)]
    const angle = Math.atan2(delta[1], delta[0]) / radians - part.angle
    draw(fingers ? part.fingers : part.back, wrist, angle, slot)
  }
  const override = (slot: Attachment) => (mode === 'keys' && keyPose ? slot.keys[motion] : undefined) ?? slot.png
  for (const name of project.order) {
    const slot = project.slots[name]
    if (slot.hidden) continue
    const joint = name === 'weapon' || name === 'fingers' ? world.hand : name === 'support' ? world.offHand : name === 'outfit' ? world.pelvis : world[name]
    const image = override(slot)
    if (image && images.has(image)) {
      draw({ image: images.get(image)!, pivot: [0, 0] }, joint.position, joint.angle, slot)
    } else if (name === 'head') draw(skin.head, joint.position, joint.angle, slot)
    else if (name === 'outfit') draw(skin.outfit, joint.position, joint.angle, slot)
    else if (name === 'hand' || name === 'offHand') arm(name === 'offHand', false, slot)
    else if (name === 'weapon' && gear !== 'empty' && !(motion === 'Throw' && rig.released))
      draw(prop(gear), rig.sockets.primary, rig.angle, slot)
    else if (name === 'support' && (gear === 'guard' || gear === 'dual'))
      draw(prop(gear === 'dual' ? 'sword' : 'shield'), rig.sockets.secondary, rig.guard + (gear === 'dual' ? 19 : 0), slot, gear === 'dual')
    else if (name === 'fingers') {
      if (!project.slots.hand.hidden && !override(project.slots.hand)) arm(false, true, project.slots.hand)
      if (gear !== 'guard' && !project.slots.offHand.hidden && !override(project.slots.offHand)) arm(true, true, project.slots.offHand)
    }
  }
  if (bones) {
    ctx.lineWidth = 1
    for (const name of joints) {
      const parent = project.skeleton[name].parent as Joint | null
      if (!parent) continue
      ctx.beginPath()
      ctx.moveTo(...world[parent].position)
      ctx.lineTo(...world[name].position)
      ctx.strokeStyle = name.startsWith('off') ? '#ffbd52' : '#44f6de'
      ctx.stroke()
    }
    for (const name of joints) {
      const [left, row] = world[name].position
      ctx.fillStyle = '#112329'
      ctx.fillRect(left - 2, row - 2, 4, 4)
      ctx.fillStyle = name === selected ? '#fff' : name.startsWith('off') ? '#ffbd52' : '#44f6de'
      ctx.fillRect(left - 1, row - 1, 2, 2)
    }
  }
  if (sockets) for (const point of Object.values(rig.sockets)) if (point) {
    ctx.strokeStyle = '#fc466c'
    ctx.strokeRect(point[0] - 2.5, point[1] - 2.5, 5, 5)
  }
  ctx.restore()
}