import { metersPerSquare } from '@vagabond/domain/distance'
import { useMemo, memo } from 'react'
import type { CSSProperties } from 'react'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmRelief, GmReliefCell } from '@vagabond/domain/gm-relief'
import { reliefEdge, reliefIndex } from '@vagabond/domain/gm-relief'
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
      const extent = Math.abs(height) < 1 ? 0.23 : Math.abs(height) === 1 ? 0.36 : Math.abs(height) === 2 ? 0.425 : 0.46
      return Math.sign(height) * (adjacent * height < 0 ? 0.225 : extent)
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
    function base(
      p: GmPoint,
      t: { width?: number; height?: number; surface?: string; footprint?: { cells: GmPoint[] } },
    ) {
      if (!relief?.length || t.surface) return 0
      const width = t.width ?? 1,
        height = t.height ?? 1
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

export const GmReliefFloor = memo(function GmReliefFloor({ ground, overlay }: { ground: Ground; overlay?: boolean }) {
  const { at, shift, pitch, relief } = ground
  if (!relief?.length) return null
  return (
    <>
      <div className="gm-relief" aria-hidden="true">
        {relief.map((c) => {
          const { x, y, material, level } = c
          const north = at(x, y - 1),
            south = at(x, y + 1)
          const front = (shift(c) - shift({ x, y: y + 1 })) * pitch
          const back = (shift({ x, y: y - 1 }) - shift(c)) * pitch
          const edge = (dx: number, dy: number) => drawHeight(at(x + dx, y + dy)) !== drawHeight(c)
          const access = c.trim ? (c.edges?.south ?? 'flat') : reliefEdge(c, south, 2)
          const northAccess = c.trim ? (c.edges?.north ?? 'flat') : reliefEdge(c, north, 0)
          const top = (y - shift(c)) * pitch
          return (
            <div
              key={y * 64 + x}
              data-relief-cell={x + ',' + y}
              data-level={level}
              data-trim={c.trim}
              data-material={material}
              data-n={edge(0, -1) || undefined}
              data-w={edge(-1, 0) || undefined}
              data-e={edge(1, 0) || undefined}
              data-s={edge(0, 1) || undefined}
              data-low={drawHeight(c) < 0 || undefined}
              data-sealed={!c.walkable || undefined}
              className="gm-relief-top"
              style={
                {
                  ...groundStyle({ surface: surfaces[material] }),
                  left: unit(x),
                  top: unit(top),
                  backgroundPosition: unit(-x) + ' ' + unit(-y * pitch),
                  '--lip': unit(Math.max(front, 0)),
                  '--rear': unit(Math.max(back, 0)),
                  '--face': 'url("/environment/' + fronts[material] + '.png")',
                } as CSSProperties
              }
            >
              {front > 0 && <i className="gm-relief-front" data-even={x % 2 === 0 || undefined} />}
              {back > 0 && !north && <i className="gm-relief-back" />}
              {(['west', 'east'] as const).map((side, i) => {
                const via = c.edges?.[side]
                if (!via || (via !== 'ramp' && via !== 'stairs' && via !== 'ladder') || !edge(i ? 1 : -1, 0))
                  return null
                return (
                  <i
                    className="gm-bank-access"
                    key={side}
                    data-side={side}
                    data-access={via}
                    style={{
                      backgroundImage: 'url("/environment/' + (via === 'ramp' ? 'gangway' : 'stairs') + '.png")',
                    }}
                  />
                )
              })}
              {front > 0 && <Connection cell={c} via={access} />}
              {back > 0 && !north && <Connection cell={c} via={northAccess} rear />}
              <span className="gm-relief-lines" />
            </div>
          )
        })}
      </div>
      {overlay && (
        <div className="gm-elevation-overlay" aria-hidden="true">
          {relief.map((c) => (
            <span key={c.y * 64 + c.x} style={{ left: unit(c.x + 0.5), top: unit((c.y + 0.5 - shift(c)) * pitch) }}>
              {c.walkable ? metresLabel(c.level) : '×'}
            </span>
          ))}
        </div>
      )}
    </>
  )
})
function Connection({ cell, via, rear }: { cell: GmReliefCell; via: string; rear?: boolean }) {
  if (via === 'ladder')
    return (
      <i
        className="gm-relief-access"
        data-access="ladder"
        data-rear={rear || undefined}
        style={{ backgroundImage: 'url("/environment/stairs.png")' }}
      />
    )
  if (via !== 'stairs' && via !== 'ramp') return null
  const natural = cell.material === 'earth' || cell.material === 'rock' || cell.material === 'sand'
  const plate =
    via === 'stairs'
      ? cell.material === 'timber' || cell.material === 'bridge'
        ? 'stairs'
        : 'stoneSteps'
      : natural
        ? cell.material === 'rock'
          ? 'setts'
          : 'dirt'
        : cell.material === 'ice'
          ? 'scree'
          : 'gangway'
  return (
    <i
      className="gm-relief-access"
      data-access={via}
      data-rear={rear || undefined}
      data-path={natural && via === 'ramp' ? cell.material : undefined}
      style={{ backgroundImage: 'url("/environment/' + plate + '.png")' }}
    />
  )
}
