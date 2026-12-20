import { ProjectedSprite, SpriteFrame } from './sprites'
import type { Contact } from '../sheet/gm-contact'
import { paint, type Plate } from './plates'
import type { Trip } from './motion'
import type { BattlefieldScene } from './scene'
import { options } from './view-options'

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

// A surface effect only. Keep the actual remains type available for Raise and recovery.
export function drownedTrace() {
  const ctx = paint(80, 48)
  ctx.drawImage(ripple(), 0, 27)
  for (const [x, y, radius] of [[30, 23, 6], [46, 14, 4], [51, 30, 5], [34, 6, 2]]) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#227d9aab'
    ctx.fill()
    ctx.strokeStyle = '#b7f7ff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - radius / 2, y - radius / 2, 3, 3)
  }
  return { canvas: ctx.canvas, bounds: { left: 0, top: 0, right: 80, bottom: 48 } }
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
  private views = new Map<ProjectedSprite, { base: SpriteFrame; view: SpriteFrame }>()
  crop(sprite: ProjectedSprite, p: Plate, depth: number, texture?: SpriteFrame) {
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
      pair = { base, view: new SpriteFrame(base.map, base.x, base.y, base.width, base.height) }
      this.views.set(sprite, pair)
    }
    const { view } = pair
    view.height = base.height * ratio
    sprite.texture = view
    sprite.anchor.y = (p.ay ?? 1) / ratio
  }
  release(sprite: ProjectedSprite) {
    this.views.delete(sprite)
  }
  destroy() {
    this.views.clear()
  }
}

export class Wakes {
  private textures = new Map<string, SpriteFrame>()
  private stamp(material: string) {
    const cached = this.textures.get(material)
    if (cached) return cached
    const ctx = paint(54, 15)
    if (material === 'grass') {
      ctx.fillStyle = '#91b847'
      ctx.fill(new Path2D('M0 2L20 13L22 1L31 11L54 2L39 15L13 15Z'))
    } else if (material === 'snow' || material === 'mud') {
      ctx.fillStyle = material === 'snow' ? '#f4fafb' : '#b99965'
      ctx.fillRect(14,6,13,5)
      ctx.fillRect(31,7,6,4)
      ctx.fillStyle = material === 'snow' ? '#67869a' : '#523d34'
      ctx.fillRect(13,4,14,5)
      ctx.fillRect(30,5,6,4)
      ctx.fillStyle = material === 'snow' ? '#94b0c7' : '#866443'
      ctx.fillRect(15,3,8,2)
      ctx.fillRect(16,7,10,2)
    } else if (material === 'air') {
      ctx.fillStyle = '#d5efed99'
      ctx.fillRect(2,7,13,1)
      ctx.fillRect(11,9,8,1)
      ctx.fillRect(35,6,16,1)
      ctx.fillRect(27,11,10,1)
    } else {
      ctx.fillStyle = material === 'ice' ? '#d3f9ff' : material === 'metal' ? '#ffce74' : '#ceb58b'
      ctx.fillRect(8,5,5,3)
      ctx.fillRect(21,10,4,2)
      ctx.fillRect(38,4,3,3)
      ctx.fillRect(45,7,2,2)
      ctx.fillStyle = material === 'ice' ? '#83afd2' : '#80674e'
      ctx.fillRect(13,9,5,2)
      ctx.fillRect(32,8,3,2)
    }
    const texture = SpriteFrame.from(material === 'water' ? ripple() : ctx.canvas)
    this.textures.set(material, texture)
    return texture
  }
  private active: { sprite: ProjectedSprite; time: number; id: number; life: number; spread: number; size:number; air:boolean }[] = []
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  add(trip: Trip, scene: BattlefieldScene, layer: import('./plates').Plates) {
    const actor = scene.appearances.get(trip.id)
    if (!actor || actor.attachment || actor.remains || scene.hex || scene.pitch === 1 || this.reduced.matches ||
      !options.motion || options.quality === 'off') return
    const token = scene.placement.positioned.find((t) => t.id === trip.id)
    if (!token) return
    const duration = Number(trip.animation.effect?.getTiming().duration) || 0
    if (!duration) return
    const now = performance.now()
    this.active = this.active.filter(mark => {
      if (mark.id !== trip.id || mark.time < now) return true
      mark.sprite.destroy()
      return false
    })
    const stride = Math.max(1,Math.ceil((trip.samples.length-1)/24))
    const mass = Math.sqrt((token.width ?? 1)*(token.height ?? 1))
    const speed = Math.min(1.4,135*(trip.samples.length-1)/duration)
    for (let index=0;index<trip.samples.length-1;index+=stride) {
      const step = trip.samples[index], next = trip.samples[index+1]
      const material = actor.airborne ? 'air' : step.material
      if (!material || ['deck','wood','timber','planks','hollow'].includes(material)) continue
      const water = material === 'water', air = material === 'air'
      const track = material === 'snow' || material === 'mud'
      const sprite = layer.effect(this.stamp(material))
      sprite.visible = false
      sprite.anchor.setScalar(0.5)
      const angle = Math.atan2((next.worldY-step.worldY)*scene.pitch,next.x-step.x)
      const side = track ? (index%2 ? .102 : -.102) : 0
      if (track) sprite.rotation = angle+Math.PI
      sprite.position.set(
        token.x + step.x + (token.width ?? 1) / 2 - Math.sin(angle)*side,
        (step.row + (token.height ?? 1) * 0.91 + Math.cos(angle)*side) * scene.pitch,
      )
      sprite.zIndex = 1.1
      this.active.push({
        sprite,
        time: now + duration * step.offset,
        id: trip.id,
        life: water ? 670 : track ? 3900 : air ? 250 : 410,
        spread: track ? 0 : water || air ? .98 : .55,
        size: Math.min(1.8,Math.sqrt(mass))*(track ? 1.28 : speed), air,
      })
      if (this.active.length > 128) this.active.shift()!.sprite.destroy()
    }
  }
  update(scene: BattlefieldScene) {
    if (!this.active.length) return false
    const now = performance.now()
    const disabled = this.reduced.matches || !options.motion || options.quality === 'off'
    this.active = this.active.filter(({ sprite, time, id, life, spread, size, air }) => {
      const t = (now - time) / life
      const actor = scene.appearances.get(id)
      if (disabled || t >= 1 || !actor || actor.attachment || actor.remains || (!air && actor.airborne)) {
        sprite.destroy()
        return false
      }
      sprite.visible = t >= 0
      if (t >= 0) {
        sprite.alpha = (air ? .38 : .76) * Math.min(1,t*life/65,(1-t)/(spread ? .81 : .27))
        sprite.scale.setScalar(size*(0.45 + t * spread) / 80)
      }
      return true
    })
    return !!this.active.length
  }
  clear() {
    for (const mark of this.active) mark.sprite.destroy()
    this.active.length = 0
  }
  destroy() {
    this.clear()
    for (const texture of this.textures.values()) texture.dispose()
  }
}
