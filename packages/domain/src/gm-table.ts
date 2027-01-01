import { extraTargetFocus } from './spell-calculator'
import {validCivilian,type Civilian} from './gm-civilian'
import { winterProtection } from './gm-winter'
import { validAtmosphere, type Atmosphere } from './gm-atmosphere'
import { deathStyles, resolveEnemyDeath, type DeathStyle } from './gm-remains'
import { discoveryLimit, syncDiscoveryHosts, validDiscovery } from './gm-discovery-state'
import type { GmDiscovery } from './gm-discovery-state'
import { isScenery } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import { statusRules } from '@vagabond/rulebook/status'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { sessionCriteria } from '@vagabond/rulebook/session-xp'
import type { SessionCriterion } from '@vagabond/rulebook/session-xp'
import { ancestryAppearances } from './ancestry-appearance'
import { itemById, metalById } from './gear'
import { heldProp } from './sprite'
import type { GmHeroCombat } from './gm-hero-combat'
import type { GmResolutionDraft, GmResolutionReceipt } from './gm-resolution'
import { gmFacings, gmMoveTo } from './gm-facing'
import type { GmFacing } from './gm-facing'
import { gmValidFootprint } from './gm-footprint'
import type { GmFootprintDefinition } from './gm-footprint'
import { gmCreatureSpeeds, gmMovementModes } from './gm-speed'
import { gmDruidDamageTypes, gmDruidProfile } from './gm-druid'
import type { GmMovementMode } from './gm-speed'
export { gmMovementModes } from './gm-speed'
export type { GmMovementMode } from './gm-speed'

export const gmRounds = ['round', 'scene', 'shift'] as const
export const tokenKinds = ['hero', 'enemy', 'npc', 'object'] as const
export const tokenSymbols = [
  'initials', 'shield', 'sword', 'skull', 'star', 'person', 'box', 'flag', 'gem', 'wall', 'door',
  'compass', 'pickaxe', 'leaf', 'clover', 'flame', 'moon', 'axe', 'feather', 'mountain', 'paw', 'sparkles', 'sun',
  'lightbulb', 'wind', 'eye', 'biceps', 'waves', 'snowflake', 'zap', 'droplet', 'cloud', 'rabbit', 'cat', 'brick-wall', 'masks', 'horseshoe',
] as const
export const tokenColors = [
  'green', 'red', 'blue', 'purple', 'amber', 'ink', 'teal', 'rose', 'copper', 'olive', 'gold',
  'cyan', 'walnut', 'navy', 'fuchsia', 'steel', 'indigo', 'berry', 'ocher',
] as const

const classColors = new Map(Object.entries<typeof tokenColors[number]>({
  alchemist: 'teal', barbarian: 'red', bard: 'berry', dancer: 'rose', druid: 'green', fighter: 'blue',
  gunslinger: 'copper', hunter: 'olive', luminary: 'gold', magus: 'cyan', merchant: 'amber', pugilist: 'walnut',
  revelator: 'navy', rogue: 'ink', sorcerer: 'fuchsia', vanguard: 'steel', witch: 'purple', wizard: 'indigo', jester: 'ocher',
}))
export function gmHeroAppearance(classId?: string, ancestryId?: string): Pick<GmHero, 'color' | 'symbol'> {
  return { color: classColors.get(classId ?? '') ?? 'blue', symbol: ancestryAppearances.get(ancestryId ?? '')?.symbol ?? 'initials' }
}

export type GmCondition = keyof typeof statusRules
export type GmCounter = { id: number; name: string; value: number; max?: number }
type GmPublication = { visible?: boolean; name?: string; showName?: boolean; showHealth?: boolean; showConditions?: boolean; showEffects?: boolean; showTerrain?: boolean }
export const gmOverlayTools = ['aura', 'cone', 'line', 'cube', 'sphere', 'glyph'] as const
export type GmOverlay = {
  id: number; tool: typeof gmOverlayTools[number]; origin: { x: number; y: number }; end?: { x: number; y: number }
  sourceToken?: number; wall?: true; steps: number; widthSteps: number; heightSteps: number; name: string; color: typeof tokenColors[number]
  opacity: number; notes?: string; public?: boolean
}
export type GmAreaGeometry = Pick<GmOverlay, 'sourceToken' | 'wall' | 'tool' | 'origin' | 'end' | 'steps' | 'widthSteps' | 'heightSteps'>
export type GmGridStyle = { visible?: boolean; color?: string; opacity?: number }
export type GmEnemy = {
  remains?: DeathStyle
  id: number
  name: string
  profileId?: string
  namedId?: string
  weapon?: string
  brokenWeapon?: string
  undead?: true
  variant?: number
  goblinRole?: 'warrior' | 'mage'
  split?: true
  hp: number
  maxHp: number
  armor: number | null
  morale: number | null
  attacks: string
  conditions: GmCondition[]
  notes?: string
  civilian?: Civilian
  kind?: 'enemy' | 'npc'
  color?: GmToken['color']
  symbol?: GmToken['symbol']
  group?: string
  counters?: GmCounter[]
  recharges?: { action: string; die: GmCountdownFace | null; lastRoll?: number }[]
  dailyUses?: { action: string; spent: number }[]
  reinforcementTable?: string[]
  effects?: GmTimedEffect[]
  winter?: { occupied?: boolean; covered?: boolean; sunlight?: boolean; arms?: number[]; song?: boolean; darkness?: boolean; ink?: boolean }
  /** Speak can only give a nonverbal creature a voice once. */
  grantedSpeech?: true
  conjured?: { caster: number; source: number; difficulty: number; spell: 'beast' | 'raise' | 'hand' | 'animate'
    object?: { owner: number; item: string; metal?: string; copy: number }; rider?: number; round?: number; commanded?: number; moved?: number; acted?: number; dealtDamage?: number }
  raisedBy?: number
  morphed?: Pick<GmEnemy, 'profileId' | 'variant' | 'armor' | 'goblinRole' | 'split' | 'attacks'> & { marker?: GmDruidMarker }
  moraleLeader?: boolean
  pendingResolution?: GmResolutionDraft
  lastResolution?: GmResolutionReceipt
}
export type GmHero = {
  gaseous?: true
  potionResistances?: ('fire' | 'cold' | 'shock')[]
  id: number; name: string; ancestry: string; heroClass: string; notes: string; archived: boolean
  hp: number | null; maxHp: number | null; armor: number | null; level: number | null; speed: number | null
  mana?: number | null; maxMana?: number | null; travelSpeed?: number | null
  saves: { fortitude: number | null; reflex: number | null; will: number | null }
  conditions: GmCondition[]; color: GmToken['color']; symbol: GmToken['symbol']
  group?: string; counters?: GmCounter[]; cloudHeroId?: string; combat?: GmHeroCombat; effects?: GmTimedEffect[]
  forceOfNature?: { sessionId: number; shift: number }
}
export type GmLink = { type: 'hero' | 'creature'; id: number }
export const gmDisplacements = ['tactical', 'reposition', 'forced', 'teleport'] as const
export const gmSizes = ['small', 'medium', 'large', 'huge', 'giant', 'colossal'] as const
export type GmSize = typeof gmSizes[number]
export const gmSides = ['party', 'opposition', 'neutral'] as const
export const gmSurfaces = ['grass', 'dirt', 'stone', 'cobblestone', 'wood', 'water', 'sand', 'snow', 'frost', 'sea', 'planks', 'ice'] as const
export type GmSurface = typeof gmSurfaces[number]
export const gmTerrainTypes = ['wall', 'difficult', 'magical', 'climb', 'water'] as const
export const gmMapRoles = ['barrier', 'obstacle', 'opening', 'start'] as const
export const gmOutcomes = ['pass', 'fail', 'critical'] as const
export const gmDefenses = ['save', 'guard', 'manual'] as const
export const gmCountdownFaces = [4, 6, 8, 10, 12] as const
export type GmCountdownFace = typeof gmCountdownFaces[number]
export const gmEffectTimings = ['round', 'turn-start', 'turn-end', 'scene', 'shift', 'minute', 'hour', 'day', 'manual'] as const
export type GmEffectTiming = typeof gmEffectTimings[number]
export type GmMirage = { image: 'chest' | 'barrel' | 'crate'; sound: 'silent' | 'coins' | 'knocking' }
export function validMirage(value: unknown): value is GmMirage {
  return record(value) && (value.image === 'chest' || value.image === 'barrel' || value.image === 'crate')
    && (value.sound === 'silent' || value.sound === 'coins' || value.sound === 'knocking')
}
export type GmSpellZone = { id: number; caster: number; kind: 'gas' | 'shade' | 'fog' | 'erupt' | 'goop' | 'sprout' | 'adhere' | 'water' | 'portal' | 'mirage'; mirage?: GmMirage & { witnesses: number[] }; portalSource?: number; adhesiveLevel?: number; vines?: { source: number; escaped: number[] }; critical?: true; scenes?: number; side?: number; duration: 'round' | 'hour' | 'focus' | 'permanent';
  cells: GmOverlay['origin'][]; visibleCells?: GmOverlay['origin'][] }
export type GmTimedEffect = { id: number; castHD?: number; name: string; condition?: GmCondition; endsCondition?: boolean;
  timing: GmEffectTiming; die?: GmCountdownFace; remaining?: number; lastRoll?: number; burnSource?: number; burnCaster?: true;
  sicknessDamage?: { interval: 1 | 6; untilRoll: number; poison?: true; countdownOnly?: true; paralysis?: boolean };
  immunities?: GmCondition[]; speedPenalty?: number; gasCloud?: true; fieldContact?: { zone: number; caster: number; die?: 6 | 8 }; frostburn?: true; wardCaster?: number; blinkCaster?: number; fadeCaster?: number; charmCaster?: number; continualCharm?: true;
  sourceFeature?: 'step-up' | 'resolve' | 'valor' | 'inspiration'; featureOwner?: number
  restraintSource?: { enemy: number; reach: number }; webSource?: number }
export type GmMoraleRecord = { group: string; checked: string[]; passes: number;
  last?: { roll?: number; leader?: string; target: number; passed: boolean; round: number } }
export type GmMovementLog = {
  origin: { x: number; y: number }; traveled: number; spent: number; extra: number; enabled: boolean
  center?: { x: number; y: number }
  displacement: typeof gmDisplacements[number]; dazedAction?: boolean; adhesiveAction?: true; forfeited?: true
}
import {validSources,isLightId} from './light-items'
import type {GmLightSource} from './light-items'
export type GmToken = {
  grapple?: { by: number; wielded?: true; imposed?: true }
  windowLight?: boolean
  lights?: GmLightSource[]
  id: number
  name: string
  kind: typeof tokenKinds[number]
  symbol: typeof tokenSymbols[number]
  color: typeof tokenColors[number]
  enemyId?: number
  heroId?: number
  width?: number
  height?: number
  footprint?: GmFootprintDefinition
  publication?: GmPublication
  notes?: string
  shape?: 'circle' | 'square' | 'diamond'
  scenery?: GmSceneryId
  mirrored?: boolean
  surface?: GmSurface
  terrain?: typeof gmTerrainTypes[number]
  leyline?: true
  waterUntilRound?: number
  spellIce?: { hp: number; untilRound: number; concentrated?: true }
  doorway?: 'arch' | 'gate' | 'timber'
  door?: 'open' | 'closed' | 'locked'
  doorDurability?: { hp: number; armor: number }
  spiderWeb?: { hp: number } & ({ hero: number; enemy?: never } | { enemy: number; hero?: never })
  mapRole?: typeof gmMapRoles[number]
  size?: GmSize
  side?: typeof gmSides[number]
  allowPassage?: boolean
  facing?: GmFacing
  movementSpeed?: number
  speeds?: Partial<Record<GmMovementMode, number>>
  biteSpent?: true
  movedUntracked?: true
  sneakSpent?: true
  surgeRound?: number
  quickeningRound?: number
  markedEnemy?: number
  lastActivation?: {id:string;round:number;targets:number[]}
  spellFocus?: {spell:string; mode:'damage'|'effect'|'both'; glyph?:number; holder?:number; weapon?:string
    aura?:{deliverySteps:number; damageSteps:number; effectSteps:number; paidRound?:number; wardTargets?:number[]; contested?:boolean}}[]
  forged?: { item: string; caster: number; round?: number }
  pieces?: { item: string; metal?: string }
  levitating?: number
  shrunk?: GmDruidMarker & { dx: number; dy: number; compressed?: true }
  movementMode?: GmMovementMode
  movement?: GmMovementLog
  x: number
  y: number
}
// Unlabelled scenery on a rendered floor is the diorama backdrop. Private
// markers, annotations, custom underlays and deployment flags remain opt-in.
export function gmBackdrop(token: Partial<GmToken>, board: Pick<GmEncounter,'surface'|'underlay'>) {
  return !!board.surface && !board.underlay && token.kind === 'object' && !token.name?.trim() &&
    !token.notes && !token.spellIce && token.mapRole !== 'start' &&
    !!(token.surface || token.scenery || token.doorway || token.symbol === 'wall' || token.symbol === 'door')
}

export function gmMarkerIsPublic(token: Partial<GmToken>, backdrop = false) {
  return token.publication?.visible ?? (token.heroId !== undefined || token.kind === 'enemy' || backdrop)
}

export type GmClock = { id: number; name: string; segments: number; filled: number; consequence: string; description?: string; archived?: boolean; public?: boolean }
export type GmMapAsset = { id: string; name: string; src: string }
export type GmUnderlay = { src: string; x: number; y: number; width: number; height: number; scale: number; assetId?: string; locked?: boolean }
export const gmUnderlayLimits = { dataLength: 640_000, minScale: 10, maxScale: 500, extent: 31 }
export type GmGrid = { mode: 'square' | 'hex'; hexKm: number }
export const defaultGmGrid: GmGrid = { mode: 'square', hexKm: 10 }
export type GmDruidMarker = Pick<GmToken, 'width' | 'height' | 'footprint' | 'size' | 'shape' | 'facing' | 'movementMode'>
export type GmDruidForm = {
  heroId: number; profileId: string; variant: number; ownActions?: boolean; continual?: boolean
  originalMarker?: GmDruidMarker
  centerOffset?: { x: number; y: number }
}
export type GmDruidChoice = Omit<GmDruidForm, 'heroId' | 'originalMarker' | 'centerOffset'> & { upcast?: number }
import { hexTargetMaxLength } from './hex'
import { validRelief,validLighting,upgradeRelief } from './gm-relief'
import type { GmLighting,GmRelief } from './gm-relief'
export type GmEncounterState = {
  relief?: GmRelief
  lighting?: GmLighting
  columns: number
  rows: number
  underlay?: GmUnderlay
  grid?: GmGrid
  gridStyle?: GmGridStyle
  surface?: GmSurface
  overlays?: GmOverlay[]
  discoveries?: GmDiscovery[]
  acted?: { heroIds: number[]; enemyIds: number[] }
  clocks?: GmClock[]
  counters?: GmCounter[]
  time: Record<typeof gmRounds[number], number>
  tacticalOff?: boolean
  trackTurns?: boolean
  moraleRecords?: GmMoraleRecord[]
  enemies: GmEnemy[]
  tokens: GmToken[]
  heroIds: number[]
  atmosphere?: Atmosphere
  weather?: { publicShelter?:boolean; snow?: boolean; rain?: boolean; fog?: boolean; sheltered?: GmOverlay['origin'][] }
  spellZones?: GmSpellZone[]
  druidForms?: GmDruidForm[]
  hexes?: { heroId: number; enemyId: number | null; spells: string[] }[]
}
export type GmEncounter = GmEncounterState & { id: number; name: string; notes: string; prepared?: GmEncounterState }
type GmHeroXp = { id: number; answers: SessionCriterion[] }
export type GmSession = {
  id: number; name: string; notes: string; activeEncounter: number; nextEncounterId: number; encounters: GmEncounter[]
  clocks: GmClock[]; counters?: GmCounter[]; time: GmEncounterState['time']
  xpAnswers?: GmHeroXp[]
}
export type GmTable = { activeSession: number; sessions: GmSession[]; heroes: GmHero[]; clocks: GmClock[]; notes: string;
  mapLibrary?: GmMapAsset[]; favorites?: string[] }
export type EncounterEdit = (change: (encounter: GmEncounter) => GmEncounter, undoable?: boolean, label?: string) => void

export const gmLimits = {
  sessions: 100, encounters: 100, enemies: 150, tokens: 200, clocks: 40, heroes: 100, overlays: 80, counters: 24, maps: 80,
  name: 90, notes: 60_000, description: 8_000, segments: 24,
  minGrid: 4, maxGrid: 30, number: 10_000, favorites: 50,
}

export function nextGmId(items: readonly { id: number }[]) {
  const taken = new Set(items.map(({ id }) => id))
  let id = items.length + 1
  while (taken.has(id)) id++
  return id
}

export const newEncounter = (id: number, name = ''): GmEncounter => ({
  id, name, columns: 12, rows: 9, time: { round: 0, scene: 0, shift: 0 },
  enemies: [], tokens: [], heroIds: [], notes: '',
})
export const newSession = (id: number, name = ''): GmSession => ({
  id, name, notes: '', activeEncounter: 1, nextEncounterId: 2, encounters: [newEncounter(1)], clocks: [], time: { round: 0, scene: 0, shift: 0 },
})
export const initialGmTable = (): GmTable => ({ activeSession: 1, sessions: [newSession(1)], heroes: [], clocks: [], notes: '' })
export const currentGmSession = (table: GmTable) => table.sessions.find(({ id }) => id === table.activeSession)!
export const currentGmEncounter = (session: GmSession) => session.encounters.find(({ id }) => id === session.activeEncounter)!

export function setGmSessionXpAnswer(session: GmSession, heroId: number, criterion: SessionCriterion, checked: boolean): GmSession {
  const rows = session.xpAnswers ?? []
  const previous = rows.find(({ id }) => id === heroId)
  const answers = previous?.answers ?? []
  if (answers.includes(criterion) === checked) return session
  const next = checked ? [...answers, criterion] : answers.filter((answer) => answer !== criterion)
  const remaining = rows.filter(({ id }) => id !== heroId)
  if (next.length) remaining.push({ id: heroId, answers: next })
  return { ...session, xpAnswers: remaining.length ? remaining : undefined }
}

export function patchGmSession(table: GmTable, id: number, apply: (session: GmSession) => GmSession) {
  const session = table.sessions.find((item) => item.id === id)
  if (!session) return table
  const next = apply(session)
  return next === session ? table : { ...table, sessions: table.sessions.map((item) => item === session ? next : item) }
}

// A saved aura belongs to its source. Drop it on removal so a reused
// marker ID can never inherit a different participant's effect.
function followAuras(board: GmEncounter) {
  if (!board.overlays?.some(area => area.sourceToken !== undefined)) return board
  const markers = new Map(board.tokens.map(token => [token.id, token]))
  const overlays = board.overlays.flatMap(area => {
    if (area.sourceToken === undefined) return [area]
    const source = markers.get(area.sourceToken)
    if (!source || source.kind === 'object') return []
    if (area.origin.x === source.x && area.origin.y === source.y) return [area]
    return [{ ...area, origin: { x:source.x, y:source.y } }]
  })
  return overlays.length === board.overlays.length && overlays.every((area,i) => area === board.overlays![i])
    ? board : { ...board, overlays }
}

export function patchGmEncounter(table: GmTable, sessionId: number, encounterId: number, apply: (encounter: GmEncounter) => GmEncounter) {
  return patchGmSession(table, sessionId, (session) => {
    const encounter = session.encounters.find(({ id }) => id === encounterId)
    if (!encounter) return session
    const next = followAuras(syncDiscoveryHosts(apply(encounter)))
    return next === encounter ? session : { ...session, encounters: session.encounters.map((item) => item === encounter ? next : item) }
  })
}

export function patchGmEnemy(encounter: GmEncounter, id: number, apply: (enemy: GmEnemy) => GmEnemy) {
  const enemy = encounter.enemies.find((item) => item.id === id)
  if (!enemy) return encounter
  const updated = apply(enemy)
  const changed = updated.hp===0 && winterProtection(encounter,enemy) ? {...updated,hp:1,remains:undefined} : updated
  const next = changed.hp > 0 && changed.remains ? { ...changed, remains: undefined } : changed
  return next === enemy ? encounter : { ...encounter, enemies: encounter.enemies.map((item) => item === enemy ? next : item) }
}

export function removeGmEnemy(encounter: GmEncounter, id: number): GmEncounter {
  return { ...encounter, enemies: encounter.enemies.filter(enemy => enemy.id !== id),
    tokens: encounter.tokens.filter(token => token.enemyId !== id).map(token => token.markedEnemy === id ? {...token,markedEnemy:undefined} : token),
    hexes: encounter.hexes?.map(hex => hex.enemyId === id ? { ...hex, enemyId: null, spells: [] } : hex),
    acted: encounter.acted && { ...encounter.acted, enemyIds: encounter.acted.enemyIds.filter(enemy => enemy !== id) } }
}

export function changeEnemyHp(encounter: GmEncounter, id: number, change: number) {
  if (!Number.isSafeInteger(change)) return encounter
  return patchGmEnemy(encounter, id, (enemy) => {
    const floor = enemy.profileId==='titio-quebra-nozes' && enemy.hp>0 && !enemy.winter?.sunlight ? 1 : 0
    const hp = Math.min(enemy.maxHp, Math.max(floor, enemy.hp + change))
    return enemy.hp === hp ? enemy : resolveEnemyDeath(enemy, { ...enemy, hp })
  })
}

export function toggleGmActed(encounter: GmEncounter, group: 'heroIds' | 'enemyIds', id: number): GmEncounter {
  const prior = encounter.acted ?? { heroIds: [], enemyIds: [] }
  const list = prior[group]
  const next = list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]
  return { ...encounter, acted: { ...prior, [group]: next } }
}

export function encounterSnapshot({ id: _id, name: _name, notes: _notes, prepared: _prepared, ...state }: GmEncounter): GmEncounterState {
  return state
}

export function restoreEncounterSnapshot(encounter: GmEncounter, state: GmEncounterState): GmEncounter {
  return { ...state, id: encounter.id, name: encounter.name, notes: encounter.notes, prepared: encounter.prepared }
}

export function canPlaceToken(encounter: Pick<GmEncounterState, 'columns' | 'rows'>, x: number, y: number) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < encounter.columns && y < encounter.rows
}

export function moveGmToken(encounter: GmEncounter, id: number, x: number, y: number) {
  const token = encounter.tokens.find((item) => item.id === id)
  if (!token || token.x === x && token.y === y || !canPlaceToken(encounter, x, y) ||
    !canPlaceToken(encounter, x + (token.width ?? 1) - 1, y + (token.height ?? 1) - 1)) return encounter
  return { ...encounter, tokens: encounter.tokens.map((item) => item === token ? (encounter.grid?.mode === 'hex' ? { ...token, x, y } : gmMoveTo(token, { x, y })) : item) }
}

export function linkedToken(encounter: GmEncounter, link: GmLink) {
  return encounter.tokens.find((token) => link.type === 'hero' ? token.heroId === link.id : token.enemyId === link.id)
}

export function gmInitialFacing(kind: GmToken['kind'], profileId?: string): GmToken['facing'] {
  if (kind === 'object') return undefined
  return kind === 'enemy' && profileId !== 'grim-reaper' ? 'west' : 'east'
}

export function gmInitialMovement(profile?: Pick<GmEnemy, 'profileId' | 'variant'>) {
  const speed = gmEncounterCreatureById.get(profile?.profileId ?? '')?.stats.Speed
  return speed && gmCreatureSpeeds(speed, profile?.variant).fly ? 'fly' as const : undefined
}

export function placeParticipant(encounter: GmEncounter, link: GmLink, x: number, y: number): GmEncounter {
  if (!canPlaceToken(encounter, x, y) || encounter.tokens.length >= gmLimits.tokens || linkedToken(encounter, link)) return encounter
  const hero = link.type === 'hero'
  const creature = hero ? undefined : encounter.enemies.find(({ id }) => id === link.id)
  if (hero ? !encounter.heroIds.includes(link.id) : !creature) return encounter
  const kind = hero ? 'hero' : creature?.kind ?? 'enemy'
  const movementMode = gmInitialMovement(creature ?? encounter.druidForms?.find(form => form.heroId === link.id))
  const references = hero ? { heroId: link.id } : { enemyId: link.id }
  return { ...encounter, tokens: [...encounter.tokens, { id: nextGmId(encounter.tokens), ...references, x, y, ...(movementMode && { movementMode }),
    name: '', kind, facing: gmInitialFacing(kind, creature?.profileId), color: hero ? 'blue' : 'red', symbol: hero ? 'initials' : 'skull' }] }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min = 0, max = gmLimits.number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const text = (value: unknown, max = gmLimits.name): value is string => typeof value === 'string' && value.length <= max
const id = (value: unknown): value is number => integer(value, 1, Number.MAX_SAFE_INTEGER)
const contains = <T>(list: readonly T[], value: unknown): value is T => list.some((item) => item === value)
const nullable = (value: unknown) => value === null || integer(value)
const conditions = (value: unknown) => Array.isArray(value) &&
  value.every((item) => typeof item === 'string' && Object.hasOwn(statusRules, item)) && new Set(value).size === value.length
const optional = (value: unknown, valid: (candidate: unknown) => boolean) => value === undefined || valid(value)
const bool = (value: unknown) => typeof value === 'boolean'
const distance = (value: unknown, min = 0) => typeof value === 'number' && value >= min && value <= gmLimits.number
const ratio = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1
function rows<T extends { id: number }>(value: unknown, max: number, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.length <= max && value.every(check) &&
    new Set(value.map(({ id }) => id)).size === value.length
}
const clock = (value: unknown): value is GmClock => record(value) && id(value.id) && text(value.name) &&
  integer(value.segments, 1, gmLimits.segments) && integer(value.filled, 0, value.segments) &&
  text(value.consequence, gmLimits.description) && optional(value.description, (item) => text(item, gmLimits.description)) &&
  optional(value.archived, bool) && optional(value.public, bool)
const counter = (value: unknown): value is GmCounter => record(value) && id(value.id) && text(value.name) && !!value.name.trim() &&
  integer(value.value) && (value.max === undefined || integer(value.max, value.value))
const counters = (value: unknown) => rows(value, gmLimits.counters, counter)
const group = (value: unknown) => text(value)
const pairedText = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every((part) => text(part, gmLimits.description))
const bilingualNotes = (value: unknown) => Array.isArray(value) && value.length <= 20 && value.every(pairedText)
const boundedList = (value: unknown, limit: number, check: (item: unknown) => boolean) =>
  Array.isArray(value) && value.length <= limit && value.every(check)
const effect = (value: unknown): value is GmTimedEffect => record(value) && id(value.id) && text(value.name) &&
  (!!value.name.trim() || value.condition !== undefined) &&
  contains(gmEffectTimings, value.timing) && optional(value.condition, (item) => typeof item === 'string' && Object.hasOwn(statusRules, item)) &&
  optional(value.castHD, n => integer(n, 0, 1000)) && optional(value.endsCondition, bool) && optional(value.die, (item) => contains(gmCountdownFaces, item)) &&
  optional(value.remaining, (item) => integer(item, 1)) && optional(value.lastRoll, (item) => integer(item, 1, 12)) &&
  optional(value.burnSource, (source) => id(source) && value.condition === 'burning' && value.timing === 'turn-start'
    && contains(gmCountdownFaces, value.die) && value.remaining === undefined) &&
  optional(value.burnCaster, (caster) => caster === true && value.burnSource !== undefined) &&
  optional(value.restraintSource, (source) => record(source) && id(source.enemy) && integer(source.reach, 0)
    && value.condition === 'restrained' && value.timing === 'manual'
    && value.die === undefined && value.remaining === undefined) &&
  optional(value.webSource, (source) => id(source) && value.condition === 'restrained' && value.timing === 'manual'
    && value.restraintSource === undefined && value.die === undefined && value.remaining === undefined) &&
  optional(value.sicknessDamage, (schedule) => record(schedule) && (schedule.interval === 1 || schedule.interval === 6)
    && integer(schedule.untilRoll, 1, schedule.interval) && value.condition === 'sickened' && value.timing === 'round'
    && contains(gmCountdownFaces, value.die) && value.remaining === undefined && optional(schedule.poison, (poison) => poison === true)
    && optional(schedule.countdownOnly, (flag) => flag === true && schedule.poison === true)
    && optional(schedule.paralysis, (flag) => bool(flag) && schedule.countdownOnly === true)) &&
  optional(value.sourceFeature, feature => typeof feature === 'string' && ['step-up','resolve','valor','inspiration'].includes(feature) && id(value.featureOwner) && value.timing === 'round') &&
  optional(value.fadeCaster, source => id(source) && value.condition === 'invisible') &&
  optional(value.continualCharm, flag => flag === true && value.charmCaster !== undefined && value.timing === 'manual') &&
  optional(value.charmCaster, source => id(source) && value.condition === 'charmed') &&
  optional(value.blinkCaster,id) && optional(value.featureOwner,id) && optional(value.frostburn, flag=>flag===true && value.condition==='burning') && optional(value.wardCaster, id) && optional(value.gasCloud, flag => flag === true && value.timing === 'manual') &&
  optional(value.fieldContact, field => record(field) && id(field.zone) && id(field.caster) && value.timing === 'manual' &&
    (value.condition === 'burning' ? field.die === 6 || field.die === 8 : value.condition === 'restrained' && field.die === undefined)) &&
  optional(value.immunities, (items) => value.timing === 'round' && value.remaining === 1 && conditions(items)) &&
  optional(value.speedPenalty, (penalty) => integer(penalty, 1) && value.timing === 'round' &&
    value.remaining === 1 && value.die === undefined && value.condition === undefined)
const effects = (value: unknown) => rows(value, gmLimits.counters, effect)
export const isGmTimedEffects = (value: unknown): value is GmTimedEffect[] => effects(value)
const morale = (value: unknown) => Array.isArray(value) && value.length <= gmLimits.enemies &&
  value.every((item) => record(item) && group(item.group) && Array.isArray(item.checked) && item.checked.length <= gmLimits.enemies * 2 + 5 &&
    item.checked.every((trigger) => text(trigger)) && integer(item.passes, 0, 3) && optional(item.last, (last) => record(last) &&
      optional(last.roll, (roll) => integer(roll, 2, 12)) && optional(last.leader, group) &&
      integer(last.target) && integer(last.round) && bool(last.passed))) && new Set(value.map((item) => item.group)).size === value.length
const signed = (value: unknown) => integer(value, -gmLimits.number)
const resolution = (value: unknown, receipt: boolean) => record(value) && text(value.key) && !!value.key &&
  optional(value.combo, c => record(c) && text(c.source) && !!c.source && Array.isArray(c.steps) &&
    c.steps.length > 0 && c.steps.length <= 33 && c.steps.every(step=>text(step) && !!step) &&
    integer(c.index,0,c.steps.length-1) && c.steps[c.index] === value.action &&
    optional(c.hits, n=>integer(n,0,33)) && optional(c.victim, key=>text(key))) &&
  text(value.action) && !!value.action && contains(gmDefenses, value.defense) && signed(value.modifier) &&
  integer(value.reduction) && text(value.special, gmLimits.description) &&
  optional(value.target, (item) => record(item) && contains(['hero', 'creature', 'marker'], item.type) && id(item.id) && text(item.name)) &&
  [value.outcome, value.secondary].every((item) => optional(item, (outcome) => contains(gmOutcomes, outcome))) &&
  optional(value.bullyGuard, id) &&
  optional(value.roll, (item) => integer(item, 1, 20)) && optional(value.difficulty, signed) && optional(value.guardCrit, (item) => integer(item, 1, 20)) &&
  [value.rawDamage, value.armor, value.damage, value.weakRoll].every((item) => optional(item, integer)) &&
  optional(value.damageType, (item) => contains(gmDruidDamageTypes, item)) && optional(value.damageSpell, (item) => text(item)) && optional(value.relicDamage, bool) &&
  [value.usedLuck, value.registerRecharge, value.flankingBonus].every((item) => optional(item, bool)) &&
  optional(value.condition, (item) => item === 'none' || typeof item === 'string' && Object.hasOwn(statusRules, item)) &&
  (!receipt || integer(value.round) && contains(gmOutcomes, value.confirmedOutcome) && integer(value.confirmedDamage) &&
    optional(value.confirmedCondition, (item) => typeof item === 'string' && Object.hasOwn(statusRules, item)))
export const isGmResolutionDraft = (value: unknown): value is GmResolutionDraft => resolution(value, false)
export const isGmResolutionReceipt = (value: unknown): value is GmResolutionReceipt => resolution(value, true)
const combat = (value: unknown) => record(value) &&
  optional(value.released, rows=>boundedList(rows,200,k=>text(k,256))) &&
  optional(value.weaponMagic, rows=>boundedList(rows,200,w=>record(w)&&text(w.weapon,256)&&
    optional(w.spell,v=>text(v,128))&&optional(w.recall,v=>v==='automatic'||v==='willed'))) &&
  optional(value.brawl, signed) &&
  Array.isArray(value.attacks) && value.attacks.length <= 20 && value.attacks.every((item) => record(item) &&
    Array.isArray(item.names) && item.names.length === 2 && item.names.every((name) => text(name)) &&
    (item.range === null || distance(item.range)) && [item.bite, item.thrown, item.cone, item.cleave, item.grapple].every((flag) => optional(flag, (flag) => flag === true)) &&
    optional(item.weapon,k=>text(k,256)) && optional(item.difficulty, signed) && optional(item.piercing, integer) && optional(item.bonus, signed) &&
    optional(item.metal, v => text(v, 120)) && optional(item.relic, bool) &&
    optional(item.sneak, flag => flag === true) && optional(item.markBenefit, flag => flag === true) &&
    optional(item.defense, signed) && optional(item.ranged, bool) && optional(item.crit, (crit) => integer(crit, 1, 20)) &&
    optional(item.notes, bilingualNotes) && optional(item.restingDamage, damage => text(damage)) && text(item.damage)) &&
  [value.spells, value.perks].every((items) => Array.isArray(items) && items.length <= 200 && items.every((item) => text(item))) &&
  optional(value.castMax, integer) && optional(value.spellBonus, signed) &&
  optional(value.might, integer) && optional(value.studiedDice, count => integer(count, 0, Number.MAX_SAFE_INTEGER)) &&
  optional(value.breathPrepared, bool) && optional(value.handsReady, bool) && optional(value.instrument, bool) &&
  optional(value.heldLights, a=>Array.isArray(a)&&a.length<=6&&a.every(l=>record(l)&&isLightId(l.id)&&['left','right','gear'].some(s=>s===l.slot))) &&
  optional(value.loadout, (slots) => record(slots) && Object.entries(slots).every(([key, item]) =>
    ['left', 'right', 'armor', 'clothing', 'backpack'].includes(key) && optional(item, name => text(name, 256)))) &&
  optional(value.equipment, (items) => Array.isArray(items) && items.every((item) => record(item) &&
    pairedText(item.names) && integer(item.quantity, 1, Number.MAX_SAFE_INTEGER) &&
    optional(item.key, key => text(key, 256)) && optional(item.carried, count => integer(count, 0, Number(item.quantity))))) &&
  Array.isArray(value.modes) && value.modes.length <= gmMovementModes.length && value.modes.every((mode) => contains(gmMovementModes, mode)) &&
  nullable(value.luck) && integer(value.fatigue, 0, 5) && Array.isArray(value.modifiers) && value.modifiers.length <= 100 &&
  value.modifiers.every((item) => record(item) && text(item.kind) && integer(item.amount, -gmLimits.number) && text(item.note, gmLimits.description)) &&
  optional(value.size, (size) => integer(size, 0, 5)) && optional(value.baseSpeed, (speed) => integer(speed, 0, gmLimits.number)) && optional(value.rushBlockedByLoad, bool) &&
  optional(value.immunities, conditions) && optional(value.ignoresReflexHinder, bool) && optional(value.reflexCrit, (item) => integer(item, 1, 20)) &&
  optional(value.damageImmunities, (items) => Array.isArray(items) && items.length <= gmDruidDamageTypes.length
    && items.every((item) => contains(gmDruidDamageTypes, item))) &&
  optional(value.halfDamageType, (item) => contains(['acid', 'cold', 'fire', 'shock'], item)) &&
  optional(value.rageReduction, (item) => item === 1) &&
  optional(value.damageReduction, (item) => record(item) && integer(item.amount, 1, 5)
    && (item.spellId === undefined ? contains(gmDruidDamageTypes, item.type) : text(item.spellId) && item.type === undefined)) &&
  optional(value.saveNotes, (items) => boundedList(items, 100, pairedText))
  && [value.traits, value.features].every((items) => optional(items, (items) =>
    boundedList(items, 100, (item) => record(item) && optional(item.id,text) && pairedText(item.names) && pairedText(item.text))))
  && optional(value.spellCasting, (items) => boundedList(items, 200, (item) =>
    record(item) && text(item.id) && optional(item.deliveryDiscount, integer) && optional(item.temporary, bool) &&
    boundedList(item.checks, 20, (check) => record(check) && pairedText(check.names) &&
      (check.difficulty === null || signed(check.difficulty)) && optional(check.discount, integer))))
  && optional(value.classId, (item) => text(item))
  && optional(value.sneakDice, count => integer(count, 1, 4)) && optional(value.hunter, flag => flag === true)
  && optional(value.hexTarget, item => text(item, hexTargetMaxLength))
  && optional(value.castCheck, (item) => record(item) && signed(item.difficulty) && pairedText(item.names))
const enemy = (value: unknown): value is GmEnemy => record(value) && id(value.id) && text(value.name) &&
  (value.remains === undefined || value.hp === 0 && deathStyles.some(style => style === value.remains)) &&
  (value.profileId === undefined || text(value.profileId, 120)) &&
  optional(value.namedId, (item) => typeof item === 'string' && /^[a-z0-9-]{1,60}$/.test(item)) &&
  optional(value.weapon, (item) => typeof item === 'string' && !!itemById.get(item)?.weapon) &&
  optional(value.brokenWeapon, item => typeof item === 'string' && !itemById.get(item)?.relic && !!itemById.get(item)?.weapon) &&
  optional(value.undead, (item) => item === true) &&
  optional(value.variant, (item) => integer(item, 0, 1)) &&
  optional(value.goblinRole, (item) => value.profileId === 'goblin' && (item === 'warrior' || item === 'mage')) &&
  optional(value.split, (item) => item === true && value.profileId === 'ochre-jelly') &&
  integer(value.maxHp, 1) && integer(value.hp, 0, value.maxHp) &&
  (value.armor === null || integer(value.armor)) && (value.morale === null || integer(value.morale)) &&
  optional(value.civilian,c=>value.kind==='npc' && !value.profileId && validCivilian(c)) &&
  optional(value.winter, w => record(w) && [w.occupied,w.covered,w.sunlight,w.song,w.darkness,w.ink].every(flag=>optional(flag,bool)) &&
    optional(w.arms, arms=>Array.isArray(arms) && arms.every(n=>integer(n,1,value.profileId==='titio-boneco'?4:8)) && new Set(arms).size===arms.length)) &&
  optional(value.morphed, form => record(form) && text(form.profileId,120) && optional(form.variant,n=>integer(n,0,1)) &&
    (form.armor===null || integer(form.armor)) && text(form.attacks,gmLimits.description) &&
    optional(form.goblinRole,r=>form.profileId==='goblin'&&(r==='mage'||r==='warrior')) &&
    optional(form.split,flag=>flag===true&&form.profileId==='ochre-jelly') &&
    optional(form.marker,marker=>record(marker)&&token({...marker,id:1,name:'',kind:'enemy',color:'red',symbol:'skull',x:0,y:0}))) &&
  optional(value.grantedSpeech, v => v === true) &&
  optional(value.conjured, c => record(c) && id(c.caster) && signed(c.difficulty) && integer(c.source)
    && (c.spell === 'beast' || c.spell === 'raise' || c.spell === 'hand' || c.spell === 'animate')
    && (c.spell === 'animate' ? record(c.object) && id(c.object.owner) && id(c.object.copy)
      && typeof c.object.item === 'string' && itemById.has(c.object.item)
      && optional(c.object.metal, m => typeof m === 'string' && metalById.has(m)) : c.object === undefined)
    && optional(c.rider, id) && value.kind === 'npc' && optional(c.round, integer)
    && optional(c.acted, integer) && optional(c.moved, integer) && optional(c.commanded, integer) && optional(c.dealtDamage, integer)) &&
  optional(value.raisedBy, id) && text(value.attacks, gmLimits.description) && conditions(value.conditions) && optional(value.notes, (item) => text(item, gmLimits.description)) &&
  optional(value.kind, (kind) => kind === 'enemy' || kind === 'npc') && optional(value.color, (item) => contains(tokenColors, item)) &&
  optional(value.symbol, (item) => contains(tokenSymbols, item)) && optional(value.group, group) && optional(value.counters, counters) &&
  optional(value.recharges, (items) => Array.isArray(items) && items.length <= 60 &&
    items.every((entry) => record(entry) && text(entry.action) && (entry.die === null || contains(gmCountdownFaces, entry.die)) &&
      optional(entry.lastRoll, (face) => integer(face, 1, 12))) &&
    new Set(items.map((entry) => entry.action)).size === items.length) &&
  optional(value.dailyUses, (items) => Array.isArray(items) && items.length <= 60 &&
    items.every((entry) => record(entry) && text(entry.action) && integer(entry.spent, 1)) &&
    new Set(items.map((entry) => entry.action)).size === items.length) &&
  optional(value.reinforcementTable, (entries) => Array.isArray(entries) && entries.length === 6
    && entries.every((entry) => typeof entry === 'string' && gmEncounterCreatureById.has(entry))) &&
  optional(value.pendingResolution, (item) => resolution(item, false)) && optional(value.lastResolution, (item) => resolution(item, true)) &&
  optional(value.effects, effects) && optional(value.moraleLeader, bool)
export const isGmHero = (value: unknown): value is GmHero => record(value) && id(value.id) && text(value.name) && !!value.name.trim() &&
  optional(value.gaseous, flag => flag === true) &&
  optional(value.potionResistances, types => Array.isArray(types) && types.length <= 3
    && types.every(type => type === 'fire' || type === 'cold' || type === 'shock') && new Set(types).size === types.length) &&
  text(value.ancestry) && text(value.heroClass) && text(value.notes, gmLimits.description) && typeof value.archived === 'boolean' &&
  (value.maxHp === null ? value.hp === null : integer(value.maxHp) && integer(value.hp, 0, value.maxHp)) &&
  (value.maxMana == null ? value.mana == null : integer(value.maxMana) && integer(value.mana, 0, value.maxMana)) &&
  nullable(value.armor) && (value.level === null || integer(value.level, 1)) &&
  (value.speed === null || distance(value.speed)) && (value.travelSpeed == null || distance(value.travelSpeed)) && record(value.saves) &&
  ['fortitude', 'reflex', 'will'].every((key) => {
    const save = (value.saves as Record<string, unknown>)[key]
    return save === null || signed(save)
  }) && conditions(value.conditions) &&
  contains(tokenColors, value.color) && contains(tokenSymbols, value.symbol) && optional(value.group, group) && optional(value.counters, counters) &&
  optional(value.cloudHeroId, (item) => typeof item === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(item)) &&
  optional(value.combat, combat) && optional(value.effects, effects) &&
  optional(value.forceOfNature, (use) => record(use) && id(use.sessionId) && integer(use.shift))
const publication = (value: unknown): value is GmPublication => record(value) && optional(value.name, group) &&
  [value.visible, value.showName, value.showHealth, value.showConditions, value.showEffects, value.showTerrain].every((item) => optional(item, bool))
const movement = (value: unknown) => record(value) && record(value.origin) &&
  integer(value.origin.x, 0, gmLimits.maxGrid - 1) && integer(value.origin.y, 0, gmLimits.maxGrid - 1) &&
  optional(value.center, (center) => record(center) && [center.x, center.y].every((coordinate) =>
    typeof coordinate === 'number' && coordinate >= 0 && coordinate < gmLimits.maxGrid)) &&
  [value.traveled, value.spent].every((item) => typeof item === 'number' && item >= 0 && item <= Number.MAX_SAFE_INTEGER) &&
  distance(value.extra) && bool(value.enabled) &&
  contains(gmDisplacements, value.displacement) && optional(value.dazedAction, bool) && optional(value.adhesiveAction, flag=>flag===true) && optional(value.forfeited, flag=>flag===true)
const token = (value: unknown): value is GmToken => record(value) && id(value.id) && text(value.name) &&
  contains(tokenKinds, value.kind) && contains(tokenSymbols, value.symbol) && contains(tokenColors, value.color) &&
  optional(value.grapple, g => record(g) && id(g.by) && g.by !== value.id && optional(g.wielded, flag => flag === true) && optional(g.imposed, flag => flag === true)) &&
  optional(value.enemyId, id) && optional(value.heroId, id) && !(value.enemyId !== undefined && value.heroId !== undefined) &&
  optional(value.width, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) &&
  optional(value.height, (dimension) => integer(dimension, 1, gmLimits.maxGrid)) && integer(value.x) && integer(value.y) &&
  optional(value.footprint, (footprint) => gmValidFootprint(footprint, Number(value.width ?? 1), Number(value.height ?? 1), gmLimits.maxGrid)) &&
  optional(value.publication, publication) && optional(value.notes, (item) => text(item, gmLimits.description)) &&
  optional(value.shape, (item) => item === 'circle' || item === 'square' || item === 'diamond') &&
  optional(value.scenery, (item) => value.kind === 'object' && isScenery(item) && value.surface === undefined) &&
  optional(value.mirrored, (item) => isScenery(value.scenery) && bool(item)) &&
  optional(value.surface, (item) => value.kind === 'object' && contains(gmSurfaces, item)) &&
  optional(value.terrain, (item) => contains(gmTerrainTypes, item)) &&
  optional(value.leyline, (item) => item === true && value.kind === 'object' && value.terrain === undefined
    && value.enemyId === undefined && value.heroId === undefined && value.door === undefined && value.spellIce === undefined) &&
  optional(value.waterUntilRound, (round) => value.kind === 'object' && value.terrain === 'water' && integer(round, 1)) &&
  optional(value.doorway, style=>value.kind==='object'&&value.symbol==='door'&&(style==='arch'||style==='gate'||style==='timber')) &&
  optional(value.door, (door) => value.kind === 'object' && value.symbol === 'door' && value.heroId === undefined
    && value.enemyId === undefined && (door === 'open' ? value.terrain === undefined
      : (door === 'closed' || door === 'locked') && value.terrain === 'wall')) &&
  optional(value.doorDurability, (durability) => (value.door === 'closed' || value.door === 'locked') && record(durability)
    && integer(durability.hp, 1, 1000) && integer(durability.armor, 0, 6)) &&
  optional(value.spiderWeb, (web) => record(web) && integer(web.hp, 1, 4) && value.kind === 'object'
    && (id(web.hero) && web.enemy === undefined || id(web.enemy) && web.hero === undefined)
    && value.terrain === 'difficult' && value.heroId === undefined && value.enemyId === undefined && value.door === undefined
    && value.spellIce === undefined && (value.width ?? 1) === 1 && (value.height ?? 1) === 1 && value.footprint === undefined) &&
  optional(value.spellIce, (ice) => record(ice) && value.kind === 'object' && value.terrain === 'wall'
    && integer(ice.hp, 1, 4) && integer(ice.untilRound, 1) && optional(ice.concentrated, (item) => item === true)
    && (value.width ?? 1) === 1 && (value.height ?? 1) === 1
    && value.footprint === undefined && value.heroId === undefined && value.enemyId === undefined) &&
  optional(value.mapRole, (item) => contains(gmMapRoles, item)) &&
  optional(value.size, (item) => contains(gmSizes, item)) && optional(value.side, (item) => contains(gmSides, item)) &&
  optional(value.allowPassage, bool) &&
  optional(value.windowLight, item => value.kind === 'object' && bool(item)) &&
  optional(value.lights,validSources) && optional(value.facing, (item) => contains(gmFacings, item)) && optional(value.movementSpeed, distance) &&
  optional(value.speeds, (speeds) => record(speeds) && Object.entries(speeds).every(([mode, speed]) => contains(gmMovementModes, mode) && distance(speed))) &&
  optional(value.markedEnemy, id) && optional(value.sneakSpent, flag => flag === true) && optional(value.movedUntracked, flag=>flag===true) &&
  optional(value.spellFocus, list=>Array.isArray(list) && list.length<=gmLimits.counters && list.every(item=>record(item) &&
    text(item.spell) && (item.mode==='damage' || item.mode==='effect' || item.mode==='both') && optional(item.glyph,id) &&
    optional(item.aura, aura=>record(aura) && item.glyph===undefined && item.holder===undefined && optional(aura.paidRound,integer) &&
      optional(aura.contested, bool) &&
      optional(aura.wardTargets, targets=>typeof item.spell === 'string' && extraTargetFocus(item.spell) && Array.isArray(targets) && targets.length<=gmLimits.tokens && targets.every(id)) &&
      [aura.deliverySteps,aura.damageSteps,aura.effectSteps].every(step=>integer(step) && step>=0 && step<=99)) &&
    (item.holder===undefined && item.weapon===undefined || item.glyph===undefined && id(item.holder) && text(item.weapon)))) &&
  optional(value.lastActivation, item => record(item) && text(item.id) && integer(item.round) &&
    Array.isArray(item.targets) && item.targets.length>0 && item.targets.length<=gmLimits.tokens && item.targets.every(id)) &&
  optional(value.surgeRound, integer) && optional(value.quickeningRound, integer) &&
  optional(value.forged, p => value.kind === 'object' && record(p) && text(p.item) && id(p.caster) && optional(p.round, id)) &&
  optional(value.pieces, p => value.kind === 'object' && record(p) && text(p.item) && optional(p.metal, m => text(m))) &&
  optional(value.shrunk, m => record(m) && m.shrunk === undefined && optional(m.compressed, flag => flag === true) && integer(m.dx, -6, 6) && integer(m.dy, -6, 6)
    && token({ ...m, id: 1, name: '', kind: 'enemy', color: 'red', symbol: 'skull', x: 0, y: 0 })) &&
  optional(value.biteSpent, flag => flag === true) && optional(value.levitating, feet => feet === 1 || integer(feet, 5, 90) && Number(feet) % 5 === 0) && optional(value.movementMode, (mode) => contains(gmMovementModes, mode)) && optional(value.movement, movement)

const assetId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
export const isGmMapImage = (value: unknown): value is string => text(value, gmUnderlayLimits.dataLength) &&
  /^(?:data:image\/png;base64,iVBORw0KGgo|data:image\/jpeg;base64,\/9j\/|data:image\/webp;base64,UklGR)[A-Za-z0-9+/]*={0,2}$/.test(value)
const underlay = (value: unknown): value is GmUnderlay => record(value) && isGmMapImage(value.src) &&
  optional(value.assetId, assetId) && optional(value.locked, bool) &&
  [value.x, value.y].every((position) => typeof position === 'number' && Math.abs(position) <= gmUnderlayLimits.extent * gmUnderlayLimits.maxScale / 100) &&
  [value.width, value.height].every((size) => typeof size === 'number' && size > 0 && size <= gmUnderlayLimits.extent) &&
  integer(value.scale, gmUnderlayLimits.minScale, gmUnderlayLimits.maxScale)
const grid = (value: unknown): value is GmGrid => record(value) && (value.mode === 'square' || value.mode === 'hex') && distance(value.hexKm, .1)
const gridStyle = (value: unknown): value is GmGridStyle => record(value) && optional(value.visible, bool) &&
  optional(value.color, (color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)) && optional(value.opacity, ratio)

function overlay(value: unknown, columns: number, height: number): value is GmOverlay {
  const point = (entry: unknown): entry is GmOverlay['origin'] => record(entry) && integer(entry.x, 0, columns - 1) && integer(entry.y, 0, height - 1)
  if (!record(value) || !id(value.id) || !contains(gmOverlayTools, value.tool) || !point(value.origin) || !optional(value.end, point) ||
    ![value.steps, value.widthSteps, value.heightSteps].every((steps) => integer(steps, 0, 30))) return false
  if (value.sourceToken !== undefined && (value.tool !== 'aura' || !id(value.sourceToken))) return false
  if (value.wall !== undefined && (value.wall !== true || value.tool !== 'line')) return false
  if ((value.tool === 'cone' || value.tool === 'line') &&
    (!point(value.end) || (value.origin.x === value.end.x && value.origin.y === value.end.y))) return false
  return text(value.name) && contains(tokenColors, value.color) && ratio(value.opacity) && optional(value.public, bool) &&
    optional(value.notes, (item) => text(item, gmLimits.description))
}

function encounterState(value: unknown): value is GmEncounterState {
  if (!record(value) || !integer(value.columns, gmLimits.minGrid, gmLimits.maxGrid) ||
    !integer(value.rows, gmLimits.minGrid, gmLimits.maxGrid) ||
    !rows(value.enemies, gmLimits.enemies, enemy) || !rows(value.tokens, gmLimits.tokens, token) ||
    !optional(value.underlay, underlay) || !optional(value.grid, grid) || !optional(value.gridStyle, gridStyle) ||
    !optional(value.surface, (item) => contains(gmSurfaces, item)) ||
    !optional(value.lighting, l=>validLighting(l,value.columns,value.rows)) || !optional(value.relief,item=>validRelief(item,value.columns,value.rows)) ||
    !optional(value.counters, counters) || !optional(value.clocks, (items) => rows(items, gmLimits.clocks, clock))) return false
  const { columns, rows: height, enemies, tokens, time } = value
  if (!optional(value.discoveries, (items) => rows(items, discoveryLimit, (item): item is GmDiscovery => validDiscovery(item, columns, height)))) return false
  if (!optional(value.overlays, (items) => rows(items, gmLimits.overlays, (item): item is GmOverlay => overlay(item, columns, height)))) return false
  const validCells = (cells: unknown) => boundedList(cells, columns * height, p => record(p) && integer(p.x,0,columns-1) && integer(p.y,0,height-1))
  if (!optional(value.atmosphere,validAtmosphere)) return false
  if (!optional(value.weather,w=>record(w) && optional(w.publicShelter,bool) && optional(w.snow,bool) && optional(w.rain,bool) && optional(w.fog,bool) && optional(w.sheltered,validCells))) return false
  if (!optional(value.spellZones, zones => rows(zones, gmLimits.overlays, (zone): zone is GmSpellZone =>
    record(zone) && id(zone.id) && id(zone.caster) &&
      optional(zone.scenes, n => zone.kind === 'gas' && zone.duration === 'hour' && integer(n, 1, 6)) &&
      (zone.kind === 'mirage' ? record(zone.mirage) && boundedList(zone.mirage.witnesses, gmLimits.enemies, id) &&
        validMirage(zone.mirage) && Array.isArray(zone.cells) && zone.cells.length === 1 &&
        (zone.duration === 'focus' || zone.duration === 'round') : zone.mirage === undefined) &&
      optional(zone.portalSource, s => zone.kind === 'portal' && integer(s, 0)) &&
      (zone.kind === 'adhere' ? integer(zone.adhesiveLevel, 1) && (zone.duration === 'focus' || zone.duration === 'round') : zone.adhesiveLevel === undefined) &&
      optional(zone.critical, flag => (zone.kind === 'adhere' || zone.kind === 'erupt' || zone.kind === 'goop') && flag === true) &&
      (zone.kind === 'sprout' ? record(zone.vines) && integer(zone.vines.source, 0) &&
        boundedList(zone.vines.escaped, gmLimits.tokens, id) && (zone.duration === 'round' || zone.duration === 'focus') : zone.vines === undefined) &&
      (zone.kind === 'mirage' || zone.kind === 'adhere' || zone.kind === 'sprout' || zone.kind === 'erupt' || zone.kind === 'goop' || zone.kind === 'shade' || zone.kind === 'fog' || zone.kind === 'gas' || zone.kind === 'water' ||
      zone.kind === 'portal' && Array.isArray(zone.cells) && zone.cells.length===2 && integer(zone.side,1,Math.min(columns,height)) &&
      zone.cells.every(cell=>record(cell) && integer(cell.x,0,columns-Number(zone.side)) && integer(cell.y,0,height-Number(zone.side))) &&
      (zone.duration==='focus' || zone.duration==='round')) &&
    ['round','hour','focus','permanent'].includes(String(zone.duration)) && validCells(zone.cells) && optional(zone.visibleCells, validCells)))) return false
  const links = tokens.flatMap(({ enemyId }) => enemyId === undefined ? [] : [enemyId])
  const heroLinks = tokens.flatMap(({ heroId }) => heroId === undefined ? [] : [heroId])
  const heroIds = value.heroIds ?? []
  const linkedIds = (entries: unknown, allowed: unknown) => Array.isArray(entries) && Array.isArray(allowed) &&
    entries.every((entry) => allowed.includes(entry)) && new Set(entries).size === entries.length
  const grips = tokens.flatMap(t => t.grapple ? [t.grapple.by] : [])
  if (new Set(grips).size !== grips.length || tokens.some(t => t.grapple && (
    t.enemyId === undefined && t.heroId === undefined || !tokens.some(p => p.id === t.grapple?.by && (p.heroId !== undefined || !t.grapple?.wielded && p.enemyId !== undefined) && !p.grapple)))) return false
  return tokens.every((item) => item.x + (item.width ?? 1) <= columns && item.y + (item.height ?? 1) <= height) &&
    tokens.every((item) => item.heroId !== undefined ? item.kind === 'hero' : item.enemyId === undefined ||
      enemies.some((entry) => entry.id === item.enemyId && (entry.kind ?? 'enemy') === item.kind)) &&
    new Set(links).size === links.length && links.every((link) => enemies.some(({ id }) => id === link)) &&
    Array.isArray(heroIds) && heroIds.length <= gmLimits.heroes && heroIds.every(id) && new Set(heroIds).size === heroIds.length &&
    new Set(heroLinks).size === heroLinks.length && heroLinks.every((link) => heroIds.includes(link)) &&
    optional(value.hexes, (rows) => Array.isArray(rows) && rows.length <= gmLimits.heroes &&
      new Set(rows.map(row => record(row) && row.heroId)).size === rows.length &&
      rows.every(row => record(row) && id(row.heroId) && heroIds.includes(row.heroId) &&
        (row.enemyId === null || enemies.some(enemy => enemy.id === row.enemyId)) &&
        boundedList(row.spells, 200, spell => text(spell, 128)))) &&
    optional(value.druidForms, (forms) => Array.isArray(forms) && forms.length <= gmLimits.heroes &&
      new Set(forms.map((form) => record(form) && form.heroId)).size === forms.length &&
      forms.every((form) => record(form) && id(form.heroId) && heroIds.includes(form.heroId) && typeof form.profileId === 'string' &&
        typeof form.variant === 'number' && !!gmDruidProfile({ profileId: form.profileId, variant: form.variant }) &&
        optional(form.ownActions, bool) && optional(form.continual, bool) &&
        optional(form.centerOffset, (offset) => record(offset) && [offset.x, offset.y].every((item) =>
          typeof item === 'number' && Math.abs(item) < gmLimits.maxGrid)) &&
        optional(form.originalMarker, (marker) => record(marker) && token({
          ...marker, id: 1, name: '', kind: 'hero', color: 'green', symbol: 'initials', x: 0, y: 0,
        })))) &&
    optional(value.acted, (acted) => record(acted) && linkedIds(acted.heroIds, heroIds) && linkedIds(acted.enemyIds, enemies.map(({ id }) => id))) &&
    optional(value.tacticalOff, bool) && optional(value.trackTurns, bool) && optional(value.moraleRecords, morale) && record(time) && gmRounds.every((unit) => integer(time[unit]))
}
export const isGmEncounter = (value: unknown): value is GmEncounter => record(value) && id(value.id) && text(value.name) &&
  optional(value.notes, (item) => text(item, gmLimits.notes)) &&
  (value.prepared === undefined || encounterState(value.prepared)) && encounterState(value)
const heroXp = (value: unknown): value is GmHeroXp => record(value) && id(value.id) && Array.isArray(value.answers) &&
  value.answers.length > 0 && value.answers.length <= sessionCriteria.length &&
  value.answers.every((answer) => contains(sessionCriteria, answer)) && new Set(value.answers).size === value.answers.length
const session = (value: unknown): value is GmSession => record(value) && id(value.id) && text(value.name) &&
  text(value.notes, gmLimits.notes) && rows(value.encounters, gmLimits.encounters, isGmEncounter) && rows(value.clocks, gmLimits.clocks, clock) &&
  optional(value.xpAnswers, (items) => rows(items, gmLimits.heroes, heroXp)) &&
  optional(value.time, (item) => record(item) && optional(item.round, integer) && integer(item.scene) && integer(item.shift)) && optional(value.counters, counters) &&
  value.encounters.every(({ id }) => id < Number.MAX_SAFE_INTEGER) &&
  optional(value.nextEncounterId, (item) => id(item) && (value.encounters as GmEncounter[]).every(({ id }) => id < item)) &&
  value.encounters.some(({ id }) => id === value.activeEncounter)

export const gmStorageKey = 'vagabond-gm-table'

export function mapGmUnderlays<T extends { underlay?: object }>(encounter: T & { prepared?: T }, map: (underlay: object) => object) {
  const live = encounter.underlay ? { ...encounter, underlay: map(encounter.underlay) } : encounter
  const saved = encounter.prepared?.underlay
  return saved ? { ...live, prepared: { ...encounter.prepared, underlay: map(saved) } } : live
}

function archive(table: GmTable, forStorage: boolean) {
  if (!table.mapLibrary) return { format: 'vagabond-gm-table', version: 2, table }
  const detach = (layer: object) => {
    const { src, ...rest } = layer as GmUnderlay
    return rest.assetId ? rest : { ...rest, src }
  }
  const mapLibrary = forStorage ? table.mapLibrary.map(({ id, name }) => ({ id, name })) : table.mapLibrary
  return { format: 'vagabond-gm-table', version: 3, table: { ...table, mapLibrary,
    sessions: table.sessions.map((session) => ({ ...session, encounters: session.encounters.map((entry) => mapGmUnderlays(entry, detach)) })),
  } }
}

export const gmBackup = (table: GmTable, formatted = true) => JSON.stringify(archive(table, false), null, formatted ? 2 : undefined)
export const gmStoredTable = (table: GmTable) => JSON.stringify(archive(table, true))

export function parseGmArchive(content: string): unknown {
  try { return JSON.parse(content) }
  catch { return undefined }
}

export function gmArchiveImageIds(value: unknown): string[] {
  if (!record(value) || value.format !== 'vagabond-gm-table' || value.version !== 3 || !record(value.table)) return []
  const library = value.table.mapLibrary
  return Array.isArray(library) && library.length <= gmLimits.maps
    ? library.flatMap((entry) => record(entry) && assetId(entry.id) && entry.src === undefined ? [entry.id] : []) : []
}

export const gmStoredImageIds = (content: string) => gmArchiveImageIds(parseGmArchive(content))

export function readGmBackup(content: string, storedImages?: ReadonlyMap<string, string>): GmTable | undefined {
  return decodeGmArchive(parseGmArchive(content), storedImages)
}

// Older desks cached the fallback sword, book or dagger on the sprite.
// Only repair identified slots, without restoring an empty or released hand.
function refreshHeldArt(hero: GmHero): GmHero {
  const combat = hero.combat
  if (!combat?.sprite || !combat.loadout) return hero
  const sprite = combat.sprite
  let next = sprite
  for (const hand of ['left', 'right'] as const) {
    const saved = sprite[hand]
    if (saved !== 'sword' && saved !== 'focus' && saved !== 'knife') continue
    const slot = combat.loadout[hand]
    const match = slot?.match(/^(weapon|focus):([^|@:#]+)/)
    const item = match && itemById.get(match[2])
    if (!item) continue
    const prop = heldProp(item, match[1] === 'focus' ? 'focus' : 'weapon')
    if (prop === 'cards' || prop === 'wand' || prop === 'bottle') next = { ...next, [hand]: prop }
  }
  return next === sprite ? hero : { ...hero, combat: { ...combat, sprite: next } }
}

export function decodeGmArchive(value: unknown, storedImages?: ReadonlyMap<string, string>): GmTable | undefined {
  try {
    if (!record(value) || value.format !== 'vagabond-gm-table' || ![1, 2, 3].includes(value.version as number) || !record(value.table)) return
    const { activeSession, heroes = [], clocks = [], notes = '', favorites } = value.table
    let { sessions } = value.table
    let mapLibrary: GmMapAsset[] | undefined
    if (value.version === 3) {
      const entries = value.table.mapLibrary
      if (!Array.isArray(entries) || entries.length > gmLimits.maps || !Array.isArray(sessions)) return
      mapLibrary = []
      const imageSources = new Map<string, string>()
      for (const entry of entries) {
        if (!record(entry) || !assetId(entry.id) || !text(entry.name) || !entry.name.trim() || imageSources.has(entry.id)) return
        const src = entry.src ?? storedImages?.get(entry.id)
        if (!isGmMapImage(src)) return
        imageSources.set(entry.id, src)
        mapLibrary.push({ id: entry.id, name: entry.name, src })
      }
      const attach = (layer: unknown) => {
        if (!record(layer) || layer.assetId === undefined) return layer
        const src = assetId(layer.assetId) ? imageSources.get(layer.assetId) : undefined
        return { ...layer, src }
      }
      sessions = sessions.map((item) => record(item) && Array.isArray(item.encounters) ? { ...item, encounters: item.encounters.map((area) =>
        record(area) ? { ...area, underlay: attach(area.underlay),
          prepared: record(area.prepared) ? { ...area.prepared, underlay: attach(area.prepared.underlay) } : area.prepared } : area) } : item)
    }
    const levels = (item:unknown) => record(item)&&item.relief!==undefined ? {...item,relief:upgradeRelief(item.relief)} : item
    if(Array.isArray(sessions))sessions=sessions.map(s=>record(s)&&Array.isArray(s.encounters)?{...s,encounters:s.encounters.map(a=>{
      const area=levels(a)
      return record(area)&&area.prepared ? {...area,prepared:levels(area.prepared)}:area
    })}:s)
    if (!rows(heroes, gmLimits.heroes, isGmHero) || !rows(clocks, gmLimits.clocks, clock) || !text(notes, gmLimits.notes)) return
    if (favorites !== undefined && (!Array.isArray(favorites) || favorites.length > gmLimits.favorites ||
      !favorites.every((item) => typeof item === 'string' && /^[a-z\d][a-z\d-]{0,119}$/i.test(item)) || new Set(favorites).size !== favorites.length)) return
    if (id(activeSession) && rows(sessions, gmLimits.sessions, session) && sessions.some(({ id }) => id === activeSession)) {
      const roster = new Set(heroes.map(({ id }) => id))
      const valid = ({ heroIds }: GmEncounterState) => (heroIds ?? []).every((id) => roster.has(id))
      if (sessions.some((session) => session.xpAnswers?.some(({ id }) => !roster.has(id)) ||
        session.encounters.some((item) => !valid(item) || item.prepared && !valid(item.prepared)))) return
      const images = new Set(mapLibrary?.map(({ id }) => id))
      const validImage = (item: GmEncounterState) => !item.underlay?.assetId || images.has(item.underlay.assetId)
      if (sessions.some((session) => session.encounters.some((item) => !validImage(item) || item.prepared && !validImage(item.prepared)))) return
      return { activeSession, heroes: heroes.map(refreshHeldArt), clocks, notes, ...(mapLibrary && { mapLibrary }), ...(favorites && { favorites }), sessions: sessions.map((session) => {
        const time = { ...currentGmEncounter(session).time, ...session.time }
        return { ...session, time, nextEncounterId: session.nextEncounterId ?? Math.max(...session.encounters.map(({ id }) => id)) + 1,
          encounters: session.encounters.map((item) => ({
          ...item, notes: item.notes ?? '', heroIds: item.heroIds ?? [],
          prepared: item.prepared && { ...item.prepared, heroIds: item.prepared.heroIds ?? [] },
        })) }
      }) }
    }
  } catch { /* An invalid archive leaves the current table intact. */ }
}
