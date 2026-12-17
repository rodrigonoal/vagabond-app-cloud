import { memo, useId } from 'react'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { GmSurface } from '@vagabond/domain/gm-table'
import { gmScenery, type GmSceneryId } from '@vagabond/domain/gm-scenery'
import { masonryLayout } from './GmMasonry'
import type { Surroundings } from './gm-diorama-backdrop'
import { marginX, marginY, extent } from './gm-perimeter'

type Props = {
  columns: number
  rows: number
  surface: GmSurface
  lighting?: GmLighting
  tokens: Parameters<typeof masonryLayout>[0]
  kind: Surroundings
  pitch: number
}

type Box = { x: number; y: number; width: number; height: number }
type Plate = Box & { id: GmSceneryId }
const intersects = (a: Box, b: Box) =>
  a.x < b.x + b.width + 0.12 && b.x < a.x + a.width + 0.12 && a.y < b.y + b.height + 0.18 && b.y < a.y + a.height + 0.18

type Region =
  | 'station'
  | 'winterStreet'
  | 'forest'
  | 'swamp'
  | 'mountain'
  | 'jungle'
  | 'village'
  | 'snow'
  | 'desert'
  | 'sea'
  | 'street'
  | 'shore'
type Grove = { density: number; canopy: GmSceneryId[]; ground: GmSceneryId[] }
const groves: Record<Region, Grove> = {
  forest: {
    density: 2.08,
    canopy: ['oak', 'pine', 'pine', 'oak'],
    ground: ['bush', 'bush', 'boulder', 'log', 'stump', 'windfall'],
  },
  jungle: {
    density: 2.78,
    canopy: ['mangrove', 'oak', 'mangrove'],
    ground: ['bush', 'hibiscus', 'reeds', 'bush', 'windfall'],
  },
  swamp: {
    density: 1.42,
    canopy: ['mangrove', 'mangrove', 'windfall'],
    ground: ['reeds', 'reeds', 'bush', 'log', 'stump'],
  },
  mountain: { density: 1.06, canopy: ['ridge', 'ridge', 'boulder'], ground: ['boulder', 'rubble', 'broken'] },
  village: {
    density: 0.77,
    canopy: ['oak', 'pine', 'oak', 'fence', 'bush'],
    ground: ['bush', 'boulder', 'fence', 'garden', 'firewood', 'well', 'bush'],
  },
  snow: { density: 0.91, canopy: ['snow-pine', 'snow-pine', 'snowRock'], ground: ['snowRock', 'scree', 'snow-pine'] },
  desert: { density: 0.23, canopy: ['butte', 'cactus'], ground: ['cactus', 'rubble'] },
  sea: { density: 0.05, canopy: ['skiff'], ground: ['skiff'] },
  winterStreet: {
    density: 0.71,
    canopy: ['snow-pine', 'snow-pine', 'snow-wall', 'snow-stall'],
    ground: ['snowRock', 'firewood', 'barrel', 'snow-pine', 'snowRock'],
  },
  station: { density: 0.4, canopy: ['luggage', 'trolley', 'crate'], ground: ['luggage', 'sacks', 'barrel', 'cargo'] },
  street: { density: 0.46, canopy: ['fence', 'garden', 'fruitCart'], ground: ['garden', 'cart', 'crate', 'barrel'] },
  shore: { density: 0.33, canopy: ['boulder', 'reeds'], ground: ['boulder', 'reeds', 'log'] },
}
function clusters({ columns: w, rows: h, surface, tokens, kind, lighting, pitch }: Props) {
  const scene = masonryLayout(tokens)
  const ice = surface === 'snow' || surface === 'ice'
  const region: Region =
    kind === 'forest'
      ? scene.props.has('cottage')
        ? 'village'
        : lighting?.profile === 'swamp'
          ? 'swamp'
          : lighting?.profile === 'jungle' || scene.props.has('mangrove')
            ? 'jungle'
            : 'forest'
      : kind === 'snow' && !ice
        ? 'winterStreet'
        : kind === 'station'
          ? 'station'
          : kind === 'cavern'
            ? 'mountain'
            : kind
  const { density, canopy, ground } = groves[region]
  let seed = w * 7547 + h * 3481
  for (const c of region + surface) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const clear = new Set<string>()
  const obstacles: Box[] = []
  for (const t of tokens) {
    if (t.kind !== 'object') continue
    if (
      t.mapRole === 'opening' ||
      t.symbol === 'door' ||
      t.scenery === 'tracks' ||
      t.scenery === 'engine' ||
      t.scenery === 'bridge' ||
      t.scenery === 'gangway'
    ) {
      for (let x = t.x; x < t.x + (t.width ?? 1); x++)
        for (let y = t.y; y < t.y + (t.height ?? 1); y++) clear.add(x + ',' + y)
    }
    if (!t.scenery) continue
    const a = gmScenery[t.scenery]
    if (a.layer === 'floor') continue
    obstacles.push({
      x: t.x + (t.width ?? 1) / 2 - a.width * 0.5,
      y: t.y + (t.height ?? 1) - a.height / pitch - 0.18,
      width: a.width,
      height: a.height / pitch + 0.18,
    })
  }
  for (const [key, value] of scene.materials) {
    for (const c of key + value) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
    if (
      region !== 'sea' &&
      (['water', 'sea', 'planks', 'cobblestone'].includes(value) || (value === 'dirt' && surface !== 'dirt'))
    )
      clear.add(key)
  }
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const goal = Math.ceil((w + h * pitch) * 2 * density * (region === 'snow' ? 0.55 + random() * 0.85 : 1))
  const plates: Plate[] = []
  const clamp = (i: number, n: number) => Math.max(0, Math.min(n - 1, i))
  function blocksPath(p: Box) {
    // Leave room for the bent continuation of the road or water contour.
    for (let i = Math.floor(p.x - 0.55); i <= Math.floor(p.x + p.width + 0.55); i++)
      for (let j = Math.floor(p.y - 0.7); j <= Math.floor(p.y + p.height + 0.7); j++)
        if (clear.has(clamp(i, w) + ',' + clamp(j, h))) return true
    return false
  }
  // Start irregular patches along all four sides. Scatter companions
  // around a real root in projected space. Crowns may cross but trunks
  // keep their own ground contact. No placement samples a boundary row.
  for (let attempt = 0; attempt < goal * 24 && plates.length < goal; attempt++) {
    const neighbour =
      plates.length > 0 && random() < (region === 'mountain' ? 0.81 : 0.68)
        ? plates[Math.floor(random() * plates.length)]
        : undefined
    const high = random() < (region === 'mountain' ? 0.75 : region === 'swamp' ? 0.46 : 0.6)
    const list = high ? canopy : ground
    const id = list[Math.floor(random() * list.length)]
    if ((id === 'well' || id === 'skiff' || id === 'snow-stall') && plates.some((p) => p.id === id)) continue
    const art = gmScenery[id]
    const scale = 0.81 + random() * 0.31
    const width = art.width * scale,
      height = (art.height * scale) / pitch
    const horizontal = random() < (w + 4) / (w + h * pitch + 8)
    const side = random() < 0.5
    const d = 0.08 + random() ** 1.45 * Math.max(0.5, 5 - (horizontal ? height * pitch : width))
    let x = horizontal ? random() * (w + 7) - 3.5 : side ? -width - d : w + d
    let y = horizontal ? (side ? -height - d / pitch : h + d / pitch) : random() * (h + 12) - 6
    if (neighbour) {
      const theta = random() * Math.PI * 2
      const spread = 0.65 + random() * 1.63
      x = neighbour.x + (neighbour.width - width) / 2 + Math.cos(theta) * spread
      y = neighbour.y + neighbour.height - height + (Math.sin(theta) * spread) / pitch
    }
    const p = { id, x, y, width, height }
    if (x < -marginX || x + width > w + marginX || y < -marginY || y + height > h + marginY) continue
    if (x + width > -0.04 && x < w + 0.04 && y + height > -0.08 && y < h + 0.08) continue
    if (blocksPath(p) || obstacles.some((b) => intersects(b, p))) continue
    if (
      plates.some((b) => {
        const dx = Math.abs(b.x + b.width / 2 - x - width / 2),
          dy = Math.abs(b.y + b.height - y - height) * pitch
        const separation =
          (width + b.width) *
          (region === 'mountain' ? 0.23 : region === 'jungle' ? 0.21 : region === 'village' ? 0.4 : 0.29)
        return (
          Math.hypot(dx, dy * 1.25) < separation ||
          (b.id === id && Math.hypot(dx, dy) < Math.max(0.84, separation * 1.15))
        )
      })
    )
      continue
    plates.push(p)
  }
  return plates.sort((a, b) => a.y + a.height - b.y - b.height)
}

// Sample the entire apron in two dimensions. Neither marker ids, private
// fixtures, actors nor the camera take part in the seed.
export function distantScenery(props: Props) {
  if (props.kind !== 'cavern') return clusters(props)
  const { columns: w, rows: h, surface, kind, tokens, pitch } = props
  // The continuous geological wall crosses the frame on its own. Isolated
  // pillars on top of the cutaway read as a second playable floor.
  if(tokens.some(t=>t.scenery==='basalt'&&t.terrain==='wall'))return []
  const species: GmSceneryId[] =
    surface === 'ice' || surface === 'snow'
      ? ['glacier', 'snowRock', 'grotto', 'serac', 'ledge']
      : ['spires', 'dripstone', 'talus', 'rockLip']
  const plates: Plate[] = []
  if (!species.length) return plates
  const fixtures = tokens.filter((t) => t.kind === 'object' && !!t.scenery)
  const occupied: Box[] = [{ x: 0, y: 0, width: w, height: h }]
  for (const t of fixtures) {
    const art = gmScenery[t.scenery!]
    const height = art.height / pitch
    occupied.push({
      x: t.x + (t.width ?? 1) / 2 - art.width * art.anchor[0],
      y: t.y + (t.height ?? 1) - height * art.anchor[1] - 0.25,
      width: art.width,
      height: height + 0.25,
    })
  }
  const { materials } = masonryLayout(tokens)
  let seed = w * 7547 + h * 3481
  for (const c of kind + surface) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  for (const [key, value] of materials) for (const c of key + value) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const clamp = (n: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor(n)))
  const blocked = (x: number, y: number) => {
    const material = materials.get(clamp(x, w) + ',' + clamp(y, h)) ?? surface
    return (
      material === 'sea' ||
      material === 'water' ||
      material === 'planks' ||
      material === 'cobblestone' ||
      (material === 'dirt' && surface !== 'dirt')
    )
  }
  const span = w + h * pitch
  const count = Math.min(Math.ceil(span * 0.51), Math.ceil(fixtures.length * 0.78))
  for (let i = 0; i < 96 * count && plates.length < count; i++) {
    const id = species[Math.floor(random() * species.length)]
    const art = gmScenery[id]
    const scale = 0.82 + random() * 0.23
    const width = art.width * scale,
      height = (art.height * scale) / pitch
    // Mix clearings and small groups, with an independent offset and species
    // for every neighbouring plate.
    const nearby = plates.length && random() < 0.47 ? plates[Math.floor(random() * plates.length)] : undefined
    const cx = nearby ? nearby.x + nearby.width / 2 + (random() - 0.5) * 5.8 : random() * (w + 8) - 4,
      cy = nearby ? nearby.y + nearby.height / 2 + ((random() - 0.5) * 5.8) / pitch : random() * (h + 13) - 6.5
    const distance = Math.hypot(Math.max(-cx, cx - w, 0), pitch * Math.max(-cy, cy - h, 0))
    if (distance < 0.45 || distance > 3.8) continue
    const plate = { id, x: cx - width / 2, y: cy - height / 2, width, height }
    if (occupied.some((b) => intersects(b, plate))) continue
    if (
      plates.some(
        (b) =>
          b.id === id &&
          Math.hypot(cx - b.x - b.width / 2, (cy - b.y - b.height / 2) * pitch) <
            (id === 'oak' || id === 'pine' ? 3.3 : 5.2),
      )
    )
      continue
    if ([-1, 0, 1].some((d) => blocked(cx + d * width * 0.53, cy) || blocked(cx, cy + d * height * 0.5))) continue
    occupied.push(plate)
    plates.push(plate)
  }
  return plates
}

// A smoothstep on each axis gives a flat derivative at both ends. Composite
// the dusk colour over the finished landscape and light, outside the board.
function fadeStops(size: number, margin: number, outdoor: boolean) {
  const stops = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    // Cover the last antialiased pixel of all underlying SVGs.
    const offset = (1 + (1 - t) * margin * 0.85 + 0.15 * margin) / (size + 2 * (margin + 1))
    const alpha = (t * t * (3 - 2 * t)) ** (outdoor ? 1.38 : 1)
    stops.push({ offset, alpha }, { offset: 1 - offset, alpha })
  }
  return stops
    .sort((a, b) => a.offset - b.offset)
    .map(({ offset, alpha }) => <stop key={offset} offset={offset} stopOpacity={alpha} stopColor="#191822" />)
}

export const GmSurroundings = memo(function GmSurroundings(props: Props) {
  const { columns: w, rows: h, kind, tokens, lighting } = props
  const prefix = useId().replace(/:/g, '')
  const bounds = extent(w, h)
  const plates = distantScenery(props)
  const area = { x: bounds.x - 1, y: bounds.y - 1, width: bounds.width + 2, height: bounds.height + 2 }
  const viewBox = [0, 0, w, h].join(' ')
  return (
    <>
      <div className="gm-surroundings" aria-hidden="true" data-kind={kind} data-light={lighting?.ambient ?? 'lit'}>
        <svg viewBox={viewBox} preserveAspectRatio="none">
          {kind === 'station' && (
            <>
              <defs>
                <pattern id={prefix + '-rail'} width="3" height="2" patternUnits="userSpaceOnUse">
                  <image href="/environment/tracks.png" width="3" height="2" preserveAspectRatio="none" />
                </pattern>
              </defs>
              {tokens.map((t) => {
                if (t.scenery !== 'tracks' && t.scenery !== 'engine') return null
                const end = t.x + (t.width ?? 1)
                return [t.x === 0 ? -marginX : null, end === w ? w : null].map((x) =>
                  x === null ? null : (
                    <rect
                      key={t.id + ',' + x}
                      data-rail={t.y}
                      x={x}
                      width={marginX}
                      height="2"
                      transform={'translate(0 ' + t.y + ') scale(1 ' + (t.height ?? 1) / 2 + ')'}
                      fill={'url(#' + prefix + '-rail)'}
                    />
                  ),
                )
              })}
            </>
          )}
          {kind === 'desert' &&
            plates
              .filter((p) => p.id === 'cactus' && (p.x < -2 || p.x > w + 1 || p.y < -2 || p.y > h + 1))
              .slice(0, 3)
              .map((p, i) => (
                <g
                  key={'dune' + i}
                  transform={
                    'translate(' +
                    (p.x + p.width / 2) +
                    ' ' +
                    (p.y + p.height - 0.1) +
                    ') scale(' +
                    p.width * 1.35 +
                    ' ' +
                    p.height +
                    ')'
                  }
                >
                  <path d="M-1 .08 Q-.4 -.1 .18 -.42 Q.43 -.22 1 0 Q.12 .26 -1 .08" fill="#ad5834" opacity=".19" />
                  <path d="M-1 .08 Q-.4 -.1 .18 -.42 L.3 -.35 Q-.14 -.03 -1 .08" fill="#ffebb4" opacity=".45" />
                </g>
              ))}
          {plates.map(({ id, ...box }, i) => (
            <image
              key={i}
              opacity={
                kind === 'cavern'
                  ? 1
                  : 1 -
                    0.26 *
                      Math.min(
                        1,
                        Math.hypot(
                          Math.max(0, -box.x - box.width / 2, box.x + box.width / 2 - w),
                          props.pitch * Math.max(0, -box.y - box.height / 2, box.y + box.height / 2 - h),
                        ) / 5,
                      )
              }
              href={'/environment/' + id + '.png'}
              {...box}
              preserveAspectRatio="none"
            />
          ))}
        </svg>
      </div>
      <svg aria-hidden="true" className="gm-distance-fade" viewBox={viewBox} preserveAspectRatio="none">
        <defs>
          <linearGradient id={prefix + '-sides'}>{fadeStops(w, marginX, kind !== 'cavern')}</linearGradient>
          <linearGradient id={prefix + '-ends'} x2="0" y2="1">
            {fadeStops(h, marginY, kind !== 'cavern')}
          </linearGradient>
        </defs>
        <rect {...area} fill={'url(#' + prefix + '-sides)'} />
        <rect {...area} fill={'url(#' + prefix + '-ends)'} />
      </svg>
    </>
  )
}, (a,b) => {
  if(a.columns!==b.columns || a.rows!==b.rows || a.surface!==b.surface || a.kind!==b.kind || a.pitch!==b.pitch ||
    a.lighting!==b.lighting || a.tokens.length!==b.tokens.length)return false
  // Walking figures don't change geography. Keep the static apron mounted.
  return a.tokens.every((t,i)=>{
    const next=b.tokens[i]
    return t===next || (t.kind!=='object' && next.kind!=='object' && !t.scenery && !next.scenery && !t.surface && !next.surface)
  })
})
