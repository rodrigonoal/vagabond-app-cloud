import { gmFootprintCells, gmGridSteps, gmFootprintsOverlap, type GmPoint } from './gm-grid'
import { gmRecipientImmune, gmResolutionRecipients } from './gm-resolution'
import { gmTokenSize } from './gm-size'
import type { Strike } from './gm-offense'
import { canPlaceToken, currentGmEncounter, currentGmSession, gmLimits, linkedToken, nextGmId, patchGmEncounter,
  type GmCondition, type GmEncounter, type GmHero, type GmEnemy, type GmSpellZone, type GmTable } from './gm-table'

const key = (p: GmPoint) => p.y * gmLimits.maxGrid + p.x
const clean = ({x,y}: GmPoint) => ({x,y})

export function spellGround(board: GmEncounter, heroes: readonly GmHero[], strike: Strike) {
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
  const gas = board.spellZones?.filter(z => z.kind === 'gas') ?? []
  const hasGas = (actor:GmHero|GmEnemy) => actor.effects?.some(e=>e.gasCloud)
  if (!gas.length && !table.heroes.some(hasGas) && !board.enemies.some(hasGas)) return table
  const cells = new Set(gas.flatMap(z=>z.cells.map(key)))
  const targets = gmResolutionRecipients(board,table.heroes,-1)
  const sync = <T extends GmHero | GmEnemy>(actor:T):T => {
    const target = targets.find(r=>r.type===('heroClass' in actor?'hero':'creature') && r.id===actor.id)
    const inside = !!target?.token && actor.hp !== 0 && !gmRecipientImmune(target,'sickened') &&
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
  const heroes = table.heroes.map(sync)
  const result = heroes.some((h,i)=>h!==table.heroes[i]) ? {...table,heroes} : table
  return enemies.some((e,i)=>e!==board.enemies[i]) ? patchGmEncounter(result,session.id,board.id,b=>({...b,enemies})) : result
}
