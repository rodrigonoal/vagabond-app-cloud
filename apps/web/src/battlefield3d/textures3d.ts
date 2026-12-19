import * as THREE from 'three'

type CachedTexture = {
  texture: THREE.Texture
  ready: Promise<THREE.Texture>
  bytes: number
  canvas?: boolean
}

export class Textures3D {
  private cache = new Map<string, CachedTexture>()
  private used = new Set<string>()
  bytes = 0
  uploads = 0

  image(
    key: string,
    source?: () => Promise<HTMLCanvasElement> | HTMLCanvasElement,
    smooth = false,
    repeat = false,
  ): CachedTexture {
    const cacheKey = `${Number(smooth)}${Number(repeat)}:${key}`
    this.used.add(cacheKey)
    const existing = this.cache.get(cacheKey)
    if (existing) return existing

    const texture = new THREE.Texture()
    texture.colorSpace = THREE.SRGBColorSpace
    texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter
    texture.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter
    texture.generateMipmaps = smooth
    if (repeat) {
      texture.wrapS = THREE.RepeatWrapping
      texture.wrapT = THREE.RepeatWrapping
    } else {
      texture.wrapS = THREE.ClampToEdgeWrapping
      texture.wrapT = THREE.ClampToEdgeWrapping
    }

    const entry: CachedTexture = {
      texture,
      bytes: 0,
      canvas: !!source,
      ready: Promise.resolve(texture),
    }

    const bindImage = (img: HTMLImageElement | HTMLCanvasElement) => {
      if (this.cache.get(cacheKey) !== entry) return texture
      const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width
      const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height
      if (!w || !h) return texture
      texture.image = img
      texture.needsUpdate = true
      const size = w * h * 4
      this.bytes += size - entry.bytes
      entry.bytes = size
      this.uploads++
      return texture
    }

    if (source) {
      entry.ready = Promise.resolve()
        .then(() => source())
        .then((canvas) => bindImage(canvas))
    } else {
      const url = key.startsWith('http') || key.startsWith('data:') || key.startsWith('blob:') || key.startsWith('/')
        ? key
        : `/environment/${key}.png`
      entry.ready = new Promise<THREE.Texture>((resolve) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(bindImage(img))
        img.onerror = () => {
          console.warn('Battlefield texture unavailable', key.slice(0, 80))
          resolve(texture)
        }
        img.src = url
      })
    }

    this.cache.set(cacheKey, entry)
    return entry
  }

  async loaded() {
    await Promise.all(Array.from(this.cache.values(), entry => entry.ready))
  }

  beginSweep() {
    this.used.clear()
  }

  sweep() {
    for (const [key, entry] of this.cache) {
      if (this.used.has(key)) continue
      this.bytes -= entry.bytes
      entry.texture.dispose()
      this.cache.delete(key)
    }
  }

  destroy() {
    for (const entry of this.cache.values()) entry.texture.dispose()
    this.cache.clear()
    this.used.clear()
    this.bytes = 0
  }
}
