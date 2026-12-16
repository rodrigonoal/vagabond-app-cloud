import { memo, useId, type ReactElement } from 'react'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { GmSurface } from '@vagabond/domain/gm-table'
import { gmScenery, type GmSceneryId } from '@vagabond/domain/gm-scenery'
import { TerrainPatterns, landscape } from './GmLandscape'
import { masonryLayout } from './GmMasonry'
import type { Surroundings } from './gm-diorama-backdrop'

type Props = {
  columns: number
  rows: number
  surface: GmSurface
  lighting?: GmLighting
  tokens: Parameters<typeof masonryLayout>[0]
  kind: Surroundings
  pitch: number
}

// All coordinates, including the negative margin, are in board squares.
// Nothing in this layer is a marker, a light source or a traversal surface.
export const GmSurroundings = memo(function GmSurroundings({
  columns: w,
  rows: h,
  surface,
  lighting,
  tokens,
  kind,
  pitch,
}: Props) {
  const prefix = useId().replace(/:/g, '')
  const layout = masonryLayout(tokens)
  const plan = landscape(layout, { columns: w, rows: h, surface })
  const rock = kind === 'cavern' || kind === 'mountain'
  const base = rock ? 'stone' : kind === 'sea' && surface !== 'water' ? 'sea' : (plan?.base ?? surface)
  const materials = new Set<GmSurface>([base])
  const paint = (s: GmSurface) => 'url(#' + prefix + '-' + s + ')'
  const frozen = surface === 'ice' || surface === 'snow'
  const edge = (x: number, y: number) => {
    const tile = layout.materials.get(x + ',' + y) ?? base
    if (kind === 'sea' || kind === 'desert') return base
    if (rock && tile !== 'sea' && tile !== 'water') return 'stone'
    return tile
  }
  const banks = [],
    clusters: ReactElement[] = []
  // Merge adjacent tiles into strips. Follow actual materials including
  // water at the mouth of a river and paving at the ends of the platform.
  for (const [side, horizontal, far] of [
    ['north', true, true],
    ['south', true, false],
    ['west', false, true],
    ['east', false, false],
  ] as const) {
    const length = horizontal ? w : h
    const at = (i: number) => (horizontal ? edge(i, far ? 0 : h - 1) : edge(far ? 0 : w - 1, i))
    for (let i = 0; i < length;) {
      const start = i,
        material = at(i++)
      while (i < length && at(i) === material) i++
      materials.add(material)
      const x = horizontal ? (start === 0 ? -4 : start) : far ? -4 : w
      const y = horizontal ? (far ? -6 : h) : start
      const width = horizontal ? (i === w ? w + 4 : i) - x : 4
      if (material === base) continue
      // Let a shoreline or path bend beyond the border. Endpoints land
      // on the surveyed tile edges. Platform boards keep straight ends.
      if (material === 'water' || material === 'sea' || material === 'dirt') {
        const a = horizontal ? x : start,
          b = horizontal ? x + width : i
        const reach = horizontal ? 6 : 4,
          k = (start + length) % 2 ? 1 : -1
        const leftBend = start && at(start - 1) === base ? k : 0
        const rightBend = i < length && at(i) === base ? k : 0
        const origin = horizontal ? (far ? 0 : h) : far ? 0 : w
        const p = (u: number, v: number) => {
          const d = origin + (far ? -v : v)
          return (horizontal ? [u, d] : [d, u]).join(' ')
        }
        const curve = [
          'M',
          p(a, 0),
          'Q',
          p(a + leftBend * 0.75, 1.7),
          p(a - leftBend * 0.48, reach),
          'L',
          p(b + rightBend * 0.38, reach),
          'Q',
          p(b + rightBend * 0.84, 2),
          p(b, 0),
          'Z',
        ].join(' ')
        banks.push(<path key={side + start} data-bank={side} d={curve} fill={paint(material)} />)
      } else {
        banks.push(
          <rect
            key={side + start}
            data-bank={side}
            x={x}
            y={y}
            width={width}
            height={horizontal ? 6 : i - start}
            fill={paint(material)}
          />,
        )
      }
    }

    // Break the tree line into thickets with clearings between them. The
    // cavern has a continuous bed of rock with scattered outcrops.
    const snowy = kind === 'snow' && surface === 'snow'
    if (!rock && !snowy && kind !== 'forest' && kind !== 'desert') continue
    for (let i = 0; i < length;) {
      const n = (w * 7 + h * 11 + side.charCodeAt(0) * 13 + Math.floor(i * 10) * 17) % 37
      const step = rock ? 2.2 + (n % 7) * 0.46 : kind === 'desert' ? 10 + (n % 7) : 2.4 + (n % 6) * 0.94
      const along = i + (kind === 'desert' ? 2 + (n % 6) : 0.6 + (n % 6) * 0.34)
      i += step
      const tile = at(Math.min(length - 1, Math.floor(along)))
      if (
        tile === 'sea' ||
        tile === 'water' ||
        tile === 'planks' ||
        tile === 'cobblestone' ||
        (tile === 'dirt' && surface !== 'dirt')
      )
        continue
      const plate = (id: GmSceneryId, offset: number, depth: number, scale: number) => {
        const art = gmScenery[id]
        const width = art.width * scale,
          height = (art.height * scale) / pitch
        const setback = rock ? depth : Math.max(width * 0.5, depth)
        const x = horizontal ? along + offset : far ? -setback : w + setback
        const y = horizontal ? (far ? -depth : h + height + depth) : along + offset + height * 0.55
        clusters.push(
          <image
            key={clusters.length}
            href={'/environment/' + id + '.png'}
            transform={'translate(' + x + ' ' + y + ') scale(' + (n % 2 ? 1 : -1) + ' 1)'}
            x={-width / 2}
            y={-height}
            width={width}
            height={height}
            preserveAspectRatio="none"
          />,
        )
      }
      const depth = 0.15 + (n % 6) * 0.19
      if (rock) {
        const stones = frozen
          ? (['glacier', 'snowRock', 'grotto', 'ledge', 'serac'] as const)
          : (['boulder', 'stalagmite', 'ledge', 'boulder', 'crag'] as const)
        const id = stones[n % stones.length]
        const scale = id === 'boulder' ? 1.68 : id === 'stalagmite' ? 1.14 : 0.79
        if (n % 3 === 0) plate(frozen ? 'snowRock' : 'ledge', 1.15, depth + 1, 0.83)
        plate(id, 0, depth - 0.3, scale + (n % 4) * 0.085)
      } else if (kind === 'desert') {
        if (along >= length - 1) continue
        plate('butte', 0, 1.3 + depth, 0.56 + (n % 4) * 0.055)
        if (n % 3 === 0) plate('butte', 0.96, 1 + depth, 0.44)
      } else if (lighting?.profile === 'swamp') {
        plate('mangrove', 0, depth, 0.81)
        plate('reeds', 1, depth + 0.2, 1.02)
      } else {
        const pine = snowy ? 'snow-pine' : 'pine'
        if (n % 3 !== 1) plate(pine, 0.95, depth + 1.08, 0.88)
        if (n % 5 !== 0) plate(n % 3 || snowy ? pine : 'oak', 0, depth, 0.86 + (n % 4) * 0.04)
        if (n % 2) plate(snowy ? 'snowRock' : 'bush', 1.35, depth + 0.15, 0.9)
      }
    }
  }

  return (
    <div className="gm-surroundings" aria-hidden="true" data-kind={kind} data-light={lighting?.ambient ?? 'lit'}>
      <svg viewBox={[0, 0, w, h].join(' ')} preserveAspectRatio="none">
        <defs>
          {/* Keep the SVG viewport on the board. Only its paint extends
              beyond it, so zoom and the scrollable range are unchanged. */}
          <linearGradient id={prefix + '-sides'}>
            <stop stopColor="black" />
            <stop offset={4 / (w + 8)} stopColor="white" />
            <stop offset={(w + 4) / (w + 8)} stopColor="white" />
            <stop offset={1} stopColor="black" />
          </linearGradient>
          <linearGradient id={prefix + '-ends'} x2="0" y2="1">
            <stop stopColor="black" />
            <stop offset={6 / (h + 12)} stopColor="black" stopOpacity="0" />
            <stop offset={(h + 6) / (h + 12)} stopColor="black" stopOpacity="0" />
            <stop offset={1} stopColor="black" />
          </linearGradient>
          <mask id={prefix + '-fade'} maskUnits="userSpaceOnUse" x={-4} y={-6} width={w + 8} height={h + 12}>
            <rect x={-4} y={-6} width={w + 8} height={h + 12} fill={'url(#' + prefix + '-sides)'} />
            <rect x={-4} y={-6} width={w + 8} height={h + 12} fill={'url(#' + prefix + '-ends)'} />
          </mask>
          <TerrainPatterns materials={[...materials]} prefix={prefix} cutaway={rock} />
          <clipPath id={prefix + '-edge'}>
            <path clipRule="evenodd" d={'M-4 -6H' + (w + 4) + 'V' + (h + 6) + 'H-4ZM0 0H' + w + 'V' + h + 'H0Z'} />
          </clipPath>
          <pattern id={prefix + '-rail'} width="3" height="2" patternUnits="userSpaceOnUse">
            <image href="/environment/tracks.png" width="3" height="2" preserveAspectRatio="none" />
          </pattern>
        </defs>
        <g mask={'url(#' + prefix + '-fade)'} clipPath={'url(#' + prefix + '-edge)'}>
          <rect x={-4} y={-6} width={w + 8} height={h + 12} fill={paint(base)} />
          {banks}
          {kind === 'station' &&
            tokens.map((t) => {
              if (t.scenery !== 'tracks' && t.scenery !== 'engine') return null
              const end = t.x + (t.width ?? 1)
              if (t.x !== 0 && end !== w) return null
              return (
                <rect
                  key={t.id}
                  data-rail={t.y}
                  transform={'translate(' + t.x + ' ' + t.y + ') scale(1 ' + (t.height ?? 1) / 2 + ')'}
                  x={t.x === 0 ? -4 : 0}
                  width={(t.width ?? 1) + (t.x === 0 && end === w ? 8 : 4)}
                  height="2"
                  fill={'url(#' + prefix + '-rail)'}
                />
              )
            })}
          <g opacity={rock ? 0.29 : kind === 'desert' ? 0.43 : 0.65}>{clusters}</g>
        </g>
      </svg>
    </div>
  )
})
