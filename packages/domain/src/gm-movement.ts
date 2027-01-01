import { legacyIdentity } from './appearance'
import { currentGrapple } from './gm-grapple'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmMoveTo } from './gm-facing'
import { feetPerSquare, metersPerSquare } from './distance'
import { gmFootprintCells, gmFootprintsOverlap, gmGridSteps } from './gm-grid'
import { rangeLimits } from './gear'
import type { GmPoint } from './gm-grid'
import type { GmCondition, GmDruidForm, GmEncounterState, GmEnemy, GmHero, GmMovementLog, GmToken } from './gm-table'
import { gmOpposingTokens, gmTokenSize } from './gm-size'
import { gmFootprintCenter, gmMovementOverlay, gmReachableMovement, gmTraceMovement, movementCache } from './gm-path'
import type { GmRouteRequest } from './gm-path'
import { reliefIndex, reliefTraversal } from './gm-relief'
import { gmCreatureSpeeds, gmMovementModes } from './gm-speed'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from './gm-druid'
import { fatiguePreventsRush } from './sheet-tracking'

export const gmImmobile = (conditions: readonly GmCondition[]) =>
  conditions.some((condition) => condition === 'incapacitated' || condition === 'paralyzed' || condition === 'unconscious')

export function gmParticipantMovement(token?: GmToken, hero?: GmHero, enemy?: GmEnemy, form?: GmDruidForm, speedChange = 0) {
  const profile = gmReferenceProfileById.get(enemy?.profileId ?? '')
  const printed = gmCreatureSpeeds(profile?.stats.Speed ?? '', enemy?.variant)
  const heroSpeed = hero?.speed == null ? undefined : hero.speed * feetPerSquare / metersPerSquare
  const sheetModes = heroSpeed === undefined ? {} : Object.fromEntries(hero?.combat?.modes.map((mode) => [mode, heroSpeed]) ?? [])
  const shape = gmDruidProfile(form)
  const harpy = !shape && (hero
    ? (hero.combat?.sprite?.ancestry ?? legacyIdentity(hero.ancestry).ancestry) === 'harpy'
    : enemy?.civilian ? !enemy.civilian.named && enemy.civilian.portrait.ancestry === 'harpy' : enemy?.profileId === 'harpy')
  // A GM can start flight independently of the sheet. Until takeoff, route planning
  // should still use only the modes on the sheet and any explicit speed overrides.
  const flightSpeed = harpy && token?.movementMode === 'fly' ? token.speeds?.walk ?? heroSpeed ?? printed.walk : undefined
  const baseSpeeds = shape?.speeds ?? {
    ...(flightSpeed !== undefined && { fly: flightSpeed }),
    ...printed,
    ...(heroSpeed !== undefined && { walk: heroSpeed }),
    ...sheetModes,
    ...token?.speeds,
  }
  const penalty = Math.max(0, ...(hero ?? enemy)?.effects?.map(({ speedPenalty }) => speedPenalty ?? 0) ?? [])
  const speeds = { ...baseSpeeds }
  for (const mode of gmMovementModes) {
    const speed = speeds[mode]
    if (speed !== undefined) speeds[mode] = Math.max(0, speed + speedChange - penalty)
  }
  const conditions = hero ? gmFormConditions(hero.conditions, form) : enemy?.conditions ?? []
  const fatigue = hero?.combat?.fatigue
  const fatigueBlocksRush = fatiguePreventsRush(fatigue, hero?.combat?.classId === 'barbarian' || hero?.combat?.perks.includes('endless-stamina'))
  const unable = (hero ?? enemy)?.hp === 0 || (fatigue ?? 0) >= 5 || gmImmobile(conditions) || conditions.includes('restrained')
  const prone = conditions.includes('prone')
  const modes = gmMovementModes.filter((mode) => speeds[mode] !== undefined)
  const chosen = modes.find((mode) => mode === token?.movementMode) ?? modes[0]
  const effective = chosen === undefined ? undefined : unable ? 0
    : prone ? (speeds.walk ?? 0) : speeds[chosen]
  const movementMode = prone ? 'walk' : chosen
  const tracking = token?.movement?.enabled ? token.movement : undefined
  const remaining = effective === undefined ? undefined : unable ? 0 : effective + (tracking?.extra ?? 0) - (tracking?.spent ?? 0)
  const perks = hero?.combat?.perks ?? []
  return { harpy, speeds, modes, chosen, movementMode, effective, prone, unable, dazed: conditions.includes('dazed'), remaining,
    treadsLightly: perks.includes('treads-lightly'),
    passBeings: perks.includes('skirmisher'), fatigue, fatigueBlocksRush,
    rushSpeed: (shape ? undefined : hero?.combat?.baseSpeed) ?? (movementMode && baseSpeeds[movementMode]),
    rushBlocked: unable || prone || fatigueBlocksRush || !!hero?.combat?.rushBlockedByLoad,
    standCost: perks.includes('cat-like-reflexes') ? 5 : 10,
  }
}

type Movement = ReturnType<typeof gmParticipantMovement>
const overlaps = (marker: GmToken, token: GmToken, point: GmPoint) =>
  marker.id !== token.id && gmFootprintsOverlap(marker, { ...token, ...point })

const solidTerrain = (marker: GmToken) => marker.terrain === 'wall' || marker.symbol === 'wall' && !marker.terrain

export function gmTerrainAt(terrain: readonly GmToken[], token: GmToken, point: GmPoint, { movementMode, treadsLightly }: Pick<Movement, 'movementMode' | 'treadsLightly'>) {
  const body = { ...token, ...point }
  const intersecting = terrain.filter((marker) => marker.id !== token.id && gmFootprintsOverlap(marker, body))
  const wall = intersecting.some(solidTerrain)
  const difficult = movementMode !== 'fly' && movementMode !== 'glide' && intersecting.some(({ terrain }) =>
    !token.levitating && (terrain === 'magical' || terrain === 'difficult' && !treadsLightly) ||
    terrain === 'water' && movementMode !== 'swim' || terrain === 'climb' && movementMode !== 'climb' && movementMode !== 'cling')
  return { wall, difficult }
}

// Treads Lightly changes the price of movement, not the Vulnerable
// status. Flight and movement modes that ignore the terrain still apply.
export function gmDifficultFooting(board: TerrainBoard, token: GmToken, movementMode: Movement['movementMode']) {
  return gmTerrainAt(terrainMarkers(board), token, token, { movementMode, treadsLightly: false }).difficult
}

type TerrainBoard = Pick<GmEncounterState, 'spellZones' | 'columns' | 'rows' | 'tokens' | 'relief' | 'underlay' | 'grid'>
function terrainMarkers(board:TerrainBoard){
 const markers=board.tokens.filter(t=>t.kind==='object'&&(t.terrain||t.symbol==='wall'))
 for (const zone of board.spellZones ?? []) {
   const terrain = zone.kind === 'water' ? 'water' : zone.kind === 'erupt' || zone.kind === 'goop' || zone.kind === 'sprout' || zone.kind === 'adhere' ? 'magical' : undefined
   if (terrain) for (const {x,y} of zone.cells)
     markers.push({id:-zone.id,name:'',kind:'object',symbol:'box',color:'blue',terrain,x,y})
 }
 if(board.underlay||!board.relief?.some(c=>c.material==='bridge'))return markers
 const decks=new Set(board.relief.filter(c=>c.material==='bridge').map(c=>c.y*board.columns+c.x))
 return markers.flatMap((t):GmToken[]=>t.terrain!=='water'?[t]:gmFootprintCells(t)
   .filter(p=>!decks.has(p.y*board.columns+p.x)).map(p=>({...t,...p,width:1,height:1,footprint:undefined})))
}

export function gmSquareVisibility(board: TerrainBoard, targetIceSurface = false, revealWallFace = false) {
  const wallMarkers = terrainMarkers(board).filter(solidTerrain)
  const walls = new Set(wallMarkers
    .flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => y * board.columns + x))
  const destinationWalls = revealWallFace ? undefined : targetIceSurface
    ? new Set(wallMarkers.filter(({ spellIce }) => !spellIce)
      .flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => y * board.columns + x)) : walls
  const seen = new Map<number, boolean>()
  const size = board.columns * board.rows
  return (from: GmPoint, to: GmPoint) => {
    if (!walls.size) return true
    const key = (from.y * board.columns + from.x) * size + to.y * board.columns + to.x
    const known = seen.get(key)
    if (known !== undefined) return known
    const destination = to.y * board.columns + to.x
    const clear = Number.isFinite(gmTraceMovement(from, [], to,
      ({ x, y }) => {
        const cell = y * board.columns + x
        return { blocked: walls.has(cell) && (cell !== destination || destinationWalls?.has(cell)) }
      }).cost)
    seen.set(key, clear)
    return clear
  }
}

const swimmingOnly = (token: GmToken, movement: Movement) =>
  movement.movementMode === 'swim' && token.speeds?.walk === 0

// The desk highlights every cell a base can cover. A radius alone could paint
// land or an isolated pool for a creature whose land speed has been disabled.
function dragCost(board: GmEncounterState, token: GmToken, heroes: readonly GmHero[]) {
  const pair = currentGrapple(board, heroes, token.id)
  return pair && !pair.smaller ? 2 : 1
}

export function gmMovementGuide(board: GmEncounterState, token: GmToken, movement: Movement, heroes: readonly GmHero[]) {
  if(token.movement?.forfeited)return []
  const budget = (movement.remaining ?? 0) / (movement.prone ? 2 : 1) / dragCost(board, token, heroes)
  if (!board.trackTurns && !board.relief?.length && !swimmingOnly(token, movement) &&
    !board.tokens.some(t => t.kind === 'object' && solidTerrain(t))) return gmMovementOverlay(token, board.columns, board.rows, budget)
  if (budget <= 0) return []
  const area = new Map<number, GmPoint>()
  const destinations = gmMovementCells(board, token, movement, heroes)
  for (const { x, y } of [token, ...destinations]) {
    for (const cell of gmFootprintCells({ ...token, x, y })) area.set(cell.y * board.columns + cell.x, cell)
  }
  return [...area.values()]
}

// These costs describe the registered map only. Unrecorded features can change any result.
export function gmMovementCells(board: GmEncounterState, token: GmToken, movement: Movement & { occupyBeings?: boolean; stopAt?: (point: GmPoint) => boolean },
  heroes: readonly GmHero[] = [], route?: GmRouteRequest) {
  if(token.movement?.forfeited)return []
  return gmMovementSearch(board, token, movement, heroes)(token, movement.remaining ?? 0, route)
}

// All hypothetical starts for one actor and movement mode see the same
// terrain and blockers. The cache dies with the analysis of this actor.
function movementGeometry(board: GmEncounterState, token: GmToken, movement: Movement & { occupyBeings?: boolean; stopAt?: (point: GmPoint) => boolean },
  heroes: readonly GmHero[]) {
  const terrain = terrainMarkers(board)
  const size = gmTokenSize(token, board.enemies, heroes)
  const beings = movement.occupyBeings ? [] : board.tokens.filter((other) => other.id !== token.id && other.grapple?.by !== token.id && other.kind !== 'object' &&
    board.enemies.find(({ id }) => id === other.enemyId)?.hp !== 0 && heroes.find(({ id }) => id === other.heroId)?.hp !== 0)
  const barriers = movement.passBeings || movement.movementMode === 'phase' ? [] : beings.filter((other) => {
    const otherSize = gmTokenSize(other, board.enemies, heroes)
    return gmOpposingTokens(token, other) && !other.allowPassage && otherSize > 0 && size - otherSize < 2
  })
  // A GM can explicitly disable land speed on a swimmer. The whole base must
  // fit, including where two adjacent water markers meet. Free placement stays available.
  const water = swimmingOnly(token, movement) ? new Set(terrain.filter(t => t.terrain === 'water')
    .flatMap(t => gmFootprintCells(t).map(({x,y}) => y * board.columns + x))) : undefined
  const width = board.columns - (token.width ?? 1) + 1
  const height = board.rows - (token.height ?? 1) + 1
  const relief=board.underlay?undefined:reliefTraversal(board.relief,token,movement.movementMode)
  const inspect = (point: GmPoint) => {
    if (water && gmFootprintCells({ ...token, ...point }).some(({x,y}) => !water.has(y * board.columns + x)))
      return { occupied: true, blocked: true, difficult: false }
    const { wall, difficult } = gmTerrainAt(terrain, token, point, movement)
    return { difficult, stop: movement.stopAt?.(point), occupied: wall || !!relief && !relief.canLand(point) || beings.some((other) => overlaps(other, token, point)),
      blocked: wall && movement.movementMode !== 'phase' || barriers.some((other) => overlaps(other, token, point)) }
  }
  return { width, height, inspect, relief }
}

export function gmTeleportLanding(board:GmEncounterState, token:GmToken, heroes:readonly GmHero[], blink=false) {
  const hero=heroes.find(item=>item.id===token.heroId)
  const enemy=board.enemies.find(item=>item.id===token.enemyId)
  const movement=gmParticipantMovement(token,hero,enemy,gmHeroForm(board,token.heroId))
  const log=token.movement
  if(board.grid?.mode==='hex')return
  if(blink) {
    const actor=hero??enemy
    if(!actor || movement.unable || movement.effective===0 || token.movedUntracked ||
      log?.spent || log?.traveled || log?.forfeited || !hero?.combat?.features?.some(feature => feature.id === 'magus-esoteric-flow') && !actor.effects?.some(effect=>effect.blinkCaster &&
        (effect.timing==='round' || board.tokens.some(source=>source.id===effect.blinkCaster && source.spellFocus?.some(focus=>focus.spell==='blink')))))return
  }
  const terrain={...board,tokens:board.tokens.map(item=>item.door && item.door!=='open'?{...item,terrain:'wall' as const}:item)}
  const {width,height,inspect,relief}=movementGeometry(terrain,token,{...movement,passBeings:true},heroes)
  const occupied=board.tokens.filter(item=>item.id!==token.id && (item.kind!=='object' || !item.terrain && !item.surface && !item.door && item.mapRole!=='start'))
  const levels=board.relief?.length && !board.underlay ? reliefIndex(board.relief) : undefined
  return (point:GmPoint)=>{
    if(!Number.isInteger(point.x)||!Number.isInteger(point.y)||point.x<0||point.y<0||point.x>=width||point.y>=height||
      blink && gmGridSteps(token,point,false,levels)*feetPerSquare>rangeLimits.near ||
      point.x===token.x && point.y===token.y || inspect(point).occupied || occupied.some(item=>overlaps(item,token,point)))return false
    if(!blink)return true
    return Number.isFinite(gmTraceMovement(token,[],point,inspect,undefined,relief?.step).cost)
  }
}

export function gmBlink(board:GmEncounterState,token:GmToken,heroes:readonly GmHero[],point:GmPoint):GmToken {
  if(!gmTeleportLanding(board,token,heroes,true)?.(point))return token
  return {...token,x:point.x,y:point.y,movement:{...token.movement??newGmMovement(token),forfeited:true}}
}

// Verify the actual committed legs for presentation without changing
// the GM's recorded cost, destination, or right to reposition a marker.
export function gmTravelRoute(board:GmEncounterState, token:GmToken, heroes:readonly GmHero[],
  via:readonly GmPoint[], end:GmPoint) {
  if(board.grid?.mode==='hex'||token.kind==='object'||via.length>256||
    (token.movement&&token.movement.displacement!=='tactical'))return
  const movement=gmParticipantMovement(token,heroes.find(h=>h.id===token.heroId),
    board.enemies.find(e=>e.id===token.enemyId),gmHeroForm(board,token.heroId))
  const {inspect, relief}=movementGeometry(board,token,movement,heroes)
  if(inspect(end).occupied)return
  const path=gmTraceMovement(token,via,end,inspect,undefined,relief?.step)
  if(!Number.isFinite(path.cost)||!path.distance)return
  return [token,...via,end].map(({x,y})=>({x,y})).filter((p,i,all)=>!i||p.x!==all[i-1].x||p.y!==all[i-1].y)
}

export function gmMovementSearch(board: GmEncounterState, token: GmToken, movement: Movement & { occupyBeings?: boolean; stopAt?: (point: GmPoint) => boolean },
  heroes: readonly GmHero[]) {
  const {width,height,inspect,relief}=movementGeometry(board,token,movement,heroes)
  const cache = movementCache()
  return (from: GmPoint, allowance: number, route?: GmRouteRequest) => {
    const budget = allowance / (movement.prone ? 2 : 1) / dragCost(board, token, heroes)
    if (board.grid?.mode === 'hex' || budget < 1) return []
    return gmReachableMovement({ ...token, x: from.x, y: from.y }, width, height, budget, inspect, route, relief?.step, cache)
  }
}

export function newGmMovement(token: GmToken): GmMovementLog {
  return { origin: { x: token.x, y: token.y }, center: gmFootprintCenter(token),
    spent: 0, traveled: 0, extra: 0, enabled: true, displacement: 'tactical' }
}

// Tracking is opt-in. Pausing and resuming keeps the cost already paid.
// A fresh round resets the allowance for both sides, never their positions.
export function gmTrackTurns<T extends GmEncounterState>(board: T, enabled: boolean, fresh = false): T {
  return {
    ...board,
    trackTurns: enabled || undefined,
    ...(fresh && { acted: undefined }),
    tokens: board.tokens.map(token => {
      if (token.kind === 'object') return token
      if (fresh && token.biteSpent) token = {...token,biteSpent:undefined}
      if (fresh && token.movedUntracked) token = {...token,movedUntracked:undefined}
      if (fresh && token.sneakSpent) token = {...token,sneakSpent:undefined}
      if (fresh || !token.movement) return enabled ? { ...token, movement: newGmMovement(token) } : token
      return { ...token, movement: { ...token.movement, enabled } }
    }),
  }
}

// Resolve the same sequence of footprint crossings as the reachability search.
// Jump is an explicit GM decision for one straight leg over a real opening.
export function gmReliefMove(board:GmEncounterState,token:GmToken,point:GmPoint,heroes:readonly GmHero[],via:readonly GmPoint[]=[],jump=false){
  const hero=heroes.find(h=>h.id===token.heroId)
  const enemy=board.enemies.find(e=>e.id===token.enemyId)
  const rules=gmParticipantMovement(token,hero,enemy,gmHeroForm(board,token.heroId))
  const terrain=terrainMarkers(board)
  const relief=board.underlay||board.grid?.mode==='hex'||token.kind==='object'?undefined:reliefTraversal(board.relief,token,rules.movementMode)
  const inspect=(p:GmPoint)=>{
    const ground=gmTerrainAt(terrain,token,p,rules)
    // Turn tracking controls the allowance. Solid terrain always obstructs a walk.
    return {...ground,blocked:ground.wall&&rules.movementMode!=='phase'}
  }
  let gap=false,climbing=false,overGap=false
  const path=gmTraceMovement(token,jump?[]:via,point,inspect,relief&&jump?p=>{if(!relief.canLand(p))overGap=true}:undefined,relief&&('flight' in relief.step?relief.step:((from,to)=>{
    const step=relief.step(from,to)
    gap ||= !!step.jump
    climbing ||= step.difficult
    return !jump?step:step.jump?{}:{blocked:step.blocked}
  })))
  // Jump is explicitly horizontal. Expose a different landing height to
  // the GM without inventing a vertical jumping allowance.
  const levelChange=relief?relief.levelAt(point)-relief.levelAt(token):0
  const landing=(!relief||relief.canLand(point))&&!inspect(point).wall
  const price=(rules.effective??0)/2
  const failedJump=jump&&(!gap||!overGap||!price||price>(rules.remaining??0)||path.distance>price||board.tokens.some(other=>other.id!==token.id&&other.kind!=='object'&&gmFootprintsOverlap({...token,x:point.x,y:point.y},other)))
  const blocked=!landing||!Number.isFinite(path.cost)||failedJump
  const cost = (jump ? price : path.cost * (rules.prone ? 2 : 1)) * dragCost(board, token, heroes)
  const overBudget = !board.tacticalOff && !!board.trackTurns && token.movement?.enabled !== false && rules.remaining !== undefined && cost > rules.remaining + 1e-8
  return {blocked,gap,climbing,levelChange,distance:path.distance,cost,overBudget}
}

export function gmRecordManualMove(board: GmEncounterState, token: GmToken, point: GmPoint, heroes: readonly GmHero[], via: readonly GmPoint[] = [], jump=false, vertical=false): GmToken {
  const moved = board.grid?.mode === 'hex'
    ? token.x === point.x && token.y === point.y ? token : { ...token, x: point.x, y: point.y }
    : gmMoveTo(token, point, vertical, jump ? [] : via)
  const movement=token.movement ?? (board.trackTurns && moved !== token ? newGmMovement(token) : undefined)
  if (board.grid?.mode === 'hex'||token.kind==='object'||movement&&movement.displacement!=='tactical')return moved
  const {distance,cost,blocked,overBudget}=gmReliefMove(board,token,point,heroes,via,jump)
  if(blocked||overBudget||movement?.forfeited)return token
  if(!distance)return moved
  if(board.tacticalOff||!movement?.enabled)return {...moved,movedUntracked:true}
  return { ...moved, movement: { ...movement, traveled: movement.traveled + distance, spent: movement.spent + cost } }
}
