import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, Crosshair, Minus, Plus, SlidersHorizontal, Users } from 'lucide-react'
import { ChoiceOption, Selection } from './Selection'
import { gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import { spellById } from '@vagabond/domain/abilities'
import { spellSupportsConcentration } from '@vagabond/domain/concentration'
import { heldKey } from '@vagabond/domain/weapon-magic'
import { gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { reviewStrike, spellOf, type Strike } from '@vagabond/domain/gm-offense'
import type { CastPlacement } from '@vagabond/domain/gm-presentation'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmLimits, type GmEncounter, type GmHero, type GmToken } from '@vagabond/domain/gm-table'
import { deliveryIds, type DeliveryId, type SpellMode } from '@vagabond/domain/spell-calculator'
import { castAt, pickCast, reportedCast, type CastAim, type CastResult } from './gm-cast'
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
  const [selected,setSelected]=useState<CastResult>()
  const [weak,setWeak]=useState(false)
  const [multi,setMulti]=useState(false)
  const [changed,setChanged]=useState(false)
  const amount=useRef<HTMLInputElement>(null)
  const extra=useRef<HTMLInputElement>(null)
  const committing=useRef(false)
  const reset=()=>{
    setAim({})
    setMulti(false)
    setNotice('')
    setPending(undefined)
    setSelected(undefined)
    setWeak(false)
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
      setSelected(undefined)
      setWeak(false)
      const gone=aim.token!==undefined && !cast.anchor
      setNotice(gone ? previous.name+t(' saiu do encontro. Escolha outro alvo.',' left the encounter. Pick a new target.')
        : t('Alvos alterados. Confira a marcação.','Targets changed. Check the marks.'))
      setChanged(!gone)
    }
    prior.current=cast?.placed?{board,stamp:cast.stamp,name:cast.draft.targets[0]?.name??cast.anchor?.name}:undefined
  },[board,cast,aim.token,t])
  useLayoutEffect(()=>{
    if (weak) extra.current?.focus()
    else if (selected) amount.current?.focus()
  },[selected,weak])
  if (!cast || !strike || !caster || !hero) return {reset}
  const {delivery,action,parts}=strike
  const spell=spellOf(action)!
  // Invalid intermediate input must not unmount the field needed to correct it.
  // Resolve against the original draft, including every reported die.
  const clean=parts.map(part=>({...part,raw:undefined,weak:undefined}))
  const review=reviewStrike(board,heroes,{...cast.draft,parts:clean,...(cast.draft.resourcesOnly && {outcome:'pass' as const})})
  const invalid = (key:'raw'|'weak') => {
    const n=parts[0][key]
    return n!==undefined && (!Number.isInteger(n) || n<(key==='raw'?0:1) || n>gmLimits.number)
  }
  const invalidField=invalid('raw') ? 'raw' : invalid('weak') ? 'weak' : undefined
  const noCheck=cast.delayed || cast.portal || spell==='raise' || review?.restore || spell==='missile' && strike.mode!=='damage'
  const damage=!!review?.deals && !cast.draft.resourcesOnly
  const entry=spellById.get(spell)
  const dice=review?.cast?.damageDice ?? (review?.restore && strike.effectSteps ? {count:strike.effectSteps,sides:6}:undefined)
  const diceLabel=dice && `${dice.count}d${dice.sides}`
  const kit=heroes.find(person=>person.id===cast.anchor?.heroId)?.combat
  const hands=kit?.loadout
  const weapons=(['right','left'] as const).flatMap(hand=>{
    const key=heldKey(hands?.[hand])
    if (!key || !/-\d+$/.test(key) || hand==='left' && key===heldKey(hands?.right)) return []
    const name=kit?.attacks.find(attack=>attack.weapon===key)?.names[en?1:0] ?? key.replace(/-\d+$/,'')
    return [{hand,name:`${name} · ${hand==='right'?t('Direita','Right'):t('Esquerda','Left')}`}]
  })
  const refresh=()=>{setNotice('');setPending(undefined);setChanged(false);setSelected(undefined);setWeak(false)}
  const adjust=(patch:Partial<Strike>)=>{
    refresh()
    change({...strike,parts:clean,mana:undefined,...patch})
  }
  const place=(point:GmPoint,id?:number,add=false)=>{
    if (strike.releaseFocus && delivery==='glyph' && !cast.portal) return
    refresh()
    if(cast.portal) {
      if(delivery==='glyph' || aim.point && !aim.destination)setAim({...aim,destination:point,exitToken:id})
      else setAim({point,token:id})
      return
    }
    if (parts.some(part=>part.raw!==undefined || part.weak!==undefined)) change({...strike,parts:clean})
    if (delivery==='cube' || delivery==='remote' && id!==undefined && !cast.push) {
      const next=pickCast(aim,point,id,delivery==='cube',multi || add)
      setAim(next)
    } else if (delivery==='aura') {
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
    adjust({delivery:id,deliverySteps:undefined,lineWidthSteps:undefined,lineHeightSteps:undefined,
      concentrate:false,quickening:false,arcaneSurge:false,targets:[]})
  }
  const resolve=(result:CastResult,override=false)=>{
    if (committing.current) return
    if (result!=='fail' && invalidField) {
      const field=invalidField==='raw'?amount:extra
      field.current?.focus()
      return
    }
    const response=reportedCast(board,heroes,hero,cast,result,blocked,free,override,t)
    if (!response.strike) {
      setNotice(response.message)
      if (response.field==='weak') setWeak(true)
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
    ref={key==='raw'?amount:extra} max={gmLimits.number} aria-invalid={invalid(key)} aria-label={label} placeholder={key==='weak'?'+':diceLabel??'—'} value={parts[0][key]??''}
    onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(!event.repeat)resolve(selected??'pass')}}}
    onChange={event=>{
      setNotice('')
      setPending(undefined)
      change({...strike,parts:[{...parts[0],[key]:event.target.value===''?undefined:event.target.valueAsNumber},...parts.slice(1)]})
    }}/>
  const dealing=t('Dano','Damage'), healing=t('Cura','Healing'), effect=t('Efeito','Effect')
  const outcome=(r:CastResult)=>r==='critical'?t('Crítico','Crit'):r==='fail'?t('Errou','Miss'):noCheck?t('Aplicar','Apply'):t('Acertou','Hit')
  const names=cast.draft.targets.map(row=>row.name)
  const prompt=delivery==='sphere' ? t('Centro','Center') : delivery==='cone'||delivery==='line' ? t('Direção','Direction') :
    delivery==='cube'||delivery==='glyph' ? t('Quadrado','Square') : t('Alvo','Target')
  const single=names[0]??cast.anchor?.name
  const title=cast.portal ? !cast.draft.aim ? t('Entrada','Entrance') : !aim.destination ?
    hero.combat?.perks.includes('portalmancer') ? t('Saída · Distante','Exit · Far') : t('Saída · até 6 casas','Exit · within 6 squares') :
    [cast.draft.aim,aim.destination].map(cell=>`${cell.x+1},${cell.y+1}`).join(' ↔ ') :
    cast.push && !aim.destination ? t('Clique no destino','Click destination') :
    !cast.placed ? prompt : cast.delayed && delivery==='glyph' ? t('Glifo','Glyph') :
    cast.area || names.length>1 || !single ? names.length+(names.length===1?t(' alvo',' target'):t(' alvos',' targets')) : single+(spell==='raise'?t(' (cadáver)',' (corpse)'):'')
  const activeAura=strike.releaseFocus && delivery==='aura'
  const step=(key:'damageSteps'|'effectSteps'|'deliverySteps'|'lineWidthSteps'|'lineHeightSteps',label:string,value:string)=>{
    if (activeAura && key!=='damageSteps') return <strong title={label} data-step={key}>{value}</strong>
    const count=strike[key]??0
    const alter=(delta:number)=>adjust({[key]:count+delta})
    return <span className="gm-cast-step" title={label} data-step={key}>
      <button type="button" disabled={!count} aria-label={t('Reduzir ','Decrease ')+label} onClick={()=>alter(-1)}><Minus size={15}/></button>
      <span>{value}</span>
      <button type="button" aria-label={t('Aumentar ','Increase ')+label} disabled={count>=99} onClick={()=>alter(1)}><Plus size={15}/></button>
    </span>
  }
  const estimate=review?.cast
  const feet=en?' ft':' pés'
  const tools=<div className="gm-cast" data-delivery={delivery}>
    <div className="gm-cast-head">
      <div className="gm-cast-summary">
        <strong>{action.names[en?1:0]}</strong>
        <span data-mana>{review?.mana??'—'} Mana</span>
      </div>
      <Selection instantMenu disabled={strike.releaseFocus} aria-label={t('Método de entrega','Delivery method')} value={delivery} onChange={value=>switchDelivery(value as DeliveryId)}>
        {deliveryIds.map(id=><ChoiceOption key={id} value={id}>{en?id[0].toUpperCase()+id.slice(1):gmSpellDeliveries.find(d=>d.id===id)?.name}</ChoiceOption>)}
      </Selection>
      {cast.portal && <span className="gm-cast-step" title={t('Lado do portal','Portal side')}>
        <button type="button" disabled={(strike.portalSide??1)<=1} aria-label={t('Reduzir portal','Shrink portal')} onClick={()=>adjust({portalSide:(strike.portalSide??1)-1})}><Minus size={15}/></button>
        <span>{(strike.portalSide??1)*5}{feet}</span>
        <button type="button" disabled={(strike.portalSide??1)>=Math.min(6,board.columns,board.rows)} aria-label={t('Ampliar portal','Enlarge portal')} onClick={()=>adjust({portalSide:(strike.portalSide??1)+1})}><Plus size={15}/></button>
      </span>}
      {!cast.portal && (delivery==='remote' || delivery==='cube') && <button type="button" className="gm-button gm-cast-icon" aria-pressed={multi}
        aria-label={t('Múltiplos alvos','Multiple targets')} title={t('Adicionar ou remover · Ctrl/Cmd','Add or remove · Ctrl/Cmd')} onClick={()=>setMulti(!multi)}><Users size={17}/></button>}
    {entry?.damageBase && gmSpellDamageType(spell) ? <div className="gm-cast-segments" role="group" aria-label={t('Modo','Mode')}>
      {(['damage','both','effect'] as const).filter(mode => spell !== 'missile' || mode !== 'effect').map((mode:SpellMode)=><button className="gm-button" key={mode} type="button" data-mode={mode} disabled={activeAura}
        aria-pressed={strike.mode===mode} onClick={()=>{if(mode!==strike.mode) adjust({mode,damageSteps:mode==='effect'?undefined:strike.damageSteps,effectSteps:mode==='damage'?undefined:strike.effectSteps})}}>
        {mode==='damage'?dealing:mode==='both'?t('Ambos','Both'):effect}</button>)}
    </div> : <strong>{review?.restore && damage ? healing : effect}</strong>}
    {!cast.delayed && <>
      {diceLabel && !review?.restore && step('damageSteps',dealing,diceLabel)}
      {strike.mode!=='damage' && entry?.upcast && spell!=='ward' && step('effectSteps',effect,review?.restore ? `${strike.effectSteps??0}d6` : `${effect} +${strike.effectSteps??0}`)}
      {estimate?.size!==undefined && ['aura','sphere','line','cone'].includes(delivery) && step('deliverySteps',t('Área','Area'),estimate.size+feet)}
      {delivery==='line' && <>
        {step('lineWidthSteps',t('Largura','Width'),`↔ ${estimate?.width}${feet}`)}
        {step('lineHeightSteps',t('Altura','Height'),`↕ ${estimate?.height}${feet}`)}
      </>}
    </>}
    {cast.delayed && delivery==='imbue' && cast.placed && (weapons.length ? <Selection instantMenu aria-label={t('Arma','Weapon')} value={aim.hand??''}
      onChange={value=>setAim({...aim,hand:value as 'left'|'right'})}>
      <ChoiceOption value="" disabled>{t('Arma','Weapon')}</ChoiceOption>
      {weapons.map(({hand,name})=><ChoiceOption key={hand} value={hand}>{name}</ChoiceOption>)}
    </Selection> : <span role="alert">{t('Sem arma equipada','No weapon equipped')}</span>)}
    {!cast.delayed && !strike.releaseFocus && !cast.portal && <button className="gm-button gm-cast-icon" aria-label={t('Ajustes do feitiço','Spell adjustments')} title={t('Ajustes do feitiço','Spell adjustments')} type="button" onClick={()=>advanced(cast.draft)}><SlidersHorizontal size={16}/></button>}
    </div>
    <div className="gm-cast-resolve">
    <span className="gm-cast-target" role="status" title={names.join(', ')}><Crosshair size={15}/><span>{title}</span></span>
    {cast.placed && <>
      {changed ? <button className="gm-button" type="button" onClick={refresh}>{t('Revisei','Reviewed')}</button> :
        !noCheck && <div className="gm-cast-segments">{(['pass','fail','critical'] as const).map(result=>
          <button type="button" className="gm-button" key={result} data-result={result} aria-pressed={selected===result} onClick={()=>{
            if (result==='fail') return resolve(result)
            setNotice('');setPending(undefined);setSelected(result)
          }}>{outcome(result)}</button>)}</div>}
      {!changed && (noCheck || selected) && <>
        {damage && input('raw',review?.restore?healing:dealing)}
        {weak && <label>{t('Dado extra','Extra die')}{input('weak',t('Dado extra','Extra die'))}</label>}
        <button type="button" className="gm-button" data-confirm disabled={cast.delayed && delivery==='imbue' && !weapons.some(item=>item.hand===aim.hand)} onClick={()=>resolve(selected??'pass')}><Check size={16}/>{t('Confirmar','Confirm')}</button>
      </>}
    </>}
    {!cast.delayed && !strike.releaseFocus && entry && spellSupportsConcentration(entry,delivery) && <label className="gm-cast-focus"><input type="checkbox" checked={!!strike.concentrate}
      onChange={event=>change({...strike,concentrate:event.target.checked})}/>{t('Concentrar','Concentrate')}</label>}
    </div>
    {invalidField && <span className="gm-cast-notice" role="alert">
      {t('Informe um número inteiro de ', 'Enter a whole number from ')}{invalidField==='raw'?0:1}{t(' a ', ' to ')}{gmLimits.number}.
    </span>}
    {notice && <span className="gm-cast-notice" role="alert">{notice} {pending &&
      <button type="button" className="gm-button" onClick={()=>resolve(pending,true)}>{t('Permitir desta vez','Override once')} · {outcome(pending)}</button>}</span>}
  </div>
  const tool=action.range?.area
  const hover=!cast.placed && delivery!=='aura' ? {tool:tool??'sphere' as const,origin:caster,
    steps:strike.deliverySteps??0,widthSteps:strike.lineWidthSteps??0,heightSteps:strike.lineHeightSteps??0,
    sizeFeet:tool?undefined:2.5} : undefined
  return {reset,tools,place,hover,preview:{area:cast.area,cubes:cast.cells,marks:cast.marks}}
}
