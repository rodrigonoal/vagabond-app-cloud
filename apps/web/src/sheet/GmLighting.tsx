import {creatureFinish,contactStrength} from '../art/creature-materials'
import type { GmLightSource } from '@vagabond/domain/light-items'
import { GmLightIcons } from './GmLightIcons'
import { memo, useMemo, useId } from 'react'
import { castsShadow } from './gm-environment-materials'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { emissionFor, lamps as lampColors, type Emission } from './gm-emission'
import type { GmSurface } from '@vagabond/domain/gm-table'
import { extent } from './gm-perimeter'
import { shadowLamps, surfaceField } from './gm-surface-light'
import { windowLights } from './gm-light-film'
import { GmLightFalloff } from './GmLightFalloff'
import {
  castShadow,
  fixturePosition,
  projectedSource,
  visualLights,
  type CastLamp,
} from './gm-light-model'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { HandSurface } from '../art/light-surface'
import { gmPortraitPose } from '@vagabond/domain/gm-visual-status'
import { figureAnchor } from './GmSceneArt'
import { heldLightPoints } from '../art/held-light'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import {
  litHands,
  type LitHands,
  handLight,
  type HandLight,
  activeLights,
  illumination,
} from '@vagabond/domain/gm-lights'
import type { LightCarrier } from '@vagabond/domain/gm-lights'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmHero } from '@vagabond/domain/gm-table'
import type { Ground } from './GmRelief'
import { materialField, shadowInks, shadowTone, type Contact } from './gm-contact'
import { useT } from './language'

// These are grade colors and opacities only. The coverage service below
// never consumes the palette or the strength of the decorative layers.
export const grades: Record<GmLighting['profile'], [string, string, string]> = {
  tavern: ['#ee943e', '#43223f', '#3d1839'],
  forest: ['#e7eb83', '#1b543c', '#16223a'],
  cavern: ['#688eea', '#1a265a', '#140e34'],
  dungeon: ['#b8b2ca', '#333249', '#251c39'],
  temple: ['#ffe9b0', '#604164', '#392244'],
  snow: ['#f5fcff', '#75ace0', '#304576'],
  swamp: ['#aabe84', '#24534a', '#212c39'],
  desert: ['#ffda79', '#bb633b', '#602e41'],
  laboratory: ['#ded5fa', '#3b3e5b', '#201738'],
  jungle: ['#bee678', '#204a43', '#182039'],
  station: ['#ffe398', '#604c57', '#322541'],
}
const trees = new Set(['oak', 'pine', 'snow-pine', 'mangrove', 'canopy'])
type Marker = LightCarrier & Pick<import('@vagabond/domain/gm-table').GmToken, 'movementMode'> & Pick<PublicToken, 'sprite' | 'east' | 'mapRole' | 'remains' | 'conditions' | 'frostburn'> & { heroId?: number }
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
  bodies?: ReadonlyMap<number, Contact | undefined>,
) {
  const ambient = lighting?.ambient ?? 'lit'
  const filterId = useId().replace(/:/g, '')
  return useMemo(() => {
    const hands = new Map<number, HandLight>()
    const actors = tokens.map((t) => {
      const combat = heroes?.get(t.heroId ?? -1)?.combat
      const lights = t.lights === undefined && !combat?.heldLights?.length ? undefined : activeLights(t.lights, combat?.heldLights)
      if (t.kind === 'hero' && lighting && lighting.level !== 'off' && ground.pitch !== 1) {
        const painted =
          t.sprite && 'handLight' in t.sprite ? t.sprite.handLight : handLight(combat?.sprite, lights ?? [])
        if (painted) hands.set(t.id, painted)
      }
      return {
        ...t,
        ...moving?.get(t.id),
        controlled: t.lights !== undefined && (!t.lights.length || t.lights.some((s) => !s.appearance)),
        lights,
      }
    })
    let freeId = 0
    for (const p of lighting?.points ?? [])
      if (p.light.on) {
        actors.push({ id: --freeId, kind: 'light', symbol: 'box', x: p.x, y: p.y, lights: [p.light], controlled: true })
      }
    const tactical = illumination(columns, rows, actors, ground.relief, ambient, lighting?.dim)
    // Keep visual spill separate from the inspector, sunlight and tactical coverage.
    const organic = new Set<GmLightSource>()
    const materials = new Map<number, string>()
    const burning = new Set<number>()
    for (const a of actors) {
      if (!a.remains && a.conditions?.includes('burning') && !a.conditions.includes('invisible')) burning.add(a.id)
      const profile = profiles?.get(a.id) ?? (a.sprite && 'id' in a.sprite ? a.sprite.id : undefined)
      if (!profile || a.remains || !creatureFinish(profile)) continue
      materials.set(a.id, profile)
    }
    const illuminated =
      ground.pitch === 1 || !lighting || lighting.level === 'off' || (!materials.size && !burning.size)
        ? actors
        : actors.map((a) => {
            const finish = creatureFinish(materials.get(a.id))
            if (!finish?.radius && !burning.has(a.id)) return a
            const source: GmLightSource = {
              id: 'fixture',
              appearance: 'none',
              on: true,
              squares: finish?.radius ?? 2,
              color: a.frostburn || finish?.kind === 'wisp' ? '#69dfff' : '#ff993b',
            }
            organic.add(source)
            return { ...a, lights: [...(a.lights ?? []), source] }
          })
    const field = organic.size ? illumination(columns, rows, illuminated, ground.relief, ambient, lighting?.dim) : tactical
    const lights = visualLights(field, actors)
    const slots = new Map<number, LitHands>()
    const painted = new Set(lighting?.dim?.map((p) => p.y * columns + p.x))
    const offsets = new Map<number, GmPoint>()
    const surfaces = new Map<number, HandSurface>()
    const attached = new Set<number>()
    const byActor = new Map<number, number[]>()
    for (const [i, emitter] of field.emitters.entries()) {
      const indices = byActor.get(emitter.carrier) ?? []
      indices.push(i)
      byActor.set(emitter.carrier, indices)
    }
    for (const actor of actors) {
      const indices = byActor.get(actor.id)
      if (!indices) continue
      if (ground.pitch !== 1)
        for (const i of indices) {
          const finish = creatureFinish(materials.get(actor.id))
          if (finish && organic.has(field.emitters[i].source)) {
            const w = actor.width ?? 1,
              h = actor.height ?? 1,
              contact = bodies?.get(actor.id)
            const x = actor.x + w / 2 + (finish.side ?? 0) * w * ((actor.east ?? east?.has(actor.id)) ? -1 : 1)
            const lift = Math.max(0.16, (finish.rise ?? 0.55) * Math.min(w, h) - (contact?.depth ?? 0))
            const y =
              actor.y +
              h * 0.91 -
              ground.base(actor, contact?.flight ? { ...actor, movementMode: 'fly' } : actor) -
              lift / ground.pitch
            offsets.set(i, { x, y })
            Object.assign(lights[i], { x, y: actor.y + h / 2, lift })
            continue
          }
          const point = projectedSource(actor, field.emitters[i], ground)
          if (point) offsets.set(i, point)
        }
      if (!actor.lights?.length || profiles?.get(actor.id)) continue
      const published = actor.sprite && 'portrait' in actor.sprite ? actor.sprite : undefined
      const local = heroes?.get(actor.heroId ?? -1)?.combat?.sprite
      const portrait = published?.portrait ?? (local && gmPortraitPose(local, actor.movementMode))
      const lit = published?.litHands ?? litHands(actor.lights, portrait)
      if (!lit || !portrait) continue
      slots.set(actor.id, lit)
      if (ground.pitch === 1) continue
      const anchor = figureAnchor(actor)
      const {
        points,
        anchor: ink,
        mask,
      } = heldLightPoints(portrait, lit, actor.east ?? east?.has(actor.id) ?? false, !!anchor)
      const width = actor.width ?? 1,
        height = actor.height ?? 1
      const scale = (1.17 * Math.min(width, height)) / 96
      const surface: HandSurface = {
        sources: [],
        mask,
        shade: 0,
        soft: lighting?.level === 'soft',
        daylight: ambient === 'lit' && !painted.has(actor.y * columns + actor.x),
      }
      for (const i of indices) {
        const { source } = field.emitters[i]
        const index = actor.lights.indexOf(source)
        const point = points.get(index)
        if (!point) continue
        // Use the same foot or centred ink registration as the visible
        // canvas. Only the optical point is projected up the relief.
        const x = actor.x + (anchor?.x ?? width / 2) + (point.x - ink.x) * scale
        const rise = (ink.y - point.y) * scale - (bodies?.get(actor.id)?.depth ?? 0)
        const y = actor.y + (anchor?.y ?? height * 0.91) - rise / ground.pitch - ground.base(actor, actor)
        offsets.set(i, { x, y })
        // Cast from the real hand side even when the pawn is facing north
        // or south. Keep the ray origin just inside the supporting cell.
        const origin = field.emitters[i].origin
        lights[i].x = Math.max(origin.x + 0.01, Math.min(origin.x + 0.99, x))
        lights[i].y = origin.y + 0.5
        lights[i].lift = Math.max(0.18, rise)
        attached.add(i)
        const side = lit.left === index ? 'left' : 'right'
        surface.sources.push({
          ...point,
          index,
          lantern: portrait[side] === 'lantern',
          cold: source.id === 'torch-frigidflame',
        })
      }
      if (surface.sources.length && lighting && lighting.level !== 'off') surfaces.set(actor.id, surface)
    }
    const shades = new Map<number, string>()
    const filters = new Map<string, Marker>()
    const panels = new Map<string, string>()
    const emission = new Map<number, Emission>()
    if (ground.pitch !== 1 && lighting && lighting.level !== 'off') {
      const active = new Set(field.emitters.filter((e) => !e.source.appearance).map((e) => e.carrier))
      for (const a of actors) if (a.kind === 'object') emission.set(a.id, emissionFor(a, lighting, active.has(a.id)))
    }
    if (ground.pitch !== 1 && lighting && (lighting.level !== 'off' || ambient !== 'lit' || painted.size)) {
      function shadePlate(actor: Marker, key:string) {
        if (lighting?.level === 'off') {
          const shade = painted.has(actor.y*columns+actor.x) || ambient==='dim' ? .38 : ambient==='dark'?1:0
          return 'brightness('+(1-shade*(actor.kind==='object'?.46:.31))+')'
        }
        filters.set(key,actor)
        return (ambient==='dark'?'saturate(.81) ':'')+'url(#'+key+')'
      }
      for (const actor of actors) {
        if (actor.kind === 'light' || creatureFinish(materials.get(actor.id))?.radius && organic.size) continue
        const body = gmFootprintCells(actor)
        const key = filterId + '-plate-' + actor.id
        // Timber walls can join across token boundaries. Each panel samples
        // its own supporting cell, including hard occlusion at a corner.
        if (actor.kind === 'object' && !actor.scenery && !actor.surface &&
            (actor.terrain === 'wall' || actor.symbol === 'wall') && actor.symbol !== 'door' && actor.mapRole !== 'obstacle') {
          for (const cell of body) {
            const panel = { ...actor, ...cell, width: 1, height: 1 }
            const shade = shadePlate(panel, key + '-' + cell.x + '-' + cell.y)
            panels.set(cell.x + ',' + cell.y, shade || 'brightness(1)')
          }
        } else {
          const shade = shadePlate(actor, key)
          if (shade) shades.set(actor.id, shade)
        }
      }
    }
    return {
      actors,
      lights,
      field:tactical, optical:field, organic,materials,
      shades,
      filters,
      panels,
      emission,
      hands,
      slots,
      offsets,
      attached,
      bodies,
      surfaces,
      columns,
      rows,
      ground,
    }
  }, [columns, rows, tokens, ground, ambient, lighting, heroes, moving, east, profiles, filterId, bodies])
}
type SceneLight = ReturnType<typeof useIllumination>

export function lightLayout(data: SceneLight, lighting?: GmLighting, panes?: Parameters<typeof windowLights>[3]) {
  const { actors, columns, rows, ground, optical } = data
  const atmosphere = ground.pitch !== 1 && lighting && lighting.level !== 'off'
  const muted = !!lighting?.dim?.length || (lighting?.ambient ?? 'lit') !== 'lit'
  const fixtures = actors.filter(token => token.kind === 'object')
  const visible = fixtures.filter(
    token => token.scenery && lampColors[token.scenery] && !token.controlled && data.emission.get(token.id)?.panes[0] === 'warm',
  )
  const windows = atmosphere ? windowLights(columns, rows, fixtures, panes, data.emission) : []
  const smooth = !!atmosphere && (windows.length > 0 || visible.length > 0 || optical.emitters.length > 0 || muted)
  const blooms = visible.map(actor => ({
    id: actor.id, ...fixturePosition(actor), radius: actor.scenery === 'retort' ? 1.65 : 2.55, color: lampColors[actor.scenery!],
  }))
  return { fixtures, windows, smooth, blooms }
}

const SurfaceFilter = memo(function SurfaceFilter({ id, actor }: { id: string; actor: number }) {
  return <filter id={id} data-surface-lit={actor} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
    <feImage preserveAspectRatio="none" result="wash" />
    <feComposite in="SourceGraphic" in2="wash" operator="arithmetic" k1="1" />
  </filter>
})

export const GmLightingLayer = memo(function GmLightingLayer({
  data,
  contacts,
  attachments,
  lighting,
  overlay,
  extended,
  panes,
  surface,
  guidesOnly,
}: {
  guidesOnly?:boolean
  surface?: GmSurface
  panes?: Parameters<typeof windowLights>[3]
  extended?: boolean
  data: SceneLight
  attachments?: ReadonlyMap<number, import('@vagabond/domain/gm-grapple').ActorAttachment>
  contacts: ReadonlyMap<number, { y: number; dx?: number; span?: number }>
  lighting?: GmLighting
  overlay?: boolean
}) {
  const t = useT()
  const id = useId().replace(/:/g, '')
  const { optical:field, actors, ground, columns, rows } = data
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
            (!!host?.scenery &&
              ['monolith', 'crystal', 'amethyst', 'stormShard', 'orrery', 'starOwl'].includes(host.scenery)) ||
            e.source.id === 'moon' ||
            e.source.id === 'torch-frigidflame' ||
            e.source.id === 'moonlit-blade'

          return moon ? [i] : []
        }),
      ),
    [actors, field],
  )
  const { film, scene, lamps, fixtures, blooms } = useMemo(() => {
    const { fixtures, windows, smooth, blooms: decorations } = lightLayout(data, lighting, panes)
    const film = !guidesOnly && smooth && lighting ? { ...data, field, surface, windows, lighting, cold, decorations } : undefined
    const scene = film && surfaceField(film)
    return { film, scene, fixtures, blooms: decorations, lamps: scene && muted ? shadowLamps(scene) : [] }
  }, [cold, data, field, guidesOnly, lighting, muted, panes, surface])
  const smooth = !!film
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
  const regions = { lit: '', dim: '', dark: '' }
  if (overlay || muted) data.field.cells.forEach(({ condition }, index) => {
    if (overlay || condition !== 'lit') regions[condition] += path(index)
  })
  const { lit, dim, dark } = regions
  const area = extent(columns, rows)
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
      {!guidesOnly && <>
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
          {smooth && [...data.filters].map(([key, actor]) => <SurfaceFilter key={key} id={key} actor={actor.id} />)}
          {Object.entries(shadowInks).map(([name, ink]) => (
            <radialGradient key={name} id={id + 'cast-' + name} fx=".16" fy=".5">
              <stop stopColor={'rgb(' + ink + ')'} stopOpacity=".94" />
              <stop offset=".44" stopColor={'rgb(' + ink + ')'} stopOpacity=".56" />
              <stop offset="1" stopColor={'rgb(' + ink + ')'} stopOpacity="0" />
            </radialGradient>
          ))}
          <linearGradient
            id={id + 'sky'}
            x2=".55"
            y2="1"
            gradientUnits={extended ? 'userSpaceOnUse' : undefined}
            gradientTransform={extended ? 'scale(' + columns + ' ' + rows + ')' : undefined}
          >
            <stop stopColor={wash} stopOpacity=".56" />
            <stop offset=".66" stopColor={shade} stopOpacity=".48" />
            <stop offset="1" stopColor={shade} stopOpacity=".82" />
          </linearGradient>
          {halo(shadow, 'shadow')}
          {halo('#fff0a0', 'leaf')}
        </defs>
        {atmosphere && (
          <g opacity={soft ? 0.68 : 1}>
            <rect
              {...(extended ? area : { width: columns, height: rows })}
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
                    y={y + h - .18}
                    width={w + 0.08}
                    height={.51}
                    fill={shadow}
                    opacity=".24"
                    rx=".08"
                  />
                )
              })}
            </g>
            <g>
              {lighting.profile === 'forest' &&
                daylight &&
                fixtures
                  .filter((a) => trees.has(a.scenery ?? ''))
                  .map((a) => (
                    <ellipse
                      key={a.id}
                      cx={a.x - 0.14}
                      cy={a.y + 1.6 - ground.base(a, a)}
                      rx="1.85"
                      ry="1.23"
                      opacity={shaded.size ? 0.1 : 0.19}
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
            {extended && !daylight && (
              <path
                d={`M${area.x} ${area.y}h${area.width}v${area.height}h-${area.width}ZM0 0H${columns}V${rows}H0Z`}
                fillRule="evenodd"
                fill={lighting?.ambient === 'dark' ? '#090d2a' : '#202444'}
                opacity={lighting?.ambient === 'dark' ? 0.59 : 0.205}
              />
            )}
            <path data-condition="dark" d={dark} fill="#090d2a" opacity=".59" />
            <path data-condition="dim" d={dim} fill="#202444" opacity=".205" />
          </g>
        )}
        {field.emitters.map((e, i) => (
          <g
            key={i}
            data-emitter={data.organic.has(e.source)?undefined:e.carrier}
            data-creature-light={data.organic.has(e.source)?e.carrier:undefined}
            data-hand-x={data.attached.has(i) ? data.offsets.get(i)?.x : undefined}
            data-hand-y={data.attached.has(i) ? data.offsets.get(i)?.y : undefined}
            data-source-x={data.offsets.get(i)?.x}
            data-source-y={data.offsets.get(i)?.y}
            data-radius={e.feet}
            data-cells={e.cells.join(',')}
            data-source-glow={smooth ? e.carrier : undefined}
          />
        ))}
        {atmosphere && <CastShadows surface={surface} attachments={attachments} sun={daylight && !shaded.size && ['desert','forest','snow','jungle','swamp','station'].includes(lighting.profile)} contacts={contacts} data={data} lamps={lamps} paint={id + 'cast'} soft={soft} />}
      </svg>
      {atmosphere && (
        <GmLightIcons soft={soft} attached={data.attached} actors={actors} field={field} ground={ground} />
      )}
      {atmosphere && field.emitters.map((e,i)=>{
        const point=data.offsets.get(i)
        if(!data.organic.has(e.source)||!point)return null
        return <span aria-hidden="true" key={e.carrier} className="gm-ember-light" data-carrier={e.carrier}
          style={{left:point.x/columns*100+'%',top:point.y/rows*100+'%',color:e.source.color,animationDelay:-e.carrier*.427+'s'}}/>
      })}
      {film && scene && <GmLightFalloff extended={extended} {...film} scene={scene} />}
      </>}
      {overlay && (
        <svg
          className="gm-light-overlay"
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox={'0 0 ' + columns + ' ' + rows}
          preserveAspectRatio="none"
        >
          {!guidesOnly&&<><path fill="#ffc354" d={lit} opacity=".36" />
          <path fill="#a2c6fc" d={dim} opacity=".36" />
          <path fill="#120f34" d={dark} opacity=".29" /></>}
          {data.field.cells.map((c, i) => {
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
type ShadowProps = {
  attachments?: ReadonlyMap<number, import('@vagabond/domain/gm-grapple').ActorAttachment>
  contacts: ReadonlyMap<number, { y: number; dx?: number; span?: number }>
  data: SceneLight
  surface?: GmSurface
  sun: boolean
  lamps: CastLamp[]
  paint: string
  soft: boolean
}

export function shadowLayout({ data, contacts, lamps, sun, soft, attachments }: Omit<ShadowProps, 'paint' | 'surface'>) {
  const { actors, columns, ground } = data
  if (!sun && !lamps.length) return []
  const walls = new Map<number,number>()
  const decks = new Set<number>()
  for (const a of actors) if (a.scenery && ['deck', 'bridge', 'gangway', 'wharf', 'footbridge', 'skiff'].includes(a.scenery))
    for (const p of gmFootprintCells(a)) decks.add(p.y * columns + p.x)
  for(const a of actors) if(a.terrain==='wall' || a.symbol==='wall'){
    for(const p of gmFootprintCells(a))walls.set(p.y*columns+p.x,a.id)
  }
  return actors.map((a) => {
        if (a.kind === 'light' || attachments?.get(a.id)?.pose === 'two-handed') return null
        const prop = a.scenery && gmScenery[a.scenery]
        if (a.kind === 'object' && (!prop || !castsShadow(prop.layer))) return null
        if (!data.surfaces.has(a.id) && lamps.some((l) => l.id === a.id)) return null
        const width = a.width ?? 1,
          height = a.height ?? 1
        const body = gmFootprintCells(a)
        const support = contacts.get(a.id)
        const bodyContact = data.bodies?.get(a.id)
        const x = body.reduce((n, p) => n + p.x + 0.5, 0) / body.length + (support?.dx ?? 0)
        const base = ground.base(a, a)
        const y = a.y - base + (a.remains ? height * .64 : support?.y ?? height * 0.91) - (bodyContact?.lip ?? 0)/ground.pitch
        const level = Math.max(...body.map((p) => ground.at(p.x, p.y)?.level ?? 0))
        const tall = a.remains ? .24 : prop ? Math.max(0.35, Math.min(2.35, prop.height)) : Math.min(2, 1.21 * height)
        // Outdoor daylight comes from the same upper left as the painted highlights.
        const source = sun ? {id:undefined, angle:32, length:Math.min(1.13,tall*.56), opacity:prop?.height ? .24 : .32} : castShadow(
          lamps,
          body.map((p) => p.y * columns + p.x),
          x,
          y + base,
          level,
          tall,
        )
        // Keep a dormant receiver for a lamp or pawn crossing into range.
        // The movement clock can reveal its own shadow without remounting SVG.
        const resting=source ?? {id:undefined,opacity:0,angle:0,length:0}
        // Clip only to physical geometry. Light reach was evaluated at the contact point.
        // Occluders themselves can receive a face highlight.
        const radians = resting.angle * Math.PI / 180
        const deck = body.some(p => decks.has(p.y * columns + p.x))
        const receives = (u: number, v: number) => {
          if (u < 0 || u >= columns || v < 0 || v >= data.rows) return false
          const index = v * columns + u, wall = walls.get(index), plane = ground.at(u, v)
          return (wall === undefined || wall === a.id) &&
            (plane?.level ?? 0) === level && !(plane?.material === 'gap' && !plane.walkable) &&
            deck === decks.has(index)
        }
        let length = Math.min(resting.length, 1.65)
        for(let d=.125;d<length;d+=.125){
          const u=Math.floor(x+Math.cos(radians)*d)
          const v=Math.floor(y+base+Math.sin(radians)*d)
          if (!receives(u, v)) {
            length=d
            break
          }
        }
        const radius = prop
          ? Math.min(1.2, Math.max(0.27, (support?.span ?? prop.contact) * 0.42))
          : Math.min(.86, .27 * width) * (a.remains ? .65 : 1)
        const opacity=contactStrength(data.materials.get(a.id)) * (soft ? 0.76 : 1) * (bodyContact?.flight ? .32 : bodyContact?.material==='water' ? .43 : prop ? 1 : .72)
        return { a, x, y, base, level, tall, length, radius, prop, source, resting, receives, opacity }
  })
}

function CastShadows(props: ShadowProps) {
  const { data: { actors, ground }, surface, sun, paint } = props
  const terrain = useMemo(() => materialField(actors, surface, ground.at), [actors, surface, ground])
  if (!sun && !props.lamps.length) return null
  return (
    <g aria-hidden="true">
      {shadowLayout(props).map(layout => {
        if (!layout) return null
        const { a, x, y, base, level, tall, length, radius, prop, source, resting, receives, opacity } = layout
        // The middle ray can clear a wall while one side of a broad body
        // crosses it. Clip the complete cast to its local receiving plane.
        const clip = paint + '-surface-' + a.id
        const extent = Math.ceil((sun ? length : 1.65) + radius)
        let path = '', clipped = false
        for (let v = Math.floor(y + base) - extent; v <= Math.floor(y + base) + extent; v++)
          for (let u = Math.floor(x) - extent; u <= Math.floor(x) + extent; u++) {
            if (receives(u, v)) path += 'M' + u + ' ' + (v - base) + 'h1v1h-1z'
            else clipped = true
          }
        if (!path) return null
        const tone = shadowTone(terrain(Math.floor(x), Math.floor(y + base)))
        const cast = (
          <g
            fill={'url(#' + paint + '-' + tone + ')'}
            key={a.id}
            data-cast={sun || !source ? undefined : a.id}
            data-shadow={sun ? undefined : a.id}
            data-contact={sun ? undefined : [x,y,base,level,tall,radius,opacity].join(' ')}
            data-daylight-cast={sun ? a.id : undefined}
            data-from={resting.id}
            transform={
              'translate(' + x + ' ' + y + ') rotate(' + resting.angle + ') scale(' + length + ' ' + radius + ')'
            }
            opacity={opacity*resting.opacity}
          >
            {prop && trees.has(a.scenery!) ? (
              <path d="M-.06 -.24 L.35 -.29 Q.52 -1.1 .84 -.78 Q1.16 -.3 .91 .56 Q.63 1.14 .32 .29 L-.06 .24Z"/>
            ) : prop ? (
              <path d="M-.04 -.81 L.74 -.94 Q1.08 -.82 1 .51 L.81 .95 L-.04 .81Z"/>
            ) : (
              <path d="M-.06 -.69 L.32 -.8 Q.57 -1 .78 -.53 Q1.06 -.44 1 .19 Q.95 .54 .72 .56 L.43 .88 L-.06 .66Z"/>
            )}
          </g>
        )
        return clipped ? (
          <g key={a.id} clipPath={'url(#' + clip + ')'}>
            <defs><clipPath id={clip}><path d={path} /></clipPath></defs>
            {cast}
          </g>
        ) : cast
      })}
    </g>
  )
}
