import { Texture } from 'pixi.js'

// A board owns its textures. Share decoded images across instances through
// the browser cache, never retain an actor in a process-wide Pixi cache.
export class Textures {
  private entries = new Map<string,Promise<Texture>>()
  private disposed = false
  bytes = 0

  image(name:string) {
    const cached = this.entries.get(name)
    if(cached) return cached
    const source = new Image()
    source.src = '/environment/'+name+'.png'
    const ready = source.decode().then(()=>{
      if(this.disposed) throw new DOMException('Board closed','AbortError')
      const texture = Texture.from(source,true)
      texture.source.scaleMode = 'nearest'
      this.bytes += source.naturalWidth*source.naturalHeight*4
      return texture
    })
    this.entries.set(name,ready)
    return ready
  }

  destroy() {
    this.disposed = true
    for(const entry of this.entries.values()) void entry.then(t=>t.destroy(true),()=>{})
    this.entries.clear()
  }
}
