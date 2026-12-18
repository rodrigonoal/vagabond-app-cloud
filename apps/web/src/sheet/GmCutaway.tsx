import { memo, useEffect, useRef } from 'react'
import { reliefIndex, type GmReliefCell, type ReliefIndex } from '@vagabond/domain/gm-relief'
import { cutFace, cutFloor, paintCut, paintRise, rise, span } from './gm-cutaway'
import type { Ground } from './GmRelief'

const plates = new Map<string, Promise<ImageData>>()
export function pixels(id: string) {
  let result = plates.get(id)
  if (!result) {
    const source = new Image()
    source.src = '/environment/' + id + '.png'
    result = source
      .decode()
      .then(() => {
        const sample = document.createElement('canvas')
        sample.width = source.naturalWidth
        sample.height = source.naturalHeight
        const ctx = sample.getContext('2d')!
        ctx.drawImage(source, 0, 0)
        return ctx.getImageData(0, 0, sample.width, sample.height)
      })
      .catch((error) => {
        plates.delete(id)
        throw error
      })
    plates.set(id, result)
  }
  return result
}

type Part = {
  surface?: import('@vagabond/domain/gm-table').GmSurface
  cells: GmReliefCell[]
  at: ReliefIndex
  shift: Ground['shift']
}
function Cut({ cells, at, shift, surface }: Part) {
  const ref = useRef<HTMLCanvasElement>(null)
  const xs = cells.map((c) => c.x),
    ys = cells.map((c) => c.y)
  const x = Math.min(...xs),
    y = Math.min(...ys) - 3
  const w = Math.max(...xs) + 3 - x,
    h = Math.max(...ys) + 3 - y
  useEffect(() => {
    const canvas = ref.current!
    delete canvas.dataset.painted
    let stale = false
    const sources = new Set(cells.flatMap((c) => [cutFace(c), cutFloor(c, surface, at)]))
    Promise.all([...sources].map(async (id) => [id, await pixels(id)] as const))
      .then((loaded) => {
        if (stale) return
        const plates = new Map(loaded)
        const ctx = canvas.getContext('2d')!
        const image = ctx.createImageData(canvas.width, canvas.height)
        // Continue a channel below a crossing only when both banks agree.
        // This underlay never enters the board's mechanical relief index.
        const cuts = cells.filter((c) => shift(c) < 0)
        const atCut = reliefIndex(cuts)
        const offsets = new Map<number, number>()
        for (const deck of cells) {
          if (deck.material !== 'bridge' || shift(deck) <= 0) continue
          for (const [dx, dy] of [
            [0, 1],
            [1, 0],
          ]) {
            const a = atCut(deck.x - dx, deck.y - dy)
            const b = atCut(deck.x + dx, deck.y + dy)
            if (!a || !b || a.level !== b.level || a.material !== b.material || a.walkable !== b.walkable) continue
            cuts.push({ ...a, x: deck.x, y: deck.y })
            offsets.set(deck.y * 64 + deck.x, shift(a))
            break
          }
        }
        const channel = offsets.size ? reliefIndex(cuts) : at
        const bottom: Ground['shift'] = (p) => offsets.get(p.y * 64 + p.x) ?? shift(p)
        for (const c of cuts) {
          paintCut(
            image,
            c,
            channel,
            x * span,
            y * rise,
            plates.get(cutFace(c))!,
            plates.get(cutFloor(c, surface, at))!,
            bottom,
            surface,
          )
        }
        for (const c of cells) {
          if (shift(c) <= 0) continue
          paintRise(
            image,
            c,
            at,
            x * span,
            y * rise,
            plates.get(cutFace(c))!,
            plates.get(cutFloor(c, surface, at))!,
            shift,
            surface,
          )
        }
        ctx.putImageData(image, 0, 0)
        canvas.dataset.painted = 'true'
      })
      .catch(() => {
        if (!stale) canvas.dataset.painted = 'failed'
      })
    return () => {
      stale = true
    }
  }, [cells, at, x, y, shift, surface])
  const col = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'
  const row = (n: number) => 'calc(var(--gm-row) * ' + n + ')'
  return (
    <canvas
      className="gm-cutaway"
      ref={ref}
      width={w * span}
      height={h * rise}
      style={{ left: col(x), top: row(y), width: col(w), height: row(h) }}
    />
  )
}

// The largest possible board is 30 x 30. A single cropped backing store
// keeps the shared lip between a bridge and a trench intact across rows.
export function paintedRelief(c: GmReliefCell) {
  return c.level !== 0 || !!c.trim
}
export function reliefChunks(cells:Part["cells"],surface:Part["surface"],bridges=false) {
  const chunks = new Map<number, GmReliefCell[]>()
  for (const c of cells)
    if (paintedRelief(c) || (bridges && c.material==='bridge')) {
      const id = Math.floor(c.y / 12) * 64 + Math.floor(c.x / 12)
      if (!chunks.has(id)) chunks.set(id, [])
      // A sealed gap has no floor material of its own. Break through the host surface.
      const material =
        surface === 'planks' || surface === 'wood'
          ? 'timber'
          : surface === 'snow' || surface === 'ice' || surface === 'frost'
            ? 'ice'
            : surface === 'grass' || surface === 'dirt'
              ? 'earth'
              : surface === 'sand'
                ? 'sand'
                : surface === 'cobblestone'
                  ? 'stone'
                  : 'rock'
      chunks.get(id)!.push(c.material === 'gap' ? { ...c, material } : c)
    }
  return chunks
}

export const GmCutaway = memo(function GmCutaway({ cells, at, shift, surface }: Part) {
  const chunks = reliefChunks(cells,surface)
  return (
    <>
      {[...chunks]
        .sort(([a], [b]) => a - b)
        .map(([id, part]) => (
          <Cut key={id} at={at} shift={shift} surface={surface} cells={part.sort((a, b) => a.y - b.y || a.x - b.x)} />
        ))}
    </>
  )
})
