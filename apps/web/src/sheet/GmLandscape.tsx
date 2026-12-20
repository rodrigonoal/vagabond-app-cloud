import { useId } from 'react'
import { continueContour, extent } from './gm-perimeter'
import { washes } from './gm-environment'
import { GmWeathering } from './GmWeathering'
import { GmKarst } from './GmKarst'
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
  broken = false,
  bank = false,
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
        // Keep the centre of each bank cell on its actual support.
        const weight = bank ? 0.16 : broken ? 0.095 : 0.25
        points[i] = [x + weight * (a + c - 2*x), y + weight * (b + d - 2*y)]
      }
    }
    if (extension) points = continueContour(points, w, h, extension === 'straight')
    if (broken) {
      d += erodedRing(points)
      continue
    }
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

// Sample each exposed bend on a small, world-locked pixel lattice. Stepped
// edges share the same path for wet sand, shallows and broken glints.
function erodedRing(points: Point[]) {
  let d=''
  const n=points.length
  for(let i=0;i<n;i++) {
    const [x,y]=points[i], [a,b]=points[(i+n-1)%n], [u,v]=points[(i+1)%n]
    const count=Math.max(2,Math.min(14,Math.ceil(Math.hypot(u-a,v-b)*3)))
    for(let j=0;j<count;j++){
      const t=j/count
      const h=(1-t)**2*.5, k=t*t*.5
      const px=x+(a-x)*h+(u-x)*k, py=y+(b-y)*h+(v-y)*k
      const grain=(Math.imul(Math.round(px*23),73856093)^Math.imul(Math.round(py*19),19349663))>>>0
      // Use a common displacement field on both sides of a seam. The
      // broad deviations break up long runs, while the grain keeps the ink crisp.
      const bendX=.082*Math.sin(py*2.7+px*1.6)+.041*Math.cos(py*6.4-px)
      const bendY=.093*Math.cos(px*2.35-py)+.062*Math.sin(px*6+py*3.1)
      const rx=Math.round((px+bendX)*32+(grain%3-1))/32
      const ry=Math.round((py+bendY)*20+((grain>>>6)%3-1))/20
      d+=d?'H'+rx+'V'+ry:'M'+rx+','+ry
    }
  }
  return d+'Z'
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
      // Join both rails at the keel, below the carving's throat.
      if (i===slices.length) return (slices[i-1][0]+slices[i-1][1])/2+(side?.19:-.19)
      return avg
    }),
  )
  return { start, ends }
}

type Rails = NonNullable<ReturnType<typeof hull>>
export function railStrips({start,ends}: Rails,gate?:number){
  const strips:{x:number;y:number;slope:number;texture:string;height:number;offset:number;reflection?:number}[]=[]
  ends.slice(1).forEach(([top,bottom],i)=>{
    const [a,b]=ends[i],x=start+i
    const put=(y:number,slope:number,texture:string,height:number,offset:number,reflection?:number)=>
      strips.push({x,y,slope,texture,height,offset,reflection})
    put(b,bottom-b,'hull',.54,1.4,.21)
    if(i%4!==2)put(b,bottom-b,'hull',.2,2.03+.09*(i%3),.09)
    put(a,top-a,'gunwale',.93,-.82)
    put(b,bottom-b,'hull',1.55,-.15)
    if(x!==gate)put(b,bottom-b,'gunwale',.64,-.63)
  })
  return strips
}

function Bulwarks({ rail, wood, gate, deckOnly }: { rail: Rails; wood: string; gate?: number;deckOnly?:boolean }) {
  const {start,ends}=rail
  const line = (side: number) => ends.map((pair, i) => [i + start, pair[side]].join(','))
  const deck = 'M' + line(0).concat(line(1).reverse()).join('L') + 'Z'
  return (
    <>
      <path d={deck} fill="#192034" stroke="#15182e" strokeWidth=".15" transform="translate(0 .56)" />
      <path d={deck} fill={wood} stroke="#341f31" strokeWidth=".13" />
      {!deckOnly&&railStrips(rail,gate).map(({x,y,slope,texture,height,offset,reflection},i)=>
          <image key={i} href={'/environment/' + texture + '.png'} opacity={reflection}
            transform={'matrix(1 ' + slope + ' 0 ' + (reflection ? -1 : 1) + ' ' + x + ' ' + y + ')'}
            x={-0.025} y={reflection ? -height-offset : offset} width={1.05} height={height} preserveAspectRatio="none"/>
      )}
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
  const road = layers.has('cobblestone') && (surface === 'frost' || surface === 'snow')
  const track = layers.has('dirt') && (surface === 'grass' || surface === 'snow')
  const coastal = layers.has('sea') && ['snow', 'ice', 'frost', 'planks'].includes(surface)
  const shore = layers.has('water') && (surface === 'sand' || surface === 'grass' || surface === 'dirt')
  if (!road && !track && !cliffs && !coastal && !shore)
    return board.extended ? { base: surface, layers: [...layers], plain: true } : undefined
  return { base: surface, layers: [...layers].sort((a, b) => road ? Number(b === 'snow') - Number(a === 'snow') : Number(a === 'stone') - Number(b === 'stone')) }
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
    const field = s === 'wood' || s === 'planks' ? 'heartwood' : s === 'grass' ? 'pasture' :
      s === 'stone' && !cutaway || s === 'cobblestone' ? 'oldSetts' : s === 'sand' || s === 'dirt' ? 'clay' : undefined
    if(field) {
      // The large patches cross tile boundaries. Keep a second, finer scale
      // in earth and sand, with the original hue visible through the wear.
      const size = field==='pasture'?7.75:field==='heartwood'?4.4:field==='clay'?6.4:4.15
      const strength = s==='sand'?.23:field==='heartwood'?.52:field==='oldSetts'?.72:.68
      return <pattern key={s} id={prefix+'-'+s} width={size} height={size} patternUnits="userSpaceOnUse">
        <rect width={size} height={size} fill={colours[s]}/>
        <image href={'/environment/'+s+'.png'} width={size} height={size} opacity={s==='sand'?.87:.5}/>
        <image href={'/environment/'+field+'.png'} width={size} height={size} opacity={strength}/>
      </pattern>
    }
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
  weather=true,
  deckOnly=false,
  pitch = 1,
}: {
  layout: Layout
  board: Board
  weather?:boolean
  deckOnly?:boolean
  plan: NonNullable<ReturnType<typeof landscape>>
  pitch?: number
}) {
  const { columns: w, rows: h } = board
  const cutaway = layout.cutaway && plan.layers.includes('stone')
  const bare = layout.karst.size > 0
  const prefix = useId().replace(/:/g, '')
  const paint = (s: GmSurface) => 'url(#' + prefix + '-' + s + ')'
  const { base, layers, rail } = plan
  const area = board.extended ? extent(w, h) : { width: w, height: h }
  const at = (x: number, y: number) => layout.materials.get(x + ',' + y)
  const rockAt = (x:number,y:number) => bare ? layout.karst.has(x+','+y) : at(x,y)==='stone'
  // Carry the cut edge around the vertical returns at chamber mouths.
  const returns = []
  if (cutaway)
    for (let x = 1; x < w; x++) {
      for (let y = 0; y < h;) {
        const rock = rockAt(x,y)
        if (rock === rockAt(x-1,y)) {
          y++
          continue
        }
        let start = y
        while (y < h && rockAt(x,y) === rock && rockAt(x-1,y) !== rock) y++
        const tunnel = bare && board.extended
        if (tunnel && start === 0) start -= 8
        const length = y - start + (tunnel && y === h ? 8 : 0)
        if (length < 2 && !bare) continue
        // Keep the narrow portrait illustration upright at the board pitch.
        const count = Math.max(1, Math.round(length / (bare?2.7:4.5)))
        const span = Math.max(bare ? 2 : 4.3, (length / count) * 1.24)
        for (let i = 0; i < count; i++) {
          const centre = start + ((i + 0.5) * length) / count
          const row = bare ? centre :
            start + length / 2 < h / 2
              ? Math.min(centre, y + 0.08 - span / 2)
              : Math.max(centre, start - 0.15 + span / 2)
          returns.push(
            <image
              key={x + ',' + row}
              href={bare?'/environment/fault.png':'/environment/iceEdge.png'}
              transform={'translate(' + x + ' ' + row + ') scale(' + (rock ? 1 : -1) + ' 1)'}
              x={bare?-.46:-.22}
              y={-span * 0.5}
              width={bare ? .93 : span * 0.22}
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
        {bare && <rect {...area} fill={paint('stone')} opacity={.24}/>}
        {!board.extended &&
          layers.includes('sea') &&
          Array.from({ length: w }, (_, x) => layout.materials.get(x + ',' + (h - 1))).every((m) => m === 'sea') && (
            <path d={'M0 ' + h + 'H' + w} stroke={paint('sea')} strokeWidth={0.52} />
          )}
        {rail ? (
          <g transform={plan.vertical ? 'translate(0 ' + h + ') rotate(-90)' : undefined}>
            <Bulwarks deckOnly={deckOnly} rail={rail} wood={paint('wood')} gate={layout.props.get('gangway')?.x} />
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
            const beach = s==='water' && ['sand','grass','dirt','stone','ice','snow'].includes(base)
            const estuary = s === 'sea' && layers.includes('water') && (base === 'snow' || base === 'ice')
            const snowRoad = (s==='cobblestone'||s==='dirt'||s==='stone') && (base==='frost'||base==='snow')
            const snowBed = s==='snow' && base==='frost' && layers.includes('cobblestone')
            const thaw = (s==='ice' && ['snow','frost'].includes(base)) || (s==='grass' && base==='dirt')
            const rim = snowRoad || snowBed || thaw
            const track = s==='dirt' && ['grass','sand','stone'].includes(base)
            const worn = (s==='cobblestone'||s==='stone') && (base==='grass'||base==='dirt'||base==='sand')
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
                if (s==='stone'&&bare) return rockAt(x,y)
                if (at(x, y)) return at(x, y) === s
                // Carry a stream underneath its crossing without turning a
                // walkable bridge into water for movement or targeting.
                if (s === 'water' && layout.decks.has(x + ',' + y))
                  return (at(x, y - 1) === s && at(x, y + 1) === s) ||
                    (at(x - 1, y) === s && at(x + 1, y) === s)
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
              rim || estuary || worn || s === 'dirt' || s === 'water',
              board.extended
                ? layers.includes('cobblestone') ||
                  (layers.includes('planks') && !layers.includes('sea') && !layers.includes('water'))
                  ? 'straight'
                  : 'organic'
                : undefined,
              rim || beach || estuary || track || worn,
              beach || estuary,
            )
            return (
              <g key={s} opacity={s === 'ice' ? 0.32 : 1}>
                {worn && <path d={d} fill="none" stroke="#655340" strokeWidth=".42" opacity=".39" strokeLinejoin="round"/>}
                {estuary && <path d={d} fill="none" stroke="#68869e" strokeWidth=".42" opacity=".34" strokeLinejoin="round"/>}
                {beach && <path d={d} fill="none" stroke={base==='sand'?'#9d724d':'#395649'}
                  strokeWidth=".52" strokeLinejoin="round" opacity=".34" />}
                {edge && !rim && !worn && !track && !plan.plain && !beach && (
                  <path d={d} fill="none" stroke={edge} strokeWidth={s === 'dirt' ? 0.48 : 0.23} opacity={0.75} />
                )}
                {track && <path d={d} stroke={paint(s)} strokeWidth=".66" fill="none" strokeLinejoin="round" opacity=".23"/>}
                <path d={d} fill={paint(s)} fillRule="evenodd" />
                {snowRoad && <g fill="none" strokeLinejoin="round">
                  <path d={d} stroke="#b6c3e2" strokeWidth=".84" opacity=".24"/>
                  <path d={d} stroke="#d6e5fc" strokeWidth=".46" opacity=".46"/>
                  <path d={d} stroke={paint(base)} strokeWidth=".24" opacity=".86"/>
                  <path d={d} stroke="#f6f7ff" strokeWidth=".115" strokeDasharray=".19 .28 .38 1.23 .26 .96" opacity=".5"/>
                </g>}
                {thaw && <path d={d} fill="none" stroke={paint(base)} strokeWidth=".42" strokeLinejoin="round" opacity=".52"/>}
                {beach && <>
                  <clipPath id={prefix+'-shallows'}><path d={d} clipRule="evenodd"/></clipPath>
                  <g clipPath={'url(#'+prefix+'-shallows)'} fill="none" strokeLinejoin="round">
                    <path d={d} stroke="#235473" strokeWidth="4.3" opacity=".09" />
                    <path d={d} stroke="#8fd3be" strokeWidth="2.32" opacity=".125" />
                    <path d={d} stroke="#8fd3be" strokeWidth="1.2" opacity=".18" />
                    <path d={d} stroke="#c5e0bb" strokeWidth=".48" opacity=".33" />
                    <path d={d} stroke="#e5f6df" strokeWidth=".1" opacity=".68" strokeDasharray=".31 .8 .19 .16 .46 1.15"/>
                  </g>
                </>}
                {worn && <path d={d} fill="none" stroke={paint(base)} strokeWidth=".3" strokeDasharray=".09 .32 .18 .6 .26 .06" opacity=".72"/>}
                {track && <path d={d} fill="none" stroke={base==='snow'?'#f4fcff':'#acb66a'}
                  strokeDasharray=".34 .19 .23 .72 .12 .16" strokeWidth=".22" opacity=".42"/>}
              </g>
            )
          })
        )}
      </g>
      {weather&&<GmWeathering layout={layout} base={base} columns={w} rows={h}/>}
      {returns}
      {bare && <GmKarst rock={layout.karst} w={w} h={h} pitch={pitch} extended={board.extended}/>}
    </svg>
  )
}
