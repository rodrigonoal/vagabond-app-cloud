import { Texture } from 'pixi.js'

type Entry = { ready: Promise<Texture>; texture?: Texture; used: number }

// A board owns its textures. An asset remains resident while any plate
// references it. A small grace period covers rapid flips and undo.
export class Textures {
  private entries = new Map<string, Entry>()
  private disposed = false
  private revision = 0
  bytes = 0
  uploads = 0

  image(name: string, make?: () => Promise<HTMLCanvasElement> | HTMLCanvasElement, smooth = false): Entry {
    const cached = this.entries.get(name)
    if (cached) {
      cached.used = this.revision
      return cached
    }
    const decode = async () => {
      if (make) return make()
      const image = new Image()
      image.src = name.startsWith('data:image/') ? name : '/environment/' + name + '.png'
      await image.decode()
      return image
    }
    const entry: Entry = {
      used: this.revision,
      ready: decode()
        .then((source) => {
          if (this.disposed || this.entries.get(name) !== entry) throw new DOMException('Board closed', 'AbortError')
          const texture = Texture.from(source, true)
          texture.source.scaleMode = smooth ? 'linear' : 'nearest'
          this.bytes += texture.width * texture.height * 4
          this.uploads++
          entry.texture = texture
          return texture
        })
        .catch((error) => {
          if (this.entries.get(name) === entry) this.entries.delete(name)
          throw error
        }),
    }
    this.entries.set(name, entry)
    return entry
  }

  discardPending(name: string) {
    if (!this.entries.get(name)?.texture) this.entries.delete(name)
  }

  retain(name: string) {
    const entry = this.entries.get(name)
    if (entry) entry.used = this.revision
    return entry?.ready
  }

  sweep() {
    let reserve = 8 * 1024 * 1024
    const expired = [...this.entries].filter(([, entry]) => entry.used < this.revision - 2 && entry.texture)
    expired.sort(([, left], [, right]) => right.used - left.used)
    for (const [name, entry] of expired) {
      const texture = entry.texture!
      const bytes = texture.width * texture.height * 4
      if (entry.used >= this.revision - 12 && bytes <= reserve && (name.startsWith('film') || name.includes('/receiver/'))) {
        reserve -= bytes
        continue
      }
      this.bytes -= bytes
      texture.destroy(true)
      this.entries.delete(name)
    }
    this.revision++
  }

  destroy() {
    this.disposed = true
    for (const entry of this.entries.values()) entry.texture?.destroy(true)
    this.entries.clear()
  }
}
