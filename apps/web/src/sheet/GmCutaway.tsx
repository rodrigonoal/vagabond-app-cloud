import { memo, useEffect, useRef } from 'react'
import type { GmReliefCell, ReliefIndex } from '@vagabond/domain/gm-relief'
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
function Cut({ cells, at, shift }: Part) {
  const ref = useRef<HTMLCanvasElement>(null)
  const xs = cells.map((c) => c.x),
    ys = cells.map((c) => c.y)
  const x = Math.min(...xs),
    y = Math.min(...ys) - 2
  const w = Math.max(...xs) + 1 - x,
    h = Math.max(...ys) + 3 - y
  useEffect(() => {
    const canvas = ref.current!
    delete canvas.dataset.painted
    let stale = false
    const sources = cells.map((c) =>
      Promise.all([pixels(cutFace(c)), pixels(c.material === 'earth' && c.level >= 0 ? 'pasture' : cutFloor(c))]),
    )
    Promise.all(sources)
      .then((images) => {
        if (stale) return
        const ctx = canvas.getContext('2d')!
        const image = ctx.createImageData(canvas.width, canvas.height)
        cells.forEach((c, i) => {
          const paint = c.level < 0 || c.trim === 'dip' ? paintCut : paintRise
          paint(image, c, at, x * span, y * rise, images[i][0], images[i][1], shift)
        })
        ctx.putImageData(image, 0, 0)
        canvas.dataset.painted = 'true'
      })
      .catch(() => {
        if (!stale) canvas.dataset.painted = 'failed'
      })
    return () => {
      stale = true
    }
  }, [cells, at, x, y, shift])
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

// Bound the backing store even for scattered edits on a large board.
export function paintedRelief(c: GmReliefCell) {
  return c.level < 0 || c.trim === 'dip' || ((c.level > 0 || c.trim === 'rise') && c.material !== 'bridge')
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
          <Cut key={id} at={at} shift={shift} cells={part.sort((a, b) => a.y - b.y || a.x - b.x)} />
        ))}
    </>
  )
})
