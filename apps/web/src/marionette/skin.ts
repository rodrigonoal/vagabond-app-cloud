import { normalizeAppearance, palette, type Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { ancestries } from '@vagabond/rulebook/people'
import { fits, gripTurn, headOffset, mapFits, type Fit } from './fits'
import type { Pose as Registration } from '../art/registration'
import { miniature, fixed, painter, plate, weaponPlate, type Tile } from '../art/miniature'
import { flightWidth, pixels } from '../art/pixels'
import arms from '../art/atlas/arms.json'
import pilot from '../art/atlas/pose-human.json'
import dwarfPilot from '../art/atlas/pose-dwarf.json'
import orcPilot from '../art/atlas/pose-orc.json'
import gestures from '../art/atlas/gestures.txt?raw'
import { add, axeFit, bind, fitHaft, fitSkeleton, grips, hafts, joints, pose, radians, rotate, skeletons, sub, type Joint, type Pose, type Definition, type Mounts } from './rig'
import { dwarfPartsAt, elfPartsAt, fittedHands, goblinPartsAt, halflingPartsAt, orcPartsAt, palmPixels, partsAt, parts, sleeveCuts, type Part } from './idle-arms'
import { axeHold, type Actor, type Loadout, type Point, type Motion, type Sampling } from './motion'

export const width = 192, height = 128, inset = 48, top = 32
export const layers = ['offHip', 'offKnee', 'offFoot', 'hip', 'knee', 'foot', 'pelvis', 'outfit', 'torso', 'head',
  'offShoulder', 'offElbow', 'offHand', 'shoulder', 'elbow', 'hand', 'weapon', 'support', 'fingers'] as const
export type Layer = typeof layers[number]
export type Attachment = { pivot: Point; rotation: number; hidden: boolean; png?: string; keys: Partial<Record<Motion, string>> }
export type Gender = NonNullable<Portrait['gender']>
export type Project = { version: 1; actor: Actor; gender: Gender; skeleton: Definition; appearance: Appearance; order: Layer[]; slots: Record<Layer, Attachment> }
export const pilots = {
  human: { label: 'Human', look: pilot.look as Portrait, cuts: partsAt },
  dwarf: { label: 'Dwarf', look: dwarfPilot.look as Portrait, cuts: dwarfPartsAt },
  orc: { label: 'Orc', look: orcPilot.look as Portrait, cuts: orcPartsAt },
  elf: { label: 'Elf', look: { ancestry: 'elf', gender: 'masculine', appearance: {
    hair: 'crop', skin: 'honey', dye: 'jade', eyes: 'teal', beard: 'none', detail: 'jewel',
    outfit: 'light-armor', fabric: 'pine', trimColor: 'pearl',
  } } as Portrait, cuts: elfPartsAt },
  halfling: { label: 'Halfling', look: { ancestry: 'halfling', gender: 'masculine', appearance: {
    hair: 'curls', skin: 'honey', dye: 'umber', eyes: 'teal', beard: 'none', detail: 'plain',
    outfit: 'mantle', fabric: 'moss', trimColor: 'pearl',
  } } as Portrait, cuts: halflingPartsAt },
  goblin: { label: 'Goblin', look: { ancestry: 'goblin', gender: 'masculine', appearance: {
    hair: 'hood', skin: 'moss', dye: 'plum', eyes: 'sun', beard: 'none', detail: 'rings',
    outfit: 'vest', fabric: 'indigo', trimColor: 'copper',
  } } as Portrait, cuts: goblinPartsAt },
  ...mapFits((_, ancestry) => {
    const look: Portrait = { ancestry, gender: 'masculine' }
    look.appearance = normalizeAppearance(look)
    if (ancestry === 'frost-kindled') look.appearance.outfit = 'coat'
    const label = ancestries.find(entry => entry.id === ancestry)!.original
    return { label, look, fitted: ancestry }
  }),
}
export const pilotGender = (actor: Actor): Gender => pilots[actor].look.gender ?? 'masculine'

function authored(actor: Actor, gender: Gender, outfit: Appearance['outfit']) {
  return gender === pilotGender(actor) && outfit === pilots[actor].look.appearance!.outfit
}

function registeredFit(look: Portrait, actor: Actor): Fit {
  if (actor === 'harpy') return fits.harpy
  let registration!: Registration
  miniature({ ...pixels(surface().getContext('2d')!), box() {}, pose(value) { registration = value } }, look)
  const { neck, near, far } = registration
  const wrist = (hand: Registration['near']): Fit['near'] => {
    const radius = actor === 'golem' ? 7 : actor === 'orc' ? 5 : 4
    return [hand.x, hand.y, hand.y - radius, hand.y + radius]
  }
  return { neck: [neck[0], neck[1]], shoulder: Math.min(near.sy, near.y - 12, far.y - 12), near: wrist(near), far: wrist(far) }
}

function skeletonFor(look: Portrait, actor: Actor) {
  if (authored(actor, look.gender!, look.appearance!.outfit)) return skeletons[actor]
  const fit = registeredFit(look, actor)
  return fitSkeleton(fit, fit.far[0] - fit.near[0] >= 47 ? 5 : 4)
}

export function handleFit({ actor, gender, appearance, skeleton }: Project) {
  if (authored(actor, gender, appearance.outfit)) return axeFit[actor]
  const idle = bind(skeleton)
  return fitHaft(idle.offHand.position[0] - idle.hand.position[0])
}

export function projectPose(project: Project, motion: Motion, gear: Loadout, time: number, mode: Sampling, setup = false, mounts?: Mounts) {
  const { actor, skeleton } = project
  const axe = gear === 'axe' && !mounts?.span ? handleFit(project) : axeFit[actor]
  return pose(skeleton, motion, gear, time, mode, setup, actor, axe, mounts)
}

export function initial(actor: Actor = 'human', gender = pilotGender(actor), outfit = pilots[actor].look.appearance!.outfit): Project {
  const slots = Object.fromEntries(layers.map(name => [name, { pivot: [0, 0], rotation: 0, hidden: false, keys: {} }])) as Project['slots']
  const order: Layer[] = [...layers]
  if (actor !== 'human' || !authored(actor, gender, outfit)) {
    order.splice(order.indexOf('head'), 1)
    order.splice(order.indexOf('weapon'), 0, 'head')
  }
  const look = pilots[actor].look
  const appearance = gender === pilotGender(actor) ? normalizeAppearance(look) : normalizeAppearance({ ancestry: actor, gender })
  appearance.outfit = outfit
  const skeleton = skeletonFor({ ancestry: actor, gender, appearance }, actor)
  return { version: 1, actor, gender, skeleton: structuredClone(skeleton), appearance, order, slots }
}

const outfits: Record<Loadout, Partial<Portrait>> = {
  empty: {}, sword: { right: 'sword' }, guard: { right: 'sword', left: 'shield' }, dual: { right: 'sword', left: 'sword' },
  axe: { right: 'axe', both: true }, bow: { right: 'bow', both: true }, crossbow: { right: 'crossbow', both: true },
  gun: { right: 'gun', both: true }, knife: { right: 'knife' }, torch: { right: 'torch' },
}
export const portrait = (appearance: Appearance, gear: Loadout, actor: Actor = 'human', gender = pilotGender(actor)): Portrait => ({ ...pilots[actor].look, gender, appearance, ...outfits[gear] })
const tools = plate(gestures)
const pollEdge = [0, 0, 0, 0, 0, 9, 9, 9, 17, 18, 19, 20, 21, 22, 24, 27]
function daneAxe([extra, drop]: Point): [Tile, number, Point] {
  const wide = 82 + extra, high = tools[17].length + 8 + drop
  const tile = Array.from({ length: high }, (_, row) => {
    const line = new Uint8Array(wide).fill(255)
    const upper = tools[17][row], wood = tools[17][row - 8], lower = tools[17][row - 8 - drop]
    if (upper) line.set(upper.subarray(0, pollEdge[row] ?? Math.min(51, 51 + extra)))
    if (wood && extra > 0) line.set(wood.subarray(34, 34 + extra), 51)
    if (lower) line.set(lower.subarray(34), 51 + extra)
    return line
  })
  return [tile, wide, [31.5 / wide, 22.5 / high]]
}
export type Art = { image: CanvasImageSource; pivot: Point; outline?: HTMLCanvasElement }
export type PlayerKit = Mounts & {
  right?: Art; left?: Art; rightRanged?: Loadout; leftRanged?: Loadout
  native: true; plane?: 'body' | 'front'
}
const sword: [Tile, number, Point] = [weaponPlate('sword'), 28, [19.5 / 28, 39.5 / 51]]
const equipment: Record<Exclude<Loadout, 'empty'> | 'shield' | keyof typeof hafts, [Tile, number, Point]> = {
  sword, guard: sword, dual: sword, shield: [weaponPlate('shield'), 31, [.5, .46]],
  knife: [weaponPlate('knife'), 17, [11.5 / 17, 24.5 / 33]], torch: [weaponPlate('torch'), 17, [.48, .77]],
  axe: daneAxe(hafts.axe), longAxe: daneAxe(hafts.longAxe), shortAxe: daneAxe(hafts.shortAxe),
  narrowAxe: daneAxe(hafts.narrowAxe),
  bow: [tools[22], 59, [16 / 59, .5]],
  crossbow: [tools[23], 57, [19 / 57, 19 / 35]], gun: [tools[24], 57, [18 / 57, 12 / 21]],
}

function surface(wide = 96) {
  const image = document.createElement('canvas')
  image.width = wide
  image.height = 120
  return image
}

function raster(paint: (brush: ReturnType<typeof pixels>) => void, pivot: Point): Art {
  const image = surface()
  const brush = pixels(image.getContext('2d')!)
  paint(brush)
  brush.finish()
  return { image, pivot: [pivot[0], pivot[1] + 24] }
}

function compactFist(source: HTMLCanvasElement, pivot: Point, bounds: ReturnType<ReturnType<typeof pixels>['finish']>): Art {
  const image = surface(), context = image.getContext('2d')!
  const left = bounds.left + 1, row = bounds.top + 1
  const wide = bounds.right - left - 1, high = bounds.bottom - row - 1
  const size = Math.round(.75 * Math.sqrt(wide * high))
  const targetWidth = Math.min(size, wide), targetHeight = Math.min(size, high)
  const start = Math.round(pivot[0] + (left - pivot[0]) * targetWidth / wide)
  const top = Math.round(pivot[1] + (row - pivot[1]) * targetHeight / high)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, left, row, wide, high, start, top, targetWidth, targetHeight)
  const sample = context.getImageData(start, top, targetWidth, targetHeight).data
  const brush = pixels(context)
  for (let index = 0; index < sample.length; index += 4) {
    if (sample[index + 3] < 128) continue
    const offset = index / 4
    brush.box(start + offset % targetWidth, top + Math.floor(offset / targetWidth) - brush.rise, 1, 1,
      `rgb(${sample[index]},${sample[index + 1]},${sample[index + 2]})`)
  }
  brush.finish()
  return { image, pivot }
}

function reachSleeve(actor: Actor, color: string, pivot: Point) {
  const source = plate(arms[actor].plates)[0]
  const cuff = source.map(row => row.slice(Math.floor(row.length / 2)))
  const image = document.createElement('canvas')
  image.width = cuff[0].length
  image.height = cuff.length
  const outline = image.cloneNode() as HTMLCanvasElement
  const context = image.getContext('2d')!
  context.fillStyle = color
  cuff.forEach((row, vertical) => row.forEach((pigment, column) => {
    if (pigment === 255) return
    context.fillRect(column, vertical, 1, 1)
  }))
  const edge = outline.getContext('2d')!
  edge.drawImage(image, 0, 0)
  edge.globalCompositeOperation = 'source-in'
  edge.fillStyle = fixed[0]
  edge.fillRect(0, 0, image.width, image.height)
  return { image, outline, pivot }
}

function idleArms(look: Portrait, actor: Actor, original: ReturnType<typeof bind>) {
  const pilot = pilots[actor]
  const custom = authored(actor, look.gender!, look.appearance!.outfit)
  const fit = !custom ? registeredFit(look, actor) : 'fitted' in pilot ? fits[pilot.fitted] : undefined
  const bodyInk = new Map<number, number>()
  const bodyColor = new Map<number, string>()
  const costume = new Map<number, string>()
  const exposedHands = new Set<string>()
  const names = [...parts, 'head', 'rearHair', 'knuckles', 'offKnuckles', 'scarf', 'lining'] as const
  type Name = typeof names[number]
  const pieces = {} as Record<Name, Art>
  const fists = {} as Record<'knuckles' | 'offKnuckles', HTMLCanvasElement>
  const brushes = {} as Record<Name, ReturnType<typeof pixels>>
  for (const name of names) {
    const wide = name === 'head' || name === 'rearHair' ? flightWidth : 96
    const image = surface(wide), outline = surface(wide), color = image.getContext('2d')!
    const brush = pixels(outline.getContext('2d')!, (left, row, pigment) => {
      color.fillStyle = pigment
      color.fillRect(left + brush.inset, row + brush.rise, 1, 1)
    })
    const anchor = name === 'rearHair' ? 'head' : name === 'knuckles' ? 'hand' : name === 'offKnuckles' ? 'offHand' : name === 'outfit' || name === 'scarf' || name === 'lining' ? 'pelvis' : name
    const [left, row] = original[anchor].position
    const [shift, drop] = anchor === 'head' && headOffset[actor] || [0, 0]
    const fist = name === 'knuckles' || name === 'offKnuckles'
    if (fist) fists[name] = image
    pieces[name] = {
      image: fist ? outline : image,
      outline: fist || name === 'scarf' ? undefined : outline,
      pivot: [left + brush.inset - shift, row + brush.rise - drop],
    }
    brushes[name] = brush
  }
  let body = false, seenBody = false, pigment = 0
  miniature({ ...brushes.head, index(value) { pigment = value }, layer(name) {
    body = name === 'body'
    seenBody ||= body
  }, box(left, row, wide, high, color) {
    if (!body) brushes[seenBody ? 'head' : 'rearHair'].box(left, row, wide, high, color)
    else if (!fit && 'cuts' in pilot) {
      for (const name of pilot.cuts(left, row, pigment)) {
        brushes[name].box(left, row, wide, high, color)
        if (actor === 'halfling' && name === 'outfit') costume.set(row * 96 + left, color)
      }
    } else {
      const key = row * 96 + left
      bodyInk.set(key, pigment)
      bodyColor.set(key, color)
    }
  } }, look)
  const covered = new Set<'hand' | 'offHand'>()
  if (fit) {
    function wrist(bareHand: 'left' | 'right') {
      let mask = (_column: number, _row: number, _pigment: number) => false
      miniature({ ...brushes.head, bareHand, wristMask(value) { mask = value }, box() {} }, look)
      return mask
    }
    const cuts = fittedHands(actor, fit, bodyInk, { near: wrist('right'), far: wrist('left') })
    const lined = look.appearance!.outfit === 'laurewind'
    const robe = actor === 'water-kindled' && look.gender === 'masculine' && look.appearance!.outfit === 'robe'
    if (lined || actor === 'draken' || actor === 'kobold' || actor === 'grimalkin' || actor === 'fiend' || actor === 'ratman') {
      let costume = false
      miniature({ ...brushes.lining, layer(name) { costume = name === 'body' }, box(left, row, wide, high, color) {
        if (!costume) return
        const owners = cuts(left, row)
        if (owners.includes('offHand') || (lined && owners.includes('hand'))) brushes.lining.box(left, row, wide, high, color)
      } }, { ...look, right: lined ? 'sword' : undefined, left: 'shield' }, false, 'outfit')
    }
    for (const [key, color] of bodyColor) {
      const column = key % 96, row = Math.floor(key / 96)
      const owners = cuts(column, row)
      if (owners.includes('outfit')) costume.set(key, color)
      if (owners.includes('knuckles')) exposedHands.add('hand')
      if (owners.includes('offKnuckles')) exposedHands.add('offHand')
      if (robe && owners.includes('hand') && column >= fit.near[0] - 2) {
        const source = key + 9, pigment = bodyInk.get(source)
        if (pigment !== undefined && (pigment < 55 || pigment > 57))
          brushes.lining.box(column, row, 1, 1, bodyColor.get(source)!)
      }
      if (custom && actor === 'acid-kindled' && row >= 67 && !owners.includes('outfit')) {
        const lining = bodyColor.get((75 + (row - 67) % 5) * 96 + column)
        if (lining) brushes.outfit.box(column, row, 1, 1, lining)
      }
      for (const name of owners) brushes[name].box(column, row, 1, 1, color)
    }
    const exposed = new Map<number, number>()
    function exposedFist(other: boolean) {
      const outfit = actor === 'frost-kindled' ? 'coat' : actor === 'air-kindled' ? 'scarf' : 'vest'
      const donor = { ...look, appearance: { ...look.appearance!, outfit } } satisfies Portrait
      const [left, row] = registeredFit(donor, actor)[other ? 'far' : 'near']
      if (!exposed.size) miniature({ ...brushes.head, layer(name) { body = name === 'body' }, index(value) { pigment = value },
        box(column, vertical) { if (body) exposed.set(vertical * 96 + column, pigment) } }, donor)
      return { left, row, pixels: palmPixels(exposed, [left, row, row - 4, row + 4], 6) }
    }
    for (const other of [false, true]) {
      const hand = other ? 'offHand' : 'hand', front = other ? 'offKnuckles' : 'knuckles'
      if (exposedHands.has(hand)) continue
      covered.add(hand)
      const donor = exposedFist(other)
      const [left, row] = original[hand].position
      for (const key of donor.pixels) {
        const color = palette[look.appearance!.skin][exposed.get(key)! - 55]
        for (const name of [hand, front] as const) brushes[name].box(left + key % 96 - donor.left,
          row + Math.floor(key / 96) - donor.row, 1, 1, color)
      }
    }
  }
  for (const name of names) if (name !== 'knuckles' && name !== 'offKnuckles') brushes[name].finish()
  function grip(name: 'knuckles' | 'offKnuckles') {
    const bounds = brushes[name].finish()
    const pivot = pieces[name].pivot
    if (!custom) {
      let horizontal = 0, vertical = 0, count = 0
      const { width, height } = fists[name]
      const ink = fists[name].getContext('2d')!.getImageData(0, 0, width, height).data
      for (let offset = 3; offset < ink.length; offset += 4) {
        if (!ink[offset]) continue
        const index = (offset - 3) / 4
        horizontal += index % width + .5
        vertical += Math.floor(index / width) + .5
        count++
      }
      if (count && Math.hypot(horizontal / count - pivot[0], vertical / count - pivot[1]) >= 1.5) {
        pivot[0] = Math.round(horizontal / count)
        pivot[1] = Math.round(vertical / count)
      }
    }
    return compactFist(fists[name], pivot, bounds)
  }
  const compactHand = grip('knuckles'), compactOffHand = grip('offKnuckles')
  const fitted = !!fit || actor === 'halfling'
  if (fitted) for (const other of [false, true]) {
    const elbow = other ? 'offElbow' : 'elbow'
    const start = original[elbow].position, end = original[other ? 'offHand' : 'hand'].position
    const onSleeve = sleeveCuts(start, end, actor === 'golem' ? 6 : 4)
    const samples = new Map<string, number[]>()
    for (const [key, color] of costume) {
      if (color === fixed[0] || !onSleeve(key % 96, Math.floor(key / 96))) continue
      const cells = samples.get(color) ?? []
      cells.push(key)
      samples.set(color, cells)
    }
    const [color, cells] = [...samples].sort((first, second) => second[1].length - first[1].length)[0] ??
      [palette[look.appearance!.skin][1], []]
    const anchor = cells[Math.floor(cells.length / 2)]
    const tone = actor === 'halfling' && look.appearance!.outfit === 'mantle' ? palette[look.appearance!.skin][1] : color
    pieces[elbow] = reachSleeve(actor, tone, anchor === undefined ? start : [anchor % 96, Math.floor(anchor / 96)])
  }
  return { ...pieces, compactHand, compactOffHand, covered, fitted, costume }
}

export function loadSkin(appearance: Appearance, actor: Actor = 'human', gender = pilotGender(actor), element?: Portrait['element']) {
  const look = { ...portrait(appearance, 'empty', actor, gender), element }
  const original = bind(skeletonFor(look, actor))
  const pieces = idleArms(look, actor, original)
  return { head: pieces.head, outfit: pieces.outfit, pieces, original }
}

const props = new Map<string, Art>()
function prop(item: keyof typeof equipment) {
  if (!props.has(item)) {
    const [tile, wide, socket] = equipment[item]
    const high = Math.round(wide * tile.length / tile[0].length)
    const left = Math.min(8, 95 - wide)
    props.set(item, raster(brush => painter(brush, fixed)(tile, left, 0, wide, high, 0, 0, 0), [left + wide * socket[0], high * socket[1]]))
  }
  return props.get(item)!
}

export function render(ctx: CanvasRenderingContext2D, project: Project, skin: ReturnType<typeof loadSkin>,
  images: Map<string, HTMLImageElement>, rig: Pose, gear: Loadout, motion: Motion, mode: Sampling,
  east: boolean, bones: boolean, sockets: boolean, selected: Joint, keyPose: boolean, kit?: PlayerKit) {
  const { world } = rig
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.save()
  if (kit) ctx.translate((ctx.canvas.width - width) / 2, ctx.canvas.height - height)
  else ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height)
  ctx.imageSmoothingEnabled = false
  ctx.translate(east ? width - inset : inset, top)
  ctx.scale(east ? -1 : 1, 1)
  function draw(art: Art, at: Point, angle: number, slot: Attachment, flip = false) {
    ctx.save()
    ctx.translate(...at)
    ctx.rotate((angle + slot.rotation) * radians)
    if (flip) ctx.scale(-1, 1)
    const left = -art.pivot[0] - slot.pivot[0], row = -art.pivot[1] - slot.pivot[1]
    if (art.outline) {
      ctx.globalCompositeOperation = 'destination-over'
      ctx.drawImage(art.outline, left, row)
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.drawImage(art.image, left, row)
    ctx.restore()
  }
  const released = motion === 'Throw' && rig.released
  const holding = gear !== 'empty' && !rig.setup && !project.slots.weapon.hidden && !(released && !kit?.leftAction)
  const axeGrip = gear === 'axe' && holding
  const axe = rig.axe
  const secondAngle = rig.guard - (gear === 'dual' ? grips.dual.angle : 0)
  function handTransform(other: boolean) {
    const elbow = other ? world.offElbow : world.elbow
    const wrist = other ? world.offHand : world.hand
    const secondary = other && gear === 'dual' && !rig.setup && !project.slots.support.hidden && !(released && kit?.leftAction)
    const gripping = secondary || (holding && (!other || !!rig.sockets.support))
    if (!gripping) return { position: wrist.position, angle: elbow.angle + wrist.angle - world.torso.angle, gripping }
    const mount = secondary ? project.slots.support : project.slots.weapon
    const angle = (secondary ? secondAngle : rig.angle) + mount.rotation
    const pivot: Point = [secondary ? -mount.pivot[0] : mount.pivot[0], mount.pivot[1]]
    const offset: Point = other && rig.sockets.support ? sub(rig.sockets.support, rig.sockets.primary) : [0, 0]
    const origin = secondary ? rig.sockets.secondary : rig.sockets.primary
    const position = sub(add(origin, rotate(offset, mount.rotation)), rotate(pivot, angle))
    const restAngle = secondary ? -grips.dual.angle : axeGrip ? axeHold[project.actor].blade : grips[gear].angle
    const ranged = other ? kit?.leftRanged : kit?.rightRanged
    const thumbTurn = gripTurn(project, ranged ?? gear, other && !ranged)
    return { position, angle: angle - restAngle + thumbTurn, gripping }
  }
  const hands = { hand: handTransform(false), offHand: handTransform(true) }
  const compactGrip = holding && (gear === 'bow' || gear === 'crossbow' || gear === 'gun')
  const reduced = (other: boolean) => compactGrip || !!(other ? kit?.leftRanged : kit?.rightRanged)
  function fingers(other: boolean, slot: Attachment) {
    if (kit?.shieldGrip) return
    const { position: wrist, angle: gripAngle, gripping } = hands[other ? 'offHand' : 'hand']
    if (!gripping) return
    const fist = other ? skin.pieces.offKnuckles : skin.pieces.knuckles
    const compact = other ? skin.pieces.compactOffHand : skin.pieces.compactHand
    draw(reduced(other) ? compact : fist, wrist, gripAngle, slot)
  }
  const override = (slot: Attachment) => (mode === 'keys' && keyPose ? slot.keys[motion] : undefined) ?? slot.png
  const travel = (hand: 'hand' | 'offHand') => Math.hypot(...sub(hands[hand].position, skin.original[hand].position))
  if (kit?.plane !== 'front' && !project.slots.head.hidden && !override(project.slots.head))
    draw(skin.pieces.rearHair, world.head.position, world.head.angle, project.slots.head)
  const forwardGrip = rig.sockets.support && !rig.setup && !project.slots.weapon.hidden
  const order = forwardGrip && project.order[project.order.indexOf('weapon') - 1] === 'head'
    ? project.order.flatMap(name => name === 'hand' || name === 'offHand' ? [] :
        name === 'head' ? ['head', 'offHand', 'hand'] as const : [name])
    : project.order
  for (const name of order) {
    if (kit?.plane && (kit.plane === 'front') !== (name === 'weapon' || name === 'support' || name === 'fingers')) continue
    const slot = project.slots[name]
    if (slot.hidden) continue
    const joint = name === 'weapon' || name === 'fingers' ? world.hand : name === 'support' ? world.offHand : name === 'outfit' ? world.pelvis :
      name === 'hand' || name === 'offHand' ? hands[name] : world[name]
    const image = override(slot)
    if (image && images.has(image)) {
      draw({ image: images.get(image)!, pivot: [0, 0] }, joint.position, joint.angle, slot)
    } else if (name === 'head') draw(skin.head, joint.position, joint.angle, slot)
    else if (name === 'outfit') {
      if (!rig.setup && (holding || travel('hand') > 0 || travel('offHand') > 0))
        draw(skin.pieces.lining, joint.position, joint.angle, slot)
      draw(skin.outfit, joint.position, joint.angle, slot)
    }
    else if (name in skin.pieces) {
      if (name === 'hand' || name === 'offHand') {
        if (skin.pieces.covered.has(name) && !hands[name].gripping && travel(name) <= 4) continue
      } else if (skin.pieces.fitted) continue
      if (axeGrip && project.actor !== 'orc' && project.actor !== 'goblin' && (name === 'shoulder' || name === 'elbow')) continue
      const gripping = (name === 'hand' || name === 'offHand') && hands[name].gripping
      let piece = skin.pieces[name as Part]
      if (gripping && reduced(name === 'offHand')) piece = name === 'hand' ? skin.pieces.compactHand : skin.pieces.compactOffHand
      else if (gripping) piece = { ...piece, pivot: name === 'hand' ? skin.pieces.knuckles.pivot : skin.pieces.offKnuckles.pivot }
      draw(piece, joint.position, joint.angle, slot)
      const outfit = project.slots.outfit
      if ((name === 'shoulder' || name === 'offShoulder') && !outfit.hidden && !override(outfit))
        draw(skin.pieces.scarf, world.pelvis.position, world.pelvis.angle, outfit)
    } else if (name === 'weapon' && gear !== 'empty' && !(released && !kit?.leftAction))
      draw(kit?.right ?? prop(gear === 'axe' ? axe : gear), rig.sockets.primary, kit?.right ? rig.angle - grips[gear].angle : rig.angle, slot)
    else if (name === 'support' && (gear === 'guard' || gear === 'dual') && !(released && kit?.leftAction))
      draw(kit?.left ?? prop(gear === 'dual' ? 'sword' : 'shield'), rig.sockets.secondary, kit?.left ? rig.guard : secondAngle, slot, gear === 'dual' && !kit?.left)
    else if (name === 'fingers') {
      if (!project.slots.hand.hidden && !override(project.slots.hand)) fingers(false, project.slots.hand)
      if (gear !== 'guard' && !project.slots.offHand.hidden && !override(project.slots.offHand)) fingers(true, project.slots.offHand)
    }
  }
  if (kit?.plane !== 'front' && skin.pieces.fitted && !rig.setup) {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    for (const hand of ['hand', 'offHand'] as const) {
      const shoulder = hand === 'hand' ? 'shoulder' : 'offShoulder'
      const elbow = hand === 'hand' ? 'elbow' : 'offElbow'
      if (project.slots[hand].hidden || project.slots[elbow].hidden || project.slots[shoulder].hidden ||
          override(project.slots[elbow]) || override(project.slots[shoulder])) continue
      const wrist = hands[hand].position
      if (travel(hand) <= 4 && !reduced(hand === 'offHand')) continue
      const { image, outline, pivot } = skin.pieces[elbow]
      const local = add(skin.original.pelvis.position, rotate(sub(wrist, world.pelvis.position), -world.pelvis.angle))
      if (skin.pieces.costume.has(Math.round(local[1]) * 96 + Math.round(local[0]))) continue
      const [across, down] = rotate(sub(pivot, local), world.pelvis.angle)
      const length = Math.hypot(across, down)
      const thickness = project.actor === 'harpy' ? 2 : project.actor === 'golem' ? 9 : 5
      const angle = Math.atan2(down, across)
      function stamp(source: CanvasImageSource, left: number, row: number) {
        ctx.save()
        ctx.translate(wrist[0] + left, wrist[1] + row)
        ctx.rotate(angle)
        ctx.drawImage(source, 0, -thickness / 2, length + 2, thickness)
        ctx.restore()
      }
      stamp(image, 0, 0)
      if (outline) {
        stamp(outline, -1, 0)
        stamp(outline, 1, 0)
        stamp(outline, 0, -1)
        stamp(outline, 0, 1)
      }
    }
    ctx.restore()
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
