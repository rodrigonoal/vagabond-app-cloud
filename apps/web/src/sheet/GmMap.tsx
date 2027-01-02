import { trace } from '../battlefield/trace'
import { gesture } from './gm-drag-owner'
import { formOf, type Appearance } from '../battlefield/scene'
import { useBattlefield } from '../battlefield/Battlefield'
import { unproject } from '../battlefield/projection'
import {civilianPortrait} from '@vagabond/domain/gm-civilian'
import {idleBlocked} from '../art/idle-profile'
import {gmFlying} from './gm-contact'
import { GmWeather } from './GmWeather'
import { GmAtmosphere } from './GmAtmosphere'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'
import { GmSpellZones, groundSpells } from './GmSpellZones'
import { GmSpellPreview } from './GmSpellPreview'
import { spellPreviewMode } from '../battlefield/view-options'
import { FormChange } from '../art/FormChange'
import { BattleIndicators } from './BattleIndicators'
import { activeAuras, barbarianRage, gmPortraitPose, hexStatuses } from '@vagabond/domain/gm-visual-status'
import { currentGrapple, actorAttachments } from '@vagabond/domain/gm-grapple'
import { useAttachments } from './gm-attachments'
import { Toast } from './Toast'
import { AreaControls } from './GmCombatEffects'
import type { AreaPlayback } from './gm-effect-field'
import { handMagic } from '@vagabond/domain/weapon-magic'
import { remainsFor } from '@vagabond/domain/gm-remains'
import { GmRemains } from './GmRemains'
import { DiscoveryInspector, DiscoveryPins, TrapAlerts } from './GmDiscoveries'
import { fitsDiscovery, triggerDiscoveries } from '@vagabond/domain/gm-discovery-state'
import { legacyIdentity } from '@vagabond/domain/appearance'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { Sprite } from '../art/Sprite'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { CSSProperties, FormEvent, KeyboardEvent, PointerEvent, Ref } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import useMediaQuery from '@mui/material/useMediaQuery'
import { gmCompactQuery } from './gm-compact'
import { Box, Circle, CircleDot, Ellipsis, EyeOff, Focus, Gem, Grid2X2, Hand, Image, Lightbulb, Maximize2, Minimize2, Minus, Move, Search, PencilLine, Plus, Ruler, Shapes, SquareDashedMousePointer, Triangle, X } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import { canPlaceToken, defaultGmGrid, gmInitialFacing, gmInitialMovement, gmLimits, gmBackdrop, gmMarkerIsPublic, gmMapRoles, gmSides, gmSizes, gmSurfaces, gmTerrainTypes, nextGmId, tokenColors, tokenKinds, tokenSymbols } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmAreaGeometry, GmEncounter, GmGrid, GmHero, GmMapAsset, GmOverlay, GmToken } from '@vagabond/domain/gm-table'
import { gmCellAt, gmCellCenter, gmFootprintCells, gmFootprintHasCell, gmFootprintsOverlap, gmGridSize, gmGridSteps, hexRadius, hexRowStep } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { hasVerticalPoses } from '../art/monster-render'
import { defaultGmLighting } from '@vagabond/domain/gm-relief'
import { gmParticipantMovement, gmRecordManualMove, gmReliefMove, gmTravelRoute } from '@vagabond/domain/gm-movement'
import { rememberTravel, useTravel } from './gm-travel'
import { rememberReveal } from './gm-reveal'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmMarkerSharesConditions, gmMarkerSharesHealth } from '@vagabond/domain/gm-presentation'
import { gmCenterAnchor, gmDragWaypoints, gmFootprintCenter, gmFormatMovement, gmFormatMovementGrid, gmMovementDistance } from '@vagabond/domain/gm-path'
import { gmMoveTo, gmFacingLabel, gmTokenFacing, gmTurnFacing, gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintFamilies, gmFootprintFacing, gmGenerateFootprint, gmParseFootprint, gmPrintFootprint, gmRectangularFootprint, gmRotateFootprint } from '@vagabond/domain/gm-footprint'
import { RotateCcw, RotateCw } from 'lucide-react'
import { gmCreatureFootprint, gmFitFootprint, gmOrientFootprint, gmSetDruidForm, gmSizeFootprint } from '@vagabond/domain/gm-size'
import type { GmSizedFootprint } from '@vagabond/domain/gm-size'
import { deliveryIncrement } from '@vagabond/domain/spell-calculator'
import { feetPerSquare, metersPerSquare, formatDistance, formatGridDistance } from '@vagabond/domain/distance'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'
import { HelperText } from './HelperText'
import { heroLabel, colorNames as colors, symbolNames as symbols } from './GmParticipants'
import { initials, markerIcons as icons } from './gm-marker-icons'
import { GmMapUnderlayDialog, GmMapUnderlayImage } from './GmMapUnderlay'
import type { SaveUnderlay } from './GmMapUnderlay'
import { GmHexLines } from './GmHexLines'
import { gmHasDirection, gmMapCells as cells, gmMarkerFits, gmMarkerStart, gmTranslateMarkers, gmTranslatePoint } from './gm-map-geometry'
import type { GmArea } from './gm-map-geometry'
import { GmAreaDimensions, GmAreaEditor, GmAreaIncrement, GmSavedAreas } from './GmMapOverlays'
import { GmMapArea } from './GmMapArea'
import { GmMapInspector, GmMapLegend, gmAreaInspectionPoint, gmInspectableAreas, mapItemsAt, useGmMapInspection, useGmSemanticName } from './GmMapInspector'
import { GmFootprintBody } from './GmFootprintBody'
import { beastSize } from './BeastReference'
import './gm-map-tools.css'
import './gm-map-facing.css'
import {GroundControls,GroundInspector,LightInspector} from './GmGroundControls'
import {GmLightTool, type Destination} from './GmLightTool'
import {FlankLayer,FlankNote,PreviewNote,useFlankPreview} from './GmFlanks'
import {gmFlankVulnerable} from '@vagabond/domain/gm-size'
import {GmLightingLayer,useIllumination} from './GmLighting'
import { GmLightIcons } from './GmLightIcons'
import { GmContact } from './GmContact'
import { GmReliefFloor,useGround } from './GmRelief'
import { GmSurroundings } from './GmSurroundings'
import { dioramaBackdrop } from './gm-diorama-backdrop'
import { useSceneArt, scenePitch } from './GmSceneArt'
import type { GmVisualView } from '@vagabond/domain/gm-presentation'
import { GmSceneryCatalog } from './GmSceneryCatalog'
import { GmCastGuide } from './GmCastGuide'
import { GmAimPreview } from './GmAimPreview'
import { pickDoor, pickFigure } from './gm-picking'
import { LockKeyhole, LockKeyholeOpen, Trees } from 'lucide-react'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { groundNames, groundStyle } from './gm-environment'
import './gm-environment.css'
import './gm-diorama.css'

const kinds = { hero: ['Herói', 'Hero'], enemy: ['Inimigo', 'Enemy'], npc: ['NPC', 'NPC'], object: ['Objeto', 'Object'] } as const
const archetypeNames = {
  compact: ['Compacta', 'Compact'], bulky: ['Robusta', 'Bulky'], elongated: ['Alongada', 'Elongated'],
  broad: ['Larga', 'Broad'], simple: ['Simples', 'Simple'],
} as const
const arrows: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
type MarkerDraft = Omit<GmToken, 'id' | 'x' | 'y'>
type Drag = { pointer: number; id: number; startX: number; startY: number; from: Square; tokens: GmToken[];
  moved: boolean; lastCell?: Square; trace: Square[]; handle: HTMLButtonElement; owner: ReturnType<typeof gesture>; released: boolean }
type Square = { x: number; y: number }
type MarkerPosition = Pick<GmToken, 'id' | 'x' | 'y'>
type GroupSelection = { anchor: number; ids: number[] }
type Marquee = { pointer: number; from: Square; to: Square }
type MarkerMenu = { id: number; trigger: HTMLElement; position?: { top: number; left: number } }
type MapLabels = { neutral?: boolean; names: boolean; health: boolean; conditions: boolean }
type MapCamera = { zoom: number; centerX: number; centerY: number }
type PanDrag = { pointer: number; x: number; y: number; left: number; top: number }
type Pinch = { span: number; middle: Square }
const viewportCenter = (viewport: HTMLElement): Square => {
  const bounds = viewport.getBoundingClientRect()
  return { x: bounds.left + viewport.clientLeft + viewport.clientWidth / 2,
    y: bounds.top + viewport.clientTop + viewport.clientHeight / 2 }
}
const mapFraction = (point: number, start: number, length: number) => Math.max(0, Math.min(1, (point - start) / length))
const emptyAreas: GmOverlay[] = []
const viewStorage = 'vagabond-gm-map-labels'
const labelPreferences = (): MapLabels => {
  try {
    const saved = JSON.parse(localStorage.getItem(viewStorage) ?? 'null')
    return { neutral:saved?.neutral===true, names: saved?.names !== false, health: saved?.health === true, conditions: saved?.conditions !== false }
  } catch { return { names: true, health: false, conditions: true } }
}
const navigationTools = ['move', 'pan', 'ruler'] as const
const areaTools = ['aura', 'cone', 'line', 'cube', 'sphere', 'glyph'] as const
const toolIcons = { move: Move, pan: Hand, ruler: Ruler, aura: Circle, cone: Triangle, line: Minus, cube: Box, sphere: CircleDot, glyph: Gem }
export type GmMapHandle = { editSelected: () => void; rotateSelected: (turn: -1 | 1) => void }
type MapTool = typeof navigationTools[number] | typeof areaTools[number]
type GmCellHighlight = Square & { tone: 'reachable' | 'difficult' | 'wall' | 'spell-target' | 'spell-eligible' | 'enemy-area' | 'search' | 'trap-clue' | 'antimagic' }
export function GmMap({ encounter, heroes, edit, saveUnderlay, mapLibrary, mapAssetInUse, renameMapAsset, deleteMapAsset,
  selected, onSelect, placement: participantPlacement, populationStart, onPlace, cancelPlacement: cancelParticipantPlacement, onHeroAppearance, onInspect, onCameraChange, onViewChange, onAreaPreview, playArea, resolveArea, triggerGlyph, sceneId,
  turnBar, inlineTurn, emptyAction, flankDestination, movementCells, freeMode, spellAim, publicTurn, castPreview, onCastPoint, onMeasureDestination, rangeCells, blockedCells, coverCells, rangeTargets, placementFootprint, sizedParticipants = false, ref, targeting, targetingTools, targetMarker, targetMarkers,
  highlights, threatAreas, castingArea, onTokenMove, atmosphereCue, previewOnly = false, previewProjection, npcPortraits, enemyHealthBars, previewHealthBefore, compactEnemyLabels, onPreviewCell, concealedCells, onLock, locked, onInspectionMode }: {
  previewProjection?: { strikeTarget?: number; aimAtCell?: boolean; diorama: boolean; change: (active: boolean) => void; controls: React.ReactNode; hint?: React.ReactNode; live?: boolean; hunterMarks?: Record<number, number> }
  npcPortraits?: ReadonlyMap<number, import('@vagabond/domain/sprite').Portrait>
  enemyHealthBars?: boolean
  previewHealthBefore?: GmEncounter['enemies']
  previewOnly?: boolean; compactEnemyLabels?: boolean; onLock?: (token: GmToken) => void; locked?: (token: GmToken) => boolean
  onPreviewCell?: (point: Square, item?: GmToken, arch?: GmToken) => boolean
  concealedCells?: readonly Square[]
  onInspectionMode?: (mode: GmToken['movementMode']) => void
  encounter: GmEncounter; heroes: (GmHero & { mapMagic?: Pick<Appearance, 'focus' | 'warded'> })[]; edit: EncounterEdit; selected?: number; onSelect: (id?: number) => void
  flankDestination?:Square; movementCells?: readonly Square[]; onMeasureDestination?: (point?: Square) => void
  freeMode?: boolean
  publicTurn?: number
  castPreview?: import('../battlefield/tactical').Guides['cast']
  onCastPoint?: (point:Square,id?:number,add?:boolean)=>void
  spellAim?: GmArea
  turnBar?: React.ReactNode
  inlineTurn?: boolean
  emptyAction?: React.ReactNode
  blockedCells?: readonly Square[]; coverCells?: readonly Square[]
  rangeCells?: readonly Square[]; rangeTargets?: ReadonlySet<number>
  mapLibrary?: GmMapAsset[]; mapAssetInUse?: (id: string) => boolean; renameMapAsset?: (id: string, name: string) => void
  deleteMapAsset?: (id: string) => Promise<boolean>
  saveUnderlay: SaveUnderlay
  populationStart?: Square
  placement?: string; onPlace: (x: number, y: number) => void | boolean; cancelPlacement: () => void
  placementFootprint?: GmSizedFootprint; sizedParticipants?: boolean
  onHeroAppearance: (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, change: Parameters<EncounterEdit>[0]) => void
  onInspect?: (token?: GmToken) => void
  onCameraChange?: (camera: MapCamera) => void
  onViewChange?: (view: GmVisualView) => void
  playArea?: (event:AreaPlayback)=>void
  triggerGlyph?: (id:number)=>void
  sceneId?: string
  resolveArea?: (event:AreaPlayback)=>void
  onAreaPreview?: (area?: GmAreaGeometry) => void
  ref?: Ref<GmMapHandle>
  targeting?: boolean
  targetingTools?: React.ReactNode
  targetMarker?: number
  targetMarkers?: ReadonlySet<number>
  highlights?: readonly GmCellHighlight[]
  threatAreas?: readonly GmArea[]
  castingArea?: GmArea
  onTokenMove?: (tokens: readonly GmToken[], point: Square, via?: Square[]) => void
  atmosphereCue?: (kind: import('@vagabond/domain/gm-atmosphere').SceneCue) => void
}) {
  const t = useT()
  const locale = useLanguage()
  const language = locale === 'en' ? 1 : 0
  const grid = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const cursorElement = useRef<HTMLSpanElement>(null)
  const pan = useRef<PanDrag>(undefined)
  const touches = useRef(new Map<number, Square>())
  const pinch = useRef<(Pinch & { start: Pinch; zoom: number })>(undefined)
  const drag = useRef<Drag | undefined>(undefined)
  const suppressClick = useRef(false)
  const adjustedTouch = useRef<{clientX:number;clientY:number}>(undefined)
  const groundPress = useRef<{x:number;y:number}>(undefined)
  const suppressGridClick = useRef(false)
  const selectionBox = useRef<Marquee & { owner: ReturnType<typeof gesture> }>(undefined)
  const zoomAnchor = useRef<{ client?: Square; proportion: Square }>(undefined)
  const cameraFrame = useRef<number>(undefined)
  const cameraZoom = useRef(1)
  const fitted = useRef(false)
  const formId = useId()
  const headingId = previewOnly ? formId + '-heading' : 'gm-map-heading'
  const helpId = previewOnly ? formId + '-help' : 'gm-map-help'
  const markerMenuId = useId()
  const areaMenuId = useId()
  const [areaMenu, setAreaMenu] = useState<HTMLButtonElement>()
  const [editor, setEditor] = useState<{ token?: number; draft: MarkerDraft; publicOnly?: boolean; pattern?: string }>()
  const [markerMenu, setMarkerMenu] = useState<MarkerMenu>()
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [pendingObject, setPendingObject] = useState<{ draft: MarkerDraft; label: string }>()
  const placement = participantPlacement ?? pendingObject?.label
  const cancelPlacement = () => { setPendingObject(undefined); cancelParticipantPlacement() }
  useEffect(() => { if (participantPlacement) setPendingObject(undefined) }, [participantPlacement])
  const [resizing, setResizing] = useState(false)
  const [gridMode, setGridMode] = useState<GmGrid['mode']>('square')
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<MarkerPosition[]>()
  const [group, setGroup] = useState<GroupSelection>()
  const [groupMode, setGroupMode] = useState(false)
  const [marquee, setMarquee] = useState<Marquee>()
  const [mapLabels, setMapLabels] = useState(labelPreferences)
  const [tool, setTool] = useState<MapTool>('move')
  const [zoom, setZoom] = useState(1)
  const [{ width: availableWidth, height: availableHeight }, setViewportSize] = useState({ width: 500, height: 300 })
  const [expanded, setExpanded] = useState(false)
  const compact = useMediaQuery(gmCompactQuery) && sizedParticipants
  const footerSwitch = useMediaQuery('(max-width: 29rem)') && compact
  const shortScreen = useMediaQuery('(max-height: 32rem)') && compact && !previewOnly
  const inspectInMenu = useMediaQuery('(max-width: 40rem)') && compact && !previewOnly
  const discoveriesInMenu = useMediaQuery('(max-width: 40rem)') && (footerSwitch || shortScreen)
  const [mapToolsOpen, setMapToolsOpen] = useState(false)
  const mapToolsToggle = useRef<HTMLButtonElement>(null)
  // The compact toolbar can wrap when the map gains more controls.
  useLayoutEffect(()=>{
    const heading=mapToolsToggle.current?.closest<HTMLElement>('.gm-panel-heading')
    const panel=heading?.parentElement
    if(!compact||!mapToolsOpen||!heading||!panel)return
    const measure=()=>panel.style.setProperty('--gm-tools-top',heading.offsetTop+heading.offsetHeight+'px')
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(heading)
    return ()=>{observer.disconnect();panel.style.removeProperty('--gm-tools-top')}
  },[compact,mapToolsOpen])
  const [underlayOpen, setUnderlayOpen] = useState(false)
  const [areaSteps, setAreaSteps] = useState(0)
  const [wall, setWall] = useState(false)
  const [auraSource,setAuraSource] = useState<number>()
  const [lineWidth, setLineWidth] = useState(0)
  const [lineHeight, setLineHeight] = useState(0)
  const [origin, setOrigin] = useState<Square>()
  const [end, setEnd] = useState<Square>()
  const [cursor, setCursor] = useState<Square>({ x: 0, y: 0 })
  const [areaEditor, setAreaEditor] = useState<GmOverlay>()
  const [movingArea, setMovingArea] = useState<number>()
  const [showFinds, setShowFinds] = useState(previewOnly)
  const [lightTool,setLightTool]=useState(false)
  const [destination,pickLight]=useState<Destination>()
  const [inspectMode, setInspectMode] = useState(false)
  const { inspection, setInspection } = useGmMapInspection()
  const [lastParticipant, setLastParticipant] = useState<number>()
  const [referenceMode, setReferenceMode] = useState<{ token: number; mode: GmToken['movementMode'] }>()
  const semanticName = useGmSemanticName()
  const settings = encounter.grid ?? defaultGmGrid
  const hex = settings.mode === 'hex'
  const [angled, setAngled] = useState(false)
  const supportsDiorama = !hex && (previewOnly ? !!previewProjection : sizedParticipants)
  const diorama = (previewProjection?.diorama ?? angled) && supportsDiorama
  const pitch = scenePitch(diorama)
  const ground=useGround(hex||encounter.underlay?undefined:encounter.relief,pitch)
  const [elevationOverlay,setElevationOverlay]=useState(false)
  const [jump,setJump]=useState(false)
  const isPublic = (token:Partial<GmToken>) => gmMarkerIsPublic(token, !hex && gmBackdrop(token,encounter))
  const publishedEdit = (before: GmToken, after: GmToken) =>
    !isPublic(before) && isPublic(after) ? rememberReveal(after) : after
  const row = (y: number) => cells(y * pitch)
  const areas = encounter.overlays ?? emptyAreas
  const size = gmGridSize(encounter.columns, encounter.rows, hex)
  const centerOf = (point: Square) => gmCellCenter(point, hex)
  const markerById = useMemo(() => new Map(encounter.tokens.map((token) => [token.id, token])), [encounter.tokens])
  const enemiesById = useMemo(() => new Map(encounter.enemies.map((enemy) => [enemy.id, enemy])), [encounter.enemies])
  const heroesById = useMemo(() => new Map(heroes.map((hero) => [hero.id, hero])), [heroes])
  // Retain the last horizontal pose on vertical turns.
  // Discard removed tokens. Only the finished canvas receives this flag.
  const committedEast = useRef(new Set<number>())
  const east = useMemo(() => {
    const lastEast = committedEast.current
    const next = new Set<number>()
    for (const token of encounter.tokens) {
      const facing = gmTokenFacing(token)
      if (facing === 'east' || (facing !== 'west' && lastEast.has(token.id))) next.add(token.id)
    }
    return next.size === lastEast.size && [...next].every(id => lastEast.has(id)) ? lastEast : next
  }, [encounter.tokens])
  useLayoutEffect(() => { committedEast.current = east }, [east])
  const neutral = mapLabels.neutral
  const exterior = useMemo(() => encounter.tokens.filter(token => {
    if (token.kind !== 'object') return false
    const backdrop = !hex && gmBackdrop(token, encounter)
    // Keep approaches clear in both views using only published doorways.
    if (!token.scenery && !token.surface) {
      return (token.symbol === 'door' || token.mapRole === 'opening') && gmMarkerIsPublic(token, backdrop) &&
        (token.publication?.showTerrain === true || (backdrop && token.publication?.showTerrain !== false))
    }
    return gmMarkerIsPublic(token, backdrop) &&
      (!token.terrain || token.publication?.showTerrain || (backdrop && token.publication?.showTerrain !== false))
  }), [encounter.tokens, encounter.surface, encounter.underlay, hex])
  const surroundings = useMemo(() => diorama && !hex && !neutral && !encounter.underlay
    ? dioramaBackdrop(encounter.surface, encounter.lighting, exterior) : undefined,
    [diorama, hex, neutral, encounter.underlay, encounter.surface, encounter.lighting, exterior])
  useLayoutEffect(() => { onViewChange?.({diorama,east,neutral}) }, [onViewChange, diorama, east,neutral])
  const heroSprites = useMemo(() => new Map(heroes.map(hero =>
    [hero.id, hero.combat?.sprite ?? legacyIdentity(hero.ancestry)])), [heroes])
  const stacks = useMemo(() => {
    const byCell = new Map<string, GmToken[]>()
    for (const token of encounter.tokens) {
      const key = `${token.x},${token.y}`
      const stack = byCell.get(key)
      if (stack) stack.push(token)
      else byCell.set(key, [token])
    }
    return byCell
  }, [encounter.tokens])
  const liveMap = sizedParticipants && !previewOnly
  const [editing, setEditing] = useState(!encounter.tokens.length && !encounter.relief?.length && !encounter.underlay)
  const sceneryLocked = liveMap && !editing
  const protectedObject = (token?: GmToken) => sceneryLocked && token?.kind === 'object'
  const chosen = selected === undefined ? undefined : markerById.get(selected)
  const active = protectedObject(chosen) ? undefined : chosen
  const activeStack = active ? encounter.tokens.filter((token) =>
    !protectedObject(token) && gmFootprintsOverlap(token, active, hex)) : []
  const selectedIds = new Set(active ? group?.anchor === active.id ? group.ids.filter((id) => markerById.has(id) && !protectedObject(markerById.get(id))) : [active.id] : [])
  const { native, stage } = useBattlefield()
  const previewById = useMemo(() => preview && new Map(preview.map((position) => [position.id, position])), [preview])
  // Three already animates actors and carried lights with destination-relative offsets.
  // Leave their authoritative anchors alone until the drop, including between cells.
  const scenePreview = native && !hex && preview?.length === 1 && markerById.get(preview[0].id)?.kind !== 'object'
    ? undefined : previewById
  const committedProfiles = useRef(new Map<number, string | undefined>())
  const mapProfiles = useMemo(() => {
    const previous = committedProfiles.current
    const profiles = new Map<number, string | undefined>()
    let same = true
    for (const token of encounter.tokens) {
      const profile = gmHeroForm(encounter, token.heroId)?.profileId ?? (token.enemyId ? enemiesById.get(token.enemyId)?.profileId : undefined)
      if (profile === undefined) continue
      profiles.set(token.id, profile)
      if (previous.get(token.id) !== profile) same = false
    }
    return same && previous.size === profiles.size ? previous : profiles
  }, [encounter.tokens, encounter.druidForms, enemiesById])
  useLayoutEffect(() => { committedProfiles.current = mapProfiles }, [mapProfiles])
  const visualTokens = useMemo(() => {
    const burning = !previewOnly && (heroes.some(h => h.conditions.includes('burning')) || encounter.enemies.some(e => e.conditions.includes('burning')))
    if (!burning && !encounter.enemies.some(enemy => enemy.remains)) return encounter.tokens
    return encounter.tokens.map(token => {
      const remains = remainsFor(token.enemyId === undefined ? undefined : enemiesById.get(token.enemyId))
      if (remains) return { ...token, remains }
      const actor = burning && (token.heroId != null ? heroesById.get(token.heroId) : enemiesById.get(token.enemyId ?? -1))
      return actor && actor.conditions.includes('burning') && !actor.conditions.includes('invisible')
        ? { ...token, conditions: actor.conditions, frostburn: actor.effects?.some(e => e.frostburn) || undefined } : token
    })
  }, [encounter.tokens, encounter.enemies, enemiesById, heroesById, heroes, previewOnly])
  const [coverage,setCoverage]=useState(false)
  const lighting = useMemo(() => encounter.lighting ?? (diorama && !encounter.underlay ? defaultGmLighting(encounter.surface) : undefined),
    [encounter.lighting, diorama, encounter.underlay, encounter.surface])
  const { actors, clearance, gutter, floor, prepare, contacts, panes, bodies, placement: layout } = useSceneArt(visualTokens,hex,diorama,encounter.underlay ? undefined : encounter.surface,scenePreview,mapProfiles,encounter.columns,ground,!!previewProjection && encounter.surface==='stone')
  const light=useIllumination(encounter.columns,encounter.rows,visualTokens,ground,hex || encounter.underlay ? undefined : lighting,heroesById,scenePreview,east,mapProfiles,bodies)
  const piece = useMemo(() => prepare(light.emission, light.panels, active?.id), [prepare, light.emission, light.panels, active?.id])
  const captions = useMemo(() => {
    if (!actors.length) return
    const captions = new Map<number, { liftCaption: boolean; crowded: boolean; sideCaption?: 'right' | 'left'; tight: boolean }>()
    for (const point of actors) {
      const { width = 1, height = 1 } = point
      const bottom = point.y + height
      let above = false, liftCaption = false, tight = false
      for (const other of actors) {
        if (other.id === point.id) continue
        const right = other.x + (other.width ?? 1)
        const foot = other.y + (other.height ?? 1)
        if (foot === bottom && (other.x === point.x + width || right === point.x)) tight = true
        if (other.x >= point.x + width || right <= point.x) continue
        if (other.y >= bottom && other.y < bottom + 2) liftCaption = true
        if (other.y < point.y && foot >= point.y - 2) above = true
      }
      if (diorama && !above && !liftCaption && point.y >= 2 && point.id === active?.id) {
        liftCaption = visualTokens.some(prop => prop.scenery && prop.y === bottom &&
          prop.x <= point.x + width && prop.x + (prop.width ?? 1) >= point.x)
      }
      const crowded = liftCaption && above
      const sideCaption = !crowded ? undefined : (['right', 'left'] as const).find(side => {
        const x = side === 'right' ? point.x + width : point.x - 2
        return x >= 0 && x + 2 <= encounter.columns && !actors.some(other =>
          other.x < x + 2 && other.x + (other.width ?? 1) > x &&
          other.y <= bottom + 1 && other.y + (other.height ?? 1) >= point.y)
      })
      captions.set(point.id, { liftCaption, crowded, sideCaption, tight })
    }
    return captions
  }, [actors, encounter.columns, diorama, active?.id, visualTokens])
  const floorArt = useMemo(() => floor(encounter.columns, encounter.rows, !!surroundings, !!encounter.underlay),
    [floor, encounter.columns, encounter.rows, surroundings, encounter.underlay])
  const {targets: hexed, casters: hexCasters} = useMemo(() => {
    if (!previewOnly) return hexStatuses(encounter, heroes)
    // Only explicit League targets on the visible board, never sheet text.
    return hexStatuses(encounter, heroes.filter(hero => encounter.hexes?.some(h => h.heroId === hero.id)),
      token => token.publication?.visible !== false && token.publication?.showEffects !== false &&
        !concealedCells?.some(cell => cell.x === token.x && cell.y === token.y))
  }, [encounter, heroes, previewOnly, concealedCells])
  const attachments = useMemo(() => {
    const links = actorAttachments(encounter, heroes)
    for (const token of encounter.tokens) if (links.has(token.id) && !token.heroId && !mapProfiles.get(token.id) && !npcPortraits?.has(token.id) && !encounter.enemies.find(e=>e.id===token.enemyId)?.civilian) links.delete(token.id)
    return links
  }, [encounter, heroes, mapProfiles, npcPortraits])
  const { carries, facing: gripFacing, labels: gripLabels } = useAttachments(grid, attachments, encounter.tokens,
    id => tokenName(markerById.get(id)!))
  // A strike turns the miniature only during playback. Preserve player facing,
  // beam direction, footprint and grip orientation on the underlying board.
  const strikeTarget = previewProjection?.strikeTarget
  const strike = strikeTarget !== undefined ? markerById.get(strikeTarget) : undefined
  const strikeEast = chosen?.heroId && strike && strike.publication?.visible !== false
    ? Math.sign(strike.x + (strike.width ?? 1) / 2 - chosen.x - (chosen.width ?? 1) / 2) : 0
  const liveReveal = previewProjection?.live
  const hunterMarks = previewProjection?.hunterMarks
  const projected = !!previewProjection
  const appearances = useMemo(() => {
    const map = new Map<number, Appearance>()

    for (const token of visualTokens) {
      const hero = token.heroId === undefined ? undefined : heroesById.get(token.heroId)
      const enemy = token.enemyId === undefined ? undefined : enemiesById.get(token.enemyId)
      const form = gmHeroForm(encounter, token.heroId)
      const creature = form ?? enemy
      const profile = mapProfiles.get(token.id)
      const npc = enemy?.civilian ? civilianPortrait(enemy.civilian) : token.kind === 'npc' && npcPortraits?.get(token.id)
      const remains = remainsFor(enemy)
      const sprite = remains ? undefined : npc ? { portrait: gmPortraitPose(npc, token.movementMode) }
        : profile && gmReferenceProfileById.has(profile) ? { id: profile, variant: creature?.variant }
        : hero || token.kind === 'hero' ? {
          portrait: gmPortraitPose((hero && heroSprites.get(hero.id)) ?? legacyIdentity(''), token.movementMode),
          imbuements: handMagic(hero?.combat), litHands: light.slots.get(token.id), handLight: light.hands.get(token.id),
        } : undefined
      const attachment = attachments.get(token.id)
      const held = attachment?.pose === 'two-handed'
      const mirrored = gripFacing.get(token.id) ?? (strikeEast && selected === token.id && !held
        ? strikeEast > 0 : east.has(held ? attachment.parent : token.id))
      const participant=hero ?? enemy
      const states=participant && !remains ? gmFormConditions(participant.conditions,form) : []
      const visibleState=(mapLabels.conditions || previewOnly) && !states.includes('invisible') && !remains &&
        (!previewOnly || token.publication?.visible!==false && !concealedCells?.some(cell=>cell.x===token.x && cell.y===token.y))
      if (sprite || remains) map.set(token.id, { sprite, remains, form: formOf(sprite), health: hero?.hp ?? enemy?.hp,
        turn:publicTurn === token.id,
        previewLayer: projected ? remains ? 'remains' : hero?.hp === 0 ? 'down' : hero && token.id === selected ? 'actor' : undefined : undefined,
        entering: liveReveal && visibleState && sprite && enemy && enemy.hp > 0 ? 'arrival' : undefined,
        burning:visibleState && states.includes('burning'),
        marked:visibleState && !!enemy && encounter.tokens.some(owner => !!owner.heroId &&
          (previewOnly ? hunterMarks?.[owner.heroId] : owner.markedEnemy) === enemy.id && !heroesById.get(owner.heroId)?.conditions.includes('invisible')),
        hexed:visibleState && (!previewOnly || projected) && hexed.has(token.id),
        frostburn:visibleState && participant?.effects?.some(effect=>effect.frostburn),
        warded:visibleState && (hero?.mapMagic?.warded || participant?.effects?.some(effect=>effect.wardCaster)),
        focus:visibleState ? hero?.mapMagic?.focus : undefined,
        auras:hero && visibleState && (!previewOnly || token.publication?.showEffects!==false) ? activeAuras(token) : undefined,
        levitating: visibleState ? token.levitating : undefined,
        attachment, carry: carries.get(token.id), airborne: gmFlying(token.movementMode, profile),
        hexCaster: !form && (!previewOnly || projected && visibleState) && hexCasters.has(token.id),
        breathReady: !form && (!previewOnly || projected && visibleState && token.publication?.showEffects !== false)
          && hero?.hp !== 0 && !states.includes('invisible') &&
          !!hero?.combat?.breathPrepared && !!sprite && 'portrait' in sprite && sprite.portrait?.ancestry === 'draken',
        rage: !form && !!hero && !remains && barbarianRage(hero, hero.conditions) && (!previewOnly ||
          token.publication?.visible !== false && !hero.conditions.includes('invisible') &&
          !concealedCells?.some(cell => cell.x === token.x && cell.y === token.y)), east: mirrored,
        facing: held || gripFacing.has(token.id) ? mirrored ? 'east' : 'west' : hex ? undefined : gmTokenFacing(token) })
    }
    return map
  }, [publicTurn, native, hex, visualTokens, encounter, heroesById, enemiesById, mapProfiles, npcPortraits, heroSprites, light, east, attachments, carries, gripFacing, previewOnly, concealedCells,mapLabels.conditions,hexed,hexCasters,liveReveal,hunterMarks,projected,selected,strikeEast])
  useTravel(grid,encounter.tokens,ground,encounter.underlay?undefined:encounter.surface,mapProfiles)
  function linked({ heroId, enemyId }: MarkerDraft) {
    return heroId === undefined ? enemyId === undefined ? undefined : enemiesById.get(enemyId) : heroesById.get(heroId)
  }
  function tokenName(token: MarkerDraft) {
    if (token.spellIce) return t('Gelo', 'Ice')
    const entity = linked(token)
    const form = gmDruidProfile(gmHeroForm(encounter, token.heroId))
    if (entity && 'archived' in entity) return [heroLabel(entity, heroes), form && t(form.profile.name, form.profile.original)].filter(Boolean).join(' · ')
    return entity?.name ?? token.name
  }
  const inspected = inspection?.id === undefined ? undefined : markerById.get(Number(inspection.id))
  const reference = active && active.kind !== 'object' ? active : lastParticipant === undefined ? undefined : markerById.get(lastParticipant)
  useEffect(() => { if (active && active.kind !== 'object') setLastParticipant(active.id) }, [active?.id, active?.kind])
  const movement = reference && gmParticipantMovement(
    referenceMode?.token === reference.id ? { ...reference, movementMode: referenceMode.mode } : reference,
    reference.heroId === undefined ? undefined : heroesById.get(reference.heroId),
    reference.enemyId === undefined ? undefined : enemiesById.get(reference.enemyId), gmHeroForm(encounter, reference.heroId))
  const inspectPoint = (point: Square, preferred?: GmToken) => {
    if(lightTool){
      pickLight({...point,target:preferred?.id})
      return
    }
    const stack = mapItemsAt(encounter.tokens, point, hex)
    const item = preferred ?? stack.find(({ terrain }) => terrain === 'wall') ??
      stack.find(({ kind }) => kind !== 'object') ?? stack.at(-1)
    if (previewOnly && onPreviewCell?.(point, item)) {
      setInspection(undefined)
      return
    }
    setInspection({ point, id: item?.id ?? (!hex ? gmInspectableAreas(areas, point)[0]?.id : undefined) })
  }
  const semanticLabel = (token: GmToken) => {
    const type = gmMapSemantic(token)
    const name = tokenName(token)
    if (!name && token.scenery) return t(...gmScenery[token.scenery].name)
    if (!name && token.surface) return t(...groundNames[token.surface])
    return type === 'start' && /^(Posição inicial do grupo|Party starting position)$/.test(name) || !name
      ? semanticName(type) : name
  }
  const clearOverlay = () => { setAuraSource(undefined); setOrigin(undefined); setEnd(undefined) }
  const changeTool = (next: MapTool) => {
    setException(undefined)
    if (compact && next !== 'move' && !targeting && !onMeasureDestination) onInspect?.()
    setInspectMode(false)
    setLightTool(false)
    pan.current = undefined
    touches.current.clear()
    pinch.current = undefined
    cancelPlacement(); setMovingArea(undefined); setTool(next); setWall(false); setAreaSteps(0); setLineWidth(0); setLineHeight(0); clearOverlay(); setMessage('')
  }
  useLayoutEffect(() => {
    const target = viewport.current
    if (!target) return
    const measure = () => {
      const width = target.clientWidth
      const height = target.clientHeight
      if (width && height) setViewportSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    try { localStorage.setItem(viewStorage, JSON.stringify(mapLabels)) }
    catch { /* The display choices still apply to this view. */ }
  }, [mapLabels])
  useEffect(() => {
    if (!placement) return
    setTool('move')
    setMovingArea(undefined)
    clearOverlay()
    grid.current?.focus({ preventScroll: true })
  }, [placement])
  useEffect(() => { clearOverlay(); setCursor({ x: 0, y: 0 }) }, [encounter.columns, encounter.rows])
  useEffect(() => { setTool('move'); setMovingArea(undefined); clearOverlay(); setCursor({ x: 0, y: 0 }) }, [hex])
  // Bounds already contain the projected height. Dividing by those bounds
  // inverts the projection for drag, touch, ruler and spell targeting alike.
  const pointAt = (event: { clientX: number; clientY: number }) => {
    const bounds = grid.current!.getBoundingClientRect()
    return ground.inverse(unproject({left:bounds.left,top:bounds.top,cell:bounds.width/size.width,
      pitch:bounds.height*size.width/(size.height*bounds.width)}, {x:event.clientX,y:event.clientY}))
  }
  const cellAt = (event: { clientX: number; clientY: number }) => gmCellAt(pointAt(event), hex)
  const choose = (id?: number) => {
    setException(undefined)
    setGroup(undefined)
    onSelect(id)
  }
  const chooseGroup = (ids: number[]) => {
    setException(undefined)
    const anchor = active && ids.includes(active.id) ? active.id : ids[0]
    setGroup(anchor === undefined || ids.length < 2 ? undefined : { anchor, ids })
    onSelect(anchor)
  }
  const toggleMarker = (id: number) => chooseGroup(selectedIds.has(id) ? [...selectedIds].filter((item) => item !== id) : [...selectedIds, id])
  const movingTokens = (token: GmToken) => selectedIds.has(token.id)
    ? [...selectedIds].flatMap((id) => markerById.get(id) ?? [])
    : [token]
  const [exception, setException] = useState<{board:GmEncounter; warning:string; landing?:boolean; apply:()=>void}>()
  const move = (tokens: GmToken[], from: Square, to: Square, via: readonly Square[] = [], dragged=false, approvedLanding=false):void => {
    if (!dragged && !approvedLanding) trace?.start()
    if (![from.x, from.y, to.x, to.y].every(Number.isFinite)) return
    setException(undefined)
    if (tokens.some(protectedObject)) return
    if (onTokenMove) {
      const token = tokens[0]
      const target = token && gmTranslatePoint(token, from, to, hex)
      const path = token ? via.map((stop) => gmTranslatePoint(token, from, stop, false)) : []
      onTokenMove(tokens, target ?? to, path)
      return
    }
    const requested = tokens
    const passengers = tokens.flatMap(t => {
      const pair = currentGrapple(encounter, heroes, t.id)
      return pair ? [pair.held] : []
    })
    tokens = [...new Set([...tokens, ...passengers])]
    const positions = gmTranslateMarkers(encounter, tokens, from, to, hex)
    if (!positions) {
      setMessage(t('Mantenha todos os marcadores dentro do mapa.', 'Keep all markers within the map.'))
      return
    }
    const next = new Map(positions.map((position) => [position.id, position]))
    const reposition = (warning:string) => {
      // A GM reposition only changes coordinates and facing. Never spend
      // movement, trigger a trap along an invented path or mutate stale pieces.
      const apply = () => {
        setException(undefined)
        setJump(false)
        edit(current => current.tokens !== encounter.tokens ? current : {
          ...current, tokens: current.tokens.map(token => {
            const point = next.get(token.id)
            return point ? gmMoveTo(token,point,hasVerticalPoses(mapProfiles.get(token.id))) : token
          }),
        },true,t('Reposicionamento','Reposition'))
      }
      if (freeMode) apply()
      else setException({board:encounter,warning,apply})
    }
    for (const held of passengers) {
      const end = next.get(held.id)!
      if (encounter.tokens.some(other => !next.has(other.id) && (other.kind !== 'object' || other.terrain === 'wall') &&
        gmFootprintsOverlap({ ...held, x: end.x, y: end.y }, other, hex))) {
        reposition(t('Destino ocupado.', 'Destination occupied.'))
        return
      }
    }
    let difficultClimb = false
    const leaping=jump&&!!ground.relief?.some(c=>c.material==='gap')&&!encounter.tacticalOff
    if(!hex){
      for(const token of tokens){
        const destination=next.get(token.id)
        if(!destination||token.kind==='object'||token.movement&&token.movement.displacement!=='tactical')continue
        const result=gmReliefMove(encounter,token,destination,heroes,via.map(stop=>gmTranslatePoint(token,from,stop,false)).filter(stop=>gmMarkerFits(encounter,{...token,...stop})),leaping)
        if(result.overBudget && !result.blocked && !passengers.includes(token)){
          reposition(t('Movimento restante insuficiente.', 'Not enough movement left.'))
          return
        }
        difficultClimb ||= !leaping && result.climbing
        if (leaping && !result.blocked && result.levelChange && !freeMode && !approvedLanding) {
          setException({
            board:encounter, landing:true,
            warning:t(`O pouso muda a altura em ${result.levelChange*metersPerSquare} m.`,`Landing height changes by ${result.levelChange} squares.`),
            apply:()=>move(requested,from,to,via,dragged,true),
          })
          return
        }
        if(result.blocked){
          reposition(leaping?t('Confira o vão, o pouso e a metade da Velocidade disponível.','Check the gap, landing and available half Speed.'):result.gap?t('Há um vão. Use Saltar e escolha o pouso.','There is a gap. Use Jump and choose a landing.'):t('Caminho bloqueado. Contorne o obstáculo ou use o Modo livre do Mestre.','Path blocked. Go around the obstacle or use GM free mode.'))
          return
        }
      }
    }
    if(leaping)setJump(false)
    trace?.stage('commit')
    if (trace) trace.counts.commits++
    edit((current) => {
      if (current.tokens !== encounter.tokens) return current
      let committed = current
      const updated = current.tokens.map((token) => {
        const point = next.get(token.id)
        if (!point) return token
        const path = via.map((stop) => gmTranslatePoint(token, from, stop, false)).filter((stop) => gmMarkerFits(current, { ...token, ...stop }))
        committed = triggerDiscoveries(committed, token, leaping?[]:path, point,leaping)
        if (passengers.includes(token)) return { ...token, x: point.x, y: point.y }
        const moved=gmRecordManualMove(current, token, point, heroes, path, leaping, hasVerticalPoses(mapProfiles.get(token.id)))
        if(moved===token||leaping)return moved
        return rememberTravel(moved,gmTravelRoute(current,token,heroes,path,point),dragged)
      })
      return updated.some((token, index) => token !== current.tokens[index]) ? { ...committed, tokens: updated } : committed
    }, true, t('Movimento no mapa', 'Map move'))
    setMessage(difficultClimb ? t(
      'Escalada em terreno difícil. A criatura fica Vulnerável enquanto escala. O trecho vertical custa o dobro.',
      'Difficult climb. The creature is Vulnerable while climbing. Vertical movement costs double.',
    ) : '')
  }
  const dragPoint = (sample: {clientX:number; clientY:number}) => {
    const bounds = grid.current?.getBoundingClientRect()
    if (!bounds?.width || !bounds.height || !Number.isFinite(sample.clientX + sample.clientY)) return
    const point = pointAt(sample)
    return Number.isFinite(point.x + point.y) ? point : undefined
  }
  const beginDrag = (event: PointerEvent, token: GmToken, handle: HTMLButtonElement) => {
    if (drag.current || pan.current || selectionBox.current) return
    trace?.start(event.timeStamp)
    const point = dragPoint(event)
    if (!point) return
    trace?.stage('picked')
    const pointer = event.pointerId
    const board = grid.current
    const tokens = movingTokens(token)
    const from = gmCellAt(point, hex)
    const { clientX:startX, clientY:startY } = event
    handle.setPointerCapture(pointer)
    suppressClick.current = false
    const current: Drag = {
      pointer, id:token.id, handle, startX, startY, from, tokens, trace:[point], moved:false, released:false,
      owner:gesture(pointer,handle,sample=>{
        const target = dragPoint(sample)
        if (!target) { current.owner.cancel(); return }
        const cell = gmCellAt(target,hex)
        trace?.preview(sample.timeStamp)
        if (!hex && tokens.length === 1 && token.kind !== 'object') {
          const dest = gmTranslatePoint(token,from,cell,false)
          const fits = gmMarkerFits(encounter,{...token,...dest})
          const dx = sample.clientX-startX
          const dy = sample.clientY-startY
          const offsetX = dx-(cell.x-from.x)*cellSize
          const offsetY = dy-(cell.y-from.y-ground.base(dest,token)+ground.base(token,token))*cellSize*pitch
          handle.style.translate = fits ? offsetX+'px '+offsetY+'px' : ''
          if (native) board?.dispatchEvent(new CustomEvent('battlefield-drag',{
            detail:{ id:token.id, x:fits?dx/cellSize:0, y:fits?dy/cellSize:0 },
          }))
        }
        if (!gmHasDirection(current.lastCell ?? from,cell)) return
        current.lastCell = cell
        setPreview(gmTranslateMarkers(encounter,tokens,from,cell,hex))
      },()=>{
        drag.current = undefined
        trace?.finish()
        if (!current.released) trace?.stage('cancel')
        suppressClick.current = current.moved || !current.released
        groundPress.current = undefined
        handle.style.removeProperty('translate')
        setHoverMove(undefined)
        setPreview(undefined)
        if (native) board?.dispatchEvent(new CustomEvent('battlefield-drag',{
          detail:{ id:token.id,x:0,y:0,end:true },
        }))
      }),
    }
    drag.current = current
    trace?.stage('capture')
  }
  const dragMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    current.moved ||= Math.hypot(event.clientX-current.startX,event.clientY-current.startY) >= 5
    if (!current.moved) return
    if (!hex) {
      // Preserve the actual order for waypoint tools, even within one frame.
      const point = dragPoint(event)
      if (!point) { current.owner.cancel(); return }
      current.trace.push(point)
    }
    current.owner.sample({ clientX:event.clientX, clientY:event.clientY, timeStamp:event.timeStamp })
  }
  const endDrag = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    if (cancelled) { current.owner.cancel(); return }
    current.moved ||= Math.hypot(event.clientX-current.startX,event.clientY-current.startY) >= 5
    current.released = true
    if (!current.owner.finish(event.pointerId) || !current.moved) return
    trace?.stage('release')
    const point = dragPoint(event)
    if (!point || current.tokens.some(token => markerById.get(token.id) !== token)) return
    if (!selectedIds.has(current.id)) choose(current.id)
    const via = hex ? [] : gmDragWaypoints([...current.trace,point])
    trace?.stage('waypoints')
    move(current.tokens,current.from,gmCellAt(point,hex),via,true)
  }
  const markerEditorOpen = editor !== undefined
  const editedMarker = editor?.token
  const availableEnemies = useMemo(() => {
    if (!markerEditorOpen) return []
    const placed = new Set(encounter.tokens.filter((token) => token.id !== editedMarker).map((token) => token.enemyId))
    return encounter.enemies.filter(({ id }) => !placed.has(id))
  }, [encounter.enemies, encounter.tokens, markerEditorOpen, editedMarker])
  const editDraft = (patch: Partial<MarkerDraft>) => {
    setMessage('')
    setEditor((current) => current && ({ ...current, draft: { ...current.draft, ...patch } }))
  }
  const artDraft = editor?.draft.scenery || editor?.draft.surface || editor?.draft.door
  const draftFootprintCount = editor && (editor.draft.footprint?.count ?? (editor.draft.width ?? 1) * (editor.draft.height ?? 1))
  const patternLayout = editor?.pattern !== undefined && draftFootprintCount !== undefined
    ? gmParseFootprint(editor.pattern, draftFootprintCount, gmLimits.maxGrid) : undefined
  const draftLayout = editor?.pattern === undefined ? editor?.draft : patternLayout
  const updateFootprint = (layout: Partial<MarkerDraft>, pattern?: string) => {
    setMessage('')
    setEditor((current) => current && ({ ...current, pattern, draft: { ...current.draft, ...layout } }))
  }
  const editPublication = (patch: NonNullable<MarkerDraft['publication']>) => setEditor((current) => current && ({
    ...current, draft: { ...current.draft, publication: { ...current.draft.publication, ...patch } },
  }))
  const editMarker = (token: GmToken, publicOnly?: boolean) => {
    if (protectedObject(token)) return
    const entity = linked(token)
    const { id, x: _x, y: _y, ...draft } = token
    setMessage('')
    setEditor({ token: id, publicOnly, draft: { ...draft, color: entity?.color ?? token.color, symbol: entity?.symbol ?? token.symbol } })
  }
  const removeMarker = (id: number) => {
    const marker = markerById.get(id)
    if (!marker || protectedObject(marker) || !window.confirm(t(`Retirar “${semanticLabel(marker)}” do mapa?`, `Remove “${semanticLabel(marker)}” from the map?`))) return
    edit((current) => ({ ...current, tokens: current.tokens.filter((token) => token.id !== id) }), true, t('Retirada de marcador', 'Marker removal'))
    if (active?.id === id && active.heroId === undefined && active.enemyId === undefined) choose()
  }
  const turnMarker = (token: GmToken, turn: -1 | 1) => {
    if (protectedObject(token)) return
    if (gmTurnToken(encounter, token, turn) === token) {
      setMessage(t('A ocupação girada precisa caber no mapa.', 'The rotated footprint must fit the board.'))
      return
    }
    edit((current) => ({ ...current, tokens: current.tokens.map((item) => item.id === token.id ? gmTurnToken(current, item, turn) : item) }),
      true, t('Giro do marcador', 'Marker rotation'))
    setMessage('')
  }
  const togglePublication = (token: GmToken) => edit((current) => ({
    ...current, tokens: current.tokens.map((item) => item.id === token.id
      ? publishedEdit(item, { ...item, publication: { ...item.publication, visible: !isPublic(item) } }) : item),
  }), true, t('Visibilidade do marcador', 'Marker visibility'))
  const duplicateMarker = (token: GmToken) => {
    if (token.heroId !== undefined || encounter.tokens.length >= gmLimits.tokens) return
    const id = nextGmId(encounter.tokens)
    const unique = (name: string, names: readonly string[]) => {
      for (let count = 2; ; count += 1) {
        const suffix = ` · ${count}`
        const copy = name.slice(0, gmLimits.name - suffix.length) + suffix
        if (!names.includes(copy)) return copy
      }
    }
    edit((current) => {
      const source = current.enemies.find(({ id }) => id === token.enemyId)
      if (source && current.enemies.length >= gmLimits.enemies) return current
      const enemies = source ? [...current.enemies, { ...source, id: nextGmId(current.enemies),
        pendingResolution: undefined, lastResolution: undefined, moraleLeader: undefined,
        name: unique(source.name, current.enemies.map(({ name }) => name)) }] : current.enemies
      const copy = { ...token, id, name: source || !token.name ? token.name : unique(token.name, current.tokens.map(({ name }) => name)),
        enemyId: source ? enemies.at(-1)?.id : undefined,
        movement: undefined,
        publication: { ...token.publication, visible: token.kind === 'enemy' && isPublic(token) } }
      return { ...current, enemies, tokens: [...current.tokens, copy] }
    }, true, t('Duplicação de marcador', 'Marker duplication'))
    choose(id)
  }

  const saveMarker = (event: FormEvent) => {
    event.preventDefault()
    if (!editor) return
    if (editor.pattern !== undefined && !patternLayout) return
    const draft = { ...editor.draft, ...patternLayout, name: editor.draft.name.trim(), notes: editor.draft.notes?.trim() || undefined,
      publication: editor.draft.publication && { ...editor.draft.publication, name: editor.draft.publication.name?.trim() || undefined } }
    if (editor.publicOnly) {
      edit((current) => ({ ...current, tokens: current.tokens.map((token) => token.id === editor.token
        ? publishedEdit(token, { ...token, publication: draft.publication }) : token) }), true, t('Apresentação do marcador', 'Marker presentation'))
      setEditor(undefined)
      return
    }
    if (!draft.name && !draft.enemyId && !draft.heroId && draft.kind !== 'object') return
    const id = editor.token ?? nextGmId(encounter.tokens)
    const existing = encounter.tokens.find((token) => token.id === editor.token)
    const position = existing && (draft.footprint || existing.footprint) &&
      (draft.width !== existing.width || draft.height !== existing.height)
      ? gmCenterAnchor(gmFootprintCenter(existing), draft, encounter) : existing ?? gmMarkerStart(encounter, draft)
    if (!gmMarkerFits(encounter, { id, ...position, width: draft.width, height: draft.height })) {
      setMessage(t('O marcador precisa caber na grade.', 'The marker must fit inside the grid.')); return
    }
    if (!editor.token && encounter.tokens.length >= gmLimits.tokens) return
    const change = (current: GmEncounter) => {
      const previous = current.tokens.find((token) => token.id === editor.token)
      const creature = current.enemies.find(({ id }) => id === draft.enemyId)
      const linkedMarker = draft.heroId !== undefined || creature
      const fallback = linkedMarker ? { color: previous?.color ?? 'red', symbol: previous?.symbol ?? 'skull' } as const : {}
      const appearanceChanged = creature && ((creature.color ?? fallback.color) !== draft.color ||
        (creature.symbol ?? fallback.symbol) !== draft.symbol)
      const updated = { id, ...previous, ...position, ...draft, ...fallback,
        ...(previous?.enemyId !== draft.enemyId && { movementMode: gmInitialMovement(creature) }) }
      const markerChanged = !previous || JSON.stringify(previous) !== JSON.stringify(updated)
      if (!markerChanged && !appearanceChanged) return current
      return { ...current,
        enemies: appearanceChanged ? current.enemies.map((enemy) => enemy === creature ? { ...enemy, color: draft.color, symbol: draft.symbol } : enemy) : current.enemies,
        tokens: !markerChanged ? current.tokens : previous ? current.tokens.map((token) => token === previous ? publishedEdit(token, updated) : token) : [...current.tokens, updated],
      }
    }
    const hero = draft.heroId === undefined ? undefined : heroesById.get(draft.heroId)
    if (hero && (hero.color !== draft.color || hero.symbol !== draft.symbol)) {
      onHeroAppearance(hero.id, { color: draft.color, symbol: draft.symbol }, change)
    } else edit(change, true, t('Edição de marcador', 'Marker edit'))
    choose(id)
    setMessage('')
    setEditor(undefined)
  }
  const resize = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const surface = gmSurfaces.find((key) => key === form.get('surface'))
    const columns = Number(form.get('columns'))
    const rows = Number(form.get('rows'))
    const hexKm = gridMode === 'hex' ? Number(form.get('hexKm')) : settings.hexKm
    if (gridMode === 'square' && encounter.tokens.some((token) => {
      const shape = gmCreatureFootprint(gmHeroForm(encounter, token.heroId))
      return shape && (shape.width > columns || shape.height > rows)
    })) {
      setMessage(t('Aumente a grade para comportar as formas de fera.', 'Enlarge the grid to fit the Beast forms.'))
      return
    }
    if (encounter.tokens.some((token) => !gmMarkerFits({ ...encounter, columns, rows }, token))) {
      setMessage(t('Mova os marcadores para dentro da nova grade.', 'Move the markers inside the new grid first.'))
      return
    }
    if (encounter.discoveries?.some(d=>!fitsDiscovery(d,{columns,rows}))) {
      setMessage(t('Há descobertas fora da nova grade.', 'The new grid would exclude discoveries.'))
      return
    }
    if (areas.some(({ origin, end }) => [origin, ...(end ? [end] : [])].some(({ x, y }) => x >= columns || y >= rows))) {
      setMessage(t('Mova as sobreposições para dentro da nova grade.', 'Move the overlays inside the new grid first.'))
      return
    }
    edit((current) => {
      if (current.surface === surface && current.columns === columns && current.rows === rows && settings.mode === gridMode && settings.hexKm === hexKm) return current
      const inside=(p:{x:number;y:number})=>p.x<columns && p.y<rows
      const board: GmEncounter = { ...current, columns, rows, surface,
        weather:current.weather && {...current.weather,sheltered:current.weather.sheltered?.filter(inside)},
        spellZones:current.spellZones?.map(zone=>({...zone,cells:zone.cells.filter(inside),visibleCells:zone.visibleCells?.filter(inside)}))
          .filter(zone=>zone.kind==='portal' ? zone.cells.length===2 && zone.cells.every(cell=>inside({x:cell.x+(zone.side??1)-1,y:cell.y+(zone.side??1)-1})) : zone.cells.length),
        lighting:current.lighting?{...current.lighting,points:current.lighting.points?.filter(c=>c.x<columns&&c.y<rows),dim:current.lighting.dim?.filter(c=>c.x<columns&&c.y<rows)}:current.lighting, relief:current.relief?.filter(c=>c.x<columns&&c.y<rows), grid: { mode: gridMode, hexKm } }
      return settings.mode === gridMode ? board : (current.druidForms ?? []).reduce((next, form) => {
        const hero = heroesById.get(form.heroId)
        return hero ? gmSetDruidForm(next, hero, form) : next
      }, board)
    }, true, t('Configuração da grade', 'Grid settings'))
    setResizing(false)
    setOrigin(undefined)
    setEnd(undefined)
    setCursor({ x: 0, y: 0 })
    setMessage('')
  }
  const saveArea = (area: GmOverlay) => {
    onAreaPreview?.()
    edit((current) => {
      const existing = current.overlays ?? emptyAreas
      return { ...current, overlays: existing.some(({ id }) => id === area.id)
        ? existing.map((item) => item.id === area.id ? area : item)
        : [...existing, area] }
    }, true, t('Sobreposição no mapa', 'Map overlay'))
    setAreaEditor(undefined)
    clearOverlay()
  }
  const duplicateArea = (id: number) => edit((current) => {
    const existing = current.overlays ?? emptyAreas
    const area = existing.find((item) => item.id === id)
    if (!area || existing.length >= gmLimits.overlays) return current
    const suffix = t(' · Cópia', ' · Copy')
    return { ...current, overlays: [...existing, { ...area, id: nextGmId(existing), public: false,
      name: area.name.slice(0, gmLimits.name - suffix.length) + suffix }] }
  }, true, t('Duplicação de sobreposição', 'Overlay duplication'))
  const positionArea = (id: number) => {
    if (movingArea === id) { setMovingArea(undefined); return }
    changeTool('move')
    setMovingArea(id)
    requestAnimationFrame(() => grid.current?.focus({ preventScroll: true }))
  }
  const removeArea = (id: number) => {
    edit((current) => ({ ...current, overlays: (current.overlays ?? emptyAreas).filter((area) => area.id !== id) }),
      true, t('Remoção de sobreposição', 'Overlay removal'))
    if (movingArea === id) setMovingArea(undefined)
  }
  const moving = areas.find(({ id }) => id === movingArea)
  const selectSquare = (point: Square) => {
    if (!canPlaceToken(encounter, point.x, point.y)) return
    if (targeting) { if (tool !== 'pan') onCastPoint?.(point); return }
    if ((previewOnly && tool !== 'pan') || inspectMode) { inspectPoint(point); return }
    if (pendingObject && !participantPlacement) {
      const id = nextGmId(encounter.tokens)
      const token = { ...pendingObject.draft, id, ...point }
      if (!gmMarkerFits(encounter, token) || encounter.tokens.length >= gmLimits.tokens) {
        setMessage(t('O objeto precisa caber no mapa.', 'The object must fit on the map.'))
        return
      }
      edit(current => ({ ...current, tokens: [...current.tokens, token] }), true, t('Posicionar objeto', 'Place object'))
      setPendingObject(undefined)
      setMessage('')
      choose(id)
      setInspection({ point, id })
      return
    }
    if (measureDestination && tool === 'move') {
      onMeasureDestination?.(point)
      return
    }
    if (moving) {
      const direction = moving.end && gmTranslatePoint(moving.end, moving.origin, point, false)
      if (direction && !canPlaceToken(encounter, direction.x, direction.y)) {
        setMessage(t('Mantenha a célula de direção da sobreposição dentro do mapa.', 'Keep the direction cell of the overlay within the map.'))
        return
      }
      saveArea({ ...moving, sourceToken:undefined, origin: point, end: direction })
      setMovingArea(undefined)
      setMessage('')
      return
    }
    if (tool === 'move') {
      if (placement) {
        if (onPlace(point.x, point.y) === false) setMessage(t('A ocupação precisa caber na grade. Ajuste o tamanho do mapa ou do marcador.',
          'The footprint must fit the grid. Adjust the board or the marker size.'))
        else setMessage('')
      }
      else if (active) move(movingTokens(active), active, !hex && active.kind !== 'object' ? gmCenterAnchor(point, active, encounter) : point)
      return
    }
    if (tool === 'pan') return
    if ((tool === 'cone' || tool === 'line') && origin && !end && !gmHasDirection(origin, point)) {
      setMessage(t('Escolha outra célula para indicar a direção.', 'Choose a different cell to indicate the direction.'))
      return
    }
    setMessage('')
    if ((tool === 'ruler' || tool === 'cone' || tool === 'line') && origin && !end) setEnd(point)
    else {
      const actor = tool === 'aura' && ('id' in point && typeof point.id === 'number'
        ? markerById.get(point.id)
        : mapItemsAt(encounter.tokens,point,hex).find(t=>t.kind !== 'object'))
      setAuraSource(actor ? actor.id : undefined)
      setOrigin(point)
      setEnd(undefined)
    }
  }
  const source = auraSource === undefined ? undefined : markerById.get(auraSource)
  const anchorPoint = source ?? origin
  const startPoint = anchorPoint && {...centerOf(anchorPoint),y:centerOf(anchorPoint).y-ground.shift(anchorPoint)}
  const endPoint = end && {...centerOf(end),y:centerOf(end).y-ground.shift(end)}
  const dx = (endPoint?.x ?? 0) - (startPoint?.x ?? 0)
  const dy = (endPoint?.y ?? 0) - (startPoint?.y ?? 0)
  const length = origin && end ? gmGridSteps(origin, end, hex,ground.at) : 0
  const angle = Math.atan2(dy, dx)
  const english = language === 1
  const distance = (km: number) => `${km.toLocaleString(english ? 'en' : 'pt-BR', { maximumFractionDigits: 2 })} km`
  const label = { move: t('Mover', 'Move'), pan: t('Deslocar vista', 'Pan view'), ruler: t('Régua', 'Ruler'), cone: t('Cone', 'Cone'), line: t('Linha', 'Line'),
    aura: 'Aura', cube: t('Cubo', 'Cube'), sphere: t('Esfera', 'Sphere'), glyph: t('Glifo', 'Glyph') }
  const areaTool = !hex && tool !== 'pan' && tool !== 'move' && tool !== 'ruler' ? tool : undefined
  const AreaIcon = areaTool ? toolIcons[areaTool] : Shapes
  const areaLabel = t('Áreas do mapa', 'Map areas')
  const delivery = areaTool && deliveryIncrement[areaTool]
  const [hideArea,setHideArea]=useState(false)
  const completeArea = useMemo<GmArea | undefined>(() => anchorPoint && areaTool && ((areaTool !== 'cone' && areaTool !== 'line') || end)
    ? { tool: areaTool, ...(source && { sourceToken:source.id }), origin: { x:anchorPoint.x, y:anchorPoint.y }, end, ...(wall && {wall:true}), steps: areaSteps, widthSteps: lineWidth, heightSteps: lineHeight }
    : undefined, [areaTool, source, anchorPoint, end, areaSteps, lineWidth, lineHeight, wall])
  useEffect(() => {
    if (!onAreaPreview) return
    onAreaPreview(hideArea?undefined:completeArea)
    return () => onAreaPreview()
  }, [completeArea, onAreaPreview, hideArea])
  const baseCell = previewOnly
    ? Math.max(1, Math.min((availableWidth - 4) / (size.width + 2 * gutter), (availableHeight - 4) / (size.height * pitch + (diorama ? clearance + .4 : 0))))
    : Math.max(sizedParticipants ? 34 : 28, availableWidth / size.width)
  const cellSize = baseCell * zoom
  const camera = (measuredBounds?: DOMRect, measuredCenter?: Square) => {
    const target = viewport.current
    const bounds = measuredBounds ?? grid.current?.getBoundingClientRect()
    if (!onCameraChange || !target || !bounds?.width || !bounds.height) return
    const center = measuredCenter ?? viewportCenter(target)
    onCameraChange({ zoom: cameraZoom.current,
      centerX: mapFraction(center.x, bounds.left, bounds.width),
      centerY: mapFraction(center.y, bounds.top, bounds.height),
    })
  }
  const reportCamera = () => {
    if (!onCameraChange || cameraFrame.current !== undefined) return
    cameraFrame.current = requestAnimationFrame(() => { cameraFrame.current = undefined; camera() })
  }
  const switchView = (next: boolean) => {
    if (next === diorama) return
    const target = viewport.current
    const bounds = grid.current?.getBoundingClientRect()
    if (target && bounds?.height && bounds.width) {
      const center = viewportCenter(target)
      zoomAnchor.current = { proportion: {
        x: mapFraction(center.x, bounds.left, bounds.width),
        y: mapFraction(center.y, bounds.top, bounds.height),
      } }
    }
    if (previewProjection) previewProjection.change(next)
    else setAngled(next)
  }
  const zoomTo = (value: number, point?: Square, from?: Square) => {
    const target = viewport.current
    const bounds = grid.current?.getBoundingClientRect()
    const zoomNext = Math.min(2.5, Math.max(Math.min(.2, zoom), Math.round(value * 10000) / 10000))
    if (target && bounds?.width && bounds.height) {
      const start = from ?? point ?? viewportCenter(target)
      if (zoomNext !== zoom) {
        zoomAnchor.current = { client: point, proportion: {
          x: mapFraction(start.x, bounds.left, bounds.width), y: mapFraction(start.y, bounds.top, bounds.height),
        } }
      } else if (point && from) target.scrollBy(from.x - point.x, from.y - point.y)
    }
    setZoom(zoomNext)
  }
  const adjustZoom = (direction: -1 | 1) => {
    const steps = zoom * 4
    const next = direction === 1 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1
    zoomTo(next / 4)
  }
  useLayoutEffect(() => {
    cameraZoom.current = zoom
    const anchor = zoomAnchor.current
    const bounds = grid.current?.getBoundingClientRect()
    const target = viewport.current
    let center: Square | undefined
    if (anchor && bounds && target) {
      const client = anchor.client ?? (center = viewportCenter(target))
      target.scrollBy(bounds.left + anchor.proportion.x * bounds.width - client.x,
        bounds.top + anchor.proportion.y * bounds.height - client.y)
      zoomAnchor.current = undefined
      camera(undefined, center)
      return
    }
    zoomAnchor.current = undefined
    camera(bounds)
  }, [zoom, availableWidth, size.width, size.height, pitch])
  const zoomToRef = useRef(zoomTo)
  zoomToRef.current = zoomTo
  useEffect(() => {
    const target = viewport.current
    if (!target) return
    if (previewOnly) return
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientHeight : 1
      const steps = Math.max(-1, Math.min(1, event.deltaY * unit / 100))
      flushSync(() => zoomToRef.current(cameraZoom.current * 1.15 ** -steps, { x: event.clientX, y: event.clientY }))
    }
    target.addEventListener('wheel', wheel, { passive: false })
    return () => target.removeEventListener('wheel', wheel)
  }, [previewOnly])
  useLayoutEffect(() => () => {
    if (cameraFrame.current !== undefined) cancelAnimationFrame(cameraFrame.current)
    cameraFrame.current = undefined
  }, [])
  const center = (minimum = 0) => {
    const target = viewport.current
    if (!target?.clientWidth || !target.clientHeight) return
    const fit = Math.min((target.clientWidth - 4) / (size.width+2*gutter), (target.clientHeight - 4) / (size.height * pitch + (diorama ? clearance+.4 : 0)))
    setZoom(Math.min(1, Math.max(minimum, fit) / baseCell))
    zoomAnchor.current = undefined
    requestAnimationFrame(() => { target.scrollTo(0, 0); reportCamera() })
  }
  useLayoutEffect(() => {
    if (!sizedParticipants || fitted.current || !compact && !window.matchMedia('(min-width: 62rem) and (min-height: 38rem)').matches) return
    if (viewport.current?.clientWidth !== availableWidth) return
    fitted.current = true
    center(compact ? 0 : 34)
  }, [availableWidth, compact, sizedParticipants])
  useImperativeHandle(ref, () => ({
    editSelected: () => { if (active) editMarker(active) },
    rotateSelected: (turn: -1 | 1) => { if (active && !hex && active.kind !== 'object') turnMarker(active, turn) },
  }))
  const panByKey = (event: KeyboardEvent) => {
    const direction = arrows[event.key]
    if (!direction) return
    event.preventDefault()
    viewport.current?.scrollBy(direction[0] * cellSize, direction[1] * cellSize * pitch)
  }
  const revealOnMap = (item: HTMLElement | null) => {
    const target = viewport.current
    if (!item || !target) return
    const bounds = item.getBoundingClientRect()
    const visible = target.getBoundingClientRect()
    const nearest = (start: number, end: number, left: number, length: number) =>
      start < left ? start - left : Math.max(0, end - left - length)
    target.scrollBy(nearest(bounds.left, bounds.right, visible.left, target.clientWidth),
      nearest(bounds.top, bounds.bottom, visible.top, target.clientHeight))
  }
  const pointFor = (event: PointerEvent<HTMLDivElement>) => ({ x: event.clientX, y: event.clientY })
  const touchFrame = () => {
    const [start, finish] = touches.current.values()
    if (!start || !finish) return
    return { span: Math.hypot(finish.x - start.x, finish.y - start.y),
      middle: { x: (start.x + finish.x) / 2, y: (start.y + finish.y) / 2 } }
  }
  const beginPan = (event: PointerEvent<HTMLDivElement>) => {
    if (tool !== 'pan' || event.button !== 0) return
    const target = event.currentTarget
    const pointer = event.pointerId
    const point = pointFor(event)
    if (event.pointerType === 'touch') {
      touches.current.set(pointer, point)
      const start = touchFrame()
      if (start && start.span >= 2 && !pinch.current) pinch.current = { ...start, start, zoom }
    }
    target.setPointerCapture(pointer)
    pan.current = pinch.current ? undefined : { pointer, ...point, left: target.scrollLeft, top: target.scrollTop }
  }
  const updatePan = (event: PointerEvent<HTMLDivElement>) => {
    const point = pointFor(event)
    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, point)
      const previous = pinch.current
      const next = touchFrame()
      if (previous && next && next.span >= 2) {
        pinch.current = { ...previous, ...next }
        zoomTo(previous.zoom * next.span / previous.start.span, next.middle, previous.middle)
        return
      }
    }
    const start = pan.current
    if (start?.pointer === event.pointerId) event.currentTarget.scrollTo(start.left + start.x - point.x, start.top + start.y - point.y)
  }
  const finishPan = (event: PointerEvent<HTMLDivElement>) => {
    if (pan.current?.pointer === event.pointerId) pan.current = undefined
    if (!touches.current.delete(event.pointerId)) return
    const start = touchFrame()
    pinch.current = start && start.span >= 2 ? { ...start, start, zoom } : undefined
    const [remaining] = touches.current.entries()
    if (remaining && !pinch.current) {
      const [pointer, point] = remaining
      const target = event.currentTarget
      pan.current = { pointer, ...point, left: target.scrollLeft, top: target.scrollTop }
    }
  }
  const openMarkerMenu = (id: number, trigger: HTMLElement, position?: MarkerMenu['position']) => {
    if (!protectedObject(markerById.get(id))) setMarkerMenu({ id, trigger, position })
  }
  const menuMarker = markerMenu && markerById.get(markerMenu.id)
  const areaToSave = completeArea && {
    ...completeArea, id: nextGmId(areas), name: wall ? t('Muro','Wall') : label[completeArea.tool], color: 'amber' as const, opacity: .7, public: !!onAreaPreview&&!hideArea,
  }
  const [hoverMove, setHoverMove] = useState<Square>()
  const proposed = useMemo(() => {
    if (preview) return preview
    const to =
      flankDestination ??
      (movementCells?.some((c) => c.x === hoverMove?.x && c.y === hoverMove?.y) ? hoverMove : undefined)
    if (!active || !to) return
    const anchor = gmCenterAnchor(to, active, encounter)
    if (active.x !== anchor.x || active.y !== anchor.y) return [{ ...anchor, id: active.id }]
  }, [active, preview, flankDestination, movementCells, hoverMove, encounter])
  const landing = active && ground.relief?.length ? proposed?.find(p => p.id === active.id) : undefined
  const supportLevel = (point: Square, token: GmToken) =>
    Math.max(...gmFootprintCells({ ...token, ...point }).map(({ x, y }) => ground.at(x, y)?.level ?? 0))
  const climb = active && landing ? supportLevel(landing, active) - supportLevel(active, active) : 0
  const flank = useFlankPreview(encounter, heroes, proposed)
  const gridStyle = encounter.gridStyle
  const measureDestination = !hex && !placement && !moving && onMeasureDestination !== undefined
  useEffect(() => {
    if (measureDestination || targeting) {
      setTool('move')
      setInspectMode(false)
      setLightTool(false)
      setInspection(undefined)
      clearOverlay()
    }
  }, [measureDestination, targeting])
  const aiming = !previewOnly && (targeting || measureDestination || !!areaTool)
  const cancelAim = () => {
    if (targeting) onSelect(undefined)
    else if (measureDestination) onMeasureDestination?.()
    else changeTool('move')
  }
  useEffect(() => {
    if (!aiming) return
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const overlays = document.querySelectorAll('[role=dialog], [role=listbox], [role=menu], dialog[open]')
      if (Array.from(overlays).some(element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible')) return
      event.preventDefault()
      event.stopPropagation()
      cancelAim()
    }
    document.addEventListener('keydown', escape, true)
    return () => document.removeEventListener('keydown', escape, true)
  })
  const selectable = !previewOnly && !inspectMode && tool === 'move' && !placement && !moving && !measureDestination && !targeting
  useLayoutEffect(() => () => {
    drag.current?.owner.cancel()
    selectionBox.current?.owner.cancel()
  },
    [sceneId, encounter.id, encounter.tokens, encounter.relief, encounter.columns, encounter.rows, hex, pitch,
      cellSize, selectable, sceneryLocked, markerEditorOpen, native])
  const anchoredTool = tool !== 'move' || placement || moving || measureDestination || onTokenMove && active
  const placementPreview = placement && placementFootprint && !hex ? gmFitFootprint(encounter, cursor, placementFootprint) : undefined
  const placingAt = placementPreview && gmCenterAnchor(cursor, placementPreview, encounter)
  const pointBound = (point: Square) => ({ x: Math.max(0, Math.min(size.width, point.x)), y: Math.max(0, Math.min(size.height, point.y)) })
  const boxBounds = (value: Marquee) => ({
    left: Math.min(value.from.x, value.to.x), top: Math.min(value.from.y, value.to.y),
    right: Math.max(value.from.x, value.to.x), bottom: Math.max(value.from.y, value.to.y),
  })
  const finishSelection = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const box = selectionBox.current
    if (!box || box.pointer !== event.pointerId) return
    if (cancelled) { box.owner.cancel(); return }
    if (!box.owner.finish(event.pointerId)) return
    const limits = boxBounds(box)
    if (limits.right - limits.left < .15 || limits.bottom - limits.top < .15) return
    chooseGroup(encounter.tokens.filter((token) => {
      if (protectedObject(token)) return false
      if (token.footprint && !hex) return gmFootprintCells(token).some(({ x, y }) =>
        x < limits.right && x + 1 > limits.left && y < limits.bottom && y + 1 > limits.top)
      const center = centerOf(token)
      const x = center.x + ((token.width ?? 1) - 1) / 2
      const y = center.y + ((token.height ?? 1) - 1) * (hex ? hexRowStep : 1) / 2
      return x >= limits.left && x <= limits.right && y >= limits.top && y <= limits.bottom
    }).map(({ id }) => id))
  }
  const rectangle = marquee && boxBounds(marquee)
  const onMapKey = (event: KeyboardEvent<HTMLElement>) => {
    if (targeting && event.key === 'Escape') {
      event.preventDefault()
      onSelect(undefined)
      return
    }
    const target = event.target as HTMLElement
    if (event.defaultPrevented || target.closest('input, textarea, select, [role="combobox"], [role="listbox"], [contenteditable], [role="menu"]')) return
    const dialog = target.closest('[role="dialog"]')
    if (dialog && (!previewOnly || !dialog.contains(event.currentTarget))) return
    if (event.key === 'Escape') {
      if (previewOnly) return
      if (exception) setException(undefined)
      else if (placement) cancelPlacement()
      else if (moving) setMovingArea(undefined)
      else if (marquee) selectionBox.current?.owner.cancel()
      else if (origin) clearOverlay()
      else if (active) choose()
      else if (expanded) setExpanded(false)
      else return
      setMessage('')
      event.preventDefault()
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key === 'm') changeTool('move')
    else if (key === 'p') { changeTool('pan'); viewport.current?.focus({ preventScroll: true }) }
    else if (key === 'r' && !previewOnly) { changeTool('ruler'); requestAnimationFrame(() => grid.current?.focus({ preventScroll: true })) }
    else if (key === 'f') center()
    else if (key === '0') zoomTo(1)
    else if (key === '+' || key === '=') adjustZoom(1)
    else if (key === '-') adjustZoom(-1)
    else return
    event.preventDefault()
  }

  const plane = (content: React.ReactNode, layer: 'floor' | 'reach' | 'tools') => diorama
    ? <div className="gm-projected-plane" data-layer={layer}>
        <div style={{ height: cells(size.height) }}>{content}</div>
      </div>
    : content
  const orientation = !hex && active && active.kind !== 'object' ? active : undefined
  let nativeRoute:import('../battlefield/tactical').Guides['path']
  const pathPreview = (() => {
    const d=drag.current
    if(!preview||!d||hex||jump||encounter.tacticalOff||d.tokens.length!==1)return
    const token=d.tokens[0], end=preview[0]
    if(!end||token.kind==='object'||token.movement&&token.movement.displacement!=='tactical')return
    const turns=gmDragWaypoints(d.trace).map(p=>gmTranslatePoint(token,d.from,p,false))
      .filter(p=>gmMarkerFits(encounter,{...token,...p}))
    const route=gmTravelRoute(encounter,token,heroes,turns,end)
    const valid=!!route&&!gmReliefMove(encounter,token,end,heroes,turns).overBudget
    const path=(route??[token,...turns,end]).map(p=>({
      x:p.x+(token.width??1)/2,y:p.y+(token.height??1)/2-ground.base(p,token)}))
    if(native){nativeRoute={points:path,valid};return}
    const points=path.map(p=>[p.x,p.y].join(',')).join(' ')
    return <svg aria-hidden="true" data-drag-route={valid?'legal':'blocked'}
      viewBox={'0 0 '+encounter.columns+' '+encounter.rows} preserveAspectRatio="none"
      style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:4}}>
      <polyline points={points} fill="none" stroke="#18162ccc" strokeWidth=".15"/>
      <polyline points={points} fill="none" stroke={valid?'#b9ffcb':'#ff967d'} strokeWidth=".075" strokeDasharray={valid?undefined:'.16 .12'}/>
    </svg>
  })()
  const publicationFields = editor && <>
    <label className="gm-map-check"><input type="checkbox" checked={isPublic(editor.draft)}
      onChange={(event) => editPublication({ visible: event.currentTarget.checked })} />{t('Exibir aos jogadores', 'Show to players')}</label>
    <label className="field">{t('Nome público', 'Public name')}<input maxLength={gmLimits.name}
      placeholder={editor.draft.kind !== 'object' && tokenName(editor.draft) || t(`Marcador ${editor.token ?? nextGmId(encounter.tokens)}`, `Marker ${editor.token ?? nextGmId(encounter.tokens)}`)}
      value={editor.draft.publication?.name ?? ''} onChange={(event) => editPublication({ name: event.currentTarget.value })} /></label>
    {tokenName(editor.draft) && <button className="text-button" type="button" onClick={() =>
      editPublication({ name: tokenName(editor.draft).slice(0, gmLimits.name), showName: true })}>
      {t('Usar o nome do marcador', 'Use marker name')}</button>}
    <label className="gm-map-check"><input type="checkbox" checked={editor.draft.publication?.showName !== false}
      onChange={(event) => editPublication({ showName: event.currentTarget.checked })} />{t('Exibir nome na apresentação', 'Show name in player display')}</label>
    {editor.draft.kind === 'object' && <label className="gm-map-check"><input type="checkbox"
      checked={editor.draft.publication?.showTerrain === true}
      onChange={(event) => editPublication({ showTerrain: event.currentTarget.checked })} />
      {t('Publicar propriedades do terreno', 'Publish terrain properties')}</label>}
    {(editor.draft.heroId !== undefined || editor.draft.enemyId !== undefined) && <>
      <label className="gm-map-check"><input type="checkbox" checked={gmMarkerSharesHealth(editor.draft)}
        onChange={(event) => editPublication({ showHealth: event.currentTarget.checked })} />{t('Exibir PV', 'Show HP')}</label>
      <label className="gm-map-check"><input type="checkbox" checked={gmMarkerSharesConditions(editor.draft)}
        onChange={(event) => editPublication({ showConditions: event.currentTarget.checked })} />{t('Exibir estados', 'Show conditions')}</label>
      <label className="gm-map-check"><input type="checkbox" checked={editor.draft.publication?.showEffects !== false}
        onChange={(event) => editPublication({ showEffects: event.currentTarget.checked })} />{t('Exibir efeitos temporários', 'Show temporary effects')}</label>
    </>}
  </>
  const cameraControls = <div className="gm-map-camera" role="group" aria-label={t('Vista do mapa', 'Map view')}>
    <HelperText text={t('Ajustar e centralizar mapa · F', 'Fit and center map · F')}><button className="gm-button" type="button"
      aria-label={t('Ajustar e centralizar mapa', 'Fit and center map')} aria-keyshortcuts="F" onClick={() => center()}><Focus size={16} aria-hidden="true" /></button></HelperText>
    <button className="gm-button" type="button" aria-label={t('Diminuir zoom', 'Zoom out')} title={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= .2}
      onClick={() => adjustZoom(-1)}><Minus size={15} aria-hidden="true" /></button>
    <HelperText text={t('Restaurar zoom · 0', 'Reset zoom · 0')}><button type="button" className="gm-button gm-map-zoom-level"
      aria-label={t('Restaurar zoom', 'Reset zoom')} aria-keyshortcuts="0" onClick={() => zoomTo(1)}>
      <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
    </button></HelperText>
    <button className="gm-button" type="button" aria-label={t('Aumentar zoom', 'Zoom in')} title={t('Aumentar zoom', 'Zoom in')} disabled={zoom >= 2.5}
      onClick={() => adjustZoom(1)}><Plus size={15} aria-hidden="true" /></button>
  </div>
  const viewSelector = supportsDiorama && <div className="gm-map-tool-group gm-view-switch" role="group"
    aria-label={t('Projeção do mapa', 'Map projection')}>
    <button type="button" className="gm-button" aria-pressed={!diorama} onClick={() => switchView(false)}>
      {t('Tática', 'Tactical')}</button>
    <button type="button" className="gm-button" aria-pressed={diorama} onClick={() => switchView(true)}>Diorama</button>
  </div>
  const discoveriesButton = !hex && (sizedParticipants || previewOnly) && (!previewProjection || !!encounter.discoveries?.length) &&
    <button className="gm-button gm-discoveries-button" type="button" aria-pressed={showFinds}
      onClick={() => setShowFinds(!showFinds)}>{t('Descobertas', 'Discoveries')}</button>
  const atmosphereControl = !hex && <GmAtmosphere value={encounter.atmosphere ?? (
    encounter.weather?.rain || encounter.weather?.snow || encounter.weather?.fog ? {
      ...clearAtmosphere, climate: encounter.weather.rain ? 'rain' : encounter.weather.snow ? 'snow' : 'mist',
    } : undefined)} cue={atmosphereCue}
    apply={atmosphere => edit(board => ({
      ...board,
      atmosphere,
      weather: board.weather?.sheltered?.length ? { sheltered: board.weather.sheltered } : undefined,
    }), true, t('Atmosfera', 'Atmosphere'))} />
  const environmentControls = supportsDiorama && !encounter.underlay &&
    <GroundControls coverage={coverage} setCoverage={setCoverage} board={encounter} edit={edit} overlay={elevationOverlay} setOverlay={setElevationOverlay} jump={jump} setJump={setJump} diorama={diorama}
      extra={atmosphereControl}/>
  const atmosphereOnly = !environmentControls && atmosphereControl && <div className="gm-map-tool-group gm-light-controls">{atmosphereControl}</div>
  const environmentMenu = (environmentControls || atmosphereControl) && <details className="gm-environment">
    <summary className="gm-button" title={t('Ambiente e atmosfera', 'Environment and atmosphere')}>
      {t('Ambiente', 'Environment')}
    </summary>
    {environmentControls}
    {atmosphereOnly}
  </details>
  const mapScale = <span>{hex ? t(`Jornada · ${distance(settings.hexKm)} por hex`, `Travel · ${distance(settings.hexKm)} per hex`) : english ? '5 ft / square' : '2 m / quadrado'}</span>
  const mapLegend =
    <GmMapLegend tokens={encounter.tokens} geometry={encounter} hasAreas={!!areas.length && !hex} openType={(type) => {
      if (shortScreen) setMapToolsOpen(false)
      if (type === 'area' && areas.length) {
        const first = areas[0]
        const point = gmAreaInspectionPoint(first, encounter)
        setInspection({ point, id: 'area:' + first.id })
        return
      }
      const token = encounter.tokens.find((item) => gmMapSemantic(item) === type)
      if (token) inspectPoint(gmFootprintCells(token, hex)[0], token)
      else {
        const points = Array.from({ length: encounter.columns * encounter.rows }, (_, index) =>
          ({ x: index % encounter.columns, y: Math.floor(index / encounter.columns) }))
        const point = points.find((at) => !mapItemsAt(encounter.tokens, at, hex).some((item) => item.terrain))
        setInspection({ point: point ?? { x: 0, y: 0 } })
      }
    }} />
  const expandLabel = expanded ? t('Recolher mapa', 'Collapse map') : t('Ampliar mapa', 'Expand map')
  const backgroundLabel = t('Imagem de fundo', 'Map background')
  const expandButton =
    <HelperText text={expandLabel}><button type="button" className="gm-button" aria-label={expandLabel}
      aria-pressed={expanded} onClick={() => { setExpanded(!expanded); setMapToolsOpen(false) }}>
      {expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
      {compact && !expanded && expandLabel}
    </button></HelperText>
  const lockLabel = sceneryLocked ? t('Cenário bloqueado', 'Scenery locked') : t('Editar cenário', 'Edit scenery')
  const inspectButton = !previewOnly && <HelperText text={t('Inspecionar célula ou elemento', 'Inspect a cell or element')}>
    <button type="button" className="gm-button" aria-label={t('Inspecionar mapa', 'Inspect map')} aria-pressed={inspectMode}
      onClick={() => {
        if (compact) setMapToolsOpen(false)
        if (inspectMode) { setInspectMode(false); setLightTool(false); setInspection(undefined) }
        else { changeTool('move'); setInspectMode(true); if (compact) onInspect?.() }
      }}><Search size={16} aria-hidden="true" />{inspectInMenu && t('Inspecionar mapa', 'Inspect map')}</button>
  </HelperText>
  const setupControls = <>
    {(!compact || !expanded) && expandButton}
    <HelperText text={backgroundLabel}><button type="button" className="gm-button" aria-haspopup="dialog"
      aria-label={backgroundLabel} disabled={sceneryLocked} onClick={() => setUnderlayOpen(true)}><Image size={16} aria-hidden="true" />{compact && backgroundLabel}</button></HelperText>
  </>
  const nativeGuides = useMemo(() => ({
    cast:castPreview, surfaces: hex ? undefined : groundSpells(encounter.spellZones, concealedCells),
    coverage: coverage ? { columns: encounter.columns, conditions: light.field.cells.map(c => c.condition) } : undefined,
    threats: flank.threats, concealed: concealedCells, movement: movementCells, underFigures: projected, range: rangeCells, blocked: blockedCells, cover: coverCells,
    highlights, path: nativeRoute,
    inspect: inspection ? (inspected ?? inspection.point) : lightTool ? destination : undefined,
    cursor: anchoredTool && tool !== 'pan' ? cursor : undefined,
    prop: pendingObject?.draft.scenery,
    placing: pendingObject ? { ...cursor, width: pendingObject.draft.width, height: pendingObject.draft.height } :
      placementPreview && placingAt ? { ...placementPreview, ...placingAt } : undefined,
    selection: rectangle ? { x: rectangle.left, y: rectangle.top, width: rectangle.right - rectangle.left, height: rectangle.bottom - rectangle.top } :
      populationStart ? { x: Math.min(cursor.x, populationStart.x), y: Math.min(cursor.y, populationStart.y),
        width: 1 + Math.abs(cursor.x - populationStart.x), height: 1 + Math.abs(cursor.y - populationStart.y) } : undefined,
    start: startPoint && (tool === 'ruler' || !completeArea || tool === 'aura' || tool === 'cone' || tool === 'line') ? startPoint : undefined,
    ruler: tool === 'ruler' ? endPoint : undefined,
    areas: [...areas, ...(threatAreas ?? []).map(a => ({ ...a, color: 'red' as const, opacity: .65 })),
      ...(castingArea ? [{ ...castingArea, color: 'purple' as const }] : []), ...(completeArea ? [completeArea] : [])],
    targets: layout.positioned.flatMap(token => {
      const state: 'aim' | 'selected' | 'range' | undefined = targetMarker === token.id || targetMarkers?.has(token.id) ? 'aim' : selectedIds.has(token.id) ? 'selected' : rangeTargets?.has(token.id) ? 'range' : undefined
      return state ? [{ id: token.id, state, cells: gmFootprintCells(token, hex) }] : []
    }),
  }), [castPreview, projected, coverage, encounter.spellZones, encounter.columns, light.field.cells, flank.threats, concealedCells, movementCells, rangeCells, blockedCells, coverCells,
    highlights, nativeRoute, inspection, inspected, lightTool, destination, anchoredTool, tool, cursor, pendingObject, placementPreview,
    placingAt, rectangle, populationStart, startPoint, completeArea, endPoint, areas, threatAreas, castingArea, layout.positioned,
    targetMarker, targetMarkers, selectedIds, rangeTargets, hex])
  const markerActionsRef = useRef({
    beginDrag, pointAt, cellAt, movingTokens, dragMove, endDrag, inspectPoint, openMarkerMenu,
    selectSquare, toggleMarker, choose, panByKey, move, revealOnMap, onSelect,
    linked, centerOf, protectedObject, tokenName, semanticLabel, isPublic,
  })
  markerActionsRef.current = {
    beginDrag, pointAt, cellAt, movingTokens, dragMove, endDrag, inspectPoint, openMarkerMenu,
    selectSquare, toggleMarker, choose, panByKey, move, revealOnMap, onSelect,
    linked, centerOf, protectedObject, tokenName, semanticLabel, isPublic,
  }
  const tokenMarkers = useMemo(() => encounter.tokens.map((token) => {
    const { linked, centerOf, protectedObject, tokenName, semanticLabel, isPublic } = markerActionsRef.current
    const entry = linked(token)
    const form = gmHeroForm(encounter, token.heroId)
    const symbol = form ? 'paw' : entry?.symbol ?? token.symbol
    const summoned = token.enemyId === undefined ? undefined : enemiesById.get(token.enemyId)?.conjured
    const Icon = summoned?.spell === 'hand' ? Hand : icons[symbol]
    const point = previewById?.get(token.id) ?? token
    const center = centerOf(point)
    const width = token.width ?? 1
    const height = token.height ?? 1
    const footprint = !hex ? token.footprint : undefined
    const markerWidth = hex && width === 1 ? .84 : width
    const markerHeight = (token.height ?? 1) * (hex ? hexRowStep : 1)
    const semantic = gmMapSemantic(token)
    const hero = token.heroId === undefined ? undefined : heroesById.get(token.heroId)
    const creature = form ?? (token.enemyId ? enemiesById.get(token.enemyId) : undefined)
    const profile = mapProfiles.get(token.id)
    const civilian=token.enemyId ? enemiesById.get(token.enemyId)?.civilian : undefined
    const npc = civilian ? civilianPortrait(civilian) : token.kind === 'npc' && npcPortraits?.get(token.id)
    const remains = remainsFor(token.enemyId === undefined ? undefined : enemiesById.get(token.enemyId))
    const link = attachments.get(token.id)
    const parent = link?.pose === 'two-handed' ? link.parent : undefined
    const relation = gripLabels.get(token.id)
    const carry = carries.get(token.id)
    const states = entry && !remains ? gmFormConditions(entry.conditions, form) : []
    const showStates = (mapLabels.conditions || previewOnly) && !remains && !(previewOnly && (token.publication?.visible === false || concealedCells?.some(p => p.x === token.x && p.y === token.y))) && (!states.includes('invisible') || !!hero && !previewOnly)
    const rage = !form && (!previewOnly || showStates) && barbarianRage(hero, states)
    const looksEast = gripFacing.get(token.id) ?? (strikeEast && selected === token.id && !parent
      ? strikeEast > 0 : east.has(parent ?? token.id))
    const hasSprite = Boolean(remains || npc || (profile && gmReferenceProfileById.has(profile)) || hero || token.kind === 'hero')
    const sprite = native ? null : remains ? <GmRemains plate={remains} /> : npc ? <Sprite carry={carry} portrait={gmPortraitPose(npc, token.movementMode)} east={looksEast} /> : profile && gmReferenceProfileById.has(profile) ? <Sprite facing={parent || gripFacing.has(token.id) ? (looksEast ? 'east' : 'west') : hex ? undefined : gmTokenFacing(token)} east={looksEast} id={profile} airborne={gmFlying(token.movementMode,profile)} variant={creature?.variant} /> : hero || token.kind === 'hero'
      ? <Sprite carry={carry} rage={rage} imbuements={handMagic(hero?.combat)} surface={light.surfaces.get(token.id)} litHands={light.slots.get(token.id)} handLight={light.hands.get(token.id)}
          east={looksEast} portrait={gmPortraitPose((hero && heroSprites.get(hero.id)) ?? legacyIdentity(''), token.movementMode)} />
      : null
    const { structure, prop, variant, drawing, anchor, depth, obscured, contact, ink } = piece(token,point,hasSprite)
    const paving = !hex && !encounter.underlay ? token.surface : undefined
    const { liftCaption, crowded, sideCaption, tight } = (hasSprite ? captions?.get(token.id) : undefined) ?? {}
    const caption = civilian ? token.publication?.showName || active?.id===token.id : prop || paving ? !!token.name.trim() || active?.id === token.id
      : semantic !== 'start' && (token.kind !== 'object' || semantic === 'marker' || !!tokenName(token).trim())
    const label = semanticLabel(token).trim() || t(`Marcador ${token.id}`, `Marker ${token.id}`)
    const stack = token.id === active?.id ? activeStack : stacks.get(`${token.x},${token.y}`) ?? []
    const groundWeapon = previewProjection && token.kind === 'object' && token.symbol === 'sword' && !hasSprite
    const underHero = previewProjection && (token.scenery === 'chest' || groundWeapon) && stack.some(other => other.heroId !== undefined)
    const stackCount = paving || projected && remains ? 0 : stack.filter(item =>
      !(summoned?.rider && summoned.rider === item.heroId || token.heroId && item.enemyId &&
        enemiesById.get(item.enemyId)?.conjured?.rider === token.heroId) &&
      (!projected || !item.leyline && (item.enemyId === undefined || enemiesById.get(item.enemyId)?.hp !== 0)) &&
      !item.surface && !item.scenery && item.mapRole !== 'opening' && item.door !== 'open').length
    const zero = !remains && entry?.hp === 0
    const publicMarker = isPublic(token)
    const facing = !remains && !hex && token.kind !== 'object' ? gmTokenFacing(token) : undefined
    const approximate = enemyHealthBars && token.enemyId !== undefined
    // During a preview impact the shared renderer already needs the final
    // pose. Only the estimate above the miniature waits for contact.
    const prior = previewOnly && approximate ? previewHealthBefore?.find(enemy => enemy.id === token.enemyId) : undefined
    const health = prior?.hp && prior.maxHp && !civilian ? { current: prior.hp, max: prior.maxHp, text: undefined }
      : !civilian && !remains && (approximate || mapLabels.health) && entry?.hp !== null && entry?.hp !== undefined && entry.maxHp
      ? { current: entry.hp, max: entry.maxHp, text: approximate ? undefined : `${entry.hp}/${entry.maxHp} ${t('PV', 'HP')}` } : undefined
    const conditions = showStates && states
      .map((condition) => statusRules[condition][locale].name).join(', ')
    const accessibleName = [`${label} · ${token.x + 1}, ${token.y + 1}`, remains ? t('Restos', 'Remains') : zero ? t('0 PV', '0 HP') : health?.text,
      token.spellIce && t(`${token.spellIce.hp} PV`, `${token.spellIce.hp} HP`),
      token.door && (token.door === 'open' ? t('Aberta', 'Open') : token.door === 'locked' ? t('Trancada', 'Locked') : t('Fechada', 'Closed')), conditions]
      .filter(Boolean).join(' · ')
    const description = [relation, facing && t(`Frente: ${gmFacingLabel(facing, english)}`, `Facing: ${gmFacingLabel(facing, english)}`),
      footprint && t(`${footprint.count} quadrados ocupados`, `${footprint.count} occupied squares`)].filter(Boolean).join(' · ')
    const healthBar = health && <span className="gm-marker-health" data-estimate={approximate || undefined} aria-hidden="true" title={health.text}>
      <i style={{ width: `${Math.min(1, health.current / health.max) * 100}%` }} /></span>
    return <button type="button" key={token.id} className="gm-marker" data-token={token.id} data-dragging={previewById?.has(token.id)||undefined} data-held-by={parent} data-grappled-by={link && !parent ? link.parent : undefined} data-reach={link?.pose === 'reach' || undefined} data-grappling={carry === 'grapple' || undefined} data-carry={carry === 'front' ? carry : undefined}
      data-protected={protectedObject(token) || undefined}
      tabIndex={protectedObject(token) && !targeting && !inspectMode && token.symbol !== 'door' ? -1 : undefined}
      data-muted-floor={!hex && encounter.underlay && token.surface || undefined}
      data-ground-weapon={groundWeapon || undefined}
      data-caption-tight={tight || undefined} data-caption-side={sideCaption || undefined}
      data-caption-crowded={crowded && !sideCaption || undefined}
      data-caption-above={liftCaption && !sideCaption || undefined} data-view-art={variant?.name}
      data-world-actor={native && hasSprite ? true : undefined}
      data-rage={native && rage || undefined}
      data-structure={structure?.type} data-prop={prop && token.scenery} data-paving={paving}
      data-frostburn={showStates && entry?.effects?.some(e=>e.frostburn) || undefined} data-fallen={remains || undefined} data-anatomy={anchor?.pose?.posture} data-receiver={contact?.material} data-idle-stop={idleBlocked(states,entry?.hp)||undefined} data-airborne={gmFlying(token.movementMode,profile)||contact?.flight||undefined} data-immersed={contact?.depth||undefined} data-obscured-actor={obscured||undefined} data-centered={!!anchor || undefined} data-facing={facing} aria-description={description || undefined}
      data-summon={summoned?.spell} data-mounted={summoned?.rider || undefined}
      data-x={token.x} data-y={token.y} data-color={entry?.color ?? token.color}
      data-kind={token.heroId ? 'hero' : token.enemyId ? enemiesById.get(token.enemyId)?.kind ?? 'enemy' : token.kind}
      data-scenery={symbol === 'wall' || symbol === 'door' ? symbol : undefined} data-shape={footprint ? undefined : token.shape}
      data-leyline={token.leyline}
      data-under-actor={previewOnly && (semantic === 'difficult' || semantic === 'water' || semantic === 'magical' || semantic === 'climb'
        || semantic === 'marker' && token.symbol === 'zap') && !token.scenery && encounter.tokens.some(actor =>
        (actor.heroId !== undefined || actor.enemyId !== undefined) && actor.publication?.visible !== false &&
        (gmFootprintsOverlap(token, actor, hex) || diorama && gmFootprintsOverlap(token, { ...actor, y: actor.y - 1 }, hex))) || undefined}
      data-terrain={token.terrain} data-semantic={semantic} data-spell-ice={!!token.spellIce || undefined}
      data-map-inspected={inspected?.id === token.id || undefined}
      data-zero-hp={zero} data-primary={!previewOnly && active?.id === token.id}
      data-caption={caption && (mapLabels.names || active?.id === token.id)}
      data-tactical-target={rangeTargets?.has(token.id) || undefined}
      data-chosen-target={targetMarker === token.id || targetMarkers?.has(token.id) || undefined}
      data-silhouette={footprint ? true : undefined}
      data-occupied={footprint?.count}
      data-span-x={width} data-span-y={height} data-mask={token.footprint?.cells.map(p=>p.x+','+p.y).join(' ')}
      data-footprint={width > 1 || (token.height ?? 1) > 1 ? 'large' : undefined}
      data-caption-row={point.y + (token.height ?? 1) === encounter.rows ? 'last' : undefined}
      data-caption-column={point.x === 0 ? 'first' : point.x + width === encounter.columns ? 'last' : undefined}
      aria-pressed={selectedIds.has(token.id)} aria-haspopup="menu"
      aria-keyshortcuts={selectable && !protectedObject(token) ? 'ArrowUp ArrowDown ArrowLeft ArrowRight Shift+F10' : 'Shift+F10'}
      aria-label={accessibleName}
      aria-describedby={helpId} title={relation || label}
      style={{ ...anchor?.style, ...contact?.style, '--support-color':ink, '--gm-shade':light.shades.get(token.id), '--scene-depth': depth, left: cells(center.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)), top: row(center.y - (hex ? hexRowStep / 2 : .5)-ground.base(point,contact?.flight?{...token,movementMode:'fly'}:token)),
        '--gm-marker-size-x': cells(markerWidth), '--gm-marker-size-y': cells(markerHeight),
        ...(!native&&groundStyle({surface:paving})),
        backgroundPosition: paving && `${cells(-point.x)} ${row(-point.y)}`,
      } as CSSProperties}
      onPointerDown={(event) => {
        const actions = markerActionsRef.current
        if (liveMap && (actions.protectedObject(token) || token.kind !== 'object')) return
        if (!selectable || !event.isPrimary || event.button !== 0 || event.shiftKey) return
        actions.beginDrag(event, token, event.currentTarget)
      }} onPointerMove={(event) => markerActionsRef.current.dragMove(event)} onPointerUp={(event) => markerActionsRef.current.endDrag(event)} onPointerCancel={(event) => markerActionsRef.current.endDrag(event, true)}
      onLostPointerCapture={(event) => markerActionsRef.current.endDrag(event, true)}
      onContextMenu={(event) => {
        const actions = markerActionsRef.current
        event.preventDefault()
        if (previewOnly) return
        if (actions.protectedObject(token)) { actions.inspectPoint(actions.cellAt(event), token); return }
        actions.openMarkerMenu(token.id, event.currentTarget, { top: event.clientY, left: event.clientX })
      }}
      onClick={(event) => {
        const actions = markerActionsRef.current
        event.stopPropagation()
        if (suppressClick.current && event.detail > 0) { suppressClick.current = false; return }
        if (targeting) actions.onSelect(token.id)
        else if (tool !== 'pan' && (previewOnly || inspectMode)) {
          const at = event.detail > 0 ? actions.cellAt(event) : gmFootprintCells(token, hex)[0]
          actions.inspectPoint(gmFootprintHasCell(token, at, hex) ? at : gmFootprintCells(token, hex)[0], token)
        } else if (selectable) {
          if (actions.protectedObject(token)) {
            const at = event.detail ? actions.cellAt(event) : token
            if (token.symbol === 'door' || token.scenery === 'chest' || token.notes || token.name ||
              token.lights?.length || encounter.discoveries?.some(item=>item.host === token.id)) actions.inspectPoint(at, token)
            else actions.selectSquare(at)
            return
          }
          if (!event.shiftKey && !groupMode && token.kind === 'object') {
            const at = event.detail > 0 ? actions.cellAt(event) : gmFootprintCells(token, hex)[0]
            actions.inspectPoint(gmFootprintHasCell(token, at, hex) ? at : gmFootprintCells(token, hex)[0], token)
          }
          if (event.shiftKey || groupMode) actions.toggleMarker(token.id)
          else actions.choose(token.id)
        } else actions.selectSquare(event.detail > 0 ? actions.cellAt(event) : gmFootprintCells(token, hex)[0])
      }}
      onKeyDown={(event) => {
        const actions = markerActionsRef.current
        if (previewOnly) return
        if (event.key === 'ContextMenu' || event.shiftKey && event.key === 'F10') {
          event.preventDefault()
          if (actions.protectedObject(token)) actions.inspectPoint(token,token)
          else actions.openMarkerMenu(token.id, event.currentTarget)
          return
        }
        if (tool === 'pan') { actions.panByKey(event); return }
        const direction = arrows[event.key]
        if (!selectable || !direction || event.altKey || event.ctrlKey || event.metaKey ||
          drag.current || actions.protectedObject(token)) return
        event.preventDefault()
        if (!selectedIds.has(token.id)) actions.choose(token.id)
        actions.move(actions.movingTokens(token), token, { x: token.x + direction[0], y: token.y + direction[1] })
        const button = event.currentTarget
        requestAnimationFrame(() => actions.revealOnMap(button))
      }}>
        {footprint
          ? <GmFootprintBody footprint={footprint} width={width} height={height} facing={hasSprite ? undefined : facing} healthAtEdge={hasSprite}>{!approximate && healthBar}</GmFootprintBody>
          : hasSprite || prop || token.surface && !hex || structure ? null : Icon ? <Icon size={17} aria-hidden="true" /> : <b aria-hidden="true">{initials(entry?.name ?? label)}</b>}
        {!native && publicTurn === token.id && <span className="gm-turn-signal" aria-hidden="true" data-flat />}
        {!native && (hero ? <FormChange form={form?.profileId}>{sprite}</FormChange> : sprite)}
        {link?.pose === 'grapple' && <span className="gm-grapple-hit" data-east={looksEast} aria-hidden="true" />}
        {!native && !parent && contact && <GmContact contact={contact}/>}
        {!native && drawing}
        {caption && !underHero && !(compactEnemyLabels && remains) && <span className="gm-marker-caption" aria-hidden="true">{groundWeapon ? `${token.x + 1},${token.y + 1}` : compactEnemyLabels && token.enemyId ? `#${token.enemyId}` : tight && hero && (previewProjection || form) ? label.split(' ')[0] : label}{token.levitating && showStates && !remains ? ' ↑' + gmFormatMovement(token.levitating, english) : ''}</span>}
        {liveMap && hasSprite && width === 1 && height === 1 && <span className="gm-covered-handle" title={label} aria-hidden="true"><CircleDot size={13}/></span>}
        {stackCount > 1 && <small className="gm-stack" aria-hidden="true">{stackCount}</small>}
        {zero && <small className="gm-zero-hp" aria-hidden="true">0</small>}
        {(!footprint || approximate) && healthBar}
        {showStates && entry && 'winter' in entry && !!entry.hp && (entry.winter?.darkness || entry.winter?.ink) &&
          <span aria-hidden="true" className="gm-shroud" data-effect={entry.winter.darkness?'darkness':'ink'}/>}
        {showStates && entry?.effects?.some(e=>e.wardCaster) && <span aria-hidden="true" className="gm-ward-ring" />}
        {showStates && entry && <BattleIndicators conditions={rage ? states.filter(id => id !== 'berserk') : states} hexed={hexed.has(token.id)} language={locale} />}
        {!publicMarker && active?.id === token.id && <EyeOff className="gm-hidden-marker" size={13} aria-hidden="true" />}
      </button>
  }), [encounter, heroesById, enemiesById, mapProfiles, npcPortraits, attachments, gripLabels, carries, mapLabels, previewOnly,
    concealedCells, gripFacing, strikeEast, east, publicTurn, native, hex, light, heroSprites, piece, captions, active, activeStack, stacks, enemyHealthBars, previewHealthBefore,
    t, locale, english, previewById, targeting, inspectMode, inspected, rangeTargets, targetMarker, targetMarkers, selectedIds,
    helpId, pitch, ground, liveMap, selectable, tool, groupMode, compactEnemyLabels, previewProjection, hexed, sceneryLocked])
  const labelOptions = useMemo(() => <details className="gm-map-label-options">
    <summary>{t('Rótulos do mapa', 'Map labels')}</summary>
    <div>
      {!previewOnly && <label className="gm-map-check">
        <input type="checkbox" checked={!!neutral} onChange={(event) => {
          const checked = event.currentTarget.checked
          setMapLabels(current=>({...current,neutral:checked}))
        }} />
        {t('Fundo neutro no Diorama', 'Neutral diorama background')}
      </label>}
      {(['names', 'health', 'conditions'] as const).map((field) => <label key={field} className="gm-map-check">
        <input type="checkbox" checked={mapLabels[field]} onChange={(event) => {
          const checked = event.currentTarget.checked
          setMapLabels((current) => ({ ...current, [field]: checked }))
        }} />
        {field === 'names' ? t('Nomes', 'Names') : field === 'health' ? t('Barras de PV', 'HP bars') : t('Indicadores de estados', 'Condition indicators')}
      </label>)}
    </div>
  </details>, [mapLabels, neutral, previewOnly, t])
  const savedAreas = !hex && <GmSavedAreas areas={areas} trigger={triggerGlyph} moving={movingArea} edit={setAreaEditor} move={(area) => {
    positionArea(area)
    if (compact) setMapToolsOpen(false)
  }} duplicate={duplicateArea} remove={removeArea} />
  // Reuse the marker strip so switching tools keeps the map and its camera in place.
  const toolHint = sizedParticipants && !previewOnly && !lightTool && (tool !== 'move' || inspectMode)
  const placingOnPhone = compact && !previewOnly && (placement || moving)
  const clearPlacement = () => { cancelPlacement(); setMovingArea(undefined); clearOverlay(); setMessage('') }
  const help = <p className="gm-map-help" id={helpId} aria-live={previewProjection ? 'polite' : undefined} data-idle={!inspectMode && !previewOnly && !targeting && !placement && !moving && !measureDestination && !groupMode && tool === 'move' || undefined}>{previewProjection?.hint && tool !== 'pan' ? previewProjection.hint : lightTool ? '' : (inspectMode || previewOnly && tool !== 'pan') ? t('Selecione uma célula ou elemento para consultar.', 'Select a cell or element to inspect.')
      : targeting ? t('Escolha o alvo no mapa.', 'Choose the target on the map.')
      : moving ? t(`Escolha o destino de ${moving.name}.`, `Choose a destination for ${moving.name}.`)
      : placement ? hex ? t(`Escolha o hex de ${placement}.`, `Choose a hex for ${placement}.`) : t(`Escolha o quadrado de ${placement}.`, `Choose a square for ${placement}.`)
      : measureDestination && tool === 'move' ? t('Marque um destino para medir a distância.', 'Choose a destination to measure the distance.')
      : groupMode && tool === 'move' ? t('Selecione os marcadores para montar o grupo. Depois arraste um deles para mover todos.',
        'Select markers to build the group. Then drag one to move them all.')
      : tool === 'move' ? t('Arraste ou clique em um personagem e use as setas para mover. Segure Shift ao clicar ou arrastar na grade para selecionar vários.',
        'Drag or click a character and use the arrow keys to move. Hold Shift while clicking or dragging on the grid to select multiple markers.')
      : tool === 'pan' ? t('Arraste ou use as setas para deslocar. Roda ou pinça ajusta o zoom.',
        'Drag or use arrow keys to pan. Scroll or pinch to zoom.')
      : tool === 'ruler' ? hex ? t('Marque dois hexes para medir a distância em quilômetros.', 'Choose two hexes to measure the distance in kilometers.')
        : t('Marque dois quadrados para medir deslocamento e alcance.',
          'Choose two squares to measure Euclidean movement and Vagabond targeting range.') : tool === 'cone' || tool === 'line'
      ? t('Marque o quadrado do conjurador, depois indique a direção.', 'Choose the caster’s square, then indicate the direction.')
      : tool === 'aura' ? t('Marque o quadrado do conjurador. A aura parte do centro.', 'Choose the caster’s square. The aura is centered on it.')
      : tool === 'sphere' ? t('Marque um ponto visível para o centro da esfera.', 'Choose a visible point for the center of the sphere.')
      : tool === 'cube' ? t('Marque o primeiro quadrado visível. Cubos adicionais formam um bloco a partir dele.',
        'Choose the first visible square. Additional cubes form a block starting at that square.')
      : t('Marque o quadrado onde ficará o glifo.', 'Choose the square where the glyph will sit.')}</p>

  return <><section className="gm-panel gm-map-panel" data-map-preview={previewOnly || undefined} data-expanded={expanded} aria-labelledby={headingId}
    onKeyDown={(event) => {
      if ((event.target as HTMLElement).closest('.gm-environment[open]')) return
      if (event.key === 'Escape' && (inspectMode || inspection)) {
        event.preventDefault()
        event.stopPropagation()
        setInspectMode(false)
        setLightTool(false)
        setInspection(undefined)
      } else if (compact && mapToolsOpen && event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMapToolsOpen(false)
        mapToolsToggle.current?.focus()
      } else onMapKey(event)
    }}>
    <div className="gm-panel-heading"><h2 id={headingId}><Grid2X2 size={20} aria-hidden="true" />{t('Mapa', 'Map')}</h2>
      <div className="gm-map-actions">
        {liveMap && <button className="gm-button gm-scenery-lock" type="button" aria-pressed={sceneryLocked}
          title={lockLabel} aria-label={lockLabel} onClick={() => {
            setEditing(!editing)
            setMarkerMenu(undefined)
            if (editing) setInspection(undefined)
            setPendingObject(undefined)
            setGroup(undefined)
            setGroupMode(false)
            if (chosen?.kind === 'object') choose()
          }}>
          {sceneryLocked ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />}
          <span>{sceneryLocked ? t('Bloqueado', 'Locked') : t('Editando', 'Editing')}</span>
        </button>}
        {!footerSwitch && viewSelector}
        {!previewOnly && !compact && setupControls}
        {!inspectInMenu && inspectButton}
        {previewOnly && <HelperText text={label.pan}>
          <button type="button" className="gm-button" aria-label={label.pan} aria-pressed={tool === 'pan'}
            onClick={() => changeTool(tool === 'pan' ? 'move' : 'pan')}><Hand size={16} aria-hidden="true" /></button>
        </HelperText>}
        {!discoveriesInMenu && discoveriesButton}
        {compact && !previewOnly && (expanded ? expandButton : !mapToolsOpen && (['pan', 'ruler'] as const).map(item => {
          const Icon = toolIcons[item]
          const pressed = tool === item && !inspectMode && !placement && !moving
          return <button key={item} type="button" className="gm-button" data-quick-tool={item}
            aria-label={label[item]} aria-pressed={pressed} onClick={() => {
              setMapToolsOpen(false)
              changeTool(pressed ? 'move' : item)
            }}><Icon size={18} aria-hidden="true" /></button>
        }))}
        {!previewOnly && !compact && environmentMenu}
        {diorama && previewProjection?.controls}
        {(previewOnly || sizedParticipants) && cameraControls}
        {!previewOnly && compact && <button type="button" className="gm-button gm-map-tools-toggle" ref={mapToolsToggle}
          aria-label={t('Ferramentas do mapa', 'Map tools')} aria-expanded={mapToolsOpen} aria-controls="gm-map-tool-panel"
          onClick={() => setMapToolsOpen(!mapToolsOpen)}><Ellipsis size={18} aria-hidden="true" /></button>}
      </div>
    </div>
    {!previewOnly && <div className="gm-map-navigation" id={compact ? 'gm-map-tool-panel' : undefined} hidden={compact && !mapToolsOpen}>
    <div className="gm-map-tools" role="group" aria-label={t('Ferramentas do mapa', 'Map tools')}>
      <div className="gm-map-tool-group">{navigationTools.map((item) => {
        const Icon = toolIcons[item]
        return <HelperText key={item} text={label[item]}><button className="gm-button" type="button" aria-label={label[item]}
          aria-pressed={!lightTool && !placement && !moving && tool === item}
          aria-keyshortcuts={item === 'move' ? 'M' : item === 'pan' ? 'P' : item === 'ruler' ? 'R' : undefined}
          onClick={() => { changeTool(item); if (compact) { setMapToolsOpen(false); mapToolsToggle.current?.focus() } }}>
          <Icon size={16} aria-hidden="true" />{compact && label[item]}</button></HelperText>
        })}</div>
      <div className="gm-map-tool-group">
        {!hex && !targeting && <>
          <HelperText text={areaTool ? `${areaLabel} · ${label[areaTool]}` : areaLabel}>
            <button className="gm-button" type="button" aria-label={areaLabel} aria-pressed={!!areaTool}
              aria-haspopup="menu" aria-controls={areaMenu ? areaMenuId : undefined} aria-expanded={!!areaMenu}
              onClick={event=>setAreaMenu(event.currentTarget)}>
              <AreaIcon size={16} aria-hidden="true"/>{compact && (areaTool ? label[areaTool] : t('Áreas','Areas'))}
            </button>
          </HelperText>
          {areaMenu && <Menu open anchorEl={areaMenu} onClose={()=>setAreaMenu(undefined)}
            slotProps={{list:{id:areaMenuId,'aria-label':areaLabel}}}>
            {areaTools.map(item=>{
              const Icon=toolIcons[item]
              return <MenuItem key={item} selected={item===areaTool} onClick={()=>{
                setAreaMenu(undefined)
                changeTool(item)
                if(compact){setMapToolsOpen(false);mapToolsToggle.current?.focus()}
              }} sx={{gap:1}}><Icon size={16} aria-hidden="true"/>{label[item]}</MenuItem>
            })}
          </Menu>}
        </>}
      {!hex&&!encounter.underlay&&<HelperText text={t('Fonte de luz','Light source')}><button type="button" className="gm-button"
        aria-label={t('Fonte de luz','Light source')} aria-pressed={lightTool}
        onClick={()=>{
          changeTool('move')
          setInspection(undefined)
          if(!lightTool){ setLightTool(true);setInspectMode(true);pickLight(undefined);setMapToolsOpen(false) }
        }}><Lightbulb size={16} aria-hidden="true"/>{compact && t('Luz', 'Light')}</button></HelperText>}
      <HelperText text={t('Selecionar em grupo', 'Select as a group')}><button className="gm-button" type="button"
        aria-label={t('Seleção em grupo', 'Group selection')} aria-pressed={groupMode} onClick={() => {
          changeTool('move'); setGroupMode(!groupMode); setMapToolsOpen(false)
        }}><SquareDashedMousePointer size={16} aria-hidden="true" />{compact && t('Grupo', 'Group')}</button></HelperText>
      {!hex && <HelperText text={t('Objetos do mapa', 'Map objects')}>
        <button type="button" className="gm-button" aria-label={t('Objetos do mapa', 'Map objects')}
          disabled={sceneryLocked || targeting || encounter.tokens.length >= gmLimits.tokens} onClick={() => setCatalogOpen(true)}>
          <Trees size={17} aria-hidden="true" />
          {compact && t('Objetos', 'Objects')}
        </button>
      </HelperText>}
      <HelperText text={t('Adicionar marcador', 'Add marker')}><button type="button" className="gm-button" aria-label={t('Marcador', 'Marker')}
        disabled={sceneryLocked || encounter.tokens.length >= gmLimits.tokens} onClick={() => {
          setMessage(''); setEditor({ draft: { name: '', kind: 'object', symbol: 'box', color: 'amber', width: 1, height: 1 } })
        }}><Plus size={16} aria-hidden="true" />{compact && t('Marcador', 'Marker')}</button></HelperText>
      <HelperText text={t('Configurar grade', 'Configure grid')}><button type="button" className="gm-button" aria-label={t('Grade', 'Grid')}
        disabled={sceneryLocked} onClick={() => { setMessage(''); setGridMode(settings.mode); setResizing(true) }}><Grid2X2 size={16} aria-hidden="true" />{compact && t('Grade', 'Grid')}</button></HelperText>
      {!placingOnPhone && (origin || placement || moving) && <HelperText text={placement || moving ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}>
        <button type="button" className="gm-button" aria-label={placement || moving ? t('Cancelar posicionamento', 'Cancel placement') : t('Limpar marcação', 'Clear overlay')}
          onClick={clearPlacement}><X size={16} aria-hidden="true" />{compact && t('Limpar', 'Clear')}</button></HelperText>}
      </div>
    </div>
    {orientation && <div className="gm-map-orientation" role="group" aria-label={t('Girar participante', 'Rotate participant')}>
      <span className="gm-map-orientation-label">{t('Girar', 'Rotate')}</span>
      <HelperText text={t('Girar à esquerda', 'Turn left')}><button className="gm-button" type="button"
        aria-label={t('Girar à esquerda', 'Turn left')} onClick={() => turnMarker(orientation, -1)}>
        <RotateCcw size={16} aria-hidden="true" />
      </button></HelperText>
      <HelperText text={t('Girar à direita', 'Turn right')}><button className="gm-button" type="button"
        aria-label={t('Girar à direita', 'Turn right')} onClick={() => turnMarker(orientation, 1)}>
        <RotateCw size={16} aria-hidden="true" />
      </button></HelperText>
      <output aria-label={t('Frente', 'Facing')}>{gmFacingLabel(gmTokenFacing(orientation), english)}</output>
    </div>}
    {compact && <div className="gm-map-setup">{inspectInMenu && inspectButton}{setupControls}{discoveriesInMenu && discoveriesButton}
      {!previewOnly && environmentMenu}
    </div>}
    {shortScreen && <>{mapScale}{mapLegend}</>}
    {compact && labelOptions}
    {compact && savedAreas}
    {!sizedParticipants && cameraControls}
    </div>}
    {areaTool && <div className="gm-area-controls">
      {tool === 'line' && <label className="gm-map-check"><input type="checkbox" checked={wall} onChange={event => {setWall(event.target.checked); clearOverlay()}}/>{t('Muro', 'Wall')}</label>}
      {delivery && !wall && <label className="field"><GmAreaIncrement tool={areaTool} />
        <input type="number" min="0" max="30" value={areaSteps} onChange={(event) => setAreaSteps(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} />
      </label>}
      {tool === 'line' && <>
        <label className="field">{t('Aumentos de largura', 'Width increments')}<input type="number" min="0" max="30" value={lineWidth}
          onChange={(event) => setLineWidth(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
        <label className="field">{t('Aumentos de altura', 'Height increments')}<input type="number" min="0" max="30" value={lineHeight}
          onChange={(event) => setLineHeight(Math.min(30, Math.max(0, Math.trunc(Number(event.currentTarget.value)))))} /></label>
      </>}
      {completeArea && playArea && <AreaControls area={completeArea} send={playArea} resolve={resolveArea}
        hidden={hideArea} toggle={()=>setHideArea(!hideArea)}/>}
      <output><GmAreaDimensions wall={wall || undefined} origin={origin} end={end} tool={areaTool} steps={areaSteps} widthSteps={lineWidth} heightSteps={lineHeight} /></output>
    </div>}
    {lightTool&&!hex&&!encounter.underlay&&!previewOnly&&<GmLightTool board={encounter} edit={edit} at={destination} pick={pickLight}
      name={semanticLabel} close={()=>{setLightTool(false);setInspectMode(false)}}/>}
    {(!inlineTurn || compact) && turnBar}
    {!toolHint && !placingOnPhone && (targetingTools ? <span className="sr-only" id={helpId}>{t('Escolha o alvo no mapa.', 'Choose the target on the map.')}</span> : help)}
    {(targeting || compact && areaTool) && <div className="gm-target-tools">{targetingTools}<button className="gm-button gm-target-cancel" type="button" aria-label={t('Cancelar seleção de alvo', 'Cancel targeting')} onClick={cancelAim}>
      {onCastPoint ? '×' : t('Cancelar seleção de alvo', 'Cancel targeting')}</button></div>}
    {!previewOnly && <TrapAlerts board={encounter} edit={edit} label={semanticLabel}
      inspect={d=>{changeTool('move');setInspectMode(true);setInspection({point:{x:d.x,y:d.y}})}}/>}
    {!previewOnly && native && spellPreviewMode() && <GmSpellPreview grid={grid} board={encounter} name={tokenName} />}
    <div className="gm-map-scroll" data-live-map={liveMap || undefined} ref={viewport} data-diorama={diorama || undefined} data-surroundings={surroundings}
      style={diorama ? { '--gm-clearance':clearance, paddingInline:gutter*cellSize,'--gm-cell': `${cellSize}px` } as CSSProperties : undefined} data-pan={tool === 'pan'} data-targeting={targeting || undefined} role="region"
      aria-label={hex ? t('Grade de Jornada', 'Travel grid') : t('Grade de combate', 'Combat grid')} tabIndex={0}
      onScroll={reportCamera} onKeyDown={(event) => { if (tool === 'pan' && event.target === event.currentTarget) panByKey(event) }}
      data-aiming={aiming || undefined}
      onContextMenuCapture={event => {
        if (onCastPoint && event.ctrlKey) {
          event.preventDefault()
          event.stopPropagation()
          if (groundPress.current) {
            const hit=grid.current && pickFigure(grid.current,event.clientX,event.clientY)
            const token=hit && markerById.get(Number(hit.dataset.token))
            const point=cellAt(event)
            if (token) onCastPoint({x:token.x,y:token.y},token.id,true)
            else if (canPlaceToken(encounter,point.x,point.y)) onCastPoint(point,undefined,true)
            groundPress.current=undefined
            suppressClick.current=true
          }
          return
        }
        if (!aiming) return
        event.preventDefault()
        event.stopPropagation()
        cancelAim()
      }}
      onClickCapture={event => {
        // League previews do not enable GM drag and selection. They still need
        // the same painted-pixel pick, including in the space above row zero.
        const board = grid.current
        if (!board || !previewProjection || !onPreviewCell || tool === 'pan' || !event.detail ||
            !(event.target instanceof Element) || !event.currentTarget.contains(event.target) ||
            board.querySelector('[data-context=lost]')) return
        // Chromium also snaps floor taps to nearby walls and figures.
        // Perform both the sprite pick and ground projection at contact.
        const badge = event.target.closest('.gm-map-conditions')
        const touch = adjustedTouch.current
        adjustedTouch.current = undefined
        if (badge && !touch) return
        const contact = touch || event
        const picked = touch ? document.elementFromPoint(touch.clientX, touch.clientY) : event.target
        // An area spell points at the ground, including the square behind
        // a tall figure. Keep portrait picking for individual targets.
        if (previewProjection.aimAtCell) {
          if (board.contains(event.target)) {
            event.stopPropagation()
            inspectPoint(cellAt(contact))
          }
          return
        }
        const hit = pickFigure(board, contact.clientX, contact.clientY)
        let token = hit && markerById.get(Number(hit.dataset.token))
        const base = picked?.closest<HTMLElement>('button.gm-marker')
        if (base && hit && hit !== base) {
          // A nearer head can cover the entire centre of another actor's
          // base. Keep that base selectable, with the overhang still live.
          const rect = base.getBoundingClientRect()
          if (Math.abs(contact.clientX - rect.x - rect.width / 2) <= rect.width * .3 &&
              Math.abs(contact.clientY - rect.y - rect.height / 2) <= rect.height * .3) {
            token = markerById.get(Number(base.dataset.token))
          }
        }
        const point = pointAt(contact)
        if (!token && diorama && !base) {
          let gap: number | undefined
          const id = pickDoor(board, contact.clientX, contact.clientY, value => { gap = value })
          const door = id !== undefined && markerById.get(id)
          if (door && door.door) token = door
          else if (gap !== undefined) {
            const arch = markerById.get(gap)
            const cell = gmCellAt(point, hex)
            if (arch?.door === 'open' && arch.publication?.visible !== false && cell.y >= 0
              && !gmFootprintHasCell(arch, cell, hex) && !mapItemsAt(encounter.tokens, cell, hex).length
              && !concealedCells?.some(p => p.x === arch.x && p.y === arch.y)
              && onPreviewCell?.(cell, undefined, arch)) {
              event.stopPropagation()
              setInspection(undefined)
              return
            }
          }
        }
        if (!token && diorama && point.y < 0 && point.y >= 1 - 1.6 / pitch) {
          // A north door's face continues up into the non-playable gutter.
          token = encounter.tokens.find(t => t.door && t.y === 0 && t.x <= point.x && point.x < t.x + (t.width ?? 1))
        }
        if (!token && touch) {
          event.stopPropagation()
          inspectPoint(cellAt(touch))
          return
        }
        if (!token || token.publication?.visible === false) return
        const cell = gmCellAt(point, hex)
        // A fallen foe's illustration may overhang its former footprint.
        // Leave the actual floor pick intact for movement.
        if (hit?.dataset.fallen && token.enemyId !== undefined && enemiesById.get(token.enemyId)?.hp === 0) return
        const target = gmFootprintHasCell(token, cell, hex) ? cell : gmFootprintCells(token, hex)[0]
        if (concealedCells?.some(p => p.x === target.x && p.y === target.y)) return
        event.stopPropagation()
        inspectPoint(target, token)
      }}
      onPointerDown={beginPan} onPointerMove={updatePan} onLostPointerCapture={finishPan}>
      <div className="gm-grid" ref={grid} onPointerLeave={()=>setHoverMove(undefined)} data-light-level={lighting?.level} data-map-semantics="true" data-grid={settings.mode} data-dense={cellSize < 34} data-has-underlay={!!encounter.underlay}
        data-grid-hidden={!!native || gridStyle?.visible === false} data-diorama={diorama || undefined}
        data-guides={diorama && (targeting || rangeCells?.length || movementCells?.length || placement || moving || tool !== 'move' && tool !== 'pan') ? true : undefined}
        data-surface={!hex && !encounter.underlay ? encounter.surface : undefined}
        style={{ outline:native?"none":undefined, ...(!native && groundStyle(encounter)), '--gm-cell': `${cellSize}px`, '--gm-line-color': gridStyle?.color, '--gm-line-opacity': gridStyle?.opacity,
          '--gm-pitch': pitch, width: cells(size.width), height: row(size.height) } as CSSProperties}
        tabIndex={anchoredTool && tool !== 'pan' ? 0 : undefined} aria-label={t('Posicionar ferramenta na grade', 'Position tool on grid')}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (tool === 'pan') { panByKey(event); return }
          if (!anchoredTool) return
          const direction = arrows[event.key]
          if (direction) {
            event.preventDefault()
            const point = { x: cursor.x + direction[0], y: cursor.y + direction[1] }
            if (canPlaceToken(encounter, point.x, point.y)) {
              setCursor(point)
              requestAnimationFrame(() => revealOnMap(cursorElement.current))
            }
          } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectSquare(cursor) }
        }}
        onPointerDownCapture={event => {
          if (!(event.target instanceof Node && event.currentTarget.contains(event.target)) || grid.current?.querySelector('[data-context=lost]')) return
          if (event.isPrimary) adjustedTouch.current = undefined
          const badge = event.target instanceof Element && event.target.closest('.gm-map-conditions')
          if (previewProjection && !badge && event.isPrimary && event.pointerType === 'touch') {
            // A tap on empty ground can generate a click inside an adjacent
            // miniature's hit box. Aim at the original ground coordinate.
            adjustedTouch.current = { clientX: event.clientX, clientY: event.clientY }
          }
          if (badge) {
            // Chromium can retarget both the tap and the subsequent click to an
            // adjacent badge, even changing the click coordinates. Keep the
            // original contact point when the finger was actually on the map.
            if (event.pointerType !== 'touch' || !event.isPrimary ||
                badge.contains(document.elementFromPoint(event.clientX, event.clientY))) return
            adjustedTouch.current = { clientX: event.clientX, clientY: event.clientY }
          }
          if (targeting && tool === 'pan') return
          if (!liveMap || !(selectable || targeting) || !event.isPrimary || event.button !== 0) return
          groundPress.current = undefined
          suppressClick.current = false
          const hit = pickFigure(event.currentTarget, event.clientX, event.clientY)
          if (onCastPoint) {
            groundPress.current = {x:event.clientX,y:event.clientY}
            return
          }
          const token = hit && markerById.get(Number(hit.dataset.token))
          if (!hit || !token) {
            if (selectable) groundPress.current = {x:event.clientX,y:event.clientY}
            return
          }
          event.stopPropagation()
          if (!selectable || event.shiftKey) return
          beginDrag(event, token, hit)
        }}
        onClickCapture={event => {
          if (!(event.target instanceof Node && event.currentTarget.contains(event.target))) return
          if (grid.current?.querySelector('[data-context=lost]')) { event.stopPropagation(); return }
          const badge = event.target instanceof Element && event.target.closest('.gm-map-conditions')
          const touch = adjustedTouch.current
          adjustedTouch.current = undefined
          if (badge && (!event.detail || !touch)) return
          const contact = badge && touch ? touch : event
          if (targeting && event.detail && tool === 'pan') { event.stopPropagation(); return }
          if (onCastPoint && event.detail) {
            event.stopPropagation()
            if (suppressClick.current) return
            const start = groundPress.current
            groundPress.current=undefined
            if (start && Math.hypot(contact.clientX-start.x,contact.clientY-start.y) >= 5) return
            const hit = pickFigure(event.currentTarget,contact.clientX,contact.clientY)
            const object = (event.target as Element).closest<HTMLElement>('[data-token][data-kind=object]')
            const point = cellAt(contact)
            const token = hit || object ? markerById.get(Number((hit || object)?.dataset.token)) :
              encounter.tokens.find(t=>t.kind==='object' && !t.terrain && gmFootprintHasCell(t,point,hex))
            const add=event.ctrlKey || event.metaKey
            if (token && castPreview?.area?.tool!=='glyph' && spellAim?.tool!=='glyph') onCastPoint({x:token.x,y:token.y},token.id,add)
            else if (canPlaceToken(encounter,point.x,point.y)) onCastPoint(point,undefined,add)
            return
          }
          if (event.detail && (measureDestination || areaTool)) {
            event.stopPropagation()
            const point = cellAt(contact)
            const actor = tool === 'aura' && pickFigure(event.currentTarget,contact.clientX,contact.clientY)
            const source = actor && markerById.get(Number(actor.dataset.token))
            selectSquare(source || { x:Math.min(encounter.columns-1,Math.max(0,point.x)), y:Math.min(encounter.rows-1,Math.max(0,point.y)) })
            return
          }
          if (!liveMap || !event.detail || !(selectable || targeting)) return
          if (suppressClick.current) { event.stopPropagation(); suppressClick.current = false; return }
          // A pan starting on protected scenery must never become a move
          // command for the previously selected participant.
          const start = groundPress.current
          if (start && Math.hypot(contact.clientX-start.x,contact.clientY-start.y) >= 5) {
            event.stopPropagation()
            return
          }
          const hit = pickFigure(event.currentTarget, contact.clientX, contact.clientY)
          if (!hit) {
            if ((event.target as Element).matches('canvas.pixel-sprite')) {
              event.stopPropagation()
              selectSquare(cellAt(contact))
            }
            return
          }
          event.stopPropagation()
          const id = Number(hit.dataset.token)
          if (targeting) onSelect(id)
          else {
            // The painted sprite may be above its button or over another cell.
            // Route keyboard movement to the figure that won the hit test.
            hit.focus({ preventScroll: true })
            if (event.shiftKey || groupMode) toggleMarker(id)
            else choose(id)
          }
        }}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget) return
          suppressGridClick.current = false
          if (!selectable || !event.shiftKey || !event.isPrimary || event.button !== 0) return
          const point = pointBound(pointAt(event))
          event.currentTarget.setPointerCapture(event.pointerId)
          // A late pointerup after switching windows must not change the party selection.
          const owner = gesture(event.pointerId, event.currentTarget, () => setMarquee(selectionBox.current), () => {
            selectionBox.current = undefined
            groundPress.current = undefined
            suppressGridClick.current = true
            suppressClick.current = liveMap
            setMarquee(undefined)
          })
          selectionBox.current = { pointer: event.pointerId, from: point, to: point, owner }
          setMarquee(selectionBox.current)
        }} onPointerMove={(event) => {
          if(selectable&&!preview&&!drag.current&&active&&movementCells?.length&&event.pointerType==='mouse'){
            const cell=cellAt(event)
            if(cell.x!==hoverMove?.x||cell.y!==hoverMove?.y)setHoverMove(cell)
          }
          const current = selectionBox.current
          if (!current || current.pointer !== event.pointerId) {
            if ((populationStart || placementPreview || pendingObject) && event.pointerType === 'mouse') {
              const cell = cellAt(event)
              if (gmHasDirection(cursor, cell)) setCursor(cell)
            }
            return
          }
          selectionBox.current = { ...current, to: pointBound(pointAt(event)) }
          current.owner.sample({ clientX: event.clientX, clientY: event.clientY, timeStamp: event.timeStamp })
        }} onPointerUp={finishSelection} onPointerCancel={(event) => finishSelection(event, true)}
        onLostPointerCapture={(event) => finishSelection(event, true)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          if (suppressGridClick.current) { suppressGridClick.current = false; return }
          selectSquare(cellAt(event))
        }}>
        {!native && castPreview && <GmCastGuide cast={castPreview} ground={ground} hex={hex} />}
        {native && (spellAim || areaTool && !completeArea) && <GmAimPreview native grid={grid} pointAt={pointAt} ground={ground}
          columns={encounter.columns} rows={encounter.rows} area={spellAim ?? {tool:areaTool!, origin, steps:areaSteps,
            widthSteps:lineWidth, heightSteps:lineHeight, wall:wall || undefined}} />}
        {stage({sceneId,hex,atmosphere:encounter.atmosphere,weather:encounter.weather,placement:layout,surroundings,exterior,appearances,contacts,panes,light,background:encounter.underlay,lighting:hex||encounter.underlay?undefined:lighting,columns:encounter.columns,rows:encounter.rows,pitch,surface:encounter.underlay?undefined:encounter.surface,
          guides:nativeGuides,
          lines:gridStyle?.visible===false?undefined:{color:gridStyle?.color,opacity:(targeting||rangeCells?.length||movementCells?.length||placement||moving||tool!=='move'&&tool!=='pan')?Math.max(.56,gridStyle?.opacity??0):gridStyle?.opacity}})}
        {!hex && showFinds && <DiscoveryPins list={encounter.discoveries} pitch={pitch} shift={ground.shift}/>}
        {!native && encounter.underlay && plane(<GmMapUnderlayImage image={encounter.underlay} />, 'floor')}
        {!native && surroundings && encounter.surface && <GmSurroundings columns={encounter.columns} rows={encounter.rows}
          surface={encounter.surface} pitch={pitch} lighting={lighting} tokens={exterior} kind={surroundings}/>}
        {!native && floorArt}
        <GmReliefFloor guidesOnly={!!native} surface={encounter.underlay?undefined:encounter.surface} ground={ground} overlay={elevationOverlay}/>
        {pathPreview}
        <FlankLayer controlsOnly={!!native} threats={flank.threats} ground={ground} selected={typeof inspection?.id==='number'?inspection.id:selected}/>
        {!hex&&!encounter.underlay&&(!native||coverage)&&<GmLightingLayer guidesOnly={!!native} surface={encounter.surface} panes={panes} extended={!!surroundings} contacts={contacts} data={light} lighting={lighting} overlay={coverage}/>}
        {native&&!hex&&!encounter.underlay&&<GmLightIcons actors={light.actors} attached={light.attached} field={light.optical} ground={ground} soft={lighting?.level==='soft'}/>}
        {!native&&plane(<>
        {!hex && !!concealedCells?.length && <svg className="gm-map-concealed" aria-hidden="true"
          viewBox={`0 0 ${encounter.columns} ${encounter.rows}`} preserveAspectRatio="none">
          <path d={concealedCells.map(({ x, y }) => `M${x} ${y}h1v1h-1z`).join('')} />
        </svg>}
        {lightTool&&destination&&<span className="gm-map-inspection-cell" aria-hidden="true"
          style={{left:cells(destination.x),top:row(destination.y-ground.shift(destination)),width:cells(1),height:row(1)}}/>}
        {inspection && (() => {
          const point = inspected ?? inspection.point
          const center = centerOf(point)
          return <span aria-hidden="true" className="gm-map-inspection-cell" style={{
            left: cells(center.x - .5), top: cells(center.y - .5-(inspected?ground.base(point,inspected):ground.shift(point))),
            width: cells(inspected?.width ?? 1), height: cells(inspected?.height ?? 1),
          }} />
        })()}
        </>, 'tools')}
        {!native&&plane(<>
        {!hex && movementCells?.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="movement"
          data-x={x} data-y={y} key={`${x},${y}`} aria-hidden="true" style={{ left: cells(x), top: cells(y-ground.shift({x,y})) }} />)}
        {!hex && rangeCells?.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="range"
          data-x={x} data-y={y} key={`range-${x},${y}`} aria-hidden="true" style={{ left: cells(x), top: cells(y-ground.shift({x,y})) }} />)}
        {!hex && blockedCells?.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="blocked"
          data-x={x} data-y={y} key={`blocked-${x},${y}`} aria-hidden="true" style={{ left: cells(x), top: cells(y-ground.shift({x,y})) }} />)}
        {!hex && coverCells?.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="cover"
          data-x={x} data-y={y} key={`cover-${x},${y}`} aria-hidden="true" style={{ left: cells(x), top: cells(y-ground.shift({x,y})) }} />)}
        </>, 'reach')}
        {active && landing && climb !== 0 && plane(<span className="gm-height-preview" style={{
          left: cells(landing.x + (active.width ?? 1) / 2),
          top: cells(landing.y - ground.base(landing, active)),
        }}>{climb > 0 ? '↑' : '↓'} {formatDistance(Math.abs(climb) * feetPerSquare, english, true)}</span>, 'reach')}
        {!native&&plane(<>
        {pendingObject && <span className="gm-tactical-cell" data-tactical="placement" aria-hidden="true"
          style={{ left: cells(cursor.x), top: cells(cursor.y-ground.shift(cursor)), width: cells(pendingObject.draft.width ?? 1), height: cells(pendingObject.draft.height ?? 1) }} />}
        {populationStart&&<span className="gm-population-preview" aria-hidden="true" style={{
          left:cells(Math.min(cursor.x,populationStart.x)),top:row(Math.min(cursor.y,populationStart.y)),
          width:cells(1+Math.abs(cursor.x-populationStart.x)),height:row(1+Math.abs(cursor.y-populationStart.y))
        }}/>}
        {placementPreview && placingAt && (placementPreview.footprint
          ? <span className="gm-footprint-preview" aria-hidden="true" style={{ left: cells(placingAt.x), top: cells(placingAt.y-ground.base(placingAt,placementPreview)),
              width: cells(placementPreview.width), height: cells(placementPreview.height) }}>
              <GmFootprintBody footprint={placementPreview.footprint} width={placementPreview.width} height={placementPreview.height} facing={placementPreview.facing} />
            </span>
          : <span className="gm-tactical-cell" data-tactical="placement" aria-hidden="true" style={{ left: cells(placingAt.x), top: cells(placingAt.y-ground.base(placingAt,placementPreview)),
              width: cells(placementPreview.width), height: cells(placementPreview.height) }} />)}
        {hex && gridStyle?.visible !== false && <GmHexLines columns={encounter.columns} rows={encounter.rows} />}
        {!hex && highlights?.map(({ x, y, tone }) => x < encounter.columns && y < encounter.rows &&
          <span key={tone + '-' + x + '-' + y} className="gm-cell-highlight" data-tone={tone} aria-hidden="true"
            data-x={x} data-y={y} style={{ left: cells(x), top: cells(y-ground.shift({x,y})) }} />)}
        {anchoredTool && tool !== 'pan' && <span className="gm-grid-cursor" ref={cursorElement} aria-hidden="true" style={{
          left: cells(centerOf(cursor).x - .5), top: cells(centerOf(cursor).y - (hex ? hexRadius : .5)-ground.shift(cursor)),
          height: cells(hex ? 2 * hexRadius : 1),
        }} />}
        {!hex && areas.map((persisted) => <GmMapArea
          ground={ground} key={persisted.id} area={persisted}
          variant="saved" color={persisted.color} opacity={persisted.opacity} />)}
        {rectangle && <span className="gm-selection-box" aria-hidden="true" style={{ left: cells(rectangle.left), top: cells(rectangle.top),
          width: cells(rectangle.right - rectangle.left), height: cells(rectangle.bottom - rectangle.top) }} />}
        {startPoint && (tool === 'ruler' || !completeArea || tool === 'aura' || tool === 'cone' || tool === 'line') &&
          <span className="gm-overlay-origin" aria-hidden="true" style={{ left: cells(startPoint.x), top: cells(startPoint.y) }} />}
        {startPoint && endPoint && tool === 'ruler' && <span className="gm-ruler-line" aria-hidden="true" style={{
          left: cells(startPoint.x), top: cells(startPoint.y), width: cells(Math.hypot(dx, dy)), transform: `rotate(${angle}rad)`,
        }} />}
        {!hex && threatAreas?.map((area, index) => <GmMapArea
          ground={ground} key={index} area={area} color="red" opacity={0.65} variant="saved" />)}
        {!hex && castingArea && <GmMapArea
          ground={ground} area={castingArea} color="purple" variant="saved" />}
        {(spellAim || areaTool && !completeArea) && <GmAimPreview grid={grid} pointAt={pointAt} ground={ground}
          columns={encounter.columns} rows={encounter.rows} area={spellAim ?? {tool:areaTool!, origin, steps:areaSteps,
            widthSteps:lineWidth, heightSteps:lineHeight, wall:wall || undefined}} />}
        {completeArea && <GmMapArea
          ground={ground} area={completeArea} variant="preview" />}
        </>, 'tools')}
        {native&&anchoredTool&&tool!=='pan'&&<span ref={cursorElement} aria-hidden="true"
          style={{position:'absolute',pointerEvents:'none',left:cells(cursor.x),top:row(cursor.y-ground.shift(cursor)),width:cells(1),height:row(1)}}/>}
        {!native && pendingObject?.draft.scenery && <img className="gm-placement-art" alt="" src={`/environment/${pendingObject.draft.scenery}.png`}
          style={{ left: cells(cursor.x + (pendingObject.draft.width ?? 1) / 2), top: row(cursor.y-ground.shift(cursor) + (pendingObject.draft.height ?? 1) - .1),
            width: cells(gmScenery[pendingObject.draft.scenery].width), transform: 'translate(-50%, -100%)' }} />}
        {!native && !hex && <GmWeather weather={encounter.weather} columns={encounter.columns} rows={encounter.rows}/>}
        {!hex && <GmSpellZones native={!!native} zones={encounter.spellZones} concealed={concealedCells} pitch={pitch} shift={ground.shift} />}
        {tokenMarkers}
      </div>
    </div>
    <div className="gm-map-footer">
      {!shortScreen && mapScale}
      {selectedIds.size > 1 && <output aria-live="polite">{t(`${selectedIds.size} marcadores selecionados`, `${selectedIds.size} markers selected`)}</output>}
      {!hex && tool === 'ruler' && origin && end && <span className="quiet">{t('Alcance de Vagabond', 'Vagabond range')}</span>}
      {tool === 'ruler' && origin && end && <output aria-label={t('Distância medida', 'Measured distance')}>
        {hex ? `${distance(length * settings.hexKm)} · ${length} ${length === 1 ? 'hex' : 'hexes'}` : formatGridDistance(length * feetPerSquare, english)}</output>}
      {!hex && tool === 'ruler' && origin && end && <output aria-label={t('Distância de deslocamento', 'Movement distance')}>
        {t('Deslocamento', 'Movement')} · {gmFormatMovementGrid(gmMovementDistance(origin, end,ground.at), english)}
      </output>}
      {areaToSave && <button className="gm-button" type="button" disabled={areas.length >= gmLimits.overlays}
        onClick={() => setAreaEditor(areaToSave)}>{t('Manter no mapa', 'Keep on map')}</button>}
      {footerSwitch && viewSelector}
      {!previewOnly && !compact && savedAreas}
      {!previewOnly && !compact && labelOptions}
      {!shortScreen && mapLegend}
    </div>
    <PreviewNote entries={flank.threats} label={id=>tokenName(markerById.get(id)!)}/>
    {inspection && <GmMapInspector surface={ground.at(inspection.point.x,inspection.point.y)} tokens={encounter.tokens} inspection={inspection} hex={hex} areas={areas}
      ground={<>{!previewOnly && inspected?.symbol === 'door' && <button type="button" className="gm-button" onClick={() =>
        edit(b => ({...b, tokens:b.tokens.map(token => token.id !== inspected.id ? token : token.door === 'open'
          ? {...token, door:'closed', terrain:'wall', mapRole:undefined}
          : {...token, door:'open', terrain:undefined, mapRole:'opening', doorDurability:undefined})}), true, t('Porta','Door'))}>
        {inspected.door === 'open' ? t('Fechar porta','Close door') : inspected.door === 'locked' ? t('Destrancar e abrir','Unlock and open') : t('Abrir porta','Open door')}
      </button>}{inspected && gripLabels.has(inspected.id) && <strong>{gripLabels.get(inspected.id)}</strong>}{inspected&&<FlankNote names={flank.base.get(inspected.id)?.map(tokenName)??[]} protected={!gmFlankVulnerable(heroesById.get(inspected.heroId??-1))}/>}{!hex&&!encounter.underlay&&<><LightInspector key={inspection.id} cell={light.field.at(inspection.point)} token={inspected} held={heroesById.get(inspected?.heroId??-1)?.combat?.heldLights} edit={previewOnly?undefined:edit}/><GroundInspector key={inspection.point.x+','+inspection.point.y} ground={ground} columns={encounter.columns} rows={encounter.rows} point={inspection.point} edit={previewOnly?undefined:edit} readOnly={sceneryLocked} lighting={encounter.lighting}/></>}</>} onChange={setInspection}
      discovery={!hex && (sizedParticipants || previewOnly) && <DiscoveryInspector key={[inspection.point.x,inspection.point.y,inspection.id].join('/')}
        board={encounter} point={inspection.point} host={typeof inspection.id==='number'?markerById.get(inspection.id):undefined}
        preview={previewOnly} edit={edit}/>}
      onClose={() => { setInspectMode(false); setInspection(undefined) }} getLabel={semanticLabel}
      rules={movement} reference={reference && tokenName(reference)} referenceModes={movement?.modes}
      onMode={reference && ((mode) => {
        setReferenceMode({ token: reference.id, mode }); onInspectionMode?.(mode)
      })}
      onEdit={previewOnly || protectedObject(inspected) ? undefined : editMarker}
      onRemove={previewOnly || protectedObject(inspected) ? undefined : (token) => removeMarker(token.id)}
      onParticipant={previewOnly ? undefined : onInspect} onLock={onLock} locked={locked} />}
    {!previewOnly && (sizedParticipants || active) && <div className="gm-marker-tools">
      {inlineTurn && !compact && turnBar}
      {(toolHint || placingOnPhone) && help}
      {placingOnPhone ? <button className="gm-button" type="button" aria-label={t('Cancelar posicionamento', 'Cancel placement')}
        onClick={clearPlacement}>{t('Cancelar', 'Cancel')}</button>
        : compact && toolHint && !inspectMode && <button className="gm-button" type="button" onClick={() => changeTool('move')}>
          {t('Concluir', 'Done')}</button>}
      {!toolHint && !active && !placingOnPhone && !targeting && (compact && !encounter.tokens.length
        ? <><small className="quiet">{t('Mapa vazio', 'Empty map')}</small>{emptyAction}</>
        : <small className="quiet">{compact ? t('Toque para selecionar ou arraste para mover.', 'Tap to select or drag to move.')
          : t('Arraste para mover. Use Shift para selecionar vários.', 'Drag to move. Hold Shift to select multiple markers.')}</small>)}
      {!toolHint && !placingOnPhone && active && <>
      {activeStack.length > 1 && <ChoiceField className="field" label={t('Marcadores no quadrado', 'Markers on this square')}>
        <Selection value={active.id} onChange={(selectedValue) => choose(Number(selectedValue))}>
          {activeStack.map((token) => <ChoiceOption key={token.id} value={token.id}>{semanticLabel(token)}</ChoiceOption>)}
        </Selection>
      </ChoiceField>}
      <strong title={semanticLabel(active)}>{semanticLabel(active)}</strong>
      <span className="quiet">{active.x + 1}, {active.y + 1}</span>
      {onInspect && (active.heroId || active.enemyId) && <button className="text-button" type="button" onClick={() => { setExpanded(false); onInspect(active) }}>{t('Ver cartão', 'Show card')}</button>}
      <button className="icon-action" type="button" aria-label={t('Editar marcador', 'Edit marker')} title={t('Editar marcador', 'Edit marker')} onClick={() => editMarker(active)}>
        <PencilLine size={17} aria-hidden="true" />
      </button>
      <button className="icon-action" type="button" aria-label={t('Ações do marcador', 'Marker Actions')} title={t('Ações do marcador', 'Marker Actions')} aria-haspopup="menu"
        aria-expanded={Boolean(markerMenu)} aria-controls={markerMenu ? markerMenuId : undefined} onClick={(event) => openMarkerMenu(active.id, event.currentTarget)}>
        <Ellipsis size={18} aria-hidden="true" /></button>
      {active.notes && <details><summary>{t('Nota do marcador', 'Marker note')}</summary><p className="gm-spatial-note">{active.notes}</p></details>}
    </>}</div>}
    <Menu open={!!menuMarker} onClose={() => setMarkerMenu(undefined)} anchorEl={markerMenu?.trigger}
      anchorReference={markerMenu?.position ? 'anchorPosition' : 'anchorEl'} anchorPosition={markerMenu?.position}
      slotProps={{ list: { id: markerMenuId, 'aria-label': t('Ações do marcador', 'Marker Actions') } }}>
      {menuMarker && [
        ...(onInspect && (menuMarker.heroId !== undefined || menuMarker.enemyId !== undefined) ? [{
          label: t('Consultar participante', 'Inspect participant'), act: () => { choose(menuMarker.id); setExpanded(false); onInspect(menuMarker) },
        }] : []),
        { label: t('Editar marcador', 'Edit marker'), act: () => editMarker(menuMarker) },
        { label: t('Nome e visibilidade públicos', 'Public name and visibility'), act: () => editMarker(menuMarker, true) },
        ...(menuMarker.heroId === undefined ? [{ label: t('Duplicar marcador', 'Duplicate marker'),
          disabled: encounter.tokens.length >= gmLimits.tokens || menuMarker.enemyId !== undefined && encounter.enemies.length >= gmLimits.enemies,
          act: () => duplicateMarker(menuMarker) }] : []),
        { label: isPublic(menuMarker) ? t('Ocultar dos jogadores', 'Hide from players')
          : t('Mostrar aos jogadores', 'Show to players'), act: () => togglePublication(menuMarker) },
        { label: selectedIds.has(menuMarker.id) ? t('Retirar da seleção', 'Remove from selection') : t('Acrescentar à seleção', 'Add to selection'),
          act: () => toggleMarker(menuMarker.id) },
        { label: t('Retirar marcador', 'Remove marker'), act: () => removeMarker(menuMarker.id) },
      ].map(({ label, act, disabled }: { label: string; act: () => void; disabled?: boolean }) =>
        <MenuItem key={label} disabled={disabled} onClick={() => { setMarkerMenu(undefined); act() }}>{label}</MenuItem>)}
    </Menu>
    {exception?.board === encounter && <div role="status" className="gm-move-warning">
      <span>⚠ {exception.warning} {!exception.landing && t('Reposicionar sem gastar movimento?', 'Reposition without spending movement?')}</span>
      <button type="button" className="gm-button" onClick={exception.apply}>{t('Continuar mesmo assim','Proceed anyway')}</button>
      <button type="button" className="text-button" onClick={()=>setException(undefined)}>{t('Cancelar','Cancel')}</button>
    </div>}
    {message && !resizing && !editor && <Toast severity="warning" role="status" onDismiss={() => setMessage('')}>{message}</Toast>}
    {catalogOpen && <GmSceneryCatalog close={() => setCatalogOpen(false)} uploaded={!!encounter.underlay}
      place={(draft, label) => {
        changeTool('move')
        setGroupMode(false)
        setInspection(undefined)
        setPendingObject({ draft, label })
        setCatalogOpen(false)
        if (compact) setMapToolsOpen(false)
        requestAnimationFrame(() => grid.current?.focus({ preventScroll: true }))
      }} />}
    {editor && <PlayDialog title={editor.publicOnly ? t('Nome e visibilidade públicos', 'Public name and visibility')
      : editor.token ? t('Editar marcador', 'Edit marker') : t('Novo marcador', 'New marker')}
      className="gm-refined-dialog" open onClose={() => { setEditor(undefined); setMessage('') }}
      footer={<button className="button" type="submit" form={formId} disabled={editor.pattern !== undefined && !patternLayout}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={saveMarker}>
        {!editor.publicOnly && <>
        {availableEnemies.length > 0 && !editor.token && <ChoiceField className="field" label={t('Vincular a uma criatura', 'Link to a creature')}>
          <Selection searchable value={editor.draft.enemyId ?? ''} onChange={(selectedValue) => {
            const enemyId = Number(selectedValue) || undefined
            const creature = enemyId === undefined ? undefined : enemiesById.get(enemyId)
            const footprint = sizedParticipants && !hex ? gmCreatureFootprint(creature) : undefined
            updateFootprint(creature ? { enemyId, kind: creature.kind ?? 'enemy', color: creature.color ?? 'red', symbol: creature.symbol ?? 'skull',
              width: footprint?.width ?? 1, height: footprint?.height ?? 1, footprint: footprint?.footprint, facing: gmInitialFacing(creature.kind ?? 'enemy', creature.profileId) }
              : { enemyId: undefined, kind: 'object', color: 'amber', symbol: 'box', width: 1, height: 1, footprint: undefined, facing: undefined })
          }}>
            <ChoiceOption value="">{t('Sem vínculo', 'Unlinked')}</ChoiceOption>
            {availableEnemies.map(({ id, name }) => <ChoiceOption key={id} value={id}>{name}</ChoiceOption>)}
          </Selection>
        </ChoiceField>}
        {!editor.draft.enemyId && !editor.draft.heroId && <label className="field">{t('Nome', 'Name')}<input required={!artDraft && !(editor.token && editor.draft.kind === 'object')} maxLength={gmLimits.name}
          value={editor.draft.name} onChange={(event) => editDraft({ name: event.currentTarget.value })} /></label>}
        {artDraft ? <div className="gm-prop-choice">
          <img alt="" src={`/environment/${editor.draft.scenery ?? editor.draft.surface ?? (editor.draft.door === 'open' ? 'arch' : 'door')}.png`}
            style={{ transform: editor.draft.mirrored ? 'scaleX(-1)' : undefined }} />
          {editor.draft.scenery && <>
            <strong>{t(...gmScenery[editor.draft.scenery].name)}</strong>
            <label className="gm-map-check"><input type="checkbox" checked={!!editor.draft.mirrored}
              onChange={event => editDraft({ mirrored: event.target.checked })} />{t('Espelhar', 'Mirror')}</label>
          </>}
          {editor.draft.surface && <ChoiceField label={t('Piso', 'Ground')}>
            <Selection value={editor.draft.surface} onChange={value => editDraft({ surface: gmSurfaces.find(id => id === value) })}>
              {gmSurfaces.map(id => <ChoiceOption key={id} value={id}>{t(...groundNames[id])}</ChoiceOption>)}
            </Selection>
          </ChoiceField>}
          {editor.draft.door && <ChoiceField label={t('Porta', 'Door')}>
            <Selection value={editor.draft.door} onChange={value => editDraft(value === 'open'
              ? { door: 'open', mapRole: 'opening', terrain: undefined, doorDurability: undefined }
              : { door: value === 'locked' ? 'locked' : 'closed', mapRole: undefined, terrain: 'wall' })}>
              <ChoiceOption value="open">{t('Aberta', 'Open')}</ChoiceOption>
              <ChoiceOption value="closed">{t('Fechada', 'Closed')}</ChoiceOption>
              <ChoiceOption value="locked">{t('Trancada', 'Locked')}</ChoiceOption>
            </Selection>
          </ChoiceField>}
        </div> : <div className="gm-fields">
          {!editor.draft.heroId && !editor.draft.enemyId && <ChoiceField className="field" label={t('Tipo', 'Type')}><Selection value={editor.draft.kind}
            onChange={(selectedValue) => {
              const kind = selectedValue as GmToken['kind']
              if (kind === 'object') updateFootprint({ kind, footprint: undefined })
              else editDraft({ kind, facing: editor.token ? editor.draft.facing : gmInitialFacing(kind) })
            }}>
            {tokenKinds.map((kind) => <ChoiceOption key={kind} value={kind}>{kinds[kind][language]}</ChoiceOption>)}
          </Selection></ChoiceField>}
          <ChoiceField className="field" label={t('Símbolo', 'Symbol')}><Selection value={editor.draft.symbol}
            onChange={(selectedValue) => editDraft({ symbol: selectedValue as GmToken['symbol'] })}>
            {tokenSymbols.map((symbol) => {
              const Icon = icons[symbol]
              return <ChoiceOption key={symbol} value={symbol} icon={Icon && <Icon size={16} aria-hidden="true" />}>{symbols[symbol][language]}</ChoiceOption>
            })}
          </Selection></ChoiceField>
          <ChoiceField className="field" label={t('Cor', 'Color')}><Selection value={editor.draft.color}
            onChange={(selectedValue) => editDraft({ color: selectedValue as GmToken['color'] })}>
            {tokenColors.map((color) => <ChoiceOption key={color} value={color}
              icon={<span className="choice-swatch" data-color={color} aria-hidden="true" />}>{colors[color][language]}</ChoiceOption>)}
          </Selection></ChoiceField>
          {!editor.draft.footprint && editor.pattern === undefined && <ChoiceField className="field" label={t('Formato', 'Outline')}><Selection value={editor.draft.shape ?? ''}
            onChange={(selectedValue) => editDraft({ shape: (selectedValue || undefined) as GmToken['shape'] })}>
            <ChoiceOption value="">{t('Da categoria', 'Category default')}</ChoiceOption>
            <ChoiceOption value="circle">{t('Círculo', 'Circle')}</ChoiceOption>
            <ChoiceOption value="square">{t('Quadrado', 'Square')}</ChoiceOption>
            <ChoiceOption value="diamond">{t('Losango', 'Diamond')}</ChoiceOption>
          </Selection></ChoiceField>}
        </div>}
        {(!hex || editor.draft.kind === 'object') && editor.pattern === undefined && <div className="gm-fields">
          {(['width', 'height'] as const).map((dimension) => <label className="field" key={dimension}>{dimension === 'width' ? t('Largura em células', 'Width in cells') : t('Altura em células', 'Height in cells')}
            <input type="number" min="1" max={gmLimits.maxGrid} required value={editor.draft[dimension] ?? 1}
              onChange={(event) => updateFootprint({ [dimension]: Number(event.currentTarget.value) || 1, footprint: undefined })} /></label>)}
        </div>}
        {sizedParticipants && editor.draft.kind !== 'object' && !hex && <>
          <ChoiceField className="field" label={t('Categoria de tamanho', 'Size category')}><Selection value={editor.draft.size ?? ''} onChange={(selectedValue) => {
            const size = gmSizes.find((size) => size === selectedValue)
            const suggestion: GmSizedFootprint | undefined = size ? gmSizeFootprint(size) : gmCreatureFootprint(enemiesById.get(editor.draft.enemyId ?? -1))
            updateFootprint({ size, ...suggestion, footprint: suggestion?.footprint, facing: editor.draft.facing ?? suggestion?.facing })
          }}>
            <ChoiceOption value="">{t('Do perfil ou da ocupação', 'From profile or footprint')}</ChoiceOption>
            {gmSizes.map((size) => <ChoiceOption value={size} key={size}>{beastSize(size[0].toUpperCase() + size.slice(1), english)}</ChoiceOption>)}
          </Selection></ChoiceField>
          <ChoiceField className="field" label={t('Silhueta da ocupação', 'Footprint silhouette')}>
            <Selection value={editor.pattern !== undefined ? 'custom' : editor.draft.footprint?.archetype ?? ''} onChange={(selectedValue) => {
              const value = selectedValue
              const family = gmFootprintFamilies.find((family) => family === value)
              const count = draftFootprintCount ?? 1
              if (value === 'custom') updateFootprint({}, gmPrintFootprint(draftLayout ?? editor.draft))
              else if (family) {
                const layout = gmGenerateFootprint(family, count, gmLimits.maxGrid)
                if (layout) updateFootprint(gmOrientFootprint({ ...layout, facing: 'north' }, editor.draft.facing ?? gmFootprintFacing(family)))
                else setMessage(t('Não há uma base simétrica com essa quantidade de células na grade.', 'No symmetrical footprint fits this cell count on the grid.'))
              } else {
                const rectangle = gmRectangularFootprint(count, editor.draft.width ?? 1, gmLimits.maxGrid)
                if (rectangle) updateFootprint(rectangle)
                else setMessage(t('Essa quantidade de células não cabe em um retângulo da grade.', 'This cell count does not fit a grid rectangle.'))
              }
            }}>
              <ChoiceOption value="">{t('Retangular', 'Rectangular')}</ChoiceOption>
              {editor.draft.footprint && editor.draft.footprint.archetype !== 'custom' &&
                !gmFootprintFamilies.some((family) => family === editor.draft.footprint?.archetype) &&
                <ChoiceOption value={editor.draft.footprint.archetype}>{t('Forma salva', 'Saved shape')}</ChoiceOption>}
              {gmFootprintFamilies.map((family) => <ChoiceOption value={family} key={family}>{archetypeNames[family][language]}</ChoiceOption>)}
              <ChoiceOption value="custom">{t('Personalizada', 'Custom')}</ChoiceOption>
            </Selection>
          </ChoiceField>
          {editor.pattern !== undefined && <>
            <label className="field gm-footprint-pattern">{t('Células da silhueta', 'Silhouette cells')}
              <textarea rows={Math.min(7, Math.max(3, editor.pattern.split('\n').length))} maxLength={gmLimits.maxGrid * (gmLimits.maxGrid + 2)}
                value={editor.pattern} onChange={(event) => updateFootprint({}, event.currentTarget.value)} />
            </label>
            <small>{t(`Use ${draftFootprintCount} células com # e marque espaços vazios com ponto. As células devem se tocar pelos lados e não formar buracos.`,
              `Use ${draftFootprintCount} cells marked # and periods for empty space. Cells must share sides and enclose no holes.`)}</small>
            {!patternLayout && <p className="warning" role="status">{t('Silhueta inválida para esta ocupação.', 'Invalid silhouette for this footprint.')}</p>}
          </>}
          {draftLayout?.footprint && <div className="gm-footprint-editor-preview" style={{
            '--gm-preview-width': draftLayout.width, '--gm-preview-height': draftLayout.height,
          } as CSSProperties}>
            <GmFootprintBody footprint={draftLayout.footprint} width={draftLayout.width ?? 1} height={draftLayout.height ?? 1}
              facing={editor.draft.facing ?? gmTokenFacing(draftLayout)} />
          </div>}
          <small>{t(`${draftFootprintCount} células ocupadas`, `${draftFootprintCount} occupied cells`)}</small>
          <ChoiceField className="field" label={t('Lado no combate', 'Combat side')}><Selection value={editor.draft.side ?? ''} onChange={(selectedValue) => {
            editDraft({ side: gmSides.find((side) => side === selectedValue) })
          }}>
            <ChoiceOption value="">{t('Da categoria do marcador', 'Marker category default')}</ChoiceOption>
            <ChoiceOption value="party">{t('Aliado dos protagonistas', 'Party ally')}</ChoiceOption>
            <ChoiceOption value="opposition">{t('Oposição', 'Opposition')}</ChoiceOption>
            <ChoiceOption value="neutral">{t('Neutro', 'Neutral')}</ChoiceOption>
          </Selection></ChoiceField>
          <label className="gm-map-check"><input type="checkbox" checked={!!editor.draft.allowPassage} onChange={(event) => {
            editDraft({ allowPassage: event.currentTarget.checked })
          }} />{t('Permite passagem pelo espaço', 'Allows passage through its space')}</label>
          {draftLayout && (draftLayout.footprint || (draftLayout.width ?? 1) !== (draftLayout.height ?? 1)) && <button className="gm-button" type="button" onClick={() => {
            const turn = gmRotateFootprint(draftLayout, 1)
            const facing = gmTurnFacing(gmTokenFacing(editor.draft), 1)
            updateFootprint({ ...turn, facing }, editor.pattern === undefined ? undefined : gmPrintFootprint(turn))
          }}>
            {t('Girar ocupação', 'Rotate footprint')}</button>}
        </>}
        {editor.draft.kind === 'object' && !editor.draft.door && !hex && <ChoiceField className="field" label={t('Terreno tático', 'Tactical terrain')}>
          <Selection value={editor.draft.terrain ?? (editor.draft.symbol === 'wall' ? 'wall' : '')} onChange={(selectedValue) => {
            const value = selectedValue
            editDraft({ terrain: gmTerrainTypes.find((type) => type === value), ...(value !== 'wall' && { mapRole: undefined }),
              ...(!value && editor.draft.symbol === 'wall' && { symbol: 'box' as const }) })
          }}>
            <ChoiceOption value="">{artDraft ? t('Decorativo', 'Decorative') : t('Marcador comum', 'Ordinary marker')}</ChoiceOption>
            <ChoiceOption value="wall">{t('Parede ou bloqueio', 'Wall or blockage')}</ChoiceOption>
            <ChoiceOption value="difficult">{t('Terreno difícil', 'Difficult terrain')}</ChoiceOption>
            <ChoiceOption value="magical">{t('Terreno difícil mágico', 'Magical difficult terrain')}</ChoiceOption>
            {editor.draft.terrain==='climb'&&<ChoiceOption value="climb">{t('Superfície para escalar', 'Climbable surface')}</ChoiceOption>}
            <ChoiceOption value="water">{t('Líquido acima da meia altura', 'Liquid above half height')}</ChoiceOption>
          </Selection>
        </ChoiceField>}
        {editor.draft.kind === 'object' && !editor.draft.door && <ChoiceField className="field" label={t('Função no mapa', 'Map function')}>
          <Selection value={editor.draft.mapRole ?? ''} onChange={(value) => {
            const mapRole = gmMapRoles.find((role) => role === value)
            editDraft({ mapRole, ...(mapRole === 'obstacle' || mapRole === 'barrier' ? { terrain: 'wall' }
              : mapRole === 'opening' || mapRole === 'start' ? { terrain: undefined, symbol: mapRole === 'start' ? 'flag' : 'door' } : {}) })
          }}>
            <ChoiceOption value="">{t('Automática', 'Automatic')}</ChoiceOption>
            {gmMapRoles.filter(role => !artDraft || role === 'obstacle' || role === 'barrier').map((role) => <ChoiceOption key={role} value={role}>{semanticName(role)}</ChoiceOption>)}
          </Selection>
        </ChoiceField>}
        <label className="field">{t('Nota privada do mapa', 'Private map note')}<textarea rows={2} maxLength={gmLimits.description}
          value={editor.draft.notes ?? ''} onChange={(event) => editDraft({ notes: event.currentTarget.value })} /></label>
        </>}
        {editor.publicOnly ? <div className="gm-marker-publication">{publicationFields}</div> : <details className="gm-marker-publication">
          <summary>{t('Apresentação aos jogadores', 'Player display')}</summary>
          {publicationFields}
        </details>}
        {message && <Toast severity="error" onDismiss={() => setMessage('')}>{message}</Toast>}
      </form>
    </PlayDialog>}
    {resizing && <PlayDialog title={t('Tamanho da grade', 'Grid size')} className="gm-refined-dialog" open onClose={() => { setResizing(false); setMessage('') }}
      footer={<button className="button" type="submit" form={`${formId}-size`}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-fields" onSubmit={resize} id={`${formId}-size`}>
        <ChoiceField className="field gm-grid-type" label={t('Tipo de mapa', 'Map type')}>
          <Selection value={gridMode} onChange={(selectedValue) => setGridMode(selectedValue === 'hex' ? 'hex' : 'square')}>
            <ChoiceOption value="square">{t('Combate · Quadrados', 'Combat · Squares')}</ChoiceOption>
            <ChoiceOption value="hex">{t('Jornada · Hexágonos', 'Travel · Hexes')}</ChoiceOption>
          </Selection>
        </ChoiceField>
        <ChoiceField className="field gm-grid-type" label={t('Piso', 'Ground')}>
          <Selection name="surface" defaultValue={encounter.surface ?? ''}>
            <ChoiceOption value="">{t('Liso', 'Plain')}</ChoiceOption>
            {gmSurfaces.map(key => <ChoiceOption key={key} value={key}>{t(...groundNames[key])}</ChoiceOption>)}
          </Selection>
          {encounter.underlay && <small>{t('O mapa de fundo tem prioridade.', 'The uploaded map takes priority.')}</small>}
        </ChoiceField>
        <label className="field">{t('Colunas', 'Columns')}<input required type="number" name="columns"
          min={gmLimits.minGrid} max={gmLimits.maxGrid} defaultValue={encounter.columns} /></label>
        <label className="field">{t('Linhas', 'Rows')}<input required type="number" name="rows"
          min={gmLimits.minGrid} max={gmLimits.maxGrid} defaultValue={encounter.rows} /></label>
        {gridMode === 'hex' && <label className="field gm-grid-type">{t('Tamanho do hex (km)', 'Hex size (km)')}
          <input required type="number" name="hexKm" min=".1" step=".1" max={gmLimits.number} defaultValue={settings.hexKm} />
        </label>}
        {message && <Toast severity="error" onDismiss={() => setMessage('')}>{message}</Toast>}
      </form>
    </PlayDialog>}
  </section>
    {underlayOpen && <GmMapUnderlayDialog encounter={encounter} close={() => setUnderlayOpen(false)} save={saveUnderlay}
      mapLibrary={mapLibrary} mapAssetInUse={mapAssetInUse} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset} />}
    {areaEditor && <GmAreaEditor key={areaEditor.id} initial={areaEditor} columns={encounter.columns} rows={encounter.rows}
      close={() => setAreaEditor(undefined)} save={saveArea} />}
  </>
}
