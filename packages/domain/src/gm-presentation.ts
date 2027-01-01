import {civilianPortrait} from './gm-civilian'
import { validAtmosphere, type Atmosphere } from './gm-atmosphere'
import { actorAttachments, type ActorAttachment } from './gm-grapple'
import {gmBattleFlanks,gmFlankVulnerable} from './gm-size'
import { remainsFor, remainsPlates, type RemainsPlate } from './gm-remains'
import { handMagic, type HandMagic } from './weapon-magic'
import { gmDruidDamageTypes } from './gm-druid'
import type { Portrait } from './sprite'
import { legacyIdentity } from './appearance'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { publicDiscoveries } from './gm-discovery-state'
import type { GmPublicDiscovery } from './gm-discovery-state'
import { statusRules } from '@vagabond/rulebook/status'
import { isScenery } from './gm-scenery'
import { activeAuras, auraTones, barbarianRage, gmHarpyFlight, gmPortraitPose, hexStatuses, type ActiveAura } from './gm-visual-status'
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
  idleAnimations: boolean
  combatEffects: boolean
  followCamera: boolean
}

export const initialGmPresentationSettings: GmPresentationSettings = {
  background: true, grid: true, names: true, conditions: true, heroHealth: true,
  healthBars: true, overlays: true, idleAnimations: true, combatEffects: true, followCamera: false,
}

import {activeLights,litHands,type LitHands,handLight,type HandLight} from './gm-lights'
import {validSources,type GmLightSource} from './light-items'
export type PublicToken = Pick<GmToken, 'windowLight'|'lights'|'doorway' | 'surface' | 'scenery' | 'mirrored' | 'terrain' | 'mapRole' | 'id' | 'x' | 'y' | 'width' | 'height' | 'color' | 'symbol' | 'shape' | 'footprint' | 'facing'> & {
  hexed?: true
  marked?: true
  shroud?: 'darkness'|'ink'
  warded?: true
  auras?: ActiveAura[]
  frostburn?: true
  rage?: true
  hexCaster?: true
  breathReady?: true
  noTransition?: true
  attachment?: ActorAttachment
  kind: 'hero' | 'object' | 'marker'
  hovering?: true
  movementMode?: 'fly' | 'glide' | 'swim' | 'walk'
  door?: 'open'
  flank?: {by:number[]; protected?:true}
  remains?: RemainsPlate
  sprite?: { portrait: Portrait; imbuements?: HandMagic; handLight?:HandLight; litHands?:LitHands } | { id: string; variant?: number; airborne?: true }
  east?: boolean
  label: boolean
  name?: string
  conditions?: readonly GmCondition[]
  effects?: Pick<GmTimedEffect, 'id' | 'name' | 'die' | 'remaining' | 'sourceFeature'>[]
  health?: { fraction?: number; points?: { current: number; max: number } }
}

type PublicOverlay = GmAreaGeometry & Pick<GmOverlay, 'id' | 'color' | 'opacity'>

function publicAreaGeometry({ wall, tool, origin, end, steps, widthSteps, heightSteps }: GmAreaGeometry): GmAreaGeometry {
  return { ...(wall === true && {wall}), tool, origin: { x: origin.x, y: origin.y }, end: end && { x: end.x, y: end.y }, steps, widthSteps, heightSteps }
}

export type GmVisualView = { neutral?:boolean; diorama: boolean; east: ReadonlySet<number> }

export type CastPreview = { area?: GmAreaGeometry; marks: number[]; cubes?:GmAreaGeometry['origin'][] }
export type CastPlacement = CastPreview & { caster: number; anchor?: number; picks?:{point:GmAreaGeometry['origin'];token?:number}[] }

export type GmPublicScene = {
  turn?: number
  cast?: CastPreview
  sceneId?: string
  atmosphere?: Atmosphere
  noIdle?: true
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
  weather?: { snow?:boolean; rain?:boolean; fog?:boolean; sheltered?:GmPoint[] }
  spellZones?: { kind:'gas'|'shade'|'fog'|'erupt'|'goop'|'sprout'|'adhere'|'water'|'portal'; cells:GmPoint[]; side?:number }[]
  actionArea?: GmPoint[]
  clocks: { id: string; name: string; segments: number; filled: number }[]
  camera?: GmPresentationCamera
}

export type GmPresentationSource = {
  turn?: number
  cast?: CastPlacement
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
      earShape:a.earShape, hornShape:a.hornShape, tailStyle:a.tailStyle, hornColor:a.hornColor, tailColor:a.tailColor } }
}

import { defaultGmLighting } from './gm-relief'

function publicLight({id,on,band,beam,direction,squares,color,appearance}:GmLightSource){
  return {id,on,...(band&&{band}),...(beam&&{beam}),...(direction&&{direction}),...(squares&&{squares}),...(color&&{color}),...(appearance&&{appearance})}
}
export function projectGmScene({ turn, cast, encounter, heroes, view, clocks = [], camera, actionArea, previewArea }: GmPresentationSource,
  settings: GmPresentationSettings, language: GmPublicScene['language']): GmPublicScene {
  // The Desk's camera mode is local. Only a rendered square backdrop
  // can opt unlabelled scenery into publication.
  const hex = (encounter.grid ?? defaultGmGrid).mode === 'hex'
  const lighting = encounter.lighting ?? defaultGmLighting(encounter.surface)
  const heroById = new Map(heroes.map((hero) => [hero.id, hero]))
  const creatureById = new Map(encounter.enemies.map((creature) => [creature.id, creature]))
  const disclosed = (t: GmToken) => gmMarkerIsPublic(t) && t.publication?.showEffects !== false && t.publication?.showConditions !== false
  const hexed = settings.conditions && hexStatuses(encounter, heroes, disclosed)
  const marks = new Set(encounter.tokens.flatMap(owner => {
    const hero = owner.heroId && heroById.get(owner.heroId)
    return hero && !hero.archived && !hero.conditions.includes('invisible') && owner.markedEnemy && disclosed(owner) &&
      (hero.combat?.hunter || hero.combat?.classId === 'hunter') ? [owner.markedEnemy] : []
  }))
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
    const remains = remainsFor(creature)
    const conditions = !remains && settings.conditions && gmMarkerSharesConditions(token) && participant
      ? gmFormConditions(participant.conditions, form).slice() : undefined
    const profile = form ?? creature
    const auras = hero && current !== 0 && settings.combatEffects && conditions && !conditions.includes('invisible') &&
      publication?.showEffects !== false && disclosed(token) && activeAuras(token)
    // Publish only the appearance. Preparing a breath is private unless the
    // GM explicitly shares the hero's conditions as well as their effects.
    const cues = hero && !form && current !== 0 && settings.conditions && settings.combatEffects &&
      disclosed(token) && !hero.conditions.includes('invisible')
    const lights = activeLights(token.lights, hero?.combat?.heldLights)
    const hands = settings.background && !encounter.underlay && encounter.grid?.mode !== 'hex' && litHands(lights,hero?.combat?.sprite)
    const sprite = remains ? undefined : creature?.civilian ? {portrait:gmPortraitPose(civilianPortrait(creature.civilian),token.movementMode)} : profile?.profileId && gmReferenceProfileById.has(profile.profileId)
      ? { id: profile.profileId, variant:profile.variant, ...(gmHarpyFlight(profile.profileId, token.movementMode) && { airborne: true as const }) }
      : hero || token.kind === 'hero' ? {portrait:gmPortraitPose(portraitFor(hero), token.movementMode), imbuements:handMagic(hero?.combat), ...(hands && { litHands: hands })} : undefined
    const points = !!hero && settings.heroHealth
    const health = !creature?.civilian && gmMarkerSharesHealth(token, settings.heroHealth) && current != null && max != null && max > 0 && (settings.healthBars || points)
      ? { ...(settings.healthBars && { fraction: Math.min(1, Math.max(0, current / max)) }),
        ...(points && { points: { current, max } }) } : undefined
    const effects = settings.conditions && publication?.showEffects !== false ? participant?.effects?.flatMap((effect, index, list) => {
      if (effect.name === 'shade-contact' && effect.condition === 'blinded') return conditions?.includes('blinded')
        ? [{ id: effect.id, name: statusRules.blinded[language].name, die: undefined, remaining: undefined }] : []
      const radiance = /^(?:glow(?:-focus)?:|hex-)(shade|light|moon):\d+(?::\d+)?$/.exec(effect.name)?.[1]
      if (radiance) {
        const name = radiance === 'shade' ? (language === 'en' ? 'Shade' : 'Escuridão')
          : radiance === 'light' ? (language === 'en' ? 'Light' : 'Luz') : (language === 'en' ? 'Moon' : 'Luar')
        return [{ id: effect.id, name, die: undefined, remaining: effect.name.startsWith('glow:') ? effect.remaining : undefined }]
      }
      // A field can own more than one condition. When those are private,
      // only publish the localized spell name once per field.
      if (effect.gasCloud || effect.fieldContact) {
        if (conditions) return effect.condition && conditions.includes(effect.condition)
          ? [{ id: effect.id, name: statusRules[effect.condition][language].name, die: undefined, remaining: undefined }] : []
        const field = effect.fieldContact
        if (list.findIndex(entry => field ? entry.fieldContact?.zone === field.zone : entry.gasCloud) !== index) return []
        const name = !field ? (language === 'en' ? 'Gas' : 'Gás Tóxico')
          : effect.name === 'sprout' ? (language === 'en' ? 'Sprout' : 'Brotar')
          : effect.name === 'goop' ? (language === 'en' ? 'Goop' : 'Gosma') : (language === 'en' ? 'Erupt' : 'Erupção')
        return [{ id: effect.id, name, die: undefined, remaining: undefined }]
      }
      if (effect.sourceFeature && !encounter.tokens.some(owner => owner.heroId === effect.featureOwner && disclosed(owner) &&
          heroes.some(actor => actor.id === owner.heroId && !actor.archived && !actor.conditions.includes('invisible')))) return []
      const name = effect.name.trim() || (effect.condition && publication?.showConditions !== false
        ? statusRules[effect.condition][language].name : undefined)
      return name ? [{ id: effect.id, name, die: effect.die, remaining: effect.remaining,
        ...(effect.sourceFeature && {sourceFeature:effect.sourceFeature}) }] : []
    }) : undefined
    const manual=token.lights?.some(s=>!s.appearance)
    const windowLight=manual&&lights.length&&lights.every(s=>s.appearance)?false:token.windowLight
    const glow=settings.background&&!hex&&!encounter.underlay&&lighting.level!=='off'&&sprite&&'portrait' in sprite&&handLight(sprite.portrait,lights)
    return [{
      ...(settings.background&&!encounter.underlay&&encounter.grid?.mode!=='hex'&&(lights.length||token.kind==='object'&&(manual||token.lights?.length===0))&&{lights:lights.map(publicLight),...(!remains&&token.facing&&{facing:token.facing})}),
      id: token.id, x: token.x, y: token.y, width: token.width, height: token.height, kind, label, shape: token.shape,
      ...(token.footprint && {footprint:{archetype:token.footprint.archetype,count:token.footprint.count,
        cells:token.footprint.cells.map(({x,y})=>({x,y}))}}),
      ...(remains ? { remains } : kind !== 'object' && { facing:gmTokenFacing(token) }),
      ...(sprite && (!settings.background||encounter.underlay||hex) && (token.movementMode==='fly'||token.movementMode==='glide') && {hovering:true as const}),
      ...(sprite && settings.background && !encounter.underlay && !hex &&
        (token.movementMode==='fly'||token.movementMode==='glide'||token.movementMode==='swim'||token.movementMode==='walk') &&
        {movementMode:token.movementMode}),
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
      ...(auras && {auras}),
      ...(settings.combatEffects && conditions && !conditions.includes('invisible') && disclosed(token) && creature && marks.has(creature.id) && {marked:true as const}),
      ...(!remains && hexed && hexed.targets.has(token.id) && disclosed(token) && gmMarkerSharesConditions(token) && !participant?.conditions.includes('invisible') && { hexed: true as const }),
      ...(conditions && !conditions.includes('invisible') && publication?.showEffects!==false && creature?.hp && (creature.winter?.darkness||creature.winter?.ink)
        ? {shroud:creature.winter.darkness?'darkness' as const:'ink' as const}:{}),
      ...(conditions?.includes('burning') && !conditions.includes('invisible') && publication?.showEffects !== false && participant?.effects?.some(e=>e.frostburn) && {frostburn:true as const}),
      ...(conditions && !conditions.includes('invisible') && publication?.showEffects !== false && participant?.effects?.some(e=>e.wardCaster) && {warded:true as const}),
      ...(conditions && { conditions }),
      ...(cues && barbarianRage(hero, hero!.conditions) && { rage: true as const }),
      ...(cues && hexed && hexed.casters.has(token.id) && { hexCaster: true as const }),
      ...(sprite && (!settings.combatEffects || publication?.showEffects === false) && {noTransition:true as const}),
      ...(cues && conditions && hero?.combat?.breathPrepared && sprite && 'portrait' in sprite && sprite.portrait?.ancestry === 'draken' && { breathReady: true as const }),
      ...(!remains && effects?.length && { effects }),
      ...(!remains && health && { health }),
    }]
  })
  // Only link two already disclosed actors. A hidden captive must not change the wielder's pose.
  for (const [id, attachment] of actorAttachments(encounter, heroes)) {
    const child = tokens.find(t => t.id === id)
    const parent = tokens.find(t => t.id === attachment.parent)
    if (child?.sprite && parent?.sprite && (attachment.pose !== 'two-handed' || 'portrait' in parent.sprite)) child.attachment = attachment
  }
  if (settings.conditions && !hex && !encounter.tacticalOff) {
    // Rebuild using disclosed participants only. Never publish a private
    // flanker, its direction, or the fact that an undisclosed pair exists.
    const shown = new Map(tokens.map((t) => [t.id, t]))
    const visible = encounter.tokens.filter((t) => shown.has(t.id) && t.kind !== 'object')
    const flanks = gmBattleFlanks({ ...encounter, tokens: visible }, heroes)
    for (const t of visible) {
      const by = flanks.get(t.id)
      if (!by || !gmMarkerSharesConditions(t)) continue
      const hero = t.heroId === undefined ? undefined : heroById.get(t.heroId)
      shown.get(t.id)!.flank = { by: by.map((p) => p.id), ...(!gmFlankVulnerable(hero) && { protected: true }) }
    }
  }
  // A placement contains only the shape and disclosed marker IDs. Never send
  // the private coverage stencil, target count, combat draft or hidden anchor.
  const visible = new Set(tokens.map(token => token.id))
  const mayMark = (id: number) => {
    const token = encounter.tokens.find(t => t.id === id)
    if (!token || !visible.has(id) || token.publication?.showEffects === false) return false
    const actor = token.heroId !== undefined ? heroById.get(token.heroId) :
      token.enemyId !== undefined ? creatureById.get(token.enemyId) : undefined
    return !actor?.conditions.includes('invisible')
  }
  const cubes = cast?.picks?.filter(pick=>pick.token===undefined || mayMark(pick.token)).map(({point})=>({x:point.x,y:point.y}))
  const preview = cast && settings.overlays && mayMark(cast.caster) &&
    (cast.anchor === undefined || mayMark(cast.anchor)) ? {
      ...(!hex && cast.area && (!cubes || cubes.length) && { area:publicAreaGeometry(cubes ? {...cast.area,origin:cubes[0],steps:cubes.length-1} : cast.area) }),
      ...(!hex && cubes?.length && {cubes}),
      marks:cast.marks.filter(mayMark),
    } : undefined
  const sourceVisible = (area: GmAreaGeometry) => area.sourceToken === undefined ||
    tokens.some(token => token.id === area.sourceToken)
  const { columns, rows, underlay, gridStyle } = encounter
  return {
    language,
    diorama: true,
    ...(turn !== undefined && encounter.trackTurns && settings.combatEffects && mayMark(turn) &&
      tokens.some(token => token.id === turn && token.kind !== 'object' && !token.remains) && { turn }),
    ...(settings.idleAnimations===false && {noIdle:true as const}),
    ...(view?.neutral && {neutral:true}),
    ...(settings.background && !underlay && !hex && encounter.relief?.length && {relief:encounter.relief.map(({x,y,level,trim,walkable,rim,material,edges})=>({x,y,level,...(trim&&{trim}),walkable,rim,material,...(edges&&{edges:{...edges}})}))}),
    ...(settings.background && !underlay && !hex && {lighting:{...(lighting.points?.some(p=>p.light.on)&&{points:lighting.points.filter(p=>p.light.on).map(({x,y,light})=>({x,y,light:publicLight(light)}))}),...(lighting.windows&&{windows:lighting.windows}),...(lighting.dim&&{dim:lighting.dim.map(({x,y})=>({x,y}))}),profile:lighting.profile,level:lighting.level,...(lighting.ambient&&{ambient:lighting.ambient})}}),
    ...(settings.background && !underlay && !hex && encounter.surface && { surface: encounter.surface }),
    grid: { columns, rows, hex, visible: settings.grid && gridStyle?.visible !== false,
      color: gridStyle?.color, opacity: gridStyle?.opacity },
    ...(settings.background && underlay && { background: { src: underlay.src, x: underlay.x, y: underlay.y,
      width: underlay.width, height: underlay.height, scale: underlay.scale } }),
    tokens,
    ...(!hex && publicDiscoveries(encounter)),
    overlays: !hex && settings.overlays ? (encounter.overlays ?? []).flatMap((overlay) => overlay.public === true && sourceVisible(overlay) ? [{
      ...publicAreaGeometry(overlay), id: overlay.id, color: overlay.color, opacity: overlay.opacity,
    }] : []) : [],
    ...(!hex && settings.background && validAtmosphere(encounter.atmosphere) && { atmosphere: { ...encounter.atmosphere } }),
    ...(!hex && settings.background && (encounter.weather?.snow || encounter.weather?.fog || encounter.weather?.rain || encounter.atmosphere && encounter.weather?.publicShelter) &&
      {weather:{snow:!!encounter.weather.snow,fog:!!encounter.weather.fog,...(encounter.weather.rain && {rain:true}),
        ...((encounter.weather.snow || encounter.weather.rain || encounter.atmosphere) && encounter.weather.publicShelter && encounter.weather.sheltered && {
          sheltered:encounter.weather.sheltered.map(({x,y})=>({x,y})),
        })}}),
    ...(!hex && settings.overlays && encounter.spellZones?.length && {
      spellZones: encounter.spellZones.flatMap(zone => {
        if (zone.kind === 'mirage') return [] // A League-only illusion is projected as scenery.
        const caster = encounter.tokens.find(t => t.heroId === zone.caster)
        if (!caster || !disclosed(caster) || heroById.get(zone.caster)?.conditions.includes('invisible')) return []
        const cells=(zone.visibleCells ?? zone.cells).map(({x,y})=>({x,y}))
        if(zone.kind==='portal' && cells.length!==2)return []
        return [{ kind: zone.kind, cells, ...(zone.kind==='portal' && {side:zone.side}) }]
      }),
    }),
    ...(preview && (preview.area || preview.marks.length) && { cast:preview }),
    ...(!hex && settings.overlays && previewArea && sourceVisible(previewArea) ? { previewArea: publicAreaGeometry(previewArea) } : {}),
    ...(!hex && settings.overlays && actionArea?.length ? { actionArea: actionArea.map(({ x, y }) => ({ x, y })) } : {}),
    clocks: clocks.flatMap((clock, index) => clock.public === true && !clock.archived ? [{ id: `${index}-${clock.id}`,
      name: clock.name, segments: clock.segments, filled: clock.filled }] : []),
    ...(settings.followCamera && camera && { camera: { zoom: camera.zoom, centerX: camera.centerX, centerY: camera.centerY } }),
  }
}

// Projected scenes consist only of plain records, arrays and primitives.
// Avoid allocating two serialized copies of the map on every edit.
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => sameValue(v, b[i]))
  if (!record(a) || !record(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && sameValue(a[k], b[k]))
}

export function sameGmScene(previous: GmPublicScene, next: GmPublicScene) {
  return sameValue(previous, next)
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
type PresentationPatch = {
  type: 'patch'; revision: number; baseRevision: number
  scene: Pick<GmPublicScene, 'tokens' | 'camera' | 'sceneId'>
}
export type PresentationMessage =
  | PresentationFrame
  | PresentationPatch
  | { type: 'alive' | 'closed'; revision: number }

export function presentationUpdate(previous: PresentationFrame | undefined, next: PresentationFrame): PresentationFrame | PresentationPatch {
  if (!previous || previous.scene.sceneId !== next.scene.sceneId || !sameBackground(previous.scene.background, next.scene.background)) return next
  if (!next.scene.background) {
    const { tokens: before, camera: _camera, ...oldMap } = previous.scene
    const { tokens, camera, ...map } = next.scene
    // Hiding, revealing or reordering pieces always replaces the full public scene.
    if (before.length !== tokens.length || !sameValue(oldMap, map) ||
        !tokens.every((token, i) => token.id === before[i].id)) return next
    return { type: 'patch', revision: next.revision, baseRevision: previous.revision,
      scene: { ...(next.scene.sceneId && {sceneId:next.scene.sceneId}), camera, tokens: tokens.filter((token, i) => !sameValue(token, before[i])) } }
  }
  const { background: _reused, ...scene } = next.scene
  return { ...next, scene, baseRevision: previous.revision }
}

export function applyPresentationUpdate(previous: GmPublicScene | undefined, seen: number, update: PresentationFrame | PresentationPatch) {
  if (update.revision <= seen) return
  if (update.baseRevision !== undefined && (!previous || seen !== update.baseRevision || previous.sceneId !== update.scene.sceneId)) return
  if (update.type === 'scene') return update.baseRevision === undefined ? update.scene : { ...update.scene, background: previous?.background }
  if (!previous) return
  const changes = new Map(update.scene.tokens.map(t => [t.id, t]))
  if (changes.size !== update.scene.tokens.length) return
  const tokens = changes.size ? previous.tokens.map(token => {
    const replacement = changes.get(token.id)
    if (!replacement) return token
    changes.delete(token.id)
    return sameValue(token.sprite, replacement.sprite) && token.sprite ? { ...replacement, sprite: token.sprite } : replacement
  }) : previous.tokens
  if (changes.size || !validAttachments(tokens) || update.scene.tokens.some(t => t.flank?.by.some(id =>
    !tokens.some(other => other.id === id && other.kind !== 'object' && !other.remains)))) return
  return { ...previous, tokens, camera: update.scene.camera }
}

export function samePublicDrawing(before: PublicToken[], after: PublicToken[]) {
  if (before === after) return true
  const geometry = ({ health, ...rest }: PublicToken) => rest
  return before.length === after.length && after.every((t, i) => before[i] === t || sameValue(geometry(before[i]), geometry(t)))
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const nonNegativeInteger = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const point = (value: unknown) => record(value) && nonNegativeInteger(value.x) && nonNegativeInteger(value.y)
const areaGeometry = (value: unknown) => record(value) && gmOverlayTools.some((tool) => tool === value.tool) && point(value.origin)
  && (value.wall === undefined || value.wall === true && value.tool === 'line')
  && (value.end === undefined || point(value.end)) && [value.steps, value.widthSteps, value.heightSteps].every(nonNegativeInteger)

export function isPresentationRequest(value: unknown): value is PresentationRequest {
  return record(value) && value.type === 'request' && (value.revision === -1 || nonNegativeInteger(value.revision))
}

import {validRelief,validLighting} from './gm-relief'
// References can point to unchanged tokens omitted from an incremental update.
// Check the complete relationship after merging, before exposing a new frame.
function validAttachments(tokens: PublicToken[]) {
  const occupied = new Set<number>()
  for (const token of tokens) {
    if (!token.attachment) continue
    const id = token.attachment.parent
    const carrier = tokens.find(t => t.id === id)
    if (occupied.has(id) || !carrier?.sprite || token.attachment.pose === 'two-handed' && !('portrait' in carrier.sprite) || carrier.attachment) return false
    occupied.add(id)
  }
  return true
}

function validPublicTokens(tokens: unknown, partial = false): tokens is PublicToken[] {
  return Array.isArray(tokens) && tokens.length <= gmLimits.tokens && tokens.every((token) => record(token) &&
      nonNegativeInteger(token.id) && point(token) && typeof token.label === 'boolean' &&
      (token.kind === 'hero' || token.kind === 'marker' || token.kind === 'object') &&
      (token.frostburn === undefined || token.frostburn === true && Array.isArray(token.conditions) && token.conditions.includes('burning')) &&
      (token.shroud===undefined || ['darkness','ink'].includes(String(token.shroud)) && !token.remains) &&
      (token.warded === undefined || token.warded === true && !token.remains) &&
      (token.auras === undefined || token.kind==='hero' && !token.remains && Array.isArray(token.auras) &&
        token.auras.length<=gmLimits.counters && token.auras.every(aura=>record(aura) && auraTones.some(tone=>tone===aura.tone) &&
          nonNegativeInteger(aura.radius) && aura.radius>=2 && aura.radius<=101)) &&
      (token.marked === undefined || token.marked === true && !token.remains && token.kind === 'marker') &&
      (token.rage === undefined || token.rage === true && token.kind === 'hero' && (token.conditions === undefined ||
        Array.isArray(token.conditions) && token.conditions.includes('berserk') && !token.conditions.includes('invisible'))) &&
      (token.hexCaster === undefined || token.hexCaster === true && token.kind === 'hero' && !token.remains &&
        !(Array.isArray(token.conditions) && token.conditions.includes('invisible'))) &&
      (token.breathReady === undefined || token.breathReady === true && token.kind === 'hero' && !token.remains &&
        Array.isArray(token.conditions) && !token.conditions.includes('invisible') && record(token.sprite) &&
        record(token.sprite.portrait) && token.sprite.portrait.ancestry === 'draken') &&
      (token.hexed === undefined || token.hexed === true && token.kind === 'marker' && !token.remains) &&
      (token.attachment === undefined || record(token.attachment) && (token.attachment.pose === 'two-handed' || token.attachment.pose === 'grapple' || token.attachment.pose === 'reach') &&
        nonNegativeInteger(token.attachment.parent) && token.attachment.parent !== token.id && !!token.sprite && token.kind !== 'object') &&
      (token.flank===undefined||record(token.flank)&&Array.isArray(token.flank.by)&&token.flank.by.length>=2&&token.flank.by.length<=(partial ? gmLimits.tokens : tokens.length)&&
        (token.flank.protected===undefined||token.flank.protected===true)&&new Set(token.flank.by).size===token.flank.by.length&&
        token.flank.by.every((id:unknown)=>nonNegativeInteger(id)&&id!==token.id&&(partial||tokens.some(t=>record(t)&&t.id===id&&t.kind!=='object'&&!t.remains)))) &&
      (token.hovering===undefined||token.sprite!==undefined&&token.hovering===true) &&
      (token.movementMode===undefined||token.sprite!==undefined&&['fly','glide','swim','walk'].some(mode=>mode===token.movementMode)) &&
      (token.remains === undefined || token.kind === 'marker' && remainsPlates.some(p => p === token.remains)
        && token.sprite === undefined && token.health === undefined && token.facing === undefined) &&
      (token.windowLight===undefined||token.kind==='object'&&typeof token.windowLight==='boolean') &&
      (token.lights===undefined||validSources(token.lights)&&token.lights.every(s=>s.on&&!s.slot)) &&
      [token.width, token.height].every(side => side === undefined || nonNegativeInteger(side) && side >= 1 && side <= gmLimits.maxGrid) &&
      (token.kind === 'hero' || !record(token.health) || token.health.points === undefined) &&
      (token.sprite === undefined || record(token.sprite) &&
        (typeof token.sprite.id === 'string' && gmReferenceProfileById.has(token.sprite.id) &&
          (token.sprite.airborne === undefined || token.sprite.id === 'harpy' && token.sprite.airborne === true) ||
        record(token.sprite.portrait) && typeof token.sprite.portrait.ancestry === 'string' &&
        (token.sprite.portrait.airborne === undefined || token.sprite.portrait.ancestry === 'harpy' && token.sprite.portrait.airborne === true) &&
        (token.sprite.imbuements===undefined || record(token.sprite.imbuements) && Object.entries(token.sprite.imbuements)
          .every(([k,v])=>['left','right'].includes(k)&&gmDruidDamageTypes.some(type=>type===v))) &&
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
}

function validCamera(camera: unknown) {
  return camera === undefined || record(camera) && typeof camera.zoom === 'number' && camera.zoom > 0 &&
    [camera.zoom, camera.centerX, camera.centerY].every(Number.isFinite)
}

export function isPresentationMessage(value: unknown): value is PresentationMessage {
  if (!record(value) || !nonNegativeInteger(value.revision)) return false
  if (value.type === 'alive' || value.type === 'closed') return true
  if (!record(value.scene) || !validCamera(value.scene.camera)) return false
  if (value.scene.sceneId !== undefined && (typeof value.scene.sceneId !== 'string' || !/^[0-9a-f]{24}$/.test(value.scene.sceneId))) return false
  if (value.type === 'patch') return nonNegativeInteger(value.baseRevision) && value.baseRevision < value.revision
    && validPublicTokens(value.scene.tokens, true)
  return value.type === 'scene' && record(value.scene.grid)
    && (value.baseRevision === undefined || nonNegativeInteger(value.baseRevision) && value.baseRevision < value.revision)
    && (value.scene.language === 'pt' || value.scene.language === 'en')
    && (value.scene.turn === undefined || nonNegativeInteger(value.scene.turn))
    && (value.scene.noIdle === undefined || value.scene.noIdle === true)
    && (value.scene.atmosphere === undefined || validAtmosphere(value.scene.atmosphere))
    && (value.scene.neutral === undefined || typeof value.scene.neutral === 'boolean')
    && (value.scene.diorama === undefined || typeof value.scene.diorama === 'boolean')
    && (value.scene.lighting===undefined||validLighting(value.scene.lighting,value.scene.grid.columns,value.scene.grid.rows))
    && (value.scene.relief===undefined||validRelief(value.scene.relief,value.scene.grid.columns,value.scene.grid.rows))
    && (value.scene.surface === undefined || gmSurfaces.includes(value.scene.surface as NonNullable<GmEncounter['surface']>))
    && validPublicTokens(value.scene.tokens) && validAttachments(value.scene.tokens)
    && (value.scene.discoveries === undefined || Array.isArray(value.scene.discoveries) && value.scene.discoveries.every(d =>
      record(d) && point(d) && nonNegativeInteger(d.width) && nonNegativeInteger(d.height) && typeof d.title === 'string'
      && (d.kind === 'item' || d.kind === 'treasure' || d.kind === 'trap')))
    && Array.isArray(value.scene.overlays) && Array.isArray(value.scene.clocks)
    && (value.scene.cast === undefined || record(value.scene.cast) && Array.isArray(value.scene.cast.marks)
      && (value.scene.cast.cubes===undefined || Array.isArray(value.scene.cast.cubes) && value.scene.cast.cubes.every(point))
      && value.scene.cast.marks.every(nonNegativeInteger) && (value.scene.cast.area === undefined || areaGeometry(value.scene.cast.area)))
    && (value.scene.previewArea === undefined || areaGeometry(value.scene.previewArea))
    && (value.scene.weather===undefined || record(value.scene.weather) && typeof value.scene.weather.snow==='boolean' && typeof value.scene.weather.fog==='boolean'
      && (value.scene.weather.rain===undefined || typeof value.scene.weather.rain==='boolean')
      && (value.scene.weather.sheltered===undefined || Array.isArray(value.scene.weather.sheltered) && value.scene.weather.sheltered.every(point)))
    && (value.scene.spellZones === undefined || Array.isArray(value.scene.spellZones) && value.scene.spellZones.every(z=>
      record(z) && Array.isArray(z.cells) && z.cells.every(point) && (z.kind==='shade'||z.kind==='gas'||z.kind==='fog'||z.kind==='erupt'||z.kind==='goop'||z.kind==='adhere'||z.kind==='sprout'||z.kind==='water'||
        z.kind==='portal' && z.cells.length===2 && nonNegativeInteger(z.side) && z.side>=1 && z.side<=gmLimits.maxGrid)))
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
