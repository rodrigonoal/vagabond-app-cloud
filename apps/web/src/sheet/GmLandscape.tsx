import { useId } from 'react'
import { continueContour, extent } from './gm-perimeter'
import { washes } from './gm-environment'
import type { GmSurface } from '@vagabond/domain/gm-table'
import type { masonryLayout } from './GmMasonry'

type Layout = ReturnType<typeof masonryLayout>
type Board = { columns: number; rows: number; surface?: GmSurface; extended?: boolean }
type Point = [number, number]

// Trace only the exposed sides of the union, including inner loops. Round
// joins between consecutive cell centres without changing any footprint.
export function outline(
  w: number,
  h: number,
  inside: (x: number, y: number) => boolean,
  soft = false,
  extension?: 'straight' | 'organic',
) {
  const edges = new Map<number, number[]>()
  function edge(a: number, b: number) {
    const run = edges.get(a)
    if (run) run.push(b)
    else edges.set(a, [b])
  }
  const stride = w + 1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue
      const a = y * stride + x,
        b = a + stride
      if (!y || !inside(x, y - 1)) edge(a, a + 1)
      if (x === w - 1 || !inside(x + 1, y)) edge(a + 1, b + 1)
      if (y === h - 1 || !inside(x, y + 1)) edge(b + 1, b)
      if (!x || !inside(x - 1, y)) edge(b, a)
    }
  let d = ''
  for (const start of edges.keys()) {
    let v = start
    let points: Point[] = []
    do {
      const next = edges.get(v)!
      points.push([v % stride, Math.floor(v / stride)])
      const last = v
      v = next.pop()!
      if (!next.length) edges.delete(last)
    } while (v !== start)
    // Ease non-blocking trail bends across a wider span than solid edges.
    if (soft && points.length > 6) {
      const corners = points.slice()
      for (let i = 0; i < points.length; i++) {
        const [x, y] = corners[i]
        if (!x || !y || x === w || y === h) continue
        const [a, b] = corners[(i + 2) % points.length]
        const [c, d] = corners[(i - 2 + points.length) % points.length]
        points[i] = [(a + 2 * x + c) / 4, (b + 2 * y + d) / 4]
      }
    }
    if (extension) points = continueContour(points, w, h, extension === 'straight')
    const mid = (i: number) => {
      const [x, y] = points[i],
        [u, v] = points[(i + 1) % points.length]
      return (x + u) / 2 + ',' + (y + v) / 2
    }
    d += 'M' + mid(points.length - 1)
    points.forEach(([x, y], i) => {
      d += 'Q' + x + ',' + y + ' ' + mid(i)
    })
    d += 'Z'
  }
  return d
}

// Sample a common rail at each deck column. A hole, a second island
// or a detached strip falls back to the ordinary material joins after edits.
function hull(w: number, h: number, wet: (x: number, y: number) => boolean) {
  const slices: Point[] = []
  let start = 0
  for (let x = 0; x < w; x++) {
    let top = 0,
      bottom = h
    while (top < h && wet(x, top)) top++
    while (bottom > 0 && wet(x, bottom - 1)) bottom--
    if (top === h) continue
    if (!slices.length) start = x
    if (x !== start + slices.length) return
    for (let i = top; i < bottom; i++) if (wet(x, i)) return
    slices.push([top, bottom])
  }
  if (slices.length < 5 || start === 0 || start + slices.length === w) return
  const ends = Array.from({ length: slices.length + 1 }, (_, i) =>
    [0, 1].map((side) => {
      const at = (j: number) => slices[Math.max(0, Math.min(j, slices.length - 1))][side]
      const avg = (at(i - 2) + 3 * at(i - 1) + 3 * at(i) + at(i + 1)) / 8
      return i === slices.length ? at(i - 1) + (side ? -0.72 : 0.72) : avg
    }),
  )
  return { start, ends }
}

type Rails = NonNullable<ReturnType<typeof hull>>
function Bulwarks({ rail: { start, ends }, wood, gate }: { rail: Rails; wood: string; gate?: number }) {
  const line = (side: number) => ends.map((pair, i) => [i + start, pair[side]].join(','))
  const deck = 'M' + line(0).concat(line(1).reverse()).join('L') + 'Z'
  return (
    <>
      <path d={deck} fill="#192034" stroke="#15182e" strokeWidth=".15" transform="translate(0 .56)" />
      <path d={deck} fill={wood} stroke="#341f31" strokeWidth=".13" />
      {ends.slice(1).map(([top, bottom], i) => {
        const [a, b] = ends[i],
          x = start + i
        const strip = (y: number, slope: number, texture: string, height: number, offset: number) => (
          <image
            href={'/environment/' + texture + '.png'}
            transform={'matrix(1 ' + slope + ' 0 1 ' + x + ' ' + y + ')'}
            x={-0.025}
            y={offset}
            width={1.05}
            height={height}
            preserveAspectRatio="none"
          />
        )
        return (
          <g key={i}>
            {strip(a, top - a, 'gunwale', 0.93, -0.82)}
            {strip(b, bottom - b, 'hull', 1.04, -0.15)}
            {x !== gate && strip(b, bottom - b, 'gunwale', 0.64, -0.63)}
          </g>
        )
      })}
      {[0, ends.length - 1].map((i) => (
        <image
          key={i}
          href="/environment/oak-side.png"
          x={start + i - 0.1}
          y={ends[i][0] - 0.08}
          width={0.2}
          height={ends[i][1] - ends[i][0] + 0.23}
          preserveAspectRatio="none"
        />
      ))}
    </>
  )
}

const colours: Partial<Record<GmSurface, string>> = {
  grass: '#909c71',
  water: '#659faf',
  sand: '#d2b88b',
  dirt: '#b39874',
  frost: '#a1b1cd',
  snow: '#bccbe9',
  cobblestone: '#757e9b',
  sea: '#28647e',
  planks: '#a67b60',
  ice: '#9ebfdf',
  stone: '#76758a',
  wood: '#ac7959',
}

export function landscape(
  layout: Layout,
  board: Board,
): { base: GmSurface; layers: GmSurface[]; rail?: Rails; vertical?: boolean; plain?: boolean } | undefined {
  const { surface, columns: w, rows: h } = board
  if (!surface) return
  const layers = new Set(layout.materials.values())
  const wet = (x: number, y: number) => layout.materials.get(x + ',' + y) === 'sea'
  if (
    surface === 'wood' &&
    [...layers].every((s) => s === 'sea' || s === 'water') &&
    layers.has('sea') &&
    layout.props.has('hull')
  ) {
    const vertical = h > w
    const rail = vertical ? hull(h, w, (x, y) => wet(y, h - 1 - x)) : hull(w, h, wet)
    if (rail) return { base: 'sea', layers: ['wood'], rail, vertical }
  }
  const cliffs = layers.has('stone') && layout.cutaway
  const road = layers.has('cobblestone') && surface === 'frost'
  const track = layers.has('dirt') && (surface === 'grass' || surface === 'snow')
  const coastal = layers.has('sea') && ['snow', 'ice', 'frost', 'planks'].includes(surface)
  const shore = layers.has('water') && (surface === 'sand' || surface === 'grass' || surface === 'dirt')
  if (!road && !track && !cliffs && !coastal && !shore)
    return board.extended ? { base: surface, layers: [...layers], plain: true } : undefined
  return { base: surface, layers: [...layers].sort((a, b) => Number(a === 'stone') - Number(b === 'stone')) }
}
// Use a common origin, repeat length and wash on both sides of the grid.
export function TerrainPatterns({
  materials,
  prefix,
  cutaway = false,
  plain = false,
}: {
  materials: GmSurface[]
  prefix: string
  cutaway?: boolean
  plain?: boolean
}) {
  return [...new Set(materials)].map((s) => {
    if (plain)
      return (
        <pattern key={s} id={prefix + '-' + s} width="4" height="4" patternUnits="userSpaceOnUse">
          <image href={'/environment/' + s + '.png'} width="4" height="4" preserveAspectRatio="none" />
          <rect width="4" height="4" fill={washes[s]} />
        </pattern>
      )
    const n = s === 'sea' ? 8 : s === 'wood' || s === 'planks' ? 5 : 6
    return (
      <pattern key={s} id={prefix + '-' + s} width={n} height={n} patternUnits="userSpaceOnUse">
        <rect width={n} height={n} fill={colours[s]} />
        <image
          href={'/environment/' + (s === 'stone' && cutaway ? 'bedrock' : s) + '.png'}
          width={n}
          height={n}
          preserveAspectRatio="none"
          opacity={
            s === 'ice'
              ? 0.18
              : s === 'stone' && cutaway
                ? 1
                : s === 'cobblestone' || s === 'frost'
                  ? 0.32
                  : s === 'wood' || s === 'planks'
                    ? 0.55
                    : 0.5
          }
        />
      </pattern>
    )
  })
}

export function GmLandscape({
  layout,
  board,
  plan,
}: {
  layout: Layout
  board: Board
  plan: NonNullable<ReturnType<typeof landscape>>
}) {
  const { columns: w, rows: h } = board
  const cutaway = layout.cutaway && plan.layers.includes('stone')
  const prefix = useId().replace(/:/g, '')
  const paint = (s: GmSurface) => 'url(#' + prefix + '-' + s + ')'
  const { base, layers, rail } = plan
  const area = board.extended ? extent(w, h) : { width: w, height: h }
  const at = (x: number, y: number) => layout.materials.get(x + ',' + y)
  // Carry the cut edge around the vertical returns at chamber mouths.
  const returns = []
  if (cutaway)
    for (let x = 1; x < w; x++) {
      for (let y = 0; y < h;) {
        const rock = at(x, y) === 'stone'
        if (rock === (at(x - 1, y) === 'stone')) {
          y++
          continue
        }
        const start = y
        while (y < h && (at(x, y) === 'stone') === rock && (at(x - 1, y) === 'stone') !== rock) y++
        const length = y - start
        if (length < 2) continue
        // Keep the narrow portrait illustration upright at the board pitch.
        const count = Math.max(1, Math.round(length / 4.5))
        const span = Math.max(4.3, (length / count) * 1.14)
        for (let i = 0; i < count; i++) {
          const centre = start + ((i + 0.5) * length) / count
          const row =
            start + length / 2 < h / 2
              ? Math.min(centre, y + 0.08 - span / 2)
              : Math.max(centre, start - 0.15 + span / 2)
          returns.push(
            <image
              key={x + ',' + row}
              href="/environment/iceEdge.png"
              transform={'translate(' + x + ' ' + row + ') scale(' + (rock ? 1 : -1) + ' 1)'}
              x={-0.22}
              y={-span * 0.5}
              width={span * 0.22}
              height={span}
              preserveAspectRatio="none"
            />,
          )
        }
      }
    }
  return (
    <svg
      className="gm-landscape"
      style={board.extended ? { overflow: 'visible' } : undefined}
      data-hull={!!rail || undefined}
      aria-hidden="true"
      viewBox={'0 0 ' + w + ' ' + h}
      preserveAspectRatio="none"
    >
      <defs>
        {board.extended && (
          <clipPath id={prefix + '-bounds'}>
            <rect {...area} />
          </clipPath>
        )}
        <TerrainPatterns materials={[base, ...layers]} prefix={prefix} cutaway={cutaway} plain={plan.plain} />
      </defs>
      <g clipPath={board.extended ? 'url(#' + prefix + '-bounds)' : undefined}>
        <rect {...area} fill={cutaway && base === 'stone' ? '#777997' : paint(base)} />
        {!board.extended &&
          layers.includes('sea') &&
          Array.from({ length: w }, (_, x) => layout.materials.get(x + ',' + (h - 1))).every((m) => m === 'sea') && (
            <path d={'M0 ' + h + 'H' + w} stroke={paint('sea')} strokeWidth={0.52} />
          )}
        {rail ? (
          <g transform={plan.vertical ? 'translate(0 ' + h + ') rotate(-90)' : undefined}>
            <Bulwarks rail={rail} wood={paint('wood')} gate={layout.props.get('gangway')?.x} />
            {[...layout.materials.values()].includes('water') && (
              <rect
                {...(board.extended
                  ? plan.vertical
                    ? { x: -(area.height - h) / 2, y: -(area.width - w) / 2, width: area.height, height: area.width }
                    : area
                  : { width: plan.vertical ? h : w, height: plan.vertical ? w : h })}
                fill="#0087b7"
                opacity=".44"
              />
            )}
          </g>
        ) : (
          layers.map((s) => {
            const edge =
              s === 'sea' || s === 'water'
                ? '#bce1dc'
                : s === 'stone'
                  ? '#3b466b'
                  : s === 'dirt'
                    ? '#a89763'
                    : s === 'cobblestone'
                      ? '#5e6880'
                      : undefined
            const d = outline(
              w,
              h,
              (x, y) => {
                if (at(x, y)) return at(x, y) === s
                if (
                  s === 'cobblestone' &&
                  [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter((n) => n === s).length >= 2
                )
                  return true
                if (s === 'snow' && base === 'frost' && !layers.includes('sea'))
                  return !(
                    (at(x - 1, y) === 'cobblestone' || at(x + 1, y) === 'cobblestone') &&
                    at(x, y + 1) === 'cobblestone'
                  )
                // Continue ground under furnishings. Never fill gaps in water or walls.
                if (s === 'dirt' || s === 'ice')
                  return (at(x - 1, y) === s && at(x + 1, y) === s) || (at(x, y - 1) === s && at(x, y + 1) === s)
                return s === 'frost' && base === 'planks' && y < (layout.props.get('gangway')?.y ?? 0) + 1
              },
              s === 'dirt' || s === 'water',
              board.extended
                ? layers.includes('cobblestone') ||
                  (layers.includes('planks') && !layers.includes('sea') && !layers.includes('water'))
                  ? 'straight'
                  : 'organic'
                : undefined,
            )
            return (
              <g key={s} opacity={s === 'ice' ? 0.32 : 1}>
                {edge && !plan.plain && (
                  <path d={d} fill="none" stroke={edge} strokeWidth={s === 'dirt' ? 0.48 : 0.23} opacity={0.75} />
                )}
                <path d={d} fill={paint(s)} fillRule="evenodd" />
              </g>
            )
          })
        )}
      </g>
      {returns}
    </svg>
  )
}
