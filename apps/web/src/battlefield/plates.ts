import { Waterlines } from './immersion'
import { pixels } from '../sheet/GmCutaway'
import { coversActor } from './occlusion'
import type { Motion } from './motion'
import type { LightField } from './light-field'
import type { ActorBox, BattlefieldScene } from './scene'
import { Sprite, Texture, Container } from 'pixi.js'
import type { Textures } from './textures'

export type Plate = {
  key: string
  receiver?: number
  glow?: import('../sheet/gm-light-film').DecorativeLight
  silhouette?: string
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

type SnowEdge = { sprite:Sprite; across:number; down:number; width:number; id:number; cell:number }
type SpriteEntry = { art: string; sprite: Sprite; plate: Plate; bound: boolean; base?: Texture; mask?: ImageData }

function actorKeyId(key: string): number | undefined {
  let start = 0
  if (key.startsWith('actor')) start = 5
  else if (key.startsWith('reflection')) start = 10
  else if (key.startsWith('line')) start = 4
  else if (key.startsWith('sole')) start = 4
  else if (key.startsWith('cast')) start = 4
  else return undefined
  const slash = key.indexOf('/', start)
  const raw = slash === -1 ? key.slice(start) : key.slice(start, slash)
  if (!raw) return undefined
  const id = Number(raw)
  return Number.isInteger(id) ? id : undefined
}

export class Plates extends Container {
  private sprites = new Map<string, SpriteEntry>()
  private byActor = new Map<number, SpriteEntry[]>()
  private tallProps: SpriteEntry[] = []
  waterlines = new Waterlines()
  private fading = new Set<Sprite>()
  private lastFade = 0
  private edges?: SnowEdge[]

  snowEdges(placement: BattlefieldScene['placement']) {
    if (this.edges) return this.edges
    const edges: SnowEdge[] = []
    const props = new Map(placement.positioned.map(token => [token.id,token]))
    for (const {plate,sprite,mask} of this.sprites.values()) {
      if (!mask || !plate.receiver || plate.angle || plate.skew || plate.z <= 2) continue
      const prop = props.get(plate.receiver)
      if (!prop) continue
      const front = prop.y + (prop.height ?? 1) - 1
      const count = Math.min(16, Math.ceil(plate.w*6))
      for (let index=0;index<count;index++) {
        const across = (index+.5)/count
        const column = Math.floor(across*mask.width)
        let row = 0
        while (row<mask.height && mask.data[(row*mask.width+column)*4+3]<180) row++
        if (row>=mask.height*.78 || row+1>=mask.height) continue
        const half = Math.max(1,Math.floor(mask.width/(count*2)))
        const support = (row+1)*mask.width+column
        if (column<half || column+half>=mask.width || mask.data[(support-half)*4+3]<180 || mask.data[(support+half)*4+3]<180) continue
        const cell = front*65536+prop.x+Math.floor((plate.flip ? 1-across : across)*(prop.width ?? 1))
        edges.push({sprite,across,down:(row+1)/mask.height,width:plate.w/count,id:plate.receiver,cell})
        if (edges.length===256) break
      }
      if (edges.length===256) break
    }
    return this.edges = edges
  }

  actor(id: number) {
    return this.sprites.get('actor' + id)?.sprite
  }

  spriteFor(key: string) {
    return this.sprites.get(key)?.sprite
  }

  private movingCuts = new Map<number, number>()
  private field?: LightField
  retireTexture(texture: Texture) {
    this.field?.releasePose(texture)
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
    const items = this.byActor.get(id)
    if (!items) return
    const prefix = 'actor' + id
    for (const { sprite, plate } of items) {
      if (plate.key !== prefix && !plate.key.startsWith(prefix + '/')) continue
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
    const items = this.byActor.get(id)
    if (!items) return
    const exact = 'actor' + id
    const maskPrefix = exact + '/' + hand
    for (const item of items)
      if (item.plate.key === exact || item.plate.key.startsWith(maskPrefix)) item.sprite.visible = !hidden
  }

  travel(offsets: Map<number, Motion>, scene: BattlefieldScene, field?: LightField, bounds?: ReadonlyMap<number, ActorBox>) {
    this.movingCuts.clear()
    for (const [id, { attachment }] of scene.appearances) {
      if (!attachment || attachment.pose === 'reach') continue
      const parent = offsets.get(attachment.parent)
      if (parent) offsets.set(id, { ...parent, direction: 0 })
    }
    for (const [id, m] of offsets) {
      const items = this.byActor.get(id)
      if (!items) continue
      const look = scene.appearances.get(id)
      const mirror =
        m.progress < 1 && m.direction !== 0 && m.direction > 0 !== !!look?.east && !scene.placement.poses.get(id)?.long
      for (const { sprite, plate: p } of items) {
        const actor = p.key.charCodeAt(0) === 97 // 'a' for 'actor...'
        sprite.position.set(p.x + m.x, p.y + m.y + (actor ? m.depth : 0))
        if (actor) {
          const cut = Math.max(0, (p.cut ?? 0) + m.depth + m.lip)
          if (p.key.indexOf('/') === -1) this.movingCuts.set(id, cut)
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
    for (const { sprite, plate: p, mask } of this.tallProps) {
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
        if (mask) {
          const ink = bounds?.get(id)?.ink
          const center = ink ? ink.x + ink.width / 2 + m.x : other.x
          const feet = ink ? ink.y + ink.height + m.y + m.depth : other.y
          const padding = this.fading.has(sprite) ? .08 : 0
          if (!coversActor(p, mask, sprite.height, center, feet, (ink?.width ?? .54) + padding, ink?.height ?? .86)) continue
        }
        const strength = Math.min(
          1,
          Math.max(0, (p.w / 2 + margin - dx) * 3),
          Math.max(0, (sprite.height + .18 - dy) * 3),
        )
        const opacity = base*(1-.44*strength)
        if (opacity >= target) continue
        target = opacity
        const opening = field?.receivers.get(sprite)?.shader.resources.mixControl.uniforms.uOpening
        if (opening) {
          const ink = bounds?.get(id)?.ink
          const center = ink ? ink.x + ink.width / 2 + m.x : other.x
          const middle = ink ? ink.y + ink.height / 2 + m.y + m.depth : other.y - .42
          const across = (center - sprite.x) / Math.cos(p.skew ?? 0)
          opening[0] = sprite.anchor.x + across / (p.flip ? -p.w : p.w)
          opening[1] = sprite.anchor.y + (middle - sprite.y - across * Math.sin(p.skew ?? 0)) / sprite.height
          opening[2] = p.w / (.31 + (ink?.width ?? .54)*.5)
          opening[3] = sprite.height / (.26 + (ink?.height ?? .86)*.5)
        }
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

  async reconcile(plates: Plate[], textures: Textures, field?: LightField) {
    this.field = field
    const keep = new Set<string>()
    const loading: Promise<void>[] = []
    for (const p of plates) {
      keep.add(p.key)
      const current = this.sprites.get(p.key)
      // Only skip completed bindings. A newer revision must still await
      // any in-flight image, even if the original request is superseded.
      if (current && current.bound && samePlate(current.plate, p) && textures.retain(p.art)) continue
      const sprite = current?.sprite ?? this.addChild(new Sprite(Texture.EMPTY))
      const item = { art: p.art, sprite, plate: p, bound: false, base: undefined as Texture | undefined,
        mask: current?.plate.silhouette === p.silhouette ? current?.mask : undefined }
      this.sprites.set(p.key, item)
      if (p.silhouette && !item.mask) loading.push(pixels(p.silhouette).then(image => { item.mask = image }))
      const update = (texture: Texture) => {
        if (this.destroyed || this.sprites.get(p.key) !== item) return
        item.bound = true
        item.base = texture
        if (p.receiver !== undefined && p.silhouette && current?.bound && current.plate.silhouette === p.silhouette &&
          p.x === current.plate.x && p.y === current.plate.y && p.z === current.plate.z && p.flip === current.plate.flip &&
          p.w === current.plate.w && p.h === current.plate.h && p.skew === current.plate.skew && p.angle === current.plate.angle)
          field?.blendReceiver(p.receiver, sprite, current.art, texture, p.tint ?? 0xffffff, textures)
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
    this.byActor.clear()
    this.tallProps.length = 0
    for (const item of this.sprites.values()) {
      const id = actorKeyId(item.plate.key)
      if (id !== undefined) {
        let list = this.byActor.get(id)
        if (!list) {
          list = []
          this.byActor.set(id, list)
        }
        list.push(item)
      } else if (item.plate.key.startsWith('prop') && item.plate.z >= 2) {
        this.tallProps.push(item)
      }
    }
    await Promise.all(loading)
    this.edges = undefined
  }
}
