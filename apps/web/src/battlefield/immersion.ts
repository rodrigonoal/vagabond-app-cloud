import { Sprite, Texture } from 'pixi.js'
import type { Contact } from '../sheet/gm-contact'
import { paint, type Plate } from './plates'
import type { Trip } from './motion'
import type { BattlefieldScene } from './scene'

function ripple() {
  const ctx = paint(80, 16)
  for (const [w, h, color] of [
    [35, 6, '#acf0ed99'],
    [25, 4, '#bcecea'],
  ] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(40, 8, w, h, 0, -0.52, 1.25)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(40, 8, w, h, 0, 1.83, 3.83)
    ctx.stroke()
  }
  ctx.clearRect(34, 12, 17, 4)
  return ctx.canvas
}

export function contactPlates(
  plates: Plate[],
  p: Plate,
  body: Contact | undefined,
  id: number,
  foot: number,
  bottom: number,
  canvas: HTMLCanvasElement,
) {
  if (!body) return
  const w = Math.min(1.56, p.w * 0.92)
  if (body.reflection) {
    plates.push({
      key: 'reflection' + id,
      art: 'reflection/' + p.art + '/' + body.material + '/' + body.depth,
      x: p.x,
      y: foot,
      ax: 0.5,
      ay: 0,
      w,
      h: 0.21,
      z: 0.8,
      alpha: body.reflection,
      source: () => {
        const ctx = paint(64, 16)
        ctx.imageSmoothingEnabled = false
        for (let j = 0; j < 16; j++) {
          if ([3, 9, 12].includes(j)) continue
          const src = bottom - Math.round(canvas.height * (body.depth * 0.68 + 0.021 * j)) - 1
          ctx.globalAlpha = (1 - j / 16) * (j % 3 === 0 ? 0.52 : 1)
          ctx.drawImage(canvas, 0, src, canvas.width, 2, body.material === 'ice' ? 0 : (j % 4) - 2, j, 64, 1)
        }
        return ctx.canvas
      },
    })
  }
  if (body.depth) {
    const water = body.material === 'water'
    plates.push({
      key: 'line' + id,
      art: water ? 'waterline' : 'bank',
      x: p.x,
      y: foot,
      ax: 0.5,
      ay: 0.5,
      w: w * 0.9,
      h: water ? 0.18 : 0.12,
      z: p.z + 0.015,
      tint: body.material === 'mud' ? 0x916b58 : 0xffffff,
      source: water
        ? ripple
        : () => {
            const ctx = paint(80, 16)
            ctx.scale(0.8, 0.16)
            ctx.fillStyle = '#e2effd'
            ctx.fill(new Path2D('M0 58L13 35 22 43 30 18 41 38 66 33 73 10 83 24 100 65 62 79 21 71Z'))
            return ctx.canvas
          },
    })
  }
}

// A frame view changes UVs only. Leave the full-resolution appearance shared
// by other actors and all poses, even when crossing a bank on the same step.
export class Waterlines {
  private views = new Map<Sprite, { base: Texture; view: Texture }>()
  crop(sprite: Sprite, p: Plate, depth: number, texture?: Texture) {
    if (p.bottom === undefined || !p.h) return
    let pair = this.views.get(sprite)
    const base = texture ?? pair?.base ?? sprite.texture
    if (pair && (!depth || pair.base !== base)) {
      this.release(sprite)
      pair = undefined
    }
    const ratio = Math.max(0.02, Math.min(1, depth ? p.bottom - depth / p.h : 1))
    if (ratio === 1) {
      sprite.texture = base
      sprite.anchor.y = p.ay ?? 1
      return
    }
    if (!pair) {
      pair = { base, view: new Texture({ source: base.source, frame: base.frame.clone(), dynamic: true }) }
      this.views.set(sprite, pair)
    }
    const { view } = pair
    view.frame.height = base.height * ratio
    view.orig.height = view.frame.height
    view.update()
    sprite.texture = view
    sprite.anchor.y = (p.ay ?? 1) / ratio
  }
  release(sprite: Sprite) {
    this.views.get(sprite)?.view.destroy()
    this.views.delete(sprite)
  }
  destroy() {
    for (const { view } of this.views.values()) view.destroy()
    this.views.clear()
  }
}

export class Wakes {
  private textures = new Map<string, Texture>()
  private stamp(material: string) {
    const cached = this.textures.get(material)
    if (cached) return cached
    const ctx = paint(54, 15)
    if (material === 'grass') {
      ctx.fillStyle = '#91b847'
      ctx.fill(new Path2D('M0 2L20 13L22 1L31 11L54 2L39 15L13 15Z'))
    } else {
      ctx.fillStyle = '#46517499'
      for (const [x, y] of [
        [15, 5],
        [39, 10],
      ]) {
        ctx.beginPath()
        ctx.ellipse(x, y, 8, 4, 0, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    const texture = Texture.from(material === 'water' ? ripple() : ctx.canvas, true)
    this.textures.set(material, texture)
    return texture
  }
  private active: { sprite: Sprite; time: number; id: number; life: number; spread: number }[] = []
  add(trip: Trip, scene: BattlefieldScene, layer: import('pixi.js').Container) {
    const token = scene.placement.positioned.find((t) => t.id === trip.id)
    if (!token) return
    const duration = Number(trip.animation.effect?.getTiming().duration) || 0
    for (const step of trip.samples
      .slice(0, -1)
      .filter((s) => s.material === 'grass' || s.depth)
      .slice(0, 12)) {
      const water = step.material === 'water'
      const sprite = layer.addChild(new Sprite(this.stamp(step.material ?? 'soil')))
      sprite.anchor.set(0.5)
      sprite.position.set(
        token.x + step.x + (token.width ?? 1) / 2,
        (step.row + (token.height ?? 1) * 0.91) * scene.pitch,
      )
      sprite.zIndex = 1.1
      this.active.push({
        sprite,
        time: performance.now() + duration * step.offset,
        id: trip.id,
        life: water ? 670 : step.material === 'grass' ? 470 : 1720,
        spread: water ? 0.98 : 0.55,
      })
    }
  }
  update(scene: BattlefieldScene) {
    const now = performance.now()
    this.active = this.active.filter(({ sprite, time, id, life, spread }) => {
      const t = (now - time) / life
      if (t >= 1 || !scene.appearances.has(id)) {
        sprite.destroy()
        return false
      }
      sprite.visible = t >= 0
      if (t >= 0) {
        sprite.alpha = 0.73 * Math.min(t / 0.19, (1 - t) / 0.81)
        sprite.scale.set((0.45 + t * spread) / 80)
      }
      return true
    })
    return !!this.active.length
  }
  destroy() {
    for (const texture of this.textures.values()) texture.destroy(true)
  }
}
