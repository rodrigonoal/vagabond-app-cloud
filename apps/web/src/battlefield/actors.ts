import { contactPlates } from './immersion'
import { remainsPlates } from '@vagabond/domain/gm-remains'
import { composeHero } from '../art/Sprite'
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
  canvas: HTMLCanvasElement
  bounds: { left: number; top: number; right: number; bottom: number }
  grounded?: boolean
  fit?: ArtFit
  masks?: Map<string | number, HTMLCanvasElement>
  waterline?: boolean
}

export async function compose(
  { sprite, remains, east = false, facing }: Appearance,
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
    const { portrait, imbuements, handLight, litHands } = sprite
    const width = nativeSize(portrait)
    const ctx = paint(width, portraitHeight)
    const masks = new Map<string | number, HTMLCanvasElement>()
    const left = canGlow(portrait.left) && !portrait.both ? imbuements?.left : undefined
    const right = canGlow(portrait.right) ? imbuements?.right : undefined
    for (const hand of ['left', 'right']) {
      if (!(hand === 'left' ? left : right)) continue
      masks.set(hand, paint(width, portraitHeight).canvas)
      masks.set(hand + '-glint', paint(width, portraitHeight).canvas)
    }
    for (const lamp of surface?.sources ?? []) masks.set(lamp.index, paint(width, portraitHeight).canvas)
    const bounds = composeHero(ctx, { portrait, east, handLight, litHands, surface, left, right }, masks, true)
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
    return { canvas: ctx.canvas, bounds, grounded: true, masks }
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
      const ctx = paint(w, h)
      if (east && (name === fit.key || name.endsWith('-west'))) ctx.setTransform(-1, 0, 0, 1, w, 0)
      ctx.drawImage(image, 0, 0)
      const masks = finishMaterial(ctx, id)
      const waterline = /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/.test(
        name.replace(/^facings\//, ''),
      )
      return { canvas: ctx.canvas, masks, fit, bounds: { left: 2, top: 2, right: w - 2, bottom: h - 2 }, waterline }
    }
  }
  const { creatureCanvas, creature } = await import('../art/creatures')
  const [width, height] = creatureCanvas(id)
  const ctx = paint(width, height)
  const brush = pixels(ctx)
  creature(brush, id)
  const bounds = brush.finish(east)
  const masks = finishMaterial(ctx, id)
  return { canvas: ctx.canvas, masks, bounds, fit, grounded: height === portraitHeight }
}

export class Actors {
  private cache = new Map<string, Promise<Composition>>()
  private generation = 0
  tips = new Map<number, { x: number; y: number; staff: boolean; element?: string }[]>()

  async arrange(scene: BattlefieldScene, plates: Plate[]) {
    const generation = ++this.generation
    const { placement, appearances, light, pitch } = scene
    const used = new Set<string>()
    const boxes = new Map<number, ActorBox>()
    const tips = new Map<number, { x: number; y: number; staff: boolean; element?: string }[]>()
    const parts = await Promise.all(
      placement.positioned.map(async (t) => {
        const { id, width = 1, height = 1 } = t
        const look = appearances.get(id)
        if (!look) return []
        const { sprite, remains, east } = look
        const profile = sprite && 'id' in sprite ? sprite.id : undefined
        const surface = light.surfaces.get(id)
        // The per-pixel hand mask is deterministic for the appearance and facing.
        const key = JSON.stringify([{ ...look, health: undefined }, surface && { ...surface, mask: undefined }])
        used.add(key)
        let pending = this.cache.get(key)
        if (!pending) {
          pending = compose(look, surface)
          this.cache.set(key, pending)
        }
        const { canvas, bounds, grounded, fit, masks } = await pending
        const pose = placement.poses.get(id)
        const shoulder = mountedHeight(profile)
        const anchor = figureAnchor(t, pose, shoulder)
        const body = light.bodies?.get(id)
        const row = t.y - light.ground.base(t, body?.flight ? { ...t, movementMode: 'fly' } : t)
        const z = sceneDepth(row, pose?.y ?? (anchor ? anchor.y + 0.5 : height), 'hero')
        const { left, top, right, bottom } = bounds
        const aspect = canvas.width / Math.max(1, bottom - top)
        const factor = 1.1 * (fit?.scale ?? 1)
        const w = remains
          ? Math.min(width * 0.85, height * 1.55)
          : grounded
            ? (1.17 * Math.min(width, height) * canvas.width) / 96
            : pose || shoulder
              ? (pose?.span ?? shoulder!) * aspect
              : Math.min((width * canvas.width) / Math.max(1, right - left), height * aspect) * factor
        const h = (w * canvas.height) / canvas.width
        const x = t.x + (anchor?.x ?? width * (0.5 + (east ? -1 : 1) * (fit?.x ?? 0)))
        const y =
          (row + (anchor?.y ?? height * (remains ? 0.55 : 0.91))) * pitch +
          (pose ? (0.5 - pose.support) * pose.span : 0) +
          (body?.depth ?? 0)
        const ax = anchor || !grounded ? (left + right) / (2 * canvas.width) : 0.5
        const ay = remains
          ? 0.73
          : anchor
            ? (top + bottom) / (2 * canvas.height)
            : grounded
              ? (92 + headroom) / portraitHeight
              : bottom / canvas.height
        const box = { x: x - w * ax, y: y - h * ay, width: w, height: h }
        boxes.set(id, box)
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
          alpha: remains ? (remains === 'wisp' ? 0.68 : 0.9) : 1,
          tint: grade(light.shades.get(id)),
        }
        const base = anchor && !pose ? y + (h * (bottom - top)) / (2 * canvas.height) : y
        const output: Plate[] = [
          {
            key: 'sole' + id,
            art: 'contact',
            source: contact,
            smooth: true,
            x,
            y: base - (body?.depth ?? 0),
            w: pose ? Math.min(width * 0.96, pose.shadow * w) : anchor ? Math.min(width * 0.9, w * 0.76) : width * 0.65,
            h: pose?.long ? pose.span * 0.76 : 0.14,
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
        contactPlates(output, actor, body, id, base - (body?.depth ?? 0), bottom, canvas)
        return output
      }),
    )
    if (generation !== this.generation) return
    this.tips = tips
    for (const key of this.cache.keys()) if (!used.has(key)) this.cache.delete(key)
    plates.push(...parts.flat())
    return boxes
  }
}
