import { contactPlates, drownedTrace } from './immersion'
import { remainsPlates } from '@vagabond/domain/gm-remains'
import { composeHero } from '../art/Sprite'
import { paintRage, rageEyes } from '../art/rage'
import { installIdle, interruptIdle } from '../art/idle'
import { physicalWings } from '../art/idle-profile'
import { watchAnatomy, type Anatomy } from '../art/idle-frames'
import { SpriteFrame } from './sprites'
import type { PlayerRig } from '../marionette/player'
import { rotate } from '../marionette/rig'
import type { Motion } from '../marionette/motion'
import { clips } from '../marionette/motion'
import { submergedRemains } from '../sheet/gm-contact'
import { gmCellCenter, hexRowStep } from '@vagabond/domain/gm-grid'
import { width as actionWidth } from '../marionette/skin'
import type { Trip } from './motion'
import type { Plates } from './plates'
import { grappleOffset, gripLayout } from '../sheet/gm-attachments'
import { monsterPlate, mountedHeight } from '../art/monster-render'
import { nativeSize } from '../art/miniature'
import { headroom, pixels, portraitHeight } from '../art/pixels'
import { canGlow, weaponGlow } from '../art/weapon-light'
import { contactStrength } from '../art/creature-materials'
import { finishMaterial } from './materials'
import { castingTips, type ArtFit } from '../art/map-fit'
import type { HandSurface } from '../art/light-surface'
import remainsURL from '../assets/remains.png'
import { figureAnchor } from '../sheet/GmSceneArt'
import { sceneDepth } from '../sheet/gm-environment'
import { paint, type Plate } from './plates'
import { contact, grade } from './scenery'
import type { Appearance, ActorBox, BattlefieldScene } from './scene'

type Composition = {
  player?: PlayerRig
  anatomy?: Anatomy
  pad?: number
  grip?: number[]
  canvas: HTMLCanvasElement
  bounds: { left: number; top: number; right: number; bottom: number }
  grounded?: boolean
  fit?: ArtFit
  masks?: Map<string | number, HTMLCanvasElement>
  waterline?: boolean
}

export async function compose(
  { sprite, remains, east = false, facing, carry, rage, hexCaster, airborne }: Appearance,
  surface?: HandSurface,
): Promise<Composition> {
  if (remains) {
    const atlas = new Image()
    atlas.src = remainsURL
    await atlas.decode()
    const ctx = paint(80, 48),
      slot = remainsPlates.indexOf(remains)
    ctx.drawImage(atlas, (slot % 16) * 80, Math.floor(slot / 16) * 48, 80, 48, 0, 0, 80, 48)
    return { canvas: ctx.canvas, bounds: { left: 0, top: 0, right: 80, bottom: 48 } }
  }
  if (!sprite) throw Error('Missing actor appearance')
  if ('portrait' in sprite) {
    const { portrait } = sprite
    const { imbuements, handLight, litHands } = carry || portrait.airborne ? {} : sprite
    const width = nativeSize(portrait, !!carry)
    const ctx = paint(width, portraitHeight, true)
    const masks = new Map<string | number, HTMLCanvasElement>()
    const left = canGlow(portrait.left) && !portrait.both ? imbuements?.left : undefined
    const right = canGlow(portrait.right) ? imbuements?.right : undefined
    for (const hand of ['left', 'right']) {
      if (!(hand === 'left' ? left : right)) continue
      masks.set(hand, paint(width, portraitHeight).canvas)
      masks.set(hand + '-glint', paint(width, portraitHeight).canvas)
    }
    for (const lamp of surface?.sources ?? []) masks.set(lamp.index, paint(width, portraitHeight).canvas)
    const { bounds, eyes, grip, player, anatomy } = composeHero(ctx, { portrait, east, handLight, litHands, surface, left, right, carry, rage: rage || hexCaster }, masks, true)!
    for (const [name, mask] of masks) {
      if (String(name).endsWith('-glint')) continue
      const layer = paint(width, portraitHeight)
      const weapon = name === 'left' ? left : name === 'right' ? right : undefined
      const source = surface?.sources.find((s) => s.index === name)
      layer.shadowColor = weapon ? weaponGlow(weapon) : source?.cold ? '#95dfffaa' : '#ffb537db'
      layer.shadowBlur = (surface?.soft ? 4 : 8) * (weapon ? 0.72 : 1)
      layer.drawImage(mask, 0, 0)
      masks.set(name, layer.canvas)
    }
    if (rage || hexCaster) {
      const aura = paint(width, portraitHeight).canvas
      paintRage(aura, ctx, eyes, !rage)
      masks.set(rage ? 'rage' : 'hexCaster', aura)
    }
    return { canvas: ctx.canvas, bounds, grounded: true, masks, grip, player, anatomy }
  }

  const { id, variant = 0 } = sprite
  const { fits } = await import('../art/CreatureSprite')
  const fit = fits[id + '/' + variant] ?? fits[id] ?? { scale: 0.95 }
  const name = monsterPlate(id, facing) ?? fit.key
  if (name) {
    const image = new Image()
    image.src = '/miniatures/' + name + '.webp'
    await image.decode().catch(() => {})
    if (image.naturalWidth) {
      const { naturalWidth: w, naturalHeight: h } = image
      const pad = airborne && physicalWings(id) ? Math.ceil(Math.max(w, h) * .12) : 0
      const ctx = paint(w + 2 * pad, h + 2 * pad, true)
      const mirrored = east && (name === fit.key || name.endsWith('-west'))
      if (mirrored) ctx.setTransform(-1, 0, 0, 1, w + 2 * pad, 0)
      ctx.drawImage(image, pad, pad)
      ctx.canvas.dataset.mirrored = String(mirrored)
      ctx.canvas.dataset.art = name
      const masks = finishMaterial(ctx, id)
      const waterline = /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/.test(
        name.replace(/^facings\//, ''),
      )
      return { canvas: ctx.canvas, masks, fit, pad, bounds: { left: pad + 2, top: pad + 2, right: w + pad - 2, bottom: h + pad - 2 }, waterline }
    }
  }
  const { creatureCanvas, creature } = await import('../art/creatures')
  const [width, height] = creatureCanvas(id, airborne)
  const ctx = paint(width, height, true)
  const brush = pixels(ctx)
  const watch = height === portraitHeight ? watchAnatomy(brush, width, height, east, id === 'harpy' && !!airborne) : undefined
  creature(watch?.brush ?? brush, id, airborne)
  ctx.canvas.dataset.mirrored = String(east)
  const bounds = brush.finish(east)
  const masks = finishMaterial(ctx, id)
  return { canvas: ctx.canvas, masks, bounds, fit, grounded: height === portraitHeight, anatomy: watch?.anatomy }
}

// Landmarks are collected in mirrored, padded pixels. Apply the same bone
// displacement as the rig, then convert to the current (possibly wider) frame.
export function headPixel(index: number, from: number, width: number, rig: PlayerRig, pose: PlayerRig['rest']) {
  const sign = rig.east ? -1 : 1
  const rest = rig.rest.world.head, head = pose.world.head
  const x = 48 + sign * (index % from + .5 - from / 2)
  const y = Math.floor(index / from) + .5 - headroom
  const [dx, dy] = rotate([x - rest.position[0], y - rest.position[1]], head.angle - rest.angle)
  return Math.floor(width / 2 + sign * (head.position[0] + dx - 48)) +
    width * Math.floor(head.position[1] + dy + headroom)
}

export class Actors {
  private active = new Map<number, { context: CanvasRenderingContext2D; texture: SpriteFrame; marker: HTMLElement;
    rig: PlayerRig; key: string; pose: PlayerRig['rest']; used: boolean; aura?: HTMLCanvasElement;
    hidden: Set<string | number> }>()
  begin() {
    for (const frame of this.active.values()) frame.used = false
  }
  animate(board: HTMLElement, pieces: Plates, id: number, rig: PlayerRig, motion: Motion, phase: number,
    hand: 'left' | 'right' = 'right', gesture?: string) {
    const source = this.art.get(id)
    const sprite = pieces.actor(id)
    if (!source?.player || !sprite || source.player.carry !== rig.carry || source.player.east !== rig.east) return
    let frame = this.active.get(id)
    if (!frame) {
      const marker = board.querySelector<HTMLElement>(`[data-token="${id}"]`)
      if (!marker || marker.dataset.heldBy) return
      const context = paint(rig.flight ? source.canvas.width : actionWidth, portraitHeight)
      const texture = SpriteFrame.from(context.canvas)
      frame = { context, texture, marker, rig, pose: rig.rest, key: '', used: true, hidden: new Set() }
      this.active.set(id, frame)
    }
    const key = `${motion}/${phase}/${hand}`
    if (frame.rig !== rig || frame.key !== key) {
      frame.rig = rig
      frame.key = key
      frame.pose = rig.paint(frame.context, motion, phase, hand)
      const { context, pose, hidden } = frame
      const width = context.canvas.width
      const sign = rig.east ? -1 : 1
      for (const name of hidden) pieces.showMask(id, name, true)
      hidden.clear()
      for (const [name, mask] of source.masks ?? []) {
        if (typeof name !== 'string') continue
        pieces.showMask(id, name, false)
        hidden.add(name)
        if (name === 'rage' || name === 'hexCaster') {
          frame.aura ??= paint(width, portraitHeight).canvas
          const eyes = (rageEyes.get(mask) ?? []).map(index => headPixel(index, mask.width, width, rig, pose))
          paintRage(frame.aura, context, eyes, name === 'hexCaster')
          context.drawImage(frame.aura, 0, 0)
          continue
        }
        const side = name.startsWith('left') ? 'left' : 'right'
        if (side === hand && (motion === 'Throw' && pose.released || !rig.portrait[side])) continue
        const start = rig.grip(rig.rest, side), end = rig.grip(pose, side)
        const angle = side === 'right' ? pose.angle - rig.rest.angle : pose.guard - rig.rest.guard
        context.save()
        context.imageSmoothingEnabled = false
        context.translate(width / 2 + sign * (end[0] - 48), end[1] + headroom)
        context.rotate(sign * angle * Math.PI / 180)
        context.globalAlpha = name.endsWith('-glint') ? .32 : 1
        context.drawImage(mask, -mask.width / 2 - sign * (start[0] - 48), -start[1] - headroom)
        context.restore()
      }
      frame.texture.map.needsUpdate = true
      frame.marker.dataset.motion = motion
      frame.marker.dataset.phase = String(phase)
      if (gesture) frame.marker.dataset.gesture = gesture
      else delete frame.marker.dataset.gesture
    }
    frame.used = true
    pieces.pose(id, frame.texture)
    if (rig.carry === 'front') {
      const sign = rig.east ? -1 : 1
      const pixel = Math.abs(sprite.scale.x)
      const { primary, secondary } = frame.pose.sockets
      const rest = rig.rest.sockets
      const angle = Math.atan2(secondary[1] - primary[1], secondary[0] - primary[0]) -
        Math.atan2(rest.secondary[1] - rest.primary[1], rest.secondary[0] - rest.primary[0])
      return { x: sign * pixel * (primary[0] - rest.primary[0]), y: pixel * (primary[1] - rest.primary[1]), angle: sign * angle }
    }
  }
  snout(id: number, width: number) {
    const source = this.art.get(id)
    const nose = source?.anatomy?.snout
    if (!source || nose === undefined) return
    const action = this.active.get(id)
    if (action?.used) return headPixel(nose, source.canvas.width, width, action.rig, action.pose)
    return nose - (this.idle.get(id)?.marker.dataset.idlePose?.startsWith('breath-up') ? 2 * width : 0)
  }
  walk(board: HTMLElement, pieces: Plates, trips: Trip[], scale: number) {
    for (const { id, animation } of trips) {
      const rig = this.art.get(id)?.player
      if (!rig) continue
      const duration = clips.Walk.duration * scale
      const phase = Math.floor(Number(animation.currentTime) % duration / duration * 12) / 12
      this.animate(board, pieces, id, rig, 'Walk', phase)
    }
  }
  end(pieces: Plates) {
    for (const [id, frame] of this.active) {
      if (frame.used) continue
      pieces.pose(id)
      for (const name of frame.hidden) pieces.showMask(id, name, true)
      delete frame.marker.dataset.motion
      delete frame.marker.dataset.phase
      delete frame.marker.dataset.gesture
      pieces.retireTexture(frame.texture)
      this.active.delete(id)
    }
  }
  private idle = new Map<number, { source: Composition; marker: HTMLElement; stop: () => void }>()
  art = new Map<number, Composition>()
  syncIdle(board: HTMLElement, scene: BattlefieldScene, pieces: Plates, invalidate: () => void) {
    for (const [id, job] of this.idle) {
      if (job.source === this.art.get(id) && board.contains(job.marker)) continue
      job.stop()
      this.idle.delete(id)
    }
    for (const [id, source] of this.art) {
      const look = scene.appearances.get(id)
      if (!look?.sprite || this.idle.has(id) || look.carry || look.attachment) continue
      const marker = board.querySelector<HTMLElement>(`[data-token="${id}"]`)
      if (!marker) continue
      const name = 'portrait' in look.sprite ? look.sprite.portrait.ancestry ?? '' : look.sprite.id
      const ctx = paint(source.canvas.width, source.canvas.height, true)
      ctx.drawImage(source.canvas, 0, 0)
      Object.assign(ctx.canvas.dataset, source.canvas.dataset)
      let texture: SpriteFrame | undefined
      const accent = look.rage ? 'rage' : 'hexCaster'
      const mask = source.masks?.get(accent)
      const glow = mask && paint(mask.width, mask.height).canvas
      const stop = installIdle(ctx, name, source.anatomy, source.pad, source.player, { marker, update: lift => {
        if (ctx.canvas.dataset.idlePose) {
          if (mask && glow) {
            const pose = ctx.canvas.dataset.idlePose
            const eyes = pose.includes('blink') ? [] : (rageEyes.get(mask) ?? []).map(i =>
              pose.startsWith('breath-up') ? i - mask.width * 2 : i)
            paintRage(glow, ctx, eyes, accent === 'hexCaster')
            ctx.drawImage(glow, 0, 0)
            pieces.showMask(id, accent, false)
          }
          texture ??= SpriteFrame.from(ctx.canvas)
          texture.idle = true
          texture.map.needsUpdate = true
          pieces.idle(id, texture, lift)
          marker.dataset.idlePose = ctx.canvas.dataset.idlePose
        } else {
          if (mask) pieces.showMask(id, accent, true)
          pieces.idle(id, undefined, 0)
          delete marker.dataset.idlePose
        }
        invalidate()
      } })
      this.idle.set(id, { source, marker, stop: () => {
        stop?.()
        if (mask) pieces.showMask(id, accent, true)
        if (texture) {
          if (pieces.actor(id)?.texture === texture) pieces.idle(id, undefined, 0)
          pieces.retireTexture(texture)
        }
      } })
    }
  }
  interrupt(id: number, duration: number) {
    const job = this.idle.get(id)
    if (job) interruptIdle(job.marker, duration)
  }
  destroy() {
    this.generation++
    for (const job of this.idle.values()) job.stop()
    this.idle.clear()
    this.art.clear()
    this.cache.clear()
    this.recent.clear()
    for (const frame of this.active.values()) frame.texture.dispose()
    this.active.clear()
  }
  private prepared = new WeakMap<Appearance, Promise<Composition>>()
  prepare(look: Appearance, surface?: HandSurface) {
    const ready = compose(look, look.carry || look.airborne ? undefined : surface)
    this.prepared.set(look, ready)
    return ready.catch(() => { this.prepared.delete(look) })
  }
  private cache = new Map<string, Promise<Composition>>()
  private recent = new Map<string, Composition>()
  private generation = 0
  tips = new Map<number, { x: number; y: number; staff: boolean; element?: string }[]>()

  async arrange(scene: BattlefieldScene, plates: Plate[]) {
    const generation = ++this.generation
    const { placement, appearances, light, pitch } = scene
    const used = new Set<string>()
    const boxes = new Map<number, ActorBox>()
    const art = new Map<number, Composition>()
    const tips = new Map<number, { x: number; y: number; staff: boolean; element?: string }[]>()
    const parts = await Promise.all(
      placement.positioned.map(async (t) => {
        const { id } = t
        const center = gmCellCenter(t, scene.hex)
        const width = scene.hex && (t.width ?? 1) === 1 ? .84 : t.width ?? 1
        const height = (t.height ?? 1) * (scene.hex ? hexRowStep : 1)
        const look = appearances.get(id)
        if (!look) return []
        const { sprite, remains, east } = look
        const profile = sprite && 'id' in sprite ? sprite.id : undefined
        const surface = look.carry || look.airborne ? undefined : light.surfaces.get(id)
        // The per-pixel hand mask is deterministic for the appearance and facing.
        const drowned = remains && !scene.hex && !scene.background && submergedRemains(t, placement.terrain)
        const key = drowned ? 'drowned' : JSON.stringify([sprite, remains, east, look.facing, look.carry, look.rage, look.hexCaster, look.airborne,
          surface && { ...surface, mask: undefined }])
        used.add(key)
        let pending = this.cache.get(key)
        if (!pending) {
          const prior = this.recent.get(key)
          pending = prior || drowned ? Promise.resolve(prior ?? drownedTrace()) : this.prepared.get(look) ?? compose(look, surface)
          this.cache.set(key, pending)
        }
        const composition = await pending
        if (composition.player && generation === this.generation) {
          this.recent.delete(key)
          this.recent.set(key, composition)
        }
        art.set(id, composition)
        const { canvas, bounds, grounded, fit, masks } = composition
        const pose = placement.poses.get(id)
        const shoulder = scene.hex ? undefined : mountedHeight(profile)
        const anchor = scene.hex ? undefined : figureAnchor(t, pose, shoulder)
        const body = light.bodies?.get(id)
        const row = center.y - (scene.hex ? hexRowStep : 1) / 2 - light.ground.base(t, body?.flight ? { ...t, movementMode: 'fly' } : t)
        const z = remains && look.previewLayer === 'remains' ? 2 : sceneDepth(row, pose?.y ?? (anchor ? anchor.y + 0.5 : height), 'hero')
        const { left, top, right, bottom } = bounds
        const aspect = canvas.width / Math.max(1, bottom - top)
        const factor = (pitch === 1 ? 1 : 1.1) * (fit?.scale ?? 1)
        const standing = pitch === 1 ? 1.06 : 1.17
        const w = remains
          ? Math.min(width * 0.85, height * 1.55)
          : grounded
            ? ((look.carry === 'front' ? 1.13 : standing * Math.min(width, height)) * canvas.width) / 96
            : pose || shoulder
              ? (pose?.span ?? shoulder!) * aspect
              : Math.min((width * canvas.width) / Math.max(1, right - left), height * aspect) * factor
        const h = (w * canvas.height) / canvas.width
        const x = center.x - Math.min(width, 1) / 2 + (anchor?.x ?? width * (0.5 + (east ? -1 : 1) * (fit?.x ?? 0)))
        // A modest gap keeps the footprint readable. Picking, casting tips and
        // animation masks all use this origin. The contact stays on the floor.
        const lift = look.levitating && !remains ? Math.min(.38, .13 + .025 * look.levitating) : 0
        const y =
          (row + (anchor?.y ?? height * (remains ? 0.55 : 0.91))) * pitch +
          (pose ? (0.5 - pose.support) * pose.span : 0) +
          (body?.depth ?? 0) - lift
        const ax = anchor || !grounded ? (left + right) / (2 * canvas.width) : 0.5
        const ay = remains
          ? 0.73
          : anchor
            ? (top + bottom) / (2 * canvas.height)
            : grounded
              ? (92 + headroom) / portraitHeight
              : bottom / canvas.height
        const box = { x: x - w * ax, y: y - h * ay, width: w, height: h }
        boxes.set(id, { ...box, hit: { canvas, z } })
        tips.set(
          id,
          (castingTips.get(canvas) ?? []).map((p) => ({
            ...p,
            x: box.x + (p.x * w) / canvas.width,
            y: box.y + (p.y * w) / canvas.width,
          })),
        )
        const actor: Plate = {
          key: 'actor' + id,
          art: 'actor/' + key,
          x,
          y,
          ax,
          ay,
          z,
          w,
          h,
          source: () => canvas,
          bottom: bottom / canvas.height,
          cut: (body?.depth ?? 0) + (body?.lip ?? 0),
          alpha: remains ? (remains === 'wisp' ? 0.68 : 0.9) : look.previewLayer === 'down' ? .42 : 1,
          tint: grade(light.shades.get(id)),
        }
        const base = anchor && !pose ? y + (h * (bottom - top)) / (2 * canvas.height) : y
        // A small animal still owns a full square. Keep its contact shadow
        // under the visible body, excluding any animation padding.
        const sole = fit && !pose && !anchor && !grounded
          ? Math.min(width * 0.65, 0.84 * w * (right - left) / canvas.width)
          : width * 0.65
        const output: Plate[] = drowned ? [actor] : [
          {
            key: 'sole' + id,
            art: 'contact',
            source: contact,
            smooth: true,
            x,
            y: base + lift - (body?.depth ?? 0),
            w: pose ? Math.min(width * 0.96, pose.shadow * w) : anchor ? Math.min(width * 0.9, w * 0.76) : sole,
            h: pose?.long ? pose.span * 0.76 : Math.min(0.14, sole * 0.32),
            ax: 0.5,
            ay: 0.5,
            z: 1,
            alpha: body?.flight ? 0.3 : contactStrength(profile),
          },
          actor,
        ]
        for (const [name, mask] of masks ?? []) {
          const glint = String(name).endsWith('-glint')
          output.push({
            ...actor,
            key: actor.key + '/' + name,
            art: actor.art + '/' + name,
            z: z + 0.01,
            tint: 0xffffff,
            alpha: glint ? 0.32 : 1,
            source: () => mask,
          })
        }
        if (!drowned) contactPlates(output, actor, body, id, base - (body?.depth ?? 0), bottom, canvas)
        return output
      }),
    )
    if (generation !== this.generation) return
    const layers = new Map(placement.positioned.map((token, index) => [token.id, parts[index]]))
    function ink(id: number) {
      const box = boxes.get(id)!
      const { bounds, canvas } = art.get(id)!
      const pixelWidth = box.width / canvas.width
      return { x: box.x + (bounds.left + bounds.right) * pixelWidth / 2, feet: box.y + bounds.bottom * pixelWidth,
        width: (bounds.right - bounds.left) * pixelWidth, height: (bounds.bottom - bounds.top) * pixelWidth, pixelWidth }
    }
    for (const [id, look] of appearances) {
      const link = look.attachment
      if (!link || link.pose === 'reach') continue
      const parent = link.parent
      const carrier = art.get(parent), child = art.get(id), box = boxes.get(id)
      const holder = layers.get(parent)?.find(plate => plate.key === 'actor' + parent)
      if (!carrier || !child || !holder || !box) continue
      const held = link.pose === 'two-handed'
      const offset = held ? { x: (carrier.grip?.[0] ?? 0) * 1.13 / 96, y: (carrier.grip?.[1] ?? 0) * 1.13 / 96 }
        : grappleOffset(ink(parent), ink(id), !!look.east, !!carrier.grounded)
      box.grip = { ...offset, parent, held }
      const { left, right, top, bottom } = child.bounds
      const { angle, scale } = gripLayout(!!look.east, !!child.grounded, right - left, bottom - top)
      const center = { x: holder.x + offset.x, y: holder.y + offset.y }
      const shadow = plates.find(plate => plate.key === 'cast' + id)
      if (shadow) {
        if (held) shadow.alpha = 0
        else {
          shadow.x += offset.x
          shadow.y += offset.y
        }
      }
      const radians = angle * Math.PI / 180
      const pivot = ink(id)
      for (const tip of tips.get(id) ?? []) {
        if (held) {
          const across = (tip.x - pivot.x) * scale, down = (tip.y - pivot.feet + pivot.height / 2) * scale
          tip.x = center.x + across * Math.cos(radians) - down * Math.sin(radians)
          tip.y = center.y + down * Math.cos(radians) + across * Math.sin(radians)
        } else {
          tip.x += offset.x
          tip.y += offset.y
        }
      }
      for (const layer of layers.get(id)!) {
        if (layer.key === 'actor' + id || layer.key.startsWith('actor' + id + '/')) {
          layer.z = holder.z + (layer.key === 'actor' + id ? .02 : .03)
          if (held) {
            Object.assign(layer, center, { angle, ax: (left + right) / (2 * child.canvas.width), ay: (top + bottom) / (2 * child.canvas.height),
              w: layer.w * scale, h: layer.h! * scale, cut: 0 })
            continue
          }
        } else if (held) layer.alpha = 0
        layer.x += offset.x
        layer.y += offset.y
      }
      if (held) {
        const width = Math.abs(Math.cos(radians)) * pivot.width + Math.abs(Math.sin(radians)) * pivot.height
        const height = Math.abs(Math.sin(radians)) * pivot.width + Math.abs(Math.cos(radians)) * pivot.height
        Object.assign(box, { x: center.x - width * scale / 2, y: center.y - height * scale / 2, width: width * scale, height: height * scale })
      } else {
        box.x += offset.x
        box.y += offset.y
      }
    }
    for (const [id, box] of boxes) {
      if (box.grip?.held || !art.get(id)?.grounded) continue
      const painted = ink(id)
      box.ink = { x: painted.x - painted.width / 2, y: painted.feet - painted.height,
        width: painted.width, height: painted.height }
    }
    // In a playable preview a foreground figure can cover the entire
    // selected hero. Keep the same depth and pick geometry, but let the
    // hero show through figures covering the middle of their silhouette.
    for (const [id, look] of appearances) {
      if (look.previewLayer !== 'actor') continue
      const selected = boxes.get(id)
      if (!selected?.ink || !selected.hit) continue
      const { x, y, width, height } = selected.ink
      for (const [other, box] of boxes) {
        if (!box.hit || box.hit.z <= selected.hit.z || box.grip) continue
        const front = ink(other)
        if (Math.abs(front.x - x - width / 2) > front.width * .42 ||
            front.feet < y + height * .35 || front.feet - front.height > y + height * .55) continue
        for (const layer of layers.get(other) ?? []) {
          if (layer.key === 'actor' + other || layer.key.startsWith('actor' + other + '/')) layer.alpha = (layer.alpha ?? 1) * .42
        }
      }
    }
    this.art = art
    this.tips = tips
    for (const key of this.cache.keys()) if (!used.has(key)) this.cache.delete(key)
    let reserve = 3 * 1024 * 1024
    let retained = 0
    for (const [key, entry] of [...this.recent].reverse()) {
      if (used.has(key)) continue
      const bytes = entry.canvas.width * entry.canvas.height * 4 * (1 + (entry.masks?.size ?? 0))
      if (bytes > reserve || retained >= 24) this.recent.delete(key)
      else {
        reserve -= bytes
        retained++
      }
    }
    plates.push(...parts.flat())
    return boxes
  }
}
