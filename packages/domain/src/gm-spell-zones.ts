import { gmFootprintCells, gmGridSteps, gmFootprintsOverlap, gmFootprintDistance, type GmPoint } from './gm-grid'
import { gmSquareVisibility, gmTeleportLanding } from './gm-movement'
import { boardLevels } from './gm-relief'
import { rangeLimits } from './gear'
import { feetPerSquare } from './distance'
import { reconcileGrapples } from './gm-grapple'
import { gmRecipientImmune, gmResolutionRecipients } from './gm-resolution'
import { gmTokenSize } from './gm-size'
import type { Strike } from './gm-offense'
import { canPlaceToken, currentGmEncounter, currentGmSession, gmLimits, linkedToken, nextGmId, patchGmEncounter,
  type GmToken, type GmCondition, type GmEncounter, type GmHero, type GmEnemy, type GmSpellZone, type GmTable } from './gm-table'

const key = (p: GmPoint) => p.y * gmLimits.maxGrid + p.x
const clean = ({x,y}: GmPoint) => ({x,y})

export function expireBlink<T extends GmHero|GmEnemy>(actor:T):T {
  const expires=(effect:NonNullable<T['effects']>[number])=>effect.blinkCaster && effect.timing==='round'
  return actor.effects?.some(expires) ? {...actor,effects:actor.effects.filter(effect=>!expires(effect))} : actor
}

export function portalGround(board:GmEncounter,heroes:readonly GmHero[],strike:Pick<Strike,
  'aim'|'portalExit'|'portalSide'|'actor'|'targets'|'delivery'|'area'|'publicArea'|'concentrate'|'releaseFocus'>) {
  const first=strike.aim, second=strike.portalExit, side=strike.portalSide??1
  const caster=linkedToken(board,strike.actor)
  const zones=board.spellZones??[]
  if(!first || !second || !caster || strike.actor.type!=='hero' || strike.targets.length || board.grid?.mode==='hex' ||
    zones.length>=gmLimits.overlays || !Number.isInteger(side) || side<1 || side>Math.min(board.columns,board.rows))return
  const levels=boardLevels(board)
  const fits=(point:GmPoint)=>Number.isInteger(point.x) && Number.isInteger(point.y) && point.x>=0 && point.y>=0 &&
    point.x+side<=board.columns && point.y+side<=board.rows && gmFootprintCells({...clean(point),width:side,height:side}).every(cell=>
      levels?.(cell.x,cell.y)?.walkable!==false && !board.tokens.some(token=>token.kind==='object' && token.terrain==='wall' && gmFootprintsOverlap(token,cell)))
  const portalmancer=heroes.find(hero=>hero.id===strike.actor.id)?.combat?.perks.includes('portalmancer')
  const distance=gmGridSteps(first,second,false,levels)
  if((!portalmancer && distance*feetPerSquare>rangeLimits.near) || gmGridSteps(first,second,false)<side || !fits(first) || !fits(second))return
  if(strike.delivery==='touch' && gmFootprintDistance(caster,first,false,levels)*feetPerSquare>rangeLimits.close)return
  if(strike.area && !strike.area.some(cell=>cell.x===first.x && cell.y===first.y))return
  if(strike.delivery!=='glyph' && !gmFootprintCells(caster).some(from=>gmSquareVisibility(board)(from,first)))return
  const cells=[clean(first),clean(second)]
  const zone:GmSpellZone={id:nextGmId(zones),caster:strike.actor.id,kind:'portal',side,cells,
    duration:strike.concentrate || strike.releaseFocus && strike.delivery==='aura'?'focus':'round',
    visibleCells:strike.publicArea ? cells.filter(point=>strike.publicArea!.some(cell=>cell.x===point.x && cell.y===point.y)) : undefined}
  return {...board,spellZones:[...zones,zone]}
}

export function portalPassage(board:GmEncounter,heroes:readonly GmHero[],zoneId:number,tokenId:number) {
  const zone=board.spellZones?.find(item=>item.id===zoneId && item.kind==='portal')
  const token=board.tokens.find(item=>item.id===tokenId)
  const caster=heroes.find(hero=>hero.id===zone?.caster)
  const source=board.tokens.find(item=>item.heroId===zone?.caster)
  if(!zone || !token || !caster || !source || !zone.side || zone.cells.length!==2 ||
    zone.duration==='focus' && !source.spellFocus?.some(focus=>focus.spell==='portal') ||
    token.terrain || token.door || token.symbol==='wall' || token.surface || token.mapRole ||
    (token.width??1)>zone.side || (token.height??1)>zone.side)return
  const openings=zone.cells.map(point=>({...point,width:zone.side,height:zone.side}))
  const entrance=openings.findIndex(opening=>gmFootprintsOverlap(token,opening))
  if(entrance<0)return
  const exit=openings[1-entrance]
  const land=gmTeleportLanding(board,token,heroes)
  if(!land)return
  const cost=token.kind==='object'?0:1
  const levels=boardLevels(board)
  const accepts=(point:GmPoint)=>gmFootprintDistance({...token,...clean(point)},exit,false,levels)*feetPerSquare<=rangeLimits.close && land(point)
  return {caster,token,cost,exit,accepts}
}

export type PortalConsent='willing'|'unwilling-pass'|'unwilling-fail'
export function crossPortal(table:GmTable,sessionId:number,board:GmEncounter,zoneId:number,tokenId:number,point:GmPoint,consent?:PortalConsent) {
  if(!table.sessions.some(session=>session.id===sessionId && session.encounters.includes(board)))return table
  const passage=portalPassage(board,table.heroes,zoneId,tokenId)
  if(!passage || !passage.accepts(point))return table
  const {caster,cost,token}=passage
  if(cost && ((caster.mana??0)<cost || consent!=='willing' && consent!=='unwilling-pass'))return table
  const paid=cost ? {...table,heroes:table.heroes.map(hero=>hero===caster?{...hero,mana:hero.mana!-cost}:hero)} : table
  const moved=patchGmEncounter(paid,sessionId,board.id,current=>({...current,tokens:current.tokens.map(item=>item===token?{...item,...clean(point)}:item)}))
  return syncSpellZones(reconcileGrapples(moved))
}

export function spellGround(board: GmEncounter, heroes: readonly GmHero[], strike: Strike) {
  if(strike.action.id==='spell-portal')return portalGround(board,heroes,strike)
  const water = strike.action.id === 'spell-aqua'
  if (strike.mode === 'damage' || (!water && strike.action.id !== 'spell-gas')) return
  const tokens = strike.targets.flatMap(target => linkedToken(board,target) ?? [])
  const valid = (p: GmPoint) => canPlaceToken(board,p.x,p.y)
  const zones = board.spellZones ?? []
  if (water && strike.water === 'push') {
    const target = strike.objectId ? board.tokens.find(t => t.id === strike.objectId && t.kind === 'object' && !t.terrain) : tokens[0]
    const dest = strike.aim
    if (!target || (!strike.objectId && tokens.length !== 1) || !dest) return
    const boost = strike.effectSteps ?? 0
    const size = target.kind === 'object' ? Math.max(0, Math.ceil(gmFootprintCells(target).length / 2) - 1) : gmTokenSize(target, board.enemies, heroes)
    const distance = gmGridSteps(target,dest,false)
    const moved = { ...target, ...clean(dest) }
    if (!distance || Math.max(0,size) + distance > 1 + boost || !gmFootprintCells(moved).every(valid) ||
        board.tokens.some(t=>t!==target && (t.kind!=='object' || t.terrain==='wall') && gmFootprintsOverlap(moved,t))) return
    return { ...board, tokens: board.tokens.map(t=>t===target ? moved : t) }
  }
  const points = strike.area?.length ? strike.area : strike.aim ? [strike.aim] : tokens
  if (!points.length || !points.every(valid) || board.grid?.mode === 'hex') return
  const cells = [...new Map(points.map(p=>[key(p),clean(p)])).values()]
  if (water && strike.water === 'drain') {
    const removed = new Set(cells.map(key))
    const keep = (p:GmPoint) => !removed.has(key(p))
    return { ...board, spellZones: zones.map(z => z.kind !== 'water' ? z :
      {...z, cells:z.cells.filter(keep), visibleCells:z.visibleCells?.filter(keep)}).filter(z=>z.cells.length),
      tokens: board.tokens.flatMap(t=>{
        if(t.terrain!=='water' || t.kind!=='object' || gmFootprintCells(t).some(keep))return [t]
        // Dry the terrain without destroying attached objects, notes or lights.
        return t.scenery || t.lights?.length || t.surface || t.name ? [{...t,terrain:undefined}] : []
      }) }
  }
  if (zones.length >= gmLimits.overlays) return
  const zone: GmSpellZone = {
    id: nextGmId(zones), caster: strike.actor.id, kind: water ? 'water' : 'gas', cells,
    visibleCells: strike.publicArea?.filter(valid).map(clean),
    duration: water ? 'permanent' : strike.outcome === 'critical' ? 'hour' : strike.concentrate ? 'focus' : 'round',
  }
  return { ...board, spellZones:[...zones, zone] }
}

// Re-evaluate the union of clouds after a move, a death, a dispel or a change
// of scene. Only release conditions introduced by the gas itself.
export function syncSpellZones(table: GmTable): GmTable {
  const session = currentGmSession(table)
  const board = currentGmEncounter(session)
  const { heroes, enemies } = gmGasOccupants(board, table.heroes)
  const result = heroes.some((h,i)=>h!==table.heroes[i]) ? {...table,heroes} : table
  return enemies.some((e,i)=>e!==board.enemies[i]) ? patchGmEncounter(result,session.id,board.id,b=>({...b,enemies})) : result
}

// Local play shares the union, immunity and condition ownership rules without a GM session.
export function gmGasOccupants(board: GmEncounter, party: GmHero[], suppressed?: (token: GmToken) => boolean) {
  const gas = board.spellZones?.filter(z => z.kind === 'gas') ?? []
  const hasGas = (actor:GmHero|GmEnemy) => actor.effects?.some(e=>e.gasCloud)
  if (!gas.length && !party.some(hasGas) && !board.enemies.some(hasGas)) return { heroes: party, enemies: board.enemies }
  const cells = new Set(gas.flatMap(z=>z.cells.map(key)))
  const targets = gmResolutionRecipients(board,party,-1)
  const sync = <T extends GmHero | GmEnemy>(actor:T):T => {
    const target = targets.find(r=>r.type===('heroClass' in actor?'hero':'creature') && r.id===actor.id)
    const inside = !!target?.token && !suppressed?.(target.token) && actor.hp !== 0 && !gmRecipientImmune(target,'sickened') &&
      gmFootprintCells(target.token).some(p=>cells.has(key(p)))
    const prior = actor.effects?.filter(e=>e.gasCloud) ?? []
    const wanted: GmCondition[] = inside ? ['sickened', ...(!gmRecipientImmune(target!, 'vulnerable') ? ['vulnerable' as const] : [])] : []
    if (prior.length===wanted.length && wanted.every(id=>actor.conditions.includes(id) && prior.some(e=>e.condition===id))) return actor
    const effects = actor.effects?.filter(e=>!e.gasCloud) ?? []
    const conditions = actor.conditions.filter(id=>!prior.some(e=>e.endsCondition && e.condition===id) || effects.some(e=>e.condition===id))
    for (const id of wanted) {
      if (effects.length >= gmLimits.counters) break
      effects.push({id:nextGmId(effects), name:'Gás Tóxico', timing:'manual', condition:id, gasCloud:true,
        endsCondition: !conditions.includes(id) || effects.some(e=>e.condition===id && e.endsCondition)})
      if (!conditions.includes(id)) conditions.push(id)
    }
    return {...actor,conditions,effects}
  }
  const enemies = board.enemies.map(sync)
  const heroes = party.map(sync)
  return { heroes, enemies }
}
