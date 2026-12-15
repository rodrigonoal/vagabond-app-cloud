import { statusRules } from '@vagabond/rulebook/status'
import { isScenery } from './gm-scenery'
import { gmLimits, gmSurfaces, defaultGmGrid, gmMarkerIsPublic, gmOverlayTools, gmTerrainTypes, gmMapRoles } from './gm-table'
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

export type PublicToken = Pick<GmToken, 'surface' | 'scenery' | 'mirrored' | 'terrain' | 'mapRole' | 'id' | 'x' | 'y' | 'width' | 'height' | 'color' | 'symbol' | 'shape' | 'footprint' | 'facing'> & {
  kind: 'hero' | 'object' | 'marker'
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

export type GmPublicScene = {
  language: 'pt' | 'en'
  surface?: GmEncounter['surface']
  grid: { columns: number; rows: number; hex: boolean; visible: boolean; color?: string; opacity?: number }
  background?: { src: string; x: number; y: number; width: number; height: number; scale: number }
  tokens: PublicToken[]
  overlays: PublicOverlay[]
  previewArea?: GmAreaGeometry
  actionArea?: GmPoint[]
  clocks: { id: string; name: string; segments: number; filled: number }[]
  camera?: GmPresentationCamera
}

export type GmPresentationSource = {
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

export function projectGmScene({ encounter, heroes, clocks = [], camera, actionArea, previewArea }: GmPresentationSource,
  settings: GmPresentationSettings, language: GmPublicScene['language']): GmPublicScene {
  const heroById = new Map(heroes.map((hero) => [hero.id, hero]))
  const creatureById = new Map(encounter.enemies.map((creature) => [creature.id, creature]))
  const tokens = encounter.tokens.flatMap<PublicToken>((token) => {
    const hero = token.heroId === undefined ? undefined : heroById.get(token.heroId)
    if ((token.heroId !== undefined && !hero) || !gmMarkerIsPublic(token)) return []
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
    const points = hero ? settings.heroHealth : token.kind === 'enemy'
    const health = gmMarkerSharesHealth(token, settings.heroHealth) && current != null && max != null && max > 0 && (settings.healthBars || points)
      ? { ...(settings.healthBars && { fraction: Math.min(1, Math.max(0, current / max)) }),
        ...(points && { points: { current, max } }) } : undefined
    const effects = settings.conditions && publication?.showEffects !== false ? participant?.effects?.flatMap((effect) => {
      const name = effect.name.trim() || (effect.condition && publication?.showConditions !== false
        ? statusRules[effect.condition][language].name : undefined)
      return name ? [{ id: effect.id, name, die: effect.die, remaining: effect.remaining }] : []
    }) : undefined
    return [{
      id: token.id, x: token.x, y: token.y, width: token.width, height: token.height, kind, label, shape: token.shape,
      ...(token.footprint && { footprint: token.footprint, facing: gmTokenFacing(token) }),
      color: hero?.color ?? (kind === 'object' ? token.color : 'ink'),
      symbol: shape ? 'paw' : hero?.symbol ?? (kind === 'object' ? gmMapPublishedSymbol(token) : 'initials'),
      ...gmPublishedMapElement(token),
      ...(kind === 'object' && (!token.terrain || publication?.showTerrain) && {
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
  const hex = (encounter.grid ?? defaultGmGrid).mode === 'hex'
  return {
    language,
    ...(settings.background && !underlay && !hex && encounter.surface && { surface: encounter.surface }),
    grid: { columns, rows, hex, visible: settings.grid && gridStyle?.visible !== false,
      color: gridStyle?.color, opacity: gridStyle?.opacity },
    ...(settings.background && underlay && { background: { src: underlay.src, x: underlay.x, y: underlay.y,
      width: underlay.width, height: underlay.height, scale: underlay.scale } }),
    tokens,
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

export function isPresentationMessage(value: unknown): value is PresentationMessage {
  if (!record(value) || !nonNegativeInteger(value.revision)) return false
  if (value.type === 'alive' || value.type === 'closed') return true
  return value.type === 'scene' && record(value.scene) && record(value.scene.grid)
    && (value.baseRevision === undefined || nonNegativeInteger(value.baseRevision) && value.baseRevision < value.revision)
    && (value.scene.language === 'pt' || value.scene.language === 'en')
    && (value.scene.surface === undefined || gmSurfaces.includes(value.scene.surface as NonNullable<GmEncounter['surface']>))
    && Array.isArray(value.scene.tokens) && value.scene.tokens.length <= gmLimits.tokens && value.scene.tokens.every((token) => record(token) &&
      [token.width, token.height].every(side => side === undefined || nonNegativeInteger(side) && side >= 1 && side <= gmLimits.maxGrid) &&
      (token.scenery === undefined || token.kind === 'object' && isScenery(token.scenery)) &&
      (token.mirrored === undefined || isScenery(token.scenery) && typeof token.mirrored === 'boolean') &&
      (token.surface === undefined || token.kind === 'object' && gmSurfaces.some(id => token.surface === id)) &&
      (token.terrain === undefined || token.kind === 'object' && gmTerrainTypes.some((type) => type === token.terrain)) &&
      (token.mapRole === undefined || token.kind === 'object' && gmMapRoles.some((role) => role === token.mapRole)))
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
