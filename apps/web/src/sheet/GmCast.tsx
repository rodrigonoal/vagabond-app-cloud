import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import { gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { reviewStrike, spellOf, type Strike } from '@vagabond/domain/gm-offense'
import type { CastPlacement } from '@vagabond/domain/gm-presentation'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmEncounter,GmHero,GmToken } from '@vagabond/domain/gm-table'
import { deliveryIds, type DeliveryId, type SpellMode } from '@vagabond/domain/spell-calculator'
import { castAt, reportedCast, type CastAim, type CastResult } from './gm-cast'
import { useLanguage, useT } from './language'

type Props = {
  board:GmEncounter; heroes:GmHero[]; hero?:GmHero; caster?:GmToken; strike?:Strike
  change:(s:Strike)=>void; deliver:(id:DeliveryId)=>void; share:(placement?:CastPlacement)=>void
  commit:(s:Strike,cast:ReturnType<typeof castAt>)=>boolean
  advanced:(s:Strike)=>void; free:boolean; blocked:boolean
}

export function useMapCast({board,heroes,hero,caster,strike,change,deliver,share,commit,advanced,free,blocked}:Props) {
  const t=useT(), en=useLanguage()==='en'
  const [aim,setAim]=useState<CastAim>({})
  const [notice,setNotice]=useState('')
  const [pending,setPending]=useState<CastResult>()
  const [changed,setChanged]=useState(false)
  const amount=useRef<HTMLInputElement>(null)
  const extra=useRef<HTMLInputElement>(null)
  const committing=useRef(false)
  const reset=()=>{
    setAim({})
    setNotice('')
    setPending(undefined)
    setChanged(false)
    committing.current=false
  }
  const cast=useMemo(()=>strike && caster && hero ? castAt(board,heroes,caster,strike,aim):undefined,
    [board,heroes,caster,strike,aim,hero])
  // Acknowledge only deliberate declarations. A roster refresh should not
  // silently change who will receive a previously agreed roll.
  const prior=useRef<{board:GmEncounter;stamp:string;name?:string}|undefined>(undefined)
  const published=cast?.share
  useLayoutEffect(()=>{
    share(published)
    return ()=>share()
  },[published,share])
  useLayoutEffect(()=>{
    const previous=prior.current
    if (previous && cast && previous.board!==board && previous.stamp!==cast.stamp) {
      setPending(undefined)
      const gone=aim.token!==undefined && !cast.anchor
      setNotice(gone ? previous.name+t(' saiu do encontro. Escolha outro alvo.',' left the encounter. Pick a new target.')
        : t('Alvos alterados. Confira a marcação.','Targets changed. Check the marks.'))
      setChanged(!gone)
    }
    prior.current=cast?.placed?{board,stamp:cast.stamp,name:cast.draft.targets[0]?.name??cast.anchor?.name}:undefined
  },[board,cast,aim.token,t])
  if (!cast || !strike || !caster || !hero) return {reset}
  const {delivery,action,parts}=strike
  const spell=spellOf(action)!
  const review=reviewStrike(board,heroes,cast.draft)
  const noCheck=cast.delayed || spell==='raise' || review?.restore || spell==='missile' && strike.mode!=='damage'
  const damage=!!review?.deals && !cast.draft.resourcesOnly
  const weak=damage && review.results.some(r=>r.details[0].weak && r.details[0].needed)
  const refresh=()=>{setNotice('');setPending(undefined);setChanged(false)}
  const place=(point:GmPoint,id?:number)=>{
    refresh()
    if (delivery==='aura') {
      if (id===undefined || !cast.eligible.some(r=>r.token?.id===id)) return
      const toggled=new Set(aim.toggled)
      if (!toggled.delete(id)) toggled.add(id)
      setAim({toggled:[...toggled]})
    } else if ((delivery==='line'||delivery==='cone') && point.x===caster.x && point.y===caster.y)
      setNotice(t('Clique longe do conjurador para indicar a direção.','Click away from the caster to aim.'))
    else if (cast.push && aim.token && !id) setAim({...aim,destination:point})
    else if (id!==undefined || action.range?.area || cast.ground) setAim({point,token:id})
    else setNotice(t('Clique no alvo.','Click a target.'))
  }
  const switchDelivery=(id:DeliveryId)=>{
    reset()
    deliver(id)
    change({...strike,delivery:id,deliverySteps:undefined,lineWidthSteps:undefined,lineHeightSteps:undefined,
      mana:undefined,targets:[]})
  }
  const resolve=(result:CastResult,override=false)=>{
    if (committing.current) return
    const response=reportedCast(board,heroes,hero,cast,result,blocked,free,override,t)
    if (!response.strike) {
      setNotice(response.message)
      setPending(response.override?result:undefined)
      if (response.field) (response.field==='amount'?amount:extra).current?.focus()
      return
    }
    committing.current=true
    if (!commit(response.strike,cast)) {
      committing.current=false
      setNotice(t('Não foi possível aplicar. Confira o encontro e tente novamente.','Could not apply. Check the encounter and retry.'))
    }
  }
  const input=(key:'raw'|'weak',label:string)=><input type="number" step={1} min={key==='raw'?0:1} inputMode="numeric"
    ref={key==='raw'?amount:extra} aria-label={label} placeholder={key==='weak'?'+':'—'} value={parts[0][key]??''}
    onChange={event=>{
      setNotice('')
      setPending(undefined)
      change({...strike,parts:[{...parts[0],[key]:event.target.value===''?undefined:event.target.valueAsNumber},...parts.slice(1)]})
    }}/>
  const dealing=t('Dano','Damage'), healing=t('Cura','Healing'), effect=t('Efeito','Effect')
  const outcome=(r:CastResult)=>r==='critical'?t('Crítico','Crit'):r==='fail'?t('Errou','Miss'):noCheck?t('Aplicar','Apply'):t('Acertou','Hit')
  const names=cast.draft.targets.map(row=>row.name)
  const prompt=delivery==='cone'||delivery==='line' ? t('Indique a direção','Aim the direction') : action.range?.area ? t('Clique no chão','Click the floor') : t('Clique no alvo','Click a target')
  const single=names[0]??cast.anchor?.name
  const title=cast.push && !aim.destination ? t('Clique no destino','Click destination') :
    !cast.placed ? prompt : cast.delayed && delivery==='glyph' ? t('Glifo','Glyph') :
    cast.area || !single ? names.length+t(' alvos',' targets') : single+(spell==='raise'?t(' (cadáver)',' (corpse)'):'')
  const tools=<div className="gm-cast" data-delivery={delivery}>
    <strong>{action.names[en?1:0]}</strong>
    <select aria-label={t('Método de entrega','Delivery method')} value={delivery} onChange={e=>switchDelivery(e.target.value as DeliveryId)}>
      {deliveryIds.map(id=><option key={id} value={id}>{en?id[0].toUpperCase()+id.slice(1):gmSpellDeliveries.find(d=>d.id===id)?.name}</option>)}
    </select>
    <span className="gm-cast-target" role="status" title={names.join(', ')}>{title}</span>
    {gmSpellDamageType(spell) ? <select aria-label={t('Modo','Mode')} value={strike.mode} onChange={e=>{
      refresh()
      const mode=e.target.value as SpellMode
      change({...strike,mode,damageSteps:mode==='effect'?undefined:strike.damageSteps,effectSteps:mode==='damage'?undefined:strike.effectSteps,mana:undefined})
    }}>
      <option value="damage">{dealing}</option><option value="effect">{effect}</option><option value="both">{t('Ambos','Both')}</option>
    </select> : <span>{review?.restore && damage ? healing : effect}</span>}
    {strike.mode==='both' && <small>+1 · {review?.mana} Mana</small>}
    {cast.placed && <>
      {damage && input('raw',review?.restore?healing:dealing)}
      {weak && <label>{t('Dado extra','Extra die')}{input('weak',t('Dado extra','Extra die'))}</label>}
      {changed ? <button className="gm-button" type="button" onClick={refresh}>{t('Revisei','Reviewed')}</button> :
        (noCheck?['pass'] as const:['fail','pass','critical'] as const).map(result=>
          <button type="button" className="gm-button" key={result} data-result={result} onClick={()=>resolve(result)}>{outcome(result)}</button>)}
    </>}
    {!cast.delayed && <button className="gm-button" aria-label={t('Ajustes do feitiço','Spell adjustments')} type="button" onClick={()=>advanced(cast.draft)}>…</button>}
    {notice && <span className="gm-cast-notice" role="alert">{notice} {pending &&
      <button type="button" className="gm-button" onClick={()=>resolve(pending,true)}>{t('Permitir desta vez','Override once')} · {outcome(pending)}</button>}</span>}
  </div>
  const tool=action.range?.area
  const hover=!cast.placed && delivery!=='aura' ? {tool:tool??'sphere' as const,origin:caster,
    steps:strike.deliverySteps??0,widthSteps:strike.lineWidthSteps??0,heightSteps:strike.lineHeightSteps??0,
    sizeFeet:tool?undefined:2.5} : undefined
  return {reset,tools,place,hover,preview:{area:cast.area,marks:cast.marks}}
}
