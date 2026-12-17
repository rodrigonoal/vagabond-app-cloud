import { metersPerSquare } from '@vagabond/domain/distance'
import { useMemo, memo } from 'react'
import type { CSSProperties } from 'react'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmFootprintLayout } from '@vagabond/domain/gm-footprint'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmRelief, GmReliefCell } from '@vagabond/domain/gm-relief'
import { reliefDirections, reliefVectors, reliefEdge, reliefIndex } from '@vagabond/domain/gm-relief'
import { groundStyle } from './gm-environment'
import { GmCutaway, paintedRelief } from './GmCutaway'
import { cutFace } from './gm-cutaway'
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
export const metresLabel = (level: number) => (level > 0 ? '+' : '') + level * metersPerSquare + ' m'
const drawHeight = (cell?: GmReliefCell) =>
  cell?.level || (cell?.trim === 'rise' ? 0.55 : cell?.trim === 'dip' ? -0.55 : 0)
const unit = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'

// One mechanical level shows 40% of a cell's width on the vertical face.
// The near lip hides part of a hollow. Reserve visible floor in a one-row cut.
export const levelWidth = .4
export function projectGround(relief: GmRelief | undefined, pitch: number) {
    const at = reliefIndex(relief)
    const levelRows = levelWidth / pitch
    const reach = Math.ceil(3 * levelRows)

    const shift = (p: GmPoint) => {
      if (!relief?.length || pitch === 1) return 0
      const cell = at(p.x, p.y)
      if (cell?.trim) return cell.trim === 'rise' ? .29 : -.17
      if (!cell) return 0
      return cell.level < 0 ? cell.level === -2 ? -.69 : -.42 : levelRows * cell.level
    }
    function inverse(p: GmPoint) {
      if (!relief?.length || pitch === 1) return p
      const x = Math.floor(p.x),
        row = Math.floor(p.y)
      // Check each visible face before the floor behind it. A two-level
      // wall projects across more than one row and hides that rear floor.
      for (let y = row + reach; y >= row - 1; y--) {
        const lift = shift({ x, y })
        const local = p.y - y + lift
        if (local >= 0 && local < 1) return { x: p.x, y: y + local }
        if (lift > 0 && local >= 1 && p.y < y + 1) return { x: p.x, y: y + .99 }
        if (lift < 0 && local < 0 && p.y >= y) return { x: p.x, y: y + .01 }
      }
      return p
    }
    function base(p: GmPoint, t: GmFootprintLayout & { surface?: string; kind?: string; movementMode?: string }) {
      const air = t.movementMode==='fly'||t.movementMode==='glide'
      if (!relief?.length || t.surface) return 0
      const width = t.width ?? 1,
        height = t.height ?? 1
      // Movement measures a straddling creature from its highest occupied
      // square. Keep its silhouette rigid. Scenery still rests on its sill.
      if (t.kind && t.kind !== 'object' && (width > 1 || height > 1)) {
        const cells = gmFootprintCells({ ...t, ...p })
        if (cells.length) return Math.max(air?0:-Infinity,...cells.map(shift))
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
      const z=shift({ x: p.x + x, y: p.y + y })
      return air ? Math.max(0,z) : z
    }
    return { at, shift, base, inverse, relief, pitch }
}

export function useGround(relief: GmRelief | undefined, pitch: number) {
  return useMemo(() => projectGround(relief, pitch), [relief, pitch])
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

export const GmReliefFloor = memo(function GmReliefFloor({ ground, overlay, surface }: { ground: Ground; overlay?: boolean; surface?: import('@vagabond/domain/gm-table').GmSurface }) {
  const { at, shift, pitch, relief } = ground
  if (!relief?.length) return null
  return (
    <>
      <div className="gm-relief" aria-hidden="true">
        {pitch !== 1 && <GmCutaway surface={surface} cells={relief} at={at} shift={shift} />}
        {relief.map((c) => {
          const { x, y, level, material } = c
          const south = at(x, y + 1)
          const front = (shift(c) - shift({ x, y: y + 1 })) * pitch
          const back = at(x, y - 1) ? 0 : -shift(c) * pitch
          const low = drawHeight(c) < 0
          const visible = low && pitch !== 1 ? Math.max(0, Math.min(1, 1 + front / pitch)) : 1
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
              data-low={low || undefined}
              data-cut={pitch !== 1 && paintedRelief(c) || undefined}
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
                  height: visible < 1 ? unit(visible * pitch) : undefined,
                  backgroundPosition: unit(-x) + ' ' + unit(-y * pitch),
                  '--phase': unit(-x + y * 0.68),
                  '--face': 'url("/environment/' + cutFace(c) + '.png")',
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
              {low && pitch !== 1 && <span className="gm-pit-interior" />}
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
                        ? 'bedrock'
                        : cell.material === 'ice'
                          ? 'ice'
                          : cell.material === 'sand' ? 'sand' : 'dirt'
                      : 'gangway'
              // The two landing planes are the endpoints of the flight.
              // Side plates already contain a diagonal run. Stretch the rise
              // to meet the upper tread without shearing the painted rails.
              const edgeY = y + .5 + dy * .5
              const crest = edgeY - Math.max(a, b)
              const foot = edgeY - Math.min(a, b)
              const reach = via === 'ladder' ? .14 : via === 'stairs' ? .26 : .34
              const run = Math.min(1.1, .77 + delta * .26)
              const span = side ? run : (near ? foot - crest + 2 * reach : .52 + reach) * pitch
              const width = via === 'ladder' ? .42 : side ? .72 * pitch : .94
              const profile = side && via === 'stairs'
              const facing = -dx * Math.sign(a - b)
              const turn = via === 'stairs' ? 0 : side ? 90 * facing : near ? 0 : 180
              const cx = x + .5 + dx * .5 - facing * .08
              const cy = side || near ? (crest + foot) / 2 : crest + (Math.min(a,b)<0 ? -.16 : .18)
              const tilt = side ? dx * (a - b) * pitch / span : 0
              // Preserve the illustrated first and last steps. A tall flight
              // adds complete middle treads instead of stretching its risers.
              const extra = via === 'stairs' && near ? Math.max(0, Math.round(delta * pitch / levelWidth) - 1) : 0
              const image = 'url("/environment/' + plate + (profile ? '-side' : '') + '.png")'
              return (
                <i
                  key={x + ',' + y + ':' + i}
                  className="gm-relief-access"
                  data-side={reliefDirections[i]}
                  data-access={via}
                  data-rise={delta}
                  data-rear={!side && !near || undefined}
                  data-path={(natural && via === 'ramp') || undefined}
                  style={{
                    left: unit(cx),
                    top: unit(cy * pitch),
                    width: unit(profile ? span : width),
                    height: unit(profile ? (delta + .38) * pitch : span),
                    transform: profile
                      ? 'translate(-50%, -50%) scaleX(' + facing + ')'
                      : 'translate(-50%, -50%) skewY(' + Math.atan(tilt) + 'rad) rotate(' + turn + 'deg)',
                    backgroundImage: extra ? undefined : image,
                  }}
                >
                  {extra > 0 && Array.from({ length: 5 + extra * 2 }, (_, index) => {
                    const band = index < 3 ? index : index <= 2 + extra * 2 ? 2 : index - extra * 2
                    return <b key={index} style={{ backgroundImage:image, backgroundPositionY: band * 25 + '%' }} />
                  })}
                </i>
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
