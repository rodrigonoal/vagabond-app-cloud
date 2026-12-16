import { memo, useMemo, useId } from 'react'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { GmLightFalloff } from './GmLightFalloff'
import { feetPerSquare } from '@vagabond/domain/distance'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import { heldLightPoints } from '../art/held-light'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import { litHands, type LitHands, activeLights, illumination, lightPaths } from '@vagabond/domain/gm-lights'
import type { LightCarrier } from '@vagabond/domain/gm-lights'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmHero } from '@vagabond/domain/gm-table'
import type { Ground } from './GmRelief'
import { useT } from './language'

// These are grade colors and opacities only. The coverage service below
// never consumes the palette or the strength of the decorative layers.
const grades: Record<GmLighting['profile'], [string, string, string]> = {
  tavern: ['#ee943e', '#43223f', '#3d1839'],
  forest: ['#e7eb83', '#1b543c', '#16223a'],
  cavern: ['#688eea', '#1a265a', '#140e34'],
  dungeon: ['#b8b2ca', '#333249', '#251c39'],
  temple: ['#ffe9b0', '#604164', '#392244'],
  snow: ['#f5fcff', '#75ace0', '#304576'],
  swamp: ['#aabe84', '#24534a', '#212c39'],
  desert: ['#ffda79', '#bb633b', '#602e41'],
  laboratory: ['#ded5fa', '#3b3e5b', '#201738'],
  station: ['#ffe398', '#604c57', '#322541'],
}
const colors: Record<string, string> = {
  fireplace: '#ff9733',
  fire: '#ffb53d',
  grainHearth: '#ffbe5e',
  crystal: '#3afff6',
  amethyst: '#bf85ff',
  pierLamp: '#ffd875',
  streetlamp: '#ffb052',
  beacon: '#88fcff',
}
const trees = new Set(['oak', 'pine', 'snow-pine', 'mangrove', 'canopy'])
type Marker = LightCarrier & Pick<PublicToken, 'sprite' | 'east'> & { heroId?: number }
export function useIllumination(
  columns: number,
  rows: number,
  tokens: readonly Marker[],
  ground: Ground,
  lighting?: GmLighting,
  heroes?: Map<number, GmHero>,
  moving?: Map<number, GmPoint>,
  east?: ReadonlySet<number>,
  profiles?: ReadonlyMap<number, string | undefined>,
) {
  const ambient = lighting?.ambient ?? 'lit'
  return useMemo(() => {
    const actors = tokens.map((t) => ({
      ...t,
      ...moving?.get(t.id),
      controlled: t.lights !== undefined,
      lights: activeLights(t.lights, heroes?.get(t.heroId ?? -1)?.combat?.heldLights),
    }))
    const field = illumination(columns, rows, actors, ground.relief, ambient, lighting?.dim)
    const hands = new Map<number, LitHands>()
    const offsets = new Map<number, GmPoint>()
    for (const actor of actors) {
      if (!actor.lights.length || profiles?.get(actor.id)) continue
      const published = actor.sprite && 'portrait' in actor.sprite ? actor.sprite : undefined
      const lit = published?.litHands ?? litHands(actor.lights)
      const portrait = published?.portrait ?? heroes?.get(actor.heroId ?? -1)?.combat?.sprite
      if (!lit || !portrait) continue
      hands.set(actor.id, lit)
      if (ground.pitch === 1) continue
      const points = heldLightPoints(portrait, lit, actor.east ?? east?.has(actor.id) ?? false)
      // Match the projected marker size in gm-diorama.css, including the
      // 98% ground anchor. Cell coverage stays at the carrier's support.
      const width = actor.width ?? 1, height = actor.height ?? 1
      const scale = 1.17 * Math.min(width, height) / 96
      for (const [i, emitter] of field.emitters.entries()) {
        if (emitter.carrier !== actor.id) continue
        const point = points.get(actor.lights.indexOf(emitter.source))
        if (point) offsets.set(i, {
          x: actor.x + width / 2 + point.x * scale,
          y: actor.y + height * .98 + point.y * scale / ground.pitch - ground.base(actor, actor),
        })
      }
    }
    // A single rigid plate can span several squares. Sample only occupied
    // squares, using exactly the field visible in this window.
    const shades = new Map<number, string>()
    if (ground.pitch !== 1 && (ambient !== 'lit' || lighting?.dim?.length))
      for (const actor of actors) {
        const body = gmFootprintCells(actor)
        const exposure =
          body.reduce((sum, p) => {
            const condition = field.at(p).condition
            return sum + (condition === 'dark' ? 1 : condition === 'dim' ? 0.38 : 0)
          }, 0) / Math.max(1, body.length)
        if (!exposure) continue
        const amount = exposure * (actor.kind === 'object' ? 0.46 : 0.31)
        shades.set(actor.id, 'brightness(' + (1 - amount) + ') saturate(' + (1 - exposure * 0.28) + ')')
      }
    return {
      actors,
      field,
      shades,
      hands,
      offsets,
      columns,
      rows,
      ground,
    }
  }, [columns, rows, tokens, ground, ambient, lighting?.dim, heroes, moving, east, profiles])
}
type SceneLight = ReturnType<typeof useIllumination>

export const GmLightingLayer = memo(function GmLightingLayer({
  data,
  contacts,
  lighting,
  overlay,
}: {
  data: SceneLight
  contacts: ReadonlyMap<number, { y: number; dx?: number }>
  lighting?: GmLighting
  overlay?: boolean
}) {
  const t = useT()
  const id = useId().replace(/:/g, '')
  const { field, actors, ground, columns, rows } = data
  const pitch = ground.pitch
  const soft = lighting?.level === 'soft'
  const atmosphere = pitch !== 1 && lighting && lighting.level !== 'off'
  const daylight = (lighting?.ambient ?? 'lit') === 'lit'
  const shaded = new Set(lighting?.dim?.map((p) => p.y * columns + p.x))
  const muted = !!shaded.size || !daylight
  const cold = useMemo(
    () =>
      new Set(
        field.emitters.flatMap((e, i) => {
          const host = actors.find((a) => a.id === e.carrier)
          const moon =
            (!!host?.scenery && ['crystal', 'amethyst', 'retort', 'orrery', 'beacon'].includes(host.scenery)) ||
            e.source.id === 'moon' ||
            e.source.id === 'torch-frigidflame' ||
            e.source.id === 'moonlit-blade'

          return moon ? [i] : []
        }),
      ),
    [actors, field],
  )
  if (!overlay && !atmosphere && !muted && !field.emitters.length) return null
  const [tone, shade, shadow] = grades[lighting?.profile ?? 'dungeon']
  const ceremonial: Record<string, string> = {
    riverOne: '#8ae9ff',
    goldHare: '#ffb950',
    starOwl: '#a2acff',
    whiteWolf: '#b1e4d8',
    greyStag: '#b0bdcf',
    fiveLintel: '#ffe9b0',
    sevenRing: '#c9b0e8',
  }
  const wash =
    lighting?.profile === 'temple'
      ? (ceremonial[actors.find((a) => a.scenery && ceremonial[a.scenery])?.scenery ?? ''] ?? tone)
      : tone
  const path = (index: number) => {
    const x = index % columns,
      y = Math.floor(index / columns)
    // The fallback wash also covers the exposed vertical face.
    // End each run where the next projected top begins so adjoining
    // dark and dim squares never leave a full-bright slit.
    const top = y - ground.shift({ x, y })
    const bottom = y + 1 - ground.shift({ x, y: y + 1 })
    return 'M' + x + ' ' + top + 'h1V' + bottom + 'h-1z'
  }
  const region = (kind: string) => field.cells.map((c, i) => (c.condition === kind ? path(i) : '')).join('')
  const lit = region('lit'),
    dim = region('dim'),
    dark = region('dark')
  const fixtures = actors.filter((t) => t.kind === 'object')
  const visible =
    lighting?.ambient === 'lit' ? [] : fixtures.filter((t) => t.scenery && colors[t.scenery] && !t.controlled)
  const paths = lightPaths(columns, fixtures, ground.relief)
  const smooth = atmosphere && muted && (field.emitters.length > 0 || visible.length > 0 || shaded.size > 0)
  const lamps: Lamp[] =
    atmosphere && muted
      ? field.emitters.map((e, i) => ({
          id: e.carrier,
          x: data.offsets.get(i)?.x ?? e.origin.x + 0.5,
          y: data.offsets.get(i)?.y ?? e.origin.y + 0.45 - ground.shift(e.origin),
          radius: e.feet / feetPerSquare,
          level: ground.at(e.origin.x, e.origin.y)?.level ?? 0,
          covered: new Set(e.cells.filter((k) => !daylight || shaded.has(k))),
        }))
      : []
  const blooms = visible.map((a) => {
    const x = a.x + (a.width ?? 1) / 2,
      y = a.y + (a.height ?? 1) - ground.base(a, a) - 0.32
    const reflected = a.scenery === 'crystal' || a.scenery === 'amethyst'
    const r = a.scenery === 'fireplace' ? 4.4 : reflected ? 1.15 : 2.55
    const origin = { x: Math.floor(x), y: a.y + (a.height ?? 1) - 1 }
    const reaches = paths(origin, gmFootprintCells(a))
    const covered = new Set<number>()
    for (let i = 0; i < field.cells.length; i++) {
      const p = { x: i % columns, y: Math.floor(i / columns) }
      if (
        field.cells[i].condition !== 'dark' &&
        Math.abs(p.x - origin.x) <= r + 1 &&
        Math.abs(p.y - origin.y) <= r * 1.14 + 1 &&
        reaches(p)
      )
        covered.add(i)
    }
    // Crystals pick up a local tint in available light. Only flames and
    // luminous fixtures can motivate a cast without a registered source.
    if (covered.size && !reflected)
      lamps.push({ id: a.id, x, y, radius: r, covered, level: ground.at(origin.x, origin.y)?.level ?? 0 })
    return { id: a.id, x, y: y + ground.base(a, a), radius: r, color: colors[a.scenery!] }
  })
  const halo = (c: string, key: string) => (
    <radialGradient id={id + key} key={key}>
      <stop stopColor={c} stopOpacity=".96" />
      <stop offset=".18" stopColor={c} stopOpacity=".81" />
      <stop offset=".59" stopColor={c} stopOpacity=".31" />
      <stop offset="1" stopColor={c} stopOpacity="0" />
    </radialGradient>
  )
  return (
    <>
      <svg
        aria-hidden="true"
        className="gm-atmosphere"
        data-strength={lighting?.level ?? 'off'}
        data-ambient={lighting?.ambient ?? 'lit'}
        viewBox={'0 0 ' + columns + ' ' + rows}
        preserveAspectRatio="none"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id={id + 'cast'}>
            <stop stopColor={shadow} stopOpacity=".93" />
            <stop offset=".54" stopColor={shadow} stopOpacity=".63" />
            <stop offset="1" stopColor={shadow} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id + 'sky'} x2=".55" y2="1">
            <stop stopColor={wash} stopOpacity=".56" />
            <stop offset=".66" stopColor={shade} stopOpacity=".48" />
            <stop offset="1" stopColor={shade} stopOpacity=".82" />
          </linearGradient>
          {halo(shadow, 'shadow')}
          {halo('#fff0a0', 'leaf')}
          <clipPath id={id + 'lit'}>
            <path d={lit} />
          </clipPath>
        </defs>
        {atmosphere && (
          <g opacity={soft ? 0.68 : 1}>
            <rect
              width={columns}
              height={rows}
              fill={'url(#' + id + 'sky)'}
              opacity={lighting.profile === 'cavern' ? 0.54 : 0.38}
            />
            <g fill={'url(#' + id + 'shadow)'}>
              {fixtures.map((a) => {
                const tree = trees.has(a.scenery ?? ''),
                  wall = a.terrain === 'wall' || a.symbol === 'wall'
                // Illustrated props already carry contact at the painted base.
                // Keep ambient occlusion local to the canopy and bare masonry.
                if (!tree && (!wall || a.scenery)) return null
                const w = a.width ?? 1,
                  h = a.height ?? 1
                const y = a.y - ground.base(a, a)
                if (tree)
                  return <ellipse key={a.id} cx={a.x + w / 2} cy={y + h * 0.91} rx=".85" ry=".48" opacity=".19" />
                return (
                  <rect
                    key={a.id}
                    x={a.x - 0.04}
                    y={y + 0.06}
                    width={w + 0.08}
                    height={h + 0.06}
                    fill={shadow}
                    opacity=".27"
                    rx=".08"
                  />
                )
              })}
            </g>
            <g clipPath={'url(#' + id + 'lit)'}>
              {lighting.profile === 'forest' &&
                fixtures
                  .filter((a) => trees.has(a.scenery ?? ''))
                  .map((a) => (
                    <ellipse
                      key={a.id}
                      cx={a.x - 0.14}
                      cy={a.y + 1.6 - ground.base(a, a)}
                      rx="1.85"
                      ry="1.23"
                      opacity=".34"
                      fill={'url(#' + id + 'leaf)'}
                    />
                  ))}
            </g>
            {blooms.map(({ id }) => (
              <g key={id} data-bloom={id} />
            ))}
          </g>
        )}
        {muted && (
          <g shapeRendering="crispEdges" visibility={smooth ? 'hidden' : undefined}>
            <path data-condition="dark" d={dark} fill="#090d2a" opacity=".59" />
            <path data-condition="dim" d={dim} fill="#202444" opacity=".205" />
          </g>
        )}
        {field.emitters.map((e, i) => (
          <g
            key={i}
            data-emitter={e.carrier}
            data-hand-x={data.offsets.get(i)?.x}
            data-hand-y={data.offsets.get(i)?.y}
            data-radius={e.feet}
            data-cells={e.cells.join(',')}
            data-source-glow={smooth ? e.carrier : undefined}
          />
        ))}
        {atmosphere && <CastShadows contacts={contacts} data={data} lamps={lamps} paint={id + 'cast'} soft={soft} />}
      </svg>
      {smooth && <GmLightFalloff {...data} lighting={lighting} cold={cold} decorations={blooms} />}
      {overlay && (
        <svg
          className="gm-light-overlay"
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox={'0 0 ' + columns + ' ' + rows}
          preserveAspectRatio="none"
        >
          <path fill="#ffc354" d={lit} opacity=".36" />
          <path fill="#a2c6fc" d={dim} opacity=".36" />
          <path fill="#120f34" d={dark} opacity=".29" />
          {field.cells.map((c, i) => {
            const x = i % columns,
              y = Math.floor(i / columns)
            const mark = c.condition === 'dark' ? t('E', 'D') : c.condition === 'dim' ? t('P', 'M') : t('I', 'L')
            return (
              <text
                key={i}
                data-condition={c.condition}
                data-x={x}
                data-y={y}
                textAnchor="middle"
                transform={
                  'translate(' + (x + 0.5) + ' ' + (y + 0.52 - ground.shift({ x, y })) + ') scale(1 ' + 1 / pitch + ')'
                }
                y=".09"
                fontSize=".25"
                fontWeight="bold"
                stroke="#181329"
                strokeWidth=".075"
                paintOrder="stroke"
                fill={c.condition === 'lit' ? '#ffde8a' : c.condition === 'dim' ? '#acdcff' : 'white'}
              >
                {mark}
              </text>
            )
          })}
        </svg>
      )}
    </>
  )
})

// Cast from the contact point of each upright plate, away from the strongest
// visible lamp. Only one shadow per object keeps overlapping lamps restrained.
type Lamp = { level: number; id: number; x: number; y: number; radius: number; covered: Set<number> }
function CastShadows({
  data,
  lamps,
  paint,
  soft,
  contacts,
}: {
  contacts: ReadonlyMap<number, { y: number; dx?: number }>
  data: SceneLight
  lamps: Lamp[]
  paint: string
  soft: boolean
}) {
  const { actors, columns, ground } = data
  if (!lamps.length) return null
  return (
    <g fill={'url(#' + paint + ')'} aria-hidden="true">
      {actors.map((a) => {
        const prop = a.scenery && gmScenery[a.scenery]
        if (a.kind === 'object' && (!prop || prop.layer === 'floor' || prop.layer === 'span' || prop.layer === 'face'))
          return null
        if (lamps.some((l) => l.id === a.id)) return null
        const width = a.width ?? 1,
          height = a.height ?? 1
        const body = gmFootprintCells(a)
        const support = contacts.get(a.id)
        const x = body.reduce((n, p) => n + p.x + 0.5, 0) / body.length + (support?.dx ?? 0)
        const base = ground.base(a, a)
        const y = a.y - base + (support?.y ?? height * 0.91)
        const level = Math.max(...body.map((p) => ground.at(p.x, p.y)?.level ?? 0))
        const source = lamps.reduce<{ angle: number; strength: number; id: number; rise: number } | undefined>(
          (best, lamp) => {
            const dx = x - lamp.x,
              dy = y - lamp.y
            const rise = lamp.level - level
            const d = Math.hypot(dx, dy, rise)
            const strength = 1 - d / (lamp.radius + 1)
            if (
              strength < 0.08 ||
              strength <= (best?.strength ?? 0) ||
              !body.some((p) => lamp.covered.has(p.y * columns + p.x))
            )
              return best
            return { angle: (Math.atan2(dy, dx) * 180) / Math.PI, strength, id: lamp.id, rise }
          },
          undefined,
        )
        if (!source) return null
        const tall = prop ? Math.max(0.7, Math.min(2.35, prop.height)) : Math.min(2, 1.21 * height)
        const length = 0.34 + (tall * (1 + source.strength * 0.55)) / Math.max(0.76, 1 + source.rise * 0.34)
        const radius = prop ? Math.min(1.2, Math.max(0.27, prop.contact * 0.42)) : Math.min(1.05, 0.32 * width)
        return (
          <g
            key={a.id}
            data-cast={a.id}
            data-from={source.id}
            transform={
              'translate(' + x + ' ' + y + ') rotate(' + source.angle + ') scale(' + length + ' ' + radius + ')'
            }
            opacity={(soft ? 0.54 : 0.6) * (0.33 + 0.67 * source.strength)}
          >
            <ellipse cx=".33" cy="0" rx=".55" ry=".91" opacity=".23" />
            <path d="M-.07 -.61 Q0 -1 .24 -.8 L.82 -.57 Q1.09 -.42 1 0 Q1.06 .5 .82 .57 L.24 .8 Q0 1 -.07 .61Z" />
          </g>
        )
      })}
    </g>
  )
}
