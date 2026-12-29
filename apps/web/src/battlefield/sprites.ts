import { DataTexture, LinearFilter, NearestFilter, SRGBColorSpace, Texture, Vector2 } from 'three'

// Pixel rectangles share a GPU texture. Cropping a pose or selecting an atlas
// frame must never modify the UVs of another actor using the same artwork.
export class SpriteFrame {
  readonly map: Texture<{ width: number; height: number }>
  readonly x: number
  readonly y: number
  readonly width: number
  height: number

  constructor(map: SpriteFrame['map'], x: number, y: number, width: number, height: number) {
    this.map = map
    this.x = x
    this.y = y
    this.width = width
    this.height = height
  }

  static from(image: HTMLImageElement | HTMLCanvasElement | ImageBitmap, smooth = false) {
    const map = new Texture(image)
    // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap uploads.
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) map.flipY = false
    map.colorSpace = SRGBColorSpace
    map.minFilter = map.magFilter = smooth ? LinearFilter : NearestFilter
    map.generateMipmaps = false
    map.needsUpdate = true
    return new SpriteFrame(map, 0, 0, image.width, image.height)
  }

  static readonly white = new SpriteFrame(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), 0, 0, 1, 1)
  idle = false
  disposed = false
  dispose() {
    this.disposed = true
    this.map.dispose()
  }
}
SpriteFrame.white.map.needsUpdate = true

// Animation state in projected cells. The scene uses a mesh per persistent
// plate and streams small transient quads into one Three.js buffer.
export class ProjectedSprite {
  position = new Vector2()
  anchor = new Vector2()
  scale = new Vector2(1, 1)
  skew = 0
  rotation = 0
  zIndex = 0
  alpha = 1
  tint: number | string = 0xffffff
  additive = false
  visible = true
  destroyed = false

  texture: SpriteFrame
  private pool?: Set<ProjectedSprite>
  constructor(texture = SpriteFrame.white, pool?: Set<ProjectedSprite>) {
    this.texture = texture
    this.pool = pool
    pool?.add(this)
  }
  get x() { return this.position.x }
  set x(value: number) { this.position.x = value }
  get y() { return this.position.y }
  set y(value: number) { this.position.y = value }
  get width() { return Math.abs(this.scale.x) * this.texture.width }
  get height() { return Math.abs(this.scale.y) * this.texture.height }

  get a() { return Math.cos(this.rotation + this.skew) * this.scale.x }
  get b() { return Math.sin(this.rotation + this.skew) * this.scale.x }
  get c() { return -Math.sin(this.rotation) * this.scale.y }
  get d() { return Math.cos(this.rotation) * this.scale.y }

  destroy() {
    this.destroyed = true
    this.pool?.delete(this)
  }
}
