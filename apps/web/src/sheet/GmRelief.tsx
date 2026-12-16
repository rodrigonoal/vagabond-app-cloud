import { metersPerSquare } from '@vagabond/domain/distance'
import { useMemo, memo } from 'react'
import type { CSSProperties } from 'react'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmFootprintLayout } from '@vagabond/domain/gm-footprint'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmRelief, GmReliefCell } from '@vagabond/domain/gm-relief'
import { reliefDirections, reliefVectors, reliefEdge, reliefIndex } from '@vagabond/domain/gm-relief'
import { groundStyle } from './gm-environment'
import './gm-relief.css'

const surfaces = {
  timber: 'wood',
  bridge: 'planks',
  earth: 'grass',
  stone: 'stone',
  rock: 'stone',
  ice: 'snow',
  sand: 'sand',
  gap: 'stone',
} as const
const fronts = {
  timber: 'planks',
  bridge: 'deck',
  earth: 'boulder',
  rock: 'crag',
  ice: 'ice-shelf',
  stone: 'rampart',
  sand: 'butte',
  gap: 'bedrock',
}
export const metresLabel = (level: number) => (level > 0 ? '+' : '') + level * metersPerSquare + ' m'
const drawHeight = (cell?: GmReliefCell) =>
  cell?.level || (cell?.trim === 'rise' ? 0.55 : cell?.trim === 'dip' ? -0.55 : 0)
const unit = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'

export function useGround(relief: GmRelief | undefined, pitch: number) {
  return useMemo(() => {
    const at = reliefIndex(relief)
    // y coordinates are in rows. Keep at least half the row behind a rise
    // exposed, including when a depression meets a high ledge.
    const shift = (p: GmPoint) => {
      if (!relief?.length || pitch === 1) return 0
      const c = at(p.x, p.y)
      const height = drawHeight(c)
      if (!height) return 0
      const adjacent = drawHeight(at(p.x, p.y - Math.sign(height)))
      const extent = [0.085, 0.275, 0.39, 0.485][Math.floor(Math.abs(height))]
      return Math.sign(height) * (adjacent * height < 0 ? extent * 0.5 : extent)
    }
    function inverse(p: GmPoint) {
      if (!relief?.length || pitch === 1) return p
      const x = Math.floor(p.x),
        row = Math.floor(p.y)
      // Resolve the frontmost top, then the visible face under it.
      for (const y of [row + 1, row, row - 1]) {
        const local = p.y - y + shift({ x, y })
        if (local >= 0 && local < 1) return { x: p.x, y: y + local }
      }
      const y = Math.round(p.y) - 1
      return { x: p.x, y: y + 0.99 }
    }
    function base(p: GmPoint, t: GmFootprintLayout & { surface?: string; kind?: string }) {
      if (!relief?.length || t.surface) return 0
      const width = t.width ?? 1,
        height = t.height ?? 1
      // Movement measures a straddling creature from its highest occupied
      // square. Keep its silhouette rigid. Scenery still rests on its sill.
      if (t.kind && t.kind !== 'object' && (width > 1 || height > 1)) {
        const cells = gmFootprintCells({ ...t, ...p })
        if (cells.length) return Math.max(...cells.map(shift))
      }
      let x = Math.floor((width - 1) / 2),
        y = height - 1
      if (t.footprint?.cells.length) {
        const support = t.footprint.cells.reduce((a, b) =>
          a.y > b.y || (a.y === b.y && Math.abs(a.x - x) <= Math.abs(b.x - x)) ? a : b,
        )
        x = support.x
        y = support.y
      }
      return shift({ x: p.x + x, y: p.y + y })
    }
    return { at, shift, base, inverse, relief, pitch }
  }, [relief, pitch])
}
export type Ground = ReturnType<typeof useGround>

// One badge at the back of each contiguous surface. A sealed hole and
// a walkable hollow need separate badges even at the same elevation.
function labels({ relief, at }: Ground) {
  const seen = new Set<GmReliefCell>()
  const badges: GmReliefCell[] = []
  for (const cell of relief ?? []) {
    if (seen.has(cell) || (!cell.level && cell.walkable)) continue
    const queue = [cell]
    seen.add(cell)
    let anchor = cell
    for (const p of queue) {
      if (p.y < anchor.y || (p.y === anchor.y && p.x < anchor.x)) anchor = p
      for (const [dx, dy] of reliefVectors) {
        const n = at(p.x + dx, p.y + dy)
        if (!n || seen.has(n) || n.level !== p.level || n.walkable !== p.walkable) continue
        seen.add(n)
        queue.push(n)
      }
    }
    badges.push(anchor)
  }
  return badges
}

export const GmReliefFloor = memo(function GmReliefFloor({ ground, overlay }: { ground: Ground; overlay?: boolean }) {
  const { at, shift, pitch, relief } = ground
  if (!relief?.length) return null
  return (
    <>
      <div className="gm-relief" aria-hidden="true">
        {relief.map((c) => {
          const { x, y, level, material } = c
          const south = at(x, y + 1)
          const front = (shift(c) - shift({ x, y: y + 1 })) * pitch
          const back = at(x, y - 1) ? 0 : -shift(c) * pitch
          const edge = (dx: number, dy: number) => drawHeight(at(x + dx, y + dy)) !== drawHeight(c)
          const depth = level - (south?.level ?? 0)
          const natural = ['rock', 'earth', 'ice', 'sand', 'gap'].includes(material)
          return (
            <div
              key={y * 64 + x}
              className="gm-relief-top"
              data-relief-cell={x + ',' + y}
              data-level={level}
              data-material={material}
              data-natural={natural || undefined}
              data-trim={c.trim}
              data-low={drawHeight(c) < 0 || undefined}
              data-sealed={!c.walkable || undefined}
              data-n={edge(0, -1) || undefined}
              data-w={edge(-1, 0) || undefined}
              data-e={edge(1, 0) || undefined}
              data-s={edge(0, 1) || undefined}
              style={
                {
                  ...groundStyle({ surface: surfaces[material] }),
                  left: unit(x),
                  top: unit((y - shift(c)) * pitch),
                  backgroundPosition: unit(-x) + ' ' + unit(-y * pitch),
                  '--phase': unit(-x + y * 0.68),
                  '--face': 'url("/environment/' + fronts[material] + '.png")',
                } as CSSProperties
              }
            >
              {[front, back].map(
                (lip, i) =>
                  lip > 0 && (
                    <i
                      key={i}
                      className={i ? 'gm-relief-back' : 'gm-relief-front'}
                      data-drop={i ? -level : depth}
                      style={{ '--lip': unit(lip) } as CSSProperties}
                    >
                      {Array.from({ length: (i ? -level : depth) - 1 }, (_, n) => (
                        <b key={n} style={{ top: (100 * (n + 1)) / (i ? -level : depth) + '%' }} />
                      ))}
                    </i>
                  ),
              )}
              <span className="gm-relief-lines" />
            </div>
          )
        })}
        {pitch !== 1 &&
          relief.map((cell) =>
            reliefVectors.map(([dx, dy], i) => {
              const { x, y } = cell
              const next = { x: x + dx, y: y + dy }
              const other = at(next.x, next.y)
              // A shared edge belongs to its higher neighbour. At a pit the
              // unrecorded grade can be higher, so the hollow owns that edge.
              if (other && drawHeight(cell) <= drawHeight(other)) return null
              const via = cell.trim && !other ? cell.edges?.[reliefDirections[i]] : reliefEdge(cell, other, i)
              if (via !== 'ramp' && via !== 'stairs' && via !== 'ladder') return null
              const a = shift(cell),
                b = shift(next)
              if (a === b) return null
              const delta = Math.abs(a - b)
              const side = dx !== 0
              const near = dy * (a - b) > 0
              const natural = ['earth', 'rock', 'sand', 'ice'].includes(cell.material)
              const plate =
                via === 'ladder'
                  ? 'stairs'
                  : via === 'stairs'
                    ? ['timber', 'bridge'].includes(cell.material)
                      ? 'stairs'
                      : 'stoneSteps'
                    : natural
                      ? cell.material === 'rock'
                        ? 'setts'
                        : cell.material === 'ice'
                          ? 'scree'
                          : 'dirt'
                      : 'gangway'
              const span = side ? 0.82 : near ? (delta + 0.65) * pitch : 0.68 * pitch
              const width = via === 'ladder' ? 0.42 : side ? 0.72 * pitch : 0.88
              // Upright risers have an illustrated profile. Only flat paths
              // and the ladder rungs can pivot in the plane of the grid.
              const profile = side && via === 'stairs'
              const facing = -dx * Math.sign(a - b)
              const turn = via === 'stairs' ? 0 : side ? 90 * facing : near ? 0 : 180
              const cx = x + 0.5 + dx * 0.5
              const cy = y + 0.5 + dy * 0.5 - (side || near ? (a + b) / 2 : Math.max(a, b))
              return (
                <i
                  key={x + ',' + y + ':' + i}
                  className="gm-relief-access"
                  data-side={reliefDirections[i]}
                  data-access={via}
                  data-path={(natural && via === 'ramp') || undefined}
                  style={{
                    left: unit(cx),
                    top: unit(cy * pitch),
                    width: unit(profile ? span : width),
                    height: unit(profile ? width : span),
                    transform: profile
                      ? 'translate(-50%, -50%) scaleX(' + facing + ')'
                      : 'translate(-50%, -50%) rotate(' + turn + 'deg)',
                    backgroundImage: 'url("/environment/' + plate + (profile ? '-side' : '') + '.png")',
                  }}
                />
              )
            }),
          )}
      </div>
      {overlay && (
        <div className="gm-elevation-overlay" aria-hidden="true">
          {labels(ground).map((c) => (
            <span key={c.y * 64 + c.x} style={{ left: unit(c.x + 0.5), top: unit((c.y + 0.29 - shift(c)) * pitch) }}>
              {c.walkable ? metresLabel(c.level) : '×'}
            </span>
          ))}
        </div>
      )}
    </>
  )
})
