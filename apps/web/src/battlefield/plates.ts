import { Waterlines } from './immersion'
import type { Motion } from './motion'
import type { BattlefieldScene } from './scene'
import { Sprite, Texture, Container } from 'pixi.js'
import type { Textures } from './textures'

export type Plate = {
  key: string
  receiver?: number
  art: string
  x: number
  y: number
  z: number
  w: number
  h?: number
  ax?: number
  ay?: number
  flip?: boolean
  alpha?: number
  tint?: number
  skew?: number
  angle?: number
  source?: () => Promise<HTMLCanvasElement> | HTMLCanvasElement
  smooth?: boolean
  bottom?: number
  cut?: number
}

export function paint(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}

// Texture identity includes the source pixel recipe. Unchanged plates
// keep their existing Pixi transform, tint, UV window and batching state.
function samePlate(a: Plate, b: Plate) {
  return (
    a.art === b.art &&
    a.x === b.x &&
    a.y === b.y &&
    a.z === b.z &&
    a.w === b.w &&
    a.h === b.h &&
    a.ax === b.ax &&
    a.ay === b.ay &&
    a.flip === b.flip &&
    a.alpha === b.alpha &&
    a.tint === b.tint &&
    a.skew === b.skew &&
    a.angle === b.angle &&
    a.bottom === b.bottom &&
    a.cut === b.cut
  )
}

export class Plates extends Container {
  private sprites = new Map<string, { art: string; sprite: Sprite; plate: Plate; bound: boolean; base?: Texture }>()
  waterlines = new Waterlines()
  private fading = new Set<Sprite>()
  private lastFade = 0

  actor(id: number) {
    return this.sprites.get('actor' + id)?.sprite
  }

  private movingCuts = new Map<number, number>()
  retireTexture(texture: Texture) {
    const group = this.renderGroup ?? this.parentRenderGroup
    if (group) group.structureDidChange = true
    texture.destroy(true)
  }
  pose(id: number, texture?: Texture) {
    const item = this.sprites.get('actor' + id)
    if (!item?.base) return
    const { sprite, plate, base } = item
    const target = texture ?? base
    const mirror = sprite.scale.x < 0
    const anchor = .5 + ((plate.ax ?? .5) - .5) * base.width / target.width
    sprite.anchor.x = mirror ? 1 - anchor : anchor
    sprite.texture = target
    this.waterlines.crop(sprite, plate, this.movingCuts.get(id) ?? plate.cut ?? 0, target)
  }

  showMask(id: number, name: string | number, visible: boolean) {
    const mask = this.sprites.get(`actor${id}/${name}`)
    if (mask) mask.sprite.visible = visible
  }

  hold(id: number, delta: { x: number; y: number; angle: number }) {
    for (const { sprite, plate } of this.sprites.values()) {
      if (plate.key !== 'actor' + id && !plate.key.startsWith('actor' + id + '/')) continue
      sprite.position.set(plate.x + delta.x, plate.y + delta.y)
      sprite.rotation = (plate.angle ?? 0) * Math.PI / 180 + delta.angle
    }
  }

  idle(id: number, texture: Texture | undefined, lift: number) {
    const item = this.sprites.get('actor' + id)
    if (!item?.base) return
    const { sprite, plate } = item
    sprite.texture = texture ?? item.base
    this.waterlines.crop(sprite, plate, plate.cut ?? 0, sprite.texture)
    sprite.y = plate.y + lift * (plate.h ?? 0)
  }

  release(id: number, hand: string, hidden: boolean) {
    for (const [key, item] of this.sprites)
      if (key === 'actor' + id || key.startsWith('actor' + id + '/' + hand)) item.sprite.visible = !hidden
  }

  travel(offsets: Map<number, Motion>, scene: BattlefieldScene) {
    this.movingCuts.clear()
    for (const [id, { attachment }] of scene.appearances) {
      if (!attachment || attachment.pose === 'reach') continue
      const parent = offsets.get(attachment.parent)
      if (parent) offsets.set(id, { ...parent, direction: 0 })
    }
    for (const [id, m] of offsets) {
      const look = scene.appearances.get(id)
      const mirror =
        m.progress < 1 && m.direction !== 0 && m.direction > 0 !== !!look?.east && !scene.placement.poses.get(id)?.long
      for (const { sprite, plate: p } of this.sprites.values()) {
        const actor = p.key === 'actor' + id || p.key.startsWith('actor' + id + '/')
        if (
          !actor &&
          p.key !== 'reflection' + id &&
          p.key !== 'line' + id &&
          p.key !== 'sole' + id &&
          p.key !== 'cast' + id
        )
          continue
        sprite.position.set(p.x + m.x, p.y + m.y + (actor ? m.depth : 0))
        if (actor) {
          const cut = Math.max(0, (p.cut ?? 0) + m.depth + m.lip)
          if (p.key === 'actor' + id) this.movingCuts.set(id, cut)
          this.waterlines.crop(sprite, p, cut)
          sprite.zIndex = p.z + (2 * m.y) / scene.pitch
          sprite.scale.x = Math.abs(sprite.scale.x) * (mirror ? -1 : 1)
          sprite.anchor.x = mirror ? 1 - (p.ax ?? 0) : (p.ax ?? 0)
        }
      }
    }
    if (!offsets.size && !this.fading.size) return false
    const now = performance.now()
    const elapsed = Math.min(48,Math.max(0,now-this.lastFade))
    this.lastFade=now
    let changing=false
    for (const { sprite, plate: p } of this.sprites.values()) {
      if (!p.key.startsWith('prop') || p.z < 2) continue
      const base = p.alpha ?? 1
      const margin = this.fading.has(sprite) ? .29 : .21
      let target = base
      for (const [id, m] of offsets) {
        if (m.progress >= 1) continue
        const box = this.sprites.get('actor' + id)
        if (!box || !box.sprite.visible || box.sprite.zIndex >= p.z) continue
        const other = box.sprite
        const dx = Math.abs(other.x - (sprite.x + (.5-sprite.anchor.x)*sprite.width*Math.sign(sprite.scale.x)))
        const dy = sprite.y+(1-sprite.anchor.y)*sprite.height-other.y
        if (dy < -.08 || dy > sprite.height+.18 || dx > p.w/2+margin) continue
        const strength = Math.min(
          1,
          Math.max(0, (p.w / 2 + margin - dx) * 3),
          Math.max(0, (sprite.height + .18 - dy) * 3),
        )
        target = Math.min(target,base*(1-.44*strength))
      }
      if (target===base && !this.fading.has(sprite)) continue
      const difference=target-sprite.alpha
      if (Math.abs(difference)<.012) sprite.alpha=target
      else {
        sprite.alpha+=difference*(1-Math.exp(-elapsed/(difference<0 ? 24 : 55)))
        changing=true
      }
      if (target===base && sprite.alpha===base) this.fading.delete(sprite)
      else this.fading.add(sprite)
    }
    return changing
  }
  constructor() {
    super({ sortableChildren: true })
  }

  async reconcile(plates: Plate[], textures: Textures) {
    const keep = new Set<string>()
    const loading: Promise<void>[] = []
    for (const p of plates) {
      keep.add(p.key)
      const current = this.sprites.get(p.key)
      // Only skip completed bindings. A newer revision must still await
      // any in-flight image, even if the original request is superseded.
      if (current && current.bound && samePlate(current.plate, p) && textures.retain(p.art)) continue
      const sprite = current?.sprite ?? this.addChild(new Sprite(Texture.EMPTY))
      const item = { art: p.art, sprite, plate: p, bound: false, base: undefined as Texture | undefined }
      this.sprites.set(p.key, item)
      const update = (texture: Texture) => {
        if (this.destroyed || this.sprites.get(p.key) !== item) return
        item.bound = true
        item.base = texture
        sprite.texture = texture
        sprite.anchor.set(p.ax ?? 0, p.ay ?? 1)
        sprite.position.set(p.x + (p.flip ? p.w * (1 - 2 * (p.ax ?? 0)) : 0), p.y)
        sprite.zIndex = p.z
        sprite.scale.set(
          ((p.flip ? -1 : 1) * p.w) / texture.width,
          p.h === undefined ? p.w / texture.width : p.h / texture.height,
        )
        sprite.skew.y = p.skew ?? 0
        sprite.angle = p.angle ?? 0
        sprite.alpha = p.alpha ?? 1
        sprite.tint = p.tint ?? 0xffffff
        this.waterlines.crop(sprite, p, p.cut ?? 0, texture)
      }
      const entry = textures.image(p.art, p.source, p.smooth)
      if (current?.art === p.art && sprite.texture !== Texture.EMPTY && sprite.texture === entry.texture)
        update(sprite.texture)
      else loading.push(entry.ready.then(update))
    }
    for (const [key, item] of this.sprites)
      if (!keep.has(key)) {
        this.sprites.delete(key)
        this.fading.delete(item.sprite)
        this.waterlines.release(item.sprite)
        item.sprite.destroy()
      }
    await Promise.all(loading)
  }
}
