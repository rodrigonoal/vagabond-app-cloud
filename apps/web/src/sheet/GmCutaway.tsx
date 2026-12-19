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
export function cutBounds(cells: Part['cells']) {
  const xs = cells.map((c) => c.x),
    ys = cells.map((c) => c.y)
  const x = Math.min(...xs),
    y = Math.min(...ys) - 3
  const w = Math.max(...xs) + 3 - x,
    h = Math.max(...ys) + 3 - y
  return { x, y, w, h }
}

export async function paintRelief(canvas: HTMLCanvasElement, { cells, at, shift, surface }: Part, flat = false) {
  const { x, y } = cutBounds(cells)
  const sources = new Set(cells.flatMap((cell) => [cutFace(cell), cutFloor(cell, surface, at)]))
  const plates = new Map(await Promise.all([...sources].map(async (id) => [id, await pixels(id)] as const)))
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(canvas.width, canvas.height)
  const ordered = [...cells].sort((first, second) => first.y - second.y || first.x - second.x)
  const recessed = (cell: GmReliefCell) => flat ? cell.level < 0 || cell.trim === 'dip' : shift(cell) < 0
  const cuts = ordered.filter(recessed)
  const atCut = reliefIndex(cuts)
  const offsets = new Map<number, number>()
  for (const deck of ordered) {
    if (deck.material !== 'bridge' || shift(deck) <= 0) continue
    for (const [dx, dy] of [[0, 1], [1, 0]]) {
      const first = atCut(deck.x - dx, deck.y - dy)
      const second = atCut(deck.x + dx, deck.y + dy)
      if (!first || !second || first.level !== second.level || first.material !== second.material || first.walkable !== second.walkable) continue
      cuts.push({ ...first, x: deck.x, y: deck.y })
      offsets.set(deck.y * 64 + deck.x, shift(first))
      break
    }
  }
  const channel = offsets.size ? reliefIndex(cuts) : at
  const bottom: Ground['shift'] = (point) => offsets.get(point.y * 64 + point.x) ?? shift(point)
  for (const cell of cuts) {
    paintCut(image, cell, channel, x * span, y * rise, plates.get(cutFace(cell))!, plates.get(cutFloor(cell, surface, at))!, bottom, surface)
  }
  for (const cell of ordered) {
    if (recessed(cell)) continue
    paintRise(image, cell, at, x * span, y * rise, plates.get(cutFace(cell))!, plates.get(cutFloor(cell, surface, at))!, shift, surface)
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

function Cut({ cells, at, shift, surface }: Part) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { x, y, w, h } = cutBounds(cells)
  useEffect(() => {
    const canvas = ref.current!
    delete canvas.dataset.painted
    let stale = false
    const buffer = document.createElement('canvas')
    buffer.width = canvas.width
    buffer.height = canvas.height
    paintRelief(buffer, { cells, at, shift, surface })
      .then(() => {
        if (stale) return
        const ctx = canvas.getContext('2d')!
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(buffer, 0, 0)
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
          <Cut key={id} at={at} shift={shift} surface={surface} cells={part} />
        ))}
    </>
  )
})
