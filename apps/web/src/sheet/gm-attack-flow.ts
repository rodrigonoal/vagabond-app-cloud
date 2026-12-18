import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { comboAvailable, gmComboOptions, type GmCombo } from '@vagabond/domain/gm-combo'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { gmEnemyActionCanTarget } from '@vagabond/domain/gm-opposition'
import { gmIsAttack, gmMatchingRecipient, gmRecipientKey, gmResolutionRecipients, newGmResolution,
  prepareGmEnemyDamage, winterTargetAllowed, type GmResolutionDraft, type GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { patchGmEncounter, patchGmEnemy, type GmEncounter, type GmHero, type GmEnemy, type GmToken, type GmTable } from '@vagabond/domain/gm-table'
import { gmActionField } from './gm-map-geometry'

export function attackTargets(actor:GmToken|undefined, action:GmTacticalAction,
  candidates:readonly GmResolutionRecipient[], field?:ReturnType<typeof gmActionField>, combo?:GmTacticalAction) {
  const reachable = field && new Set(field.targets.map(t=>t.id))
  return candidates.filter(target=>{
    const token = target.token
    if (target.participant?.hp === 0 || (reachable && (!token || !reachable.has(token.id)))) return false
    if (actor && token && (token.id === actor.id ||
      (gmTokenSide(actor)!=='neutral' && gmTokenSide(actor)===gmTokenSide(token)))) return false
    const conditions = target.participant?.conditions ?? []
    return gmEnemyActionCanTarget(action,conditions) && (!combo || gmEnemyActionCanTarget(combo,conditions))
  })
}

export function targetsOpponents(a:GmTacticalAction) {
  return gmIsAttack(a) || !!(a.id.startsWith('creature-') && a.range && !a.range.self && a.save)
}

// Build only once per distinct reach. A long combo often repeats a single attack.
export function enemyMenu(board:GmEncounter, heroes:GmHero[], enemy:GmEnemy, actions:readonly GmTacticalAction[], exceptions:boolean) {
  const actor = board.tokens.find(t=>t.enemyId===enemy.id)
  const roster = gmResolutionRecipients(board,heroes,enemy.id)
  const fields = new Map<string,ReturnType<typeof gmActionField>>()
  const targets = (a:GmTacticalAction, combo?:GmTacticalAction) => {
    const range = a.range
    const key = JSON.stringify([range,a.kind==='melee'])
    if (actor && range && !board.tacticalOff && board.grid?.mode!=='hex' && !fields.has(key))
      fields.set(key,gmActionField(board,actor,range,undefined,a.kind!=='melee'))
    return attackTargets(actor,a,roster.filter(r=>winterTargetAllowed(board,enemy,a,r)),fields.get(key),combo)
  }
  const options = (combo:GmTacticalAction) => gmComboOptions(enemy,combo,actions).filter(({steps})=>
    comboAvailable(enemy,[combo,...steps]) && (exceptions || steps.every(step=>
      !targetsOpponents(step) || targets(step,combo).length>0)))
  const available = actions.filter(a=>{
    if (a.kind==='combo') return enemy.profileId==='druid' || options(a).length>0
    return exceptions || !targetsOpponents(a) || targets(a).length>0
  })
  return {available,options,targets}
}

export function prepareAttack(enemy:GmEnemy, action:GmTacticalAction, candidates:GmResolutionRecipient[],
  previous?:GmResolutionDraft['target'], combo?:GmCombo) {
  const draft = newGmResolution(action,crypto.randomUUID())
  if (combo) draft.combo = combo
  const target = gmMatchingRecipient(candidates,previous) ?? (candidates.length===1 ? candidates[0] : undefined)
  if (!target || target.type==='creature') return draft
  draft.target = {type:target.type,id:target.id,name:target.name}
  return prepareGmEnemyDamage(draft,action,enemy,target)
}

// Include the next private draft in the same history entry as the confirmed hit.
// Recompute reach and eligibility against the committed board, never the old HP.
export function advanceAttack(table:GmTable, sessionId:number, boardId:number, enemyId:number,
  draft:GmResolutionDraft, hit:boolean, stepAlreadySpent=false) {
  const combo = draft.combo
  if (!combo) return table
  return patchGmEncounter(table,sessionId,boardId,board=>{
    const enemy = board.enemies.find(e=>e.id===enemyId)
    if (!enemy?.hp || gmImmobile(enemy.conditions) || enemy.pendingResolution) return board
    const actions = gmCreatureActions(enemy)
    const source = actions.find(a=>a.id===combo.source && a.kind==='combo')
    if (!source) return board
    const index = combo.index+1
    const next = actions.find(a=>a.id===combo.steps[index] && a.kind!=='combo')
    const victim = draft.target && gmRecipientKey(draft.target)
    const hits = hit && victim && (!combo.index || combo.victim===victim) ? (combo.hits ?? 0)+1 : 0
    const pending = next && comboAvailable(enemy,[next]) ? prepareAttack(enemy,next,
      enemyMenu(board,table.heroes,enemy,actions,false).targets(next,source),draft.target,
      {...combo,index,victim,hits}) : undefined
    const limited = [stepAlreadySpent ? undefined : actions.find(a=>a.id===draft.action),combo.index===0 ? source : undefined]
      .filter((a):a is GmTacticalAction=>!!a && /\d+\/Day/i.test(a.header ?? ''))
    let dailyUses = enemy.dailyUses
    for (const a of limited) {
      const spent = dailyUses?.find(u=>u.action===a.id)?.spent ?? 0
      dailyUses = [...dailyUses?.filter(u=>u.action!==a.id) ?? [],{action:a.id,spent:spent+1}]
    }
    return patchGmEnemy(board,enemy.id,e=>({...e,pendingResolution:pending,dailyUses}))
  })
}
