import { expect, test } from 'vitest'
import type { Portrait } from '@vagabond/domain/sprite'
import { miniature } from '../apps/web/src/art/miniature'
import { pixels, portraitHeight } from '../apps/web/src/art/pixels'

function cover(gear: Portrait, bestiary: boolean, east: boolean) {
  const image = new Map<number, string>()
  const marked = new Map<number, string>()
  const ctx = {
    canvas: { width: 96, height: portraitHeight },
    fillStyle: '', clearRect() {},
    fillRect(x: number, y: number) { image.set(96 * y + x, this.fillStyle) },
  }
  let paint = ''
  let chin = 0
  let wrist = 0
  const brush = pixels(ctx as unknown as CanvasRenderingContext2D, (_, __, color) => { paint = color })
  miniature({
    ...brush, bestiary,
    pose({ face, near, far }) {
      chin = brush.rise + face.chin
      wrist = brush.rise + (gear.left === 'focus' ? far.y : near.y)
    },
    weapon({ item }, x, y) {
      if (item === 'focus') marked.set(96 * (y + brush.rise) + (east ? 95 - x : x), paint)
    },
  }, gear)
  brush.finish(east)
  return {
    top: Math.floor(Math.min(...marked.keys()) / 96),
    bottom: Math.floor(Math.max(...marked.keys()) / 96),
    chin, wrist,
    obscured: [...marked].filter(([i, color]) => image.get(i) !== color).length,
    pixels: marked.size,
  }
}

test('Raijin holds the book below her chin without moving the approved Goblin grip', () => {
  for (const props of [{ left: 'focus' }, { right: 'focus' }] as const) {
    for (const east of [false, true]) {
      const goblin = cover({ ancestry: 'goblin', gender: 'masculine', ...props }, false, east)
      expect(goblin.top - goblin.chin).toBe(1)
      expect(goblin.bottom - goblin.wrist).toBe('left' in props ? -1 : 0)
      const raijin = cover({ ancestry: 'spark-kindled', gender: 'feminine', ...props }, false, east)
      expect(raijin.top - raijin.chin).toBe(3)
      expect(Math.abs(raijin.bottom - raijin.wrist)).toBeLessThanOrEqual(5)
      expect(raijin.obscured).toBe(0)
    }
  }
})

test('focus books sit lower and keep their illustrated cover in front of the grip', () => {
  for (const ancestry of ['goblin', 'human']) {
    for (const props of [{ left: 'focus' }, { right: 'focus' }, { right: 'focus', both: true }] as const) {
      const gear = { ancestry, gender: 'masculine', ...props } as const
      const printed = cover(gear, true, false)
      const player = cover(gear, false, false)
      expect(player.pixels).toBeGreaterThan(100)
      expect(player.top).toBeGreaterThan(printed.top)
      expect(player.obscured).toBe(0)
      expect(cover(gear, false, true)).toEqual(player)
    }
  }
})
