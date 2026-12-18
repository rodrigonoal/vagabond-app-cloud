import { pixels } from '../sheet/GmCutaway'
import { marginX } from '../sheet/gm-perimeter'
import type { BattlefieldScene } from './scene'
import { paint, type Plate } from './plates'

type Fixture = BattlefieldScene['placement']['positioned'][number]
export function runs(scene: BattlefieldScene, plates: Plate[], token: Fixture, row: number, z: number) {
  const { id, x, y, width = 1, height = 1, scenery } = token
  const {
    pitch,
    placement: { masonry },
    columns,
  } = scene
  const near = (dx: number, dy: number) => x + dx + ',' + (y + dy)
  const key = 'span' + id
  const rail = scenery === 'tracks' || scenery === 'engine'
  const deck =
    scenery === 'deck' ||
    ((scenery === 'bridge' || scenery === 'footbridge') &&
      [near(-1, 0), near(width, 0), near(0, -1), near(0, height)].some((p) => masonry.decks.has(p)))
  if (rail || deck) {
    const outside = rail && scene.surroundings === 'station'
    const left = outside && x === 0 ? marginX : 0
    const span = width + left + (outside && x + width === columns ? marginX : 0)
    const art = rail ? 'tracks' : 'deck'
    const tile = rail ? 3 : 1
    const make = async () => {
      const img = await pixels(art)
      const src = paint(img.width, img.height)
      src.putImageData(img, 0, 0)
      const target = paint(
        Math.round((span * img.width) / tile),
        rail ? img.height : Math.ceil(height * pitch * img.width),
      )
      target.fillStyle = target.createPattern(src.canvas, 'repeat')!
      target.fillRect(0, 0, target.canvas.width, target.canvas.height)
      return target.canvas
    }
    plates.push({
      key,
      art: [art, span, height, pitch].join('/'),
      x: x - left,
      y: row * pitch,
      ay: 0,
      w: span,
      h: height * pitch,
      z: -4.6,
      source: make,
    })
    return scenery !== 'engine'
  }
  if (scenery !== 'fence' && scenery !== 'palisade') return false
  const [west, east, north, south] = [near(-1, 0), near(1, 0), near(0, -1), near(0, 1)].map((k) => masonry.rails.has(k))
  if (!west && !east && !north && !south) return false
  plates.push({
    key,
    art: ['join', west, east, north, south, width, height].join('/'),
    x,
    y: row * pitch,
    ay: 0,
    w: width,
    h: height * pitch,
    z,
    source: async () => {
      const w = width * 80,
        h = Math.ceil(height * 80 * pitch)
      const ctx = paint(w, h)
      ctx.imageSmoothingEnabled = false
      for (const name of ['palisade', 'fence']) {
        const side = name === 'palisade'
        if (side ? !north && !south : !east && !west) continue
        const data = await pixels(name),
          src = paint(data.width, data.height)
        src.putImageData(data, 0, 0)
        const pw = side ? (h * 1.32 * data.width) / data.height : w * 1.22
        const ph = side ? h * 1.32 : (pw * data.height) / data.width
        ctx.drawImage(
          src.canvas,
          side ? w * 0.32 : w * (west && east ? -0.01 : west ? -0.37 : 0.15),
          side ? h * (north && south ? -0.04 : north ? -0.48 : 0.15) : h * 0.99 - ph,
          pw,
          ph,
        )
      }
      return ctx.canvas
    },
  })
  return true
}
