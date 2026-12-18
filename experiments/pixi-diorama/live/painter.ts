
import { Application, CanvasSource, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import { gelFilter } from './gel'

type Stamp = (row: number, col: number, x: number, y: number, width: number, height?: number,
  angle?: number, mirror?: boolean, alpha?: number) => void
export type Paint = (draw: Stamp) => void

type Counts = {
  actors: number; gels: number; uploaded: number; actorHits: number; effects: number; cels: number; submissions: number; pixels: number
}
type Ink = { texture: Texture; width: number; height: number }
type Job = { canvas: HTMLCanvasElement; paint: (tile: Container) => void; fallback: () => void }

const tileLimit = 1536
function rgbaEqual(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  if (a.length !== b.length) return false
  return a.every((value, i) => value === b[i])
}

export async function createPainter(count: Counts, contextLost: () => void) {
  const app = new Application()
  const canvas = document.createElement('canvas')
  await app.init({
    canvas, width: 1, height: 1, resolution: 1, backgroundAlpha: 0,
    preference: 'webgl', antialias: false, autoStart: false,
  })
  app.stop()
  const root = app.stage
  const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
  if (!gl) {
    app.destroy()
    throw Error('A WebGL context is required for the live pilot')
  }
  const graphics = gl
  const queue = new Map<HTMLCanvasElement, Job>()
  const actors = new Map<HTMLCanvasElement, Ink & { pixels: Uint8ClampedArray; material?: string }>()
  const frames = new Map<number, Texture>()
  let sheet: Texture | undefined
  const filters = new Map<number, ReturnType<typeof gelFilter>>()
  let scheduled = 0
  let lost = false

  const cleanup = new MutationObserver(records => {
    if (!records.some(record => record.removedNodes.length)) return
    for (const [source, ink] of actors) if (!source.isConnected) {
      ink.texture.destroy(true)
      actors.delete(source)
    }
  })
  cleanup.observe(document.body, { childList: true, subtree: true })

  function fail() {
    if (lost) return
    lost = true
    cleanup.disconnect()
    cancelAnimationFrame(scheduled)
    for (const job of queue.values()) job.fallback()
    queue.clear()
    contextLost()
  }
  canvas.addEventListener('webglcontextlost', fail, { once: true })

  function flush() {
    scheduled = 0
    if (lost) return
    const jobs = [...queue.values()].filter(job => job.canvas.isConnected)
    queue.clear()
    try {
      let x = 0, y = 0, row = 0, width = 0
      let batch: { job: Job; x: number; y: number }[] = []
      const render = () => {
        if (!batch.length) return
        app.renderer.resize(width, y + row)
        app.render()
        if (graphics.getError() !== graphics.NO_ERROR) throw Error('WebGL draw failed')
        for (const { job, x, y } of batch) {
          const ctx = job.canvas.getContext('2d')!
          const { width, height } = job.canvas
          ctx.save()
          ctx.resetTransform()
          ctx.globalCompositeOperation = 'copy'
          ctx.drawImage(canvas, x, y, width, height, 0, 0, width, height)
          ctx.restore()
        }
        count.submissions++
        count.pixels += width * (y + row)
        for (const child of root.removeChildren()) child.destroy({ children: true })
        batch = []
        x = y = row = width = 0
      }
      for (const job of jobs) {
        const { width: w, height: h } = job.canvas
        if (!w || !h || w > tileLimit || h > tileLimit) { job.fallback(); continue }
        if (x + w > tileLimit) { x = 0; y += row; row = 0 }
        if (y + h > tileLimit) render()
        const tile = new Container({ x, y })
        const clip = new Graphics().rect(x, y, w, h).fill(0xffffff)
        root.addChild(clip, tile)
        tile.mask = clip
        job.paint(tile)
        batch.push({ job, x, y })
        width = Math.max(width, x + w)
        x += w
        row = Math.max(row, h)
      }
      render()
    } catch (error) {
      for (const job of jobs) job.fallback()
      fail()
      console.warn('Live battlefield draw fallback', error)
    }
  }

  function post(job: Job) {
    queue.set(job.canvas, job)
    scheduled ||= requestAnimationFrame(flush)
  }

  function texture(input: HTMLCanvasElement) {
    const source = new CanvasSource({ resource: input, scaleMode: 'nearest' })
    return new Texture({ source })
  }

  function actor(output: HTMLCanvasElement, kind: 'actor' | 'emission', material?: string, fallback = () => {},
    frame?: ImageData) {
    if (lost || !output.width || !output.height) return false
    const { width, height } = output
    const image = frame ?? output.getContext('2d')!.getImageData(0, 0, width, height)
    let cached = actors.get(output)
    if (cached && cached.width === width && cached.height === height && cached.material === material &&
        rgbaEqual(cached.pixels, image.data)) {
      count.actorHits++
      // The application has just drawn these same pixels at their native
      // size. No new upload or atlas submission is needed for them.
      if (!material) return true
    } else {
      cached?.texture.destroy(true)
      const input = document.createElement('canvas')
      input.width = width
      input.height = height
      input.getContext('2d')!.putImageData(image, 0, 0)
      cached = { width, height, texture: texture(input), pixels: image.data, material }
      actors.set(output, cached)
      count.uploaded++
    }
    const ink = cached.texture
    if (kind === 'actor') count.actors++
    if (material) count.gels++
    post({ canvas: output, fallback, paint(tile) {
      const sprite = new Sprite(ink)
      if (material) {
        const variant = material === 'ochre-jelly' || material === 'ooze-blood' ? 1 :
          material === 'titio-geleia' ? 2 : material === 'carrion-clump' ? 3 : material === 'ooze-quicksilver' ? 4 : 0
        let filter = filters.get(variant)
        if (!filter) {
          filter = gelFilter(variant)
          filters.set(variant, filter)
        }
        sprite.filters = [filter]
      }
      tile.addChild(sprite)
    } })
    return true
  }

  function effect(output: HTMLCanvasElement, atlas: HTMLCanvasElement, paint: Paint) {
    if (lost) return false
    sheet ??= texture(atlas)
    const calls: Parameters<Stamp>[] = []
    paint((...args) => calls.push(args))
    count.effects++
    count.cels += calls.length
    const canvas2d = () => {
      const ctx = output.getContext('2d')!
      ctx.clearRect(0, 0, output.width, output.height)
      for (const [row, col, x, y, w, h = w, angle = 0, mirror = false, alpha = 1] of calls) {
        ctx.save()
        ctx.translate(Math.round(x), Math.round(y))
        ctx.rotate(angle)
        ctx.scale(mirror ? -1 : 1, 1)
        ctx.globalAlpha = alpha
        ctx.drawImage(atlas, col * 96, row * 96, 96, 96,
          -Math.round(w / 2), -Math.round(h / 2), Math.round(w), Math.round(h))
        ctx.restore()
      }
    }
    post({ canvas: output, fallback: canvas2d, paint(tile) {
      for (const [row, col, x, y, w, h = w, angle = 0, mirror = false, alpha = 1] of calls) {
        const index = row * 32 + col
        let cel = frames.get(index)
        if (!cel) {
          cel = new Texture({ source: sheet!.source, frame: new Rectangle(col * 96, row * 96, 96, 96) })
          frames.set(index, cel)
        }
        const stamp = new Container({ x: Math.round(x), y: Math.round(y), rotation: angle })
        const sprite = new Sprite({ texture: cel, x: -Math.round(w / 2), y: -Math.round(h / 2), alpha })
        sprite.width = Math.round(w)
        sprite.height = Math.round(h)
        stamp.scale.x = mirror ? -1 : 1
        stamp.addChild(sprite)
        tile.addChild(stamp)
      }
    } })
    return true
  }
  function memory() {
    const atlasBytes = sheet ? sheet.width * sheet.height * 4 : 0
    const actorBytes = [...actors.values()].reduce((total, ink) => total + ink.width * ink.height * 4, 0)
    return { actorTextures: actors.size, actorBytes, atlasBytes, targetBytes: canvas.width * canvas.height * 4 }
  }
  return { actor, effect, memory }
}
export type PixiPainter = Awaited<ReturnType<typeof createPainter>>
