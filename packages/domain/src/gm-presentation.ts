import type { Portrait } from './sprite'
import { legacyIdentity } from './appearance'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { publicDiscoveries } from './gm-discovery-state'
import type { GmPublicDiscovery } from './gm-discovery-state'
import { statusRules } from '@vagabond/rulebook/status'
import { isScenery } from './gm-scenery'
import { gmBackdrop, gmLimits, gmSurfaces, defaultGmGrid, gmMarkerIsPublic, gmOverlayTools, gmTerrainTypes, gmMapRoles } from './gm-table'
import type { GmAreaGeometry, GmClock, GmCondition, GmEncounter, GmHero, GmOverlay, GmTimedEffect, GmToken } from './gm-table'
import type { GmPoint } from './gm-grid'
import { gmMapPublishedSymbol, gmPublishedMapElement } from './gm-map-semantics'
import { gmTokenFacing } from './gm-facing'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from './gm-druid'
export { gmPresentationHash, gmPresentationId } from './gm-presentation-route'

export type GmPresentationCamera = { zoom: number; centerX: number; centerY: number }
export type GmPresentationSettings = {
  background: boolean
  grid: boolean
  names: boolean
  conditions: boolean
  heroHealth: boolean
  healthBars: boolean
  overlays: boolean
  followCamera: boolean
}

export const initialGmPresentationSettings: GmPresentationSettings = {
  background: true, grid: true, names: true, conditions: true, heroHealth: true,
  healthBars: true, overlays: true, followCamera: false,
}

import {activeLights,litHands,type LitHands,handLight,type HandLight} from './gm-lights'
import {validSources,type GmLightSource} from './light-items'
export type PublicToken = Pick<GmToken, 'windowLight'|'lights'|'doorway' | 'surface' | 'scenery' | 'mirrored' | 'terrain' | 'mapRole' | 'id' | 'x' | 'y' | 'width' | 'height' | 'color' | 'symbol' | 'shape' | 'footprint' | 'facing'> & {
  kind: 'hero' | 'object' | 'marker'
  door?: 'open'
  sprite?: { portrait: Portrait; handLight?:HandLight; litHands?:LitHands } | { id: string; variant?: number }
  east?: boolean
  label: boolean
  name?: string
  conditions?: readonly GmCondition[]
  effects?: Pick<GmTimedEffect, 'id' | 'name' | 'die' | 'remaining'>[]
  health?: { fraction?: number; points?: { current: number; max: number } }
}

type PublicOverlay = GmAreaGeometry & Pick<GmOverlay, 'id' | 'color' | 'opacity'>

function publicAreaGeometry({ tool, origin, end, steps, widthSteps, heightSteps }: GmAreaGeometry): GmAreaGeometry {
  return { tool, origin: { x: origin.x, y: origin.y }, end: end && { x: end.x, y: end.y }, steps, widthSteps, heightSteps }
}

export type GmVisualView = { neutral?:boolean; diorama: boolean; east: ReadonlySet<number> }

export type GmPublicScene = {
  neutral?: boolean
  diorama?: boolean
  language: 'pt' | 'en'
  relief?: GmEncounter['relief']
  lighting?: GmEncounter['lighting']
  surface?: GmEncounter['surface']
  grid: { columns: number; rows: number; hex: boolean; visible: boolean; color?: string; opacity?: number }
  background?: { src: string; x: number; y: number; width: number; height: number; scale: number }
  tokens: PublicToken[]
  discoveries?: GmPublicDiscovery[]
  overlays: PublicOverlay[]
  previewArea?: GmAreaGeometry
  actionArea?: GmPoint[]
  clocks: { id: string; name: string; segments: number; filled: number }[]
  camera?: GmPresentationCamera
}

export type GmPresentationSource = {
  view?: GmVisualView
  encounter: GmEncounter
  heroes: readonly GmHero[]
  clocks?: readonly GmClock[]
  previewArea?: GmAreaGeometry
  actionArea?: readonly GmPoint[]
  camera?: GmPresentationCamera
}
type MarkerPublication = Pick<GmToken, 'kind' | 'heroId' | 'publication'>

export function gmMarkerSharesHealth(token: MarkerPublication, protagonistHealth = initialGmPresentationSettings.heroHealth) {
  return token.publication?.showHealth ?? (token.heroId !== undefined ? protagonistHealth : token.kind === 'enemy')
}

export function gmMarkerSharesConditions(token: MarkerPublication) {
  return token.publication?.showConditions ?? token.kind === 'enemy'
}

// Copy only fields used to paint a miniature. Never serialize the hero's
// combat record or unrecognized fields from imported appearance data.
function portraitFor(hero?: GmHero): Portrait {
  const sprite: Portrait = hero?.combat?.sprite ?? legacyIdentity(hero?.ancestry ?? '')
  const {ancestry,gender,appearance:a,element,left,right,both,armor} = sprite
  return { ancestry, gender, element, left, right, both, armor,
    appearance:a && { skin:a.skin, dye:a.dye, eyes:a.eyes, fabric:a.fabric, hair:a.hair, outfit:a.outfit, beard:a.beard,
      detail:a.detail, wingColor:a.wingColor, secondaryColor:a.secondaryColor, spineColor:a.spineColor, trimColor:a.trimColor, lightningColor:a.lightningColor,
      hornShape:a.hornShape, tailStyle:a.tailStyle, hornColor:a.hornColor, tailColor:a.tailColor } }
}

function publicLight({id,on,band,beam,direction,squares,color,appearance}:GmLightSource){
  return {id,on,...(band&&{band}),...(beam&&{beam}),...(direction&&{direction}),...(squares&&{squares}),...(color&&{color}),...(appearance&&{appearance})}
}
export function projectGmScene({ encounter, heroes, view, clocks = [], camera, actionArea, previewArea }: GmPresentationSource,
  settings: GmPresentationSettings, language: GmPublicScene['language']): GmPublicScene {
  // The Desk's camera mode is local. Only a rendered square backdrop
  // can opt unlabelled scenery into publication.
  const hex = (encounter.grid ?? defaultGmGrid).mode === 'hex'
  const heroById = new Map(heroes.map((hero) => [hero.id, hero]))
  const creatureById = new Map(encounter.enemies.map((creature) => [creature.id, creature]))
  const tokens = encounter.tokens.flatMap<PublicToken>((token) => {
    const hero = token.heroId === undefined ? undefined : heroById.get(token.heroId)
    const backdrop = !hex && settings.background && gmBackdrop(token, encounter)
    if ((token.heroId !== undefined && !hero) || !gmMarkerIsPublic(token, backdrop)) return []
    const publication = token.publication
    const creature = token.enemyId === undefined ? undefined : creatureById.get(token.enemyId)
    const kind = hero ? 'hero' : token.kind === 'object' && !creature ? 'object' : 'marker'
    const label = settings.names && publication?.showName !== false
    const form = gmHeroForm(encounter, token.heroId)
    const shape = gmDruidProfile(form)
    const formName = shape && (language === 'en' ? shape.profile.original : shape.profile.name)
    const publicIdentity = hero ? [hero.name, formName].filter(Boolean).join(' · ')
      : creature?.name || (token.kind === 'enemy' || token.kind === 'npc' ? token.name : '')
    const name = label ? publication?.name?.trim() || publicIdentity?.trim() : undefined
    const participant = hero ?? creature
    const current = participant?.hp
    const max = participant?.maxHp
    const profile = form ?? creature
    const lights = activeLights(token.lights, hero?.combat?.heldLights)
    const hands = settings.background && !encounter.underlay && encounter.grid?.mode !== 'hex' && litHands(lights,hero?.combat?.sprite)
    const sprite = profile?.profileId && gmReferenceProfileById.has(profile.profileId)
      ? { id: profile.profileId, variant:profile.variant }
      : hero || token.kind === 'hero' ? {portrait:portraitFor(hero), ...(hands && { litHands: hands })} : undefined
    const points = !!hero && settings.heroHealth
    const health = gmMarkerSharesHealth(token, settings.heroHealth) && current != null && max != null && max > 0 && (settings.healthBars || points)
      ? { ...(settings.healthBars && { fraction: Math.min(1, Math.max(0, current / max)) }),
        ...(points && { points: { current, max } }) } : undefined
    const effects = settings.conditions && publication?.showEffects !== false ? participant?.effects?.flatMap((effect) => {
      const name = effect.name.trim() || (effect.condition && publication?.showConditions !== false
        ? statusRules[effect.condition][language].name : undefined)
      return name ? [{ id: effect.id, name, die: effect.die, remaining: effect.remaining }] : []
    }) : undefined
    const manual=token.lights?.some(s=>!s.appearance)
    const windowLight=manual&&lights.length&&lights.every(s=>s.appearance)?false:token.windowLight
    const glow=settings.background&&!hex&&!encounter.underlay&&encounter.lighting&&encounter.lighting.level!=='off'&&sprite&&'portrait' in sprite&&handLight(sprite.portrait,lights)
    return [{
      ...(settings.background&&!encounter.underlay&&encounter.grid?.mode!=='hex'&&(lights.length||token.kind==='object'&&(manual||token.lights?.length===0))&&{lights:lights.map(publicLight),...(token.facing&&{facing:token.facing})}),
      id: token.id, x: token.x, y: token.y, width: token.width, height: token.height, kind, label, shape: token.shape,
      ...(token.footprint && {footprint:{archetype:token.footprint.archetype,count:token.footprint.count,
        cells:token.footprint.cells.map(({x,y})=>({x,y}))}}),
      ...(kind !== 'object' && { facing:gmTokenFacing(token) }),
      ...(sprite && {sprite:glow?{...sprite,handLight:glow}:sprite, east:gmTokenFacing(token) === 'east' ||
        (gmTokenFacing(token) !== 'west' && !!view?.east.has(token.id))}),
      color: hero?.color ?? (kind === 'object' ? token.color : 'ink'),
      symbol: shape ? 'paw' : hero?.symbol ?? (kind === 'object' ? gmMapPublishedSymbol(token) : 'initials'),
      ...gmPublishedMapElement(token),
      ...(kind === 'object' && (publication?.showTerrain || backdrop && publication?.showTerrain !== false) &&
        (token.symbol === 'wall' || token.symbol === 'door' || token.doorway || token.terrain==='wall') && {
          symbol:token.symbol, doorway:token.doorway,
          ...(token.door==='open' && {door:'open' as const,...(token.facing && {facing:token.facing})}),
          ...(token.terrain==='wall' && {terrain:'wall' as const}),
        }),
      ...(kind === 'object' && (!token.terrain || publication?.showTerrain || backdrop && publication?.showTerrain !== false) && {
        ...(settings.background && !encounter.underlay && encounter.grid?.mode!=='hex' && windowLight!==undefined && {windowLight}),
        ...(token.scenery && token.facing && {facing:token.facing}),
        ...(token.scenery && { scenery: token.scenery, mirrored: token.mirrored }),
        ...(token.surface && !encounter.underlay && settings.background && { surface: token.surface }),
      }),
      ...(name && { name }),
      ...(settings.conditions && gmMarkerSharesConditions(token) && participant && { conditions: gmFormConditions(participant.conditions, form).slice() }),
      ...(effects?.length && { effects }),
      ...(health && { health }),
    }]
  })
  const { columns, rows, underlay, gridStyle } = encounter
  return {
    language,
    diorama: true,
    ...(view?.neutral && {neutral:true}),
    ...(settings.background && !underlay && !hex && encounter.relief?.length && {relief:encounter.relief.map(({x,y,level,trim,walkable,rim,material,edges})=>({x,y,level,...(trim&&{trim}),walkable,rim,material,...(edges&&{edges:{...edges}})}))}),
    ...(settings.background && !underlay && !hex && encounter.lighting && {lighting:{...(encounter.lighting.points?.some(p=>p.light.on)&&{points:encounter.lighting.points.filter(p=>p.light.on).map(({x,y,light})=>({x,y,light:publicLight(light)}))}),...(encounter.lighting.windows&&{windows:encounter.lighting.windows}),...(encounter.lighting.dim&&{dim:encounter.lighting.dim.map(({x,y})=>({x,y}))}),profile:encounter.lighting.profile,level:encounter.lighting.level,...(encounter.lighting.ambient&&{ambient:encounter.lighting.ambient})}}),
    ...(settings.background && !underlay && !hex && encounter.surface && { surface: encounter.surface }),
    grid: { columns, rows, hex, visible: settings.grid && gridStyle?.visible !== false,
      color: gridStyle?.color, opacity: gridStyle?.opacity },
    ...(settings.background && underlay && { background: { src: underlay.src, x: underlay.x, y: underlay.y,
      width: underlay.width, height: underlay.height, scale: underlay.scale } }),
    tokens,
    ...(!hex && publicDiscoveries(encounter)),
    overlays: !hex && settings.overlays ? (encounter.overlays ?? []).flatMap((overlay) => overlay.public === true ? [{
      ...publicAreaGeometry(overlay), id: overlay.id, color: overlay.color, opacity: overlay.opacity,
    }] : []) : [],
    ...(!hex && settings.overlays && previewArea ? { previewArea: publicAreaGeometry(previewArea) } : {}),
    ...(!hex && settings.overlays && actionArea?.length ? { actionArea: actionArea.map(({ x, y }) => ({ x, y })) } : {}),
    clocks: clocks.flatMap((clock, index) => clock.public === true && !clock.archived ? [{ id: `${index}-${clock.id}`,
      name: clock.name, segments: clock.segments, filled: clock.filled }] : []),
    ...(settings.followCamera && camera && { camera: { zoom: camera.zoom, centerX: camera.centerX, centerY: camera.centerY } }),
  }
}

export function sameGmScene(previous: GmPublicScene, next: GmPublicScene) {
  const { background: before, ...beforeScene } = previous
  const { background: after, ...afterScene } = next
  return sameBackground(before, after) && JSON.stringify(beforeScene) === JSON.stringify(afterScene)
}

function sameBackground(before: GmPublicScene['background'], after: GmPublicScene['background']) {
  if (!before || !after) return before === after
  return before.src === after.src && before.x === after.x && before.y === after.y
    && before.width === after.width && before.height === after.height && before.scale === after.scale
}

export const gmPresentationSettingsKey = 'vagabond-gm-presentation-settings'
export const gmPresentationChannel = (id: string) => `vagabond-gm-presentation/v1/${id}`

export function createGmPresentationId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export type PresentationRequest = { type: 'request'; revision: number }
export type PresentationFrame = { type: 'scene'; revision: number; scene: GmPublicScene; baseRevision?: number }
export type PresentationMessage =
  | PresentationFrame
  | { type: 'alive' | 'closed'; revision: number }

export function presentationUpdate(previous: PresentationFrame | undefined, next: PresentationFrame): PresentationFrame {
  if (!previous || !next.scene.background || !sameBackground(previous.scene.background, next.scene.background)) return next
  const { background: _reused, ...scene } = next.scene
  return { ...next, scene, baseRevision: previous.revision }
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const nonNegativeInteger = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const point = (value: unknown) => record(value) && nonNegativeInteger(value.x) && nonNegativeInteger(value.y)
const areaGeometry = (value: unknown) => record(value) && gmOverlayTools.some((tool) => tool === value.tool) && point(value.origin)
  && (value.end === undefined || point(value.end)) && [value.steps, value.widthSteps, value.heightSteps].every(nonNegativeInteger)

export function isPresentationRequest(value: unknown): value is PresentationRequest {
  return record(value) && value.type === 'request' && (value.revision === -1 || nonNegativeInteger(value.revision))
}

import {validRelief,validLighting} from './gm-relief'
export function isPresentationMessage(value: unknown): value is PresentationMessage {
  if (!record(value) || !nonNegativeInteger(value.revision)) return false
  if (value.type === 'alive' || value.type === 'closed') return true
  return value.type === 'scene' && record(value.scene) && record(value.scene.grid)
    && (value.baseRevision === undefined || nonNegativeInteger(value.baseRevision) && value.baseRevision < value.revision)
    && (value.scene.language === 'pt' || value.scene.language === 'en')
    && (value.scene.neutral === undefined || typeof value.scene.neutral === 'boolean')
    && (value.scene.diorama === undefined || typeof value.scene.diorama === 'boolean')
    && (value.scene.lighting===undefined||validLighting(value.scene.lighting,value.scene.grid.columns,value.scene.grid.rows))
    && (value.scene.relief===undefined||validRelief(value.scene.relief,value.scene.grid.columns,value.scene.grid.rows))
    && (value.scene.surface === undefined || gmSurfaces.includes(value.scene.surface as NonNullable<GmEncounter['surface']>))
    && Array.isArray(value.scene.tokens) && value.scene.tokens.length <= gmLimits.tokens && value.scene.tokens.every((token) => record(token) &&
      (token.windowLight===undefined||token.kind==='object'&&typeof token.windowLight==='boolean') &&
      (token.lights===undefined||validSources(token.lights)&&token.lights.every(s=>s.on&&!s.slot)) &&
      [token.width, token.height].every(side => side === undefined || nonNegativeInteger(side) && side >= 1 && side <= gmLimits.maxGrid) &&
      (token.kind === 'hero' || !record(token.health) || token.health.points === undefined) &&
      (token.sprite === undefined || record(token.sprite) &&
        (typeof token.sprite.id === 'string' && gmReferenceProfileById.has(token.sprite.id) ||
        record(token.sprite.portrait) && typeof token.sprite.portrait.ancestry === 'string' &&
        (token.sprite.handLight===undefined||record(token.sprite.handLight)&&Object.entries(token.sprite.handLight).every(([k,v])=>['left','right'].includes(k)&&(v==='warm'||v==='cold'||v==='off'))))) &&
      (token.door===undefined || token.kind==='object' && token.door==='open') &&
      (!record(token.sprite) || token.sprite.litHands === undefined ||
        record(token.sprite.litHands) && Object.entries(token.sprite.litHands).every(([side, index]) =>
          (side === 'left' || side === 'right') && nonNegativeInteger(index) && Array.isArray(token.lights) && index < token.lights.length)) &&
      (token.scenery === undefined || token.kind === 'object' && isScenery(token.scenery)) &&
      (token.mirrored === undefined || isScenery(token.scenery) && typeof token.mirrored === 'boolean') &&
      (token.surface === undefined || token.kind === 'object' && gmSurfaces.some(id => token.surface === id)) &&
      (token.terrain === undefined || token.kind === 'object' && gmTerrainTypes.some((type) => type === token.terrain)) &&
      (token.mapRole === undefined || token.kind === 'object' && gmMapRoles.some((role) => role === token.mapRole)))
    && (value.scene.discoveries === undefined || Array.isArray(value.scene.discoveries) && value.scene.discoveries.every(d =>
      record(d) && point(d) && nonNegativeInteger(d.width) && nonNegativeInteger(d.height) && typeof d.title === 'string'
      && (d.kind === 'item' || d.kind === 'treasure' || d.kind === 'trap')))
    && Array.isArray(value.scene.overlays) && Array.isArray(value.scene.clocks)
    && (value.scene.previewArea === undefined || areaGeometry(value.scene.previewArea))
    && (value.scene.actionArea === undefined || Array.isArray(value.scene.actionArea) && value.scene.actionArea.every(point))
}

export function restoreGmPresentationSettings(raw: string | null): GmPresentationSettings {
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    if (record(value)) {
      return Object.fromEntries(Object.entries(initialGmPresentationSettings).map(([key, fallback]) =>
        [key, typeof value[key] === 'boolean' ? value[key] : fallback])) as GmPresentationSettings
    }
  } catch { /* Use the default presentation preferences. */ }
  return initialGmPresentationSettings
}
