
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { masonryLayout } from '../../../apps/web/src/sheet/GmMasonry'
import type { Paint, PixiPainter } from './painter'

type Mode = 'current' | 'optimized' | 'pixi'
const key = 'experimental-live-battlefield-renderer'
const requested = new URLSearchParams(location.search).get('battlefield')
let mode: Mode = 'current'
try {
  const selection = requested ?? sessionStorage.getItem(key) ?? localStorage.getItem(key)
  if (selection === 'optimized' || selection === 'pixi') mode = selection
  if (requested === 'current' || requested === 'optimized' || requested === 'pixi') {
    sessionStorage.setItem(key, mode)
    localStorage.setItem(key, mode)
  }
} catch {
  if (requested === 'optimized' || requested === 'pixi') mode = requested
}
document.documentElement.dataset.liveBattlefield = mode

const counters = {
  layoutsBuilt: 0, layoutHits: 0, cameraPreviews: 0, cameraCommits: 0, actors: 0, gels: 0,
  uploaded: 0, actorHits: 0, effects: 0, cels: 0, submissions: 0, pixels: 0,
}
let painter: PixiPainter | undefined
let pending = false
let status = mode === 'pixi' ? 'waiting for a map' : 'native'
Object.defineProperty(window, 'liveBattlefield', { value: () => ({ mode, status, ...counters, textureMemory: painter?.memory() }) })
export const optimize = () => mode !== 'current'

export function warmPixi() {
  if (mode !== 'pixi' || pending) return
  pending = true
  status = 'initializing'
  void import('./painter').then(async ({ createPainter }) => {
    painter = await createPainter(counters, () => { status = 'WebGL lost; native fallback' })
    status = 'WebGL'
    // Actors painted while WebGL was starting still belong to the same map.
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>(
      '.gm-grid[data-diorama] > .gm-marker > :is(canvas.pixel-sprite,canvas.gm-hand-emission)',
    )) commitActor(canvas, canvas.classList.contains('gm-hand-emission') ? 'emission' : 'actor')
  }).catch((error: unknown) => {
    status = 'WebGL unavailable; native fallback'
    console.warn('Live battlefield PixiJS fallback', error)
  })
}

export function commitActor(canvas: HTMLCanvasElement, kind: 'actor' | 'emission' = 'actor') {
  if (mode !== 'pixi' || canvas.dataset.liveGel || !canvas.closest('.gm-grid[data-diorama]')) return
  warmPixi()
  painter?.actor(canvas, kind)
}

export function commitGel(canvas: HTMLCanvasElement, profile: string, frame: ImageData, fallback: () => void) {
  delete canvas.dataset.liveGel
  if (mode !== 'pixi' || !canvas.closest('.gm-grid[data-diorama]')) return false
  warmPixi()
  if (!painter?.actor(canvas, 'actor', profile, fallback, frame)) return false
  canvas.dataset.liveGel = 'true'
  return true
}

export function drawCels(canvas: HTMLCanvasElement, atlas: HTMLCanvasElement, paint: Paint) {
  return mode === 'pixi' && painter?.effect(canvas, atlas, paint) === true
}

type Layout = typeof masonryLayout
type Tokens = Parameters<Layout>[0]
type MasonryToken = Tokens[number]
function contributes(t: MasonryToken) {
  return t.kind === 'object' || t.surface || t.scenery
}

function geometryKey(t: MasonryToken, moving: Map<number, GmPoint> | undefined) {
  const point = moving?.get(t.id) ?? t
  return [
    t.id, t.kind, point.x, point.y, t.width ?? 1, t.height ?? 1,
    t.footprint, t.scenery, t.surface, !!t.spellIce, t.terrain, t.symbol, t.mapRole, t.doorway,
  ]
}

// One persistent cache per live board. The layout builder still receives
// the original token array. Its relevant inputs determine invalidation.
export function cacheMasonry() {
  let last: string | undefined
  let cached: ReturnType<Layout>
  return (calculate: Layout, tokens: Tokens, moving: Map<number, GmPoint> | undefined,
    stoneWalls: boolean, surface: boolean) => {
    if (!optimize()) {
      counters.layoutsBuilt++
      return calculate(tokens, moving, stoneWalls, surface)
    }
    const next = JSON.stringify([stoneWalls, surface, ...tokens.filter(contributes).map(t => geometryKey(t, moving))])
    if (next === last) {
      counters.layoutHits++
      return cached
    }
    counters.layoutsBuilt++
    cached = calculate(tokens, moving, stoneWalls, surface)
    last = next
    return cached
  }
}

type Zoom = (value: number, anchor?: GmPoint, start?: GmPoint) => void
export function attachCameraPreview(viewport: HTMLElement, board: HTMLElement, zoom: number, commit: Zoom) {
  let animation = 0
  let timer = 0
  let next = zoom
  let dx = 0
  let dy = 0
  let anchor: GmPoint | undefined
  let bounds: DOMRect | undefined
  const transform = () => {
    animation = 0
    board.style.transformOrigin = '0 0'
    board.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + next / zoom + ')'
    counters.cameraPreviews++
  }
  const clear = () => {
    cancelAnimationFrame(animation)
    clearTimeout(timer)
    animation = 0
    timer = 0
    board.style.removeProperty('transform')
    board.style.removeProperty('transform-origin')
  }
  const finish = () => {
    const ratio = next / zoom
    const location = board.getBoundingClientRect()
    // Scrolling can move the board during a burst. Recover the layout origin
    // using the transform that actually reached the last paint.
    const style = board.style.transform ? new DOMMatrix(getComputedStyle(board).transform) : new DOMMatrix()
    const left = location.left - style.e
    const top = location.top - style.f
    const start = anchor && { x: left + (anchor.x - left - dx) / ratio, y: top + (anchor.y - top - dy) / ratio }
    clear()
    bounds = undefined
    counters.cameraCommits++
    commit(next, anchor, start)
    dx = dy = 0
    next = zoom
  }
  const wheel = (event: WheelEvent) => {
    if (!event.deltaY || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1
    const steps = Math.max(-1, Math.min(1, event.deltaY * units / 100))
    const value = Math.min(2.5, Math.max(Math.min(.2, zoom), next * 1.15 ** -steps))
    if (value === next) return
    bounds ??= board.getBoundingClientRect()
    anchor = { x: event.clientX, y: event.clientY }
    const factor = value / next
    dx = (anchor.x - bounds.left) * (1 - factor) + dx * factor
    dy = (anchor.y - bounds.top) * (1 - factor) + dy * factor
    next = value
    if (!animation) animation = requestAnimationFrame(transform)
    clearTimeout(timer)
    timer = window.setTimeout(finish, 100)
  }
  viewport.addEventListener('wheel', wheel, { passive: false })
  return () => {
    clear()
    viewport.removeEventListener('wheel', wheel)
  }
}
