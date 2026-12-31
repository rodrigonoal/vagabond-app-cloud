import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmOffenseTargets, reviewStrike, spellOf, type Strike } from '@vagabond/domain/gm-offense'
import { boardLevels } from '@vagabond/domain/gm-relief'
import { raiseProfile } from '@vagabond/domain/gm-spell-forms'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFootprintHasCell, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmMarkerIsPublic, type GmEncounter, type GmHero, type GmToken, type GmAreaGeometry } from '@vagabond/domain/gm-table'
import { gmActionField } from './gm-map-geometry'

type Picked = {point:GmPoint;token?:number}
export type CastAim = { point?:GmPoint; token?:number; toggled?:number[]; destination?:GmPoint; exitToken?:number; picks?:Picked[]; hand?:'left'|'right' }
export function pickCast(aim:CastAim,point:GmPoint,token:number|undefined,cube:boolean,add:boolean):CastAim {
  const picks=add ? [...(aim.picks ?? [])] : []
  const index=picks.findIndex(item=>cube ? item.point.x===point.x && item.point.y===point.y : item.token===token)
  if (index>=0) picks.splice(index,1)
  else picks.push({point,token})
  return {...picks.at(-1),picks}
}
export type CastResult = 'pass'|'fail'|'critical'
type Translate = (pt:string,en:string)=>string

// Always derive membership from the same field used for cover and resolution.
// The aim stores intent, never a second editable copy of the affected roster.
export function castAt(board:GmEncounter, heroes:GmHero[], caster:GmToken, s:Strike, aim:CastAim) {
  const {delivery,action} = s
  const spell = spellOf(action)
  const aura = delivery==='aura'
  const directed = delivery==='line'||delivery==='cone'
  const delayed = !s.releaseFocus && (delivery==='glyph'||delivery==='imbue')
  const glyphId=s.releaseFocus && delivery==='glyph' ? caster.spellFocus?.find(item=>item.spell===spell)?.glyph : undefined
  const glyph=board.overlays?.find(item=>item.tool==='glyph' && item.id===glyphId)
  const portal=spell==='portal' && !delayed
  const ground = (spell==='gas'||spell==='aqua'||portal) && s.mode!=='damage'
  const anchor = board.tokens.find(token=>token.id===aim.token)
  const picks=aim.picks ?? []
  const cubes=delivery==='cube' && picks.length>1 ? picks : undefined
  const remote=delivery==='remote' && picks.length>1 ? new Set(picks.map(pick=>pick.token)) : undefined
  const at = aura ? caster : glyph?.origin ?? aim.point
  const point = at && {x:at.x,y:at.y}
  const range = glyph ? {area:'cube' as const,size:5,centered:'chosen' as const,feet:null} : action.range
  const field = point && range && gmActionField(board,caster,range,point)
  const blocked = field?.aimBlocked || field?.aimOutOfRange
  const coverage = blocked && range && point ? gmActionField(board,caster,{...range,feet:null},point,false) : field
  const area:GmAreaGeometry|undefined = point && range?.area && (delivery==='glyph' || coverage?.hasArea) ? {
    origin:directed ? {x:caster.x,y:caster.y} : point, tool:range.area, end:directed ? point : undefined,
    steps:cubes ? cubes.length-1 : s.deliverySteps??0,widthSteps:s.lineWidthSteps??0,heightSteps:s.lineHeightSteps??0,
  } : undefined
  const roster = gmOffenseTargets(board,heroes,s.actor,action)
  const inside = new Set(coverage?.targets.map(t=>t.id))
  const eligible = roster.filter(r=>r.token && (cubes ? cubes.some(pick=>gmFootprintHasCell(r.token!,pick.point)) :
    remote ? remote.has(r.token.id) : area ? inside.has(r.token.id) : r.token===anchor))
  const helpful = ['ward','cure','hymn','guide','mend','tempo','raise','bless','fade','blink'].includes(spell??'') && s.mode==='effect'
  const chosen = delayed || portal ? [] : eligible.filter(r=>{
    if (!aura) return true
    const opponent = r.type==='creature' && board.enemies.some(e=>e.id===r.id && !e.raisedBy && e.kind!=='npc') && (!r.token?.side || r.token.side==='opposition')
    const initial = spell==='raise' || (helpful ? !opponent : opponent)
    return initial !== !!aim.toggled?.includes(r.token!.id)
  })
  const object = !remote && anchor?.kind==='object' ? anchor : undefined
  const marks = portal ? [] : delayed ? (delivery==='imbue' && anchor ? [anchor] : [])
    : object && !area ? [object] : chosen.map(r=>r.token!)
  const aimBlocked = blocked || !!(anchor && !area && field && !ground && !inside.has(anchor.id) && !object) ||
    !!remote && eligible.some(row=>!inside.has(row.token!.id)) || !!(cubes && range && cubes.some(({point})=>{
      const square=gmActionField(board,caster,range,point)
      return square.aimBlocked || square.aimOutOfRange
    }))
  const beyond = anchor && range && range.feet!==null && !area
    ? Math.max(0, Math.ceil((gmActionDistance(caster,anchor,boardLevels(board))-range.feet)/feetPerSquare)) : 0
  const push = ground && s.water==='push'
  const entrance=portal && aura ? aim.point : point
  const cells=portal ? (entrance?[entrance,...aim.destination?[aim.destination]:[]]:[]) : cubes?.map(pick=>pick.point)
  const privatePair=portal && (glyph && !glyph.public || [aim.token,aim.exitToken].some(id=>id!==undefined &&
    !board.tokens.some(token=>token.id===id && gmMarkerIsPublic(token) && token.publication?.showEffects!==false)))
  const draft:Strike = {...s, targets:chosen.map(({type,id,name})=>s.targets.find(t=>t.type===type && t.id===id)??{type,id,name}),
    ...(cubes && {deliverySteps:cubes.length-1}),
    aim:push ? aim.destination : entrance, objectId:object?.id, area:portal ? field?.cells : ground && area ? cells ?? coverage?.cells : undefined,
    portalExit:portal ? aim.destination : undefined,
    publicArea:portal ? privatePair ? [] : cells : ground && area && range ? cells ?? gmActionField(board,caster,range,point,false).cells : undefined,
    resourcesOnly:delayed || !!(object && !ground && !area && spell!=='raise') ||
      !!((delivery==='sphere' || aura && (s.concentrate || s.releaseFocus)) && area && !chosen.length && !ground && spell!=='raise' && spell!=='polymorph'),
    preparation:delayed ? {token:anchor?.id,hand:aim.hand} : undefined,
  }
  const hd = spell==='raise' ? chosen.reduce((sum,r)=>{
    const body=board.enemies.find(e=>e.id===r.id)
    return sum+(body && raiseProfile(body)?.hd || 0)
  },0) : 0
  const stamp = JSON.stringify([caster.x,caster.y,anchor?.id,anchor?.x,anchor?.y,chosen.map(r=>[r.type,r.id,r.name,r.token!.id,r.token!.x,r.token!.y])])
  return {draft,point,anchor,area,cells,marks,eligible,aimBlocked,beyond,ground,push,hd,delayed,stamp,portal,
    placed:portal ? !!entrance && !!aim.destination : !!point && (!aim.token || !!anchor) && !!(area || !range?.area && (anchor || ground)),
    share:!portal && point && (!glyph || glyph.public) && (area || marks.length) ? {area,caster:caster.id,anchor:remote || cubes ? undefined : anchor?.id,
      ...(cubes && {picks:cubes}),marks:marks.map(t=>t.id)} : undefined}
}

export function reportedCast(board:GmEncounter,heroes:GmHero[],hero:GmHero,cast:ReturnType<typeof castAt>,
  result:CastResult, turnBlocked:boolean, free:boolean, allow:boolean, t:Translate):
  {strike:Strike}|{strike?:undefined;message:string;override:boolean;field?:'amount'|'weak'} {
  const s = cast.draft
  const missed = result==='fail'
  const strike:Strike = {...s, outcome:result,roll:undefined,override:allow||free,
    parts:missed ? s.parts.map(p=>({type:p.type})) : s.parts}
  const review = reviewStrike(board,heroes,strike)
  const limit = (hero.level??1)+(s.effectSteps??0)
  const name = s.targets[0]?.name || cast.anchor?.name || t('Alvo','Target')
  const error = (message:string,field?:'amount'|'weak')=>({message,field,override:false})
  if (!cast.placed) return error(t('Clique no alvo.','Click a target.'))
  if (s.action.id==='spell-raise' && !cast.delayed) {
    if (!s.targets.length) return error(name+t(' · Escolha um cadáver elegível.',' · Pick an eligible corpse.'))
    if (cast.hd>limit) return error(name+' · '+cast.hd+t(' DV. Limite ',' HD. Limit ')+limit)
  }
  if (!s.targets.length && !s.resourcesOnly && !cast.ground) return error(t('Nenhum alvo. Escolha outro ponto.','No targets. Pick a different point.'))
  if (!review) return error(t('Confira o conjurador, o valor e os ajustes.','Check the caster, amount and adjustments.'))
  if (!missed && review.focusFull) return error(t('Encerre uma concentração antes de iniciar outra.','End a focus before starting another.'))
  if (!missed && review.deals && !s.resourcesOnly && s.parts[0].raw===undefined)
    return error(review.restore?t('Informe a cura.','Enter the healing rolled.'):t('Informe o dano rolado.','Enter the damage rolled.'),'amount')
  if (!missed && review.results.some(r=>r.details[0].weak && r.details[0].missing))
    return error(t('Informe o dado extra de fraqueza.','Enter the extra weakness die.'),'weak')
  if (!review.preparationValid) return error(s.delivery==='glyph'
    ? t('Coloque o glifo longe de outros glifos.','Place the glyph away from other glyphs.')
    : t('Escolha um herói com arma equipada.','Pick a hero holding a weapon.'))
  if (review.tap>(hero.hp??0)) return error(t('PV insuficientes. Reduza o custo em PV.','Insufficient HP. Reduce HP payment.'))
  if (!allow && !free) {
    const disputes:string[]=[]
    if (cast.aimBlocked) disputes.push(name+(cast.beyond ?
      t(' está '+cast.beyond+(cast.beyond===1?' casa':' casas')+' além do alcance.',
        ' is '+cast.beyond+(cast.beyond===1?' square':' squares')+' beyond range.') : t(' · Linha bloqueada',' · Blocked line')))
    if (turnBlocked) disputes.push(hero.name+t(' · Ação indisponível neste turno',' · Action unavailable this turn'))
    if (review.limited) disputes.push(!review.cast?.handsReady ? t('Equipamento indisponível','Equipment not ready') :
      review.cast.prohibitingConditions.length ? review.cast.prohibitingConditions.join(', ') :
      review.mana+t(' Mana · Limite ',' Mana · Limit ')+(hero.combat?.castMax??0))
    if (review.insufficient) disputes.push(review.mana+t(' Mana · Disponível ',' Mana · Available ')+(hero.mana??0)+
      t(' · Gastar só ',' · Spend only ')+(hero.mana??0))
    if (disputes.length) return {message:disputes.join(' · '),override:true}
  }
  if (review.insufficient) strike.mana=hero.mana??0
  if (!(review.insufficient?reviewStrike(board,heroes,strike):review)?.ready)
    return error(cast.portal ? hero.combat?.perks.includes('portalmancer')
      ? t('Confira a entrada, o espaço e a saída.', 'Check entrance, space and exit.')
      : t('Confira a entrada, o espaço e a saída a até 6 casas.','Check entrance, space and exit within 6 squares.') :
      cast.push ? t('Escolha um destino livre ao alcance.','Pick a free destination in range.') :
      s.action.id==='spell-polymorph' ? t('Escolha uma fera com DV válidos nos ajustes.','Choose a legal beast HD in adjustments.') :
      t('Confira os alvos, PV e ajustes do feitiço.','Check targets, HP and spell adjustments.'))
  return {strike}
}
