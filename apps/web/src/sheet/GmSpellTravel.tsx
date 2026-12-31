import { useState } from 'react'
import { Check } from 'lucide-react'
import { gmTeleportLanding } from '@vagabond/domain/gm-movement'
import { portalPassage, type PortalConsent } from '@vagabond/domain/gm-spell-zones'
import type { GmEncounter, GmHero } from '@vagabond/domain/gm-table'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { useT } from './language'

type Trip={token:number;zone?:number;point?:GmPoint;consent?:PortalConsent}
export type CommitTrip=(trip:Trip & {point:GmPoint})=>boolean

export function useSpellTravel(board:GmEncounter,heroes:GmHero[],busy:boolean,commit:CommitTrip) {
  const t=useT()
  const [draft,setDraft]=useState<Trip & {board:GmEncounter;invalid?:boolean}>()
  const portals=board.spellZones?.filter(zone=>zone.kind==='portal')??[]
  const granted=new Set(board.tokens.filter(token=>{
    const actor=token.heroId ? heroes.find(hero=>hero.id===token.heroId) : board.enemies.find(enemy=>enemy.id===token.enemyId)
    return actor?.effects?.some(effect=>effect.blinkCaster) ||
      heroes.find(hero => hero.id === token.heroId)?.combat?.features?.some(feature => feature.id === 'magus-esoteric-flow')
  }))
  if(busy || board.grid?.mode==='hex' || !portals.length && !granted.size)return {}
  const name=(token:typeof board.tokens[number])=>heroes.find(hero=>hero.id===token.heroId)?.name ??
    board.enemies.find(enemy=>enemy.id===token.enemyId)?.name ?? (token.name || t('Objeto','Object')+' '+token.id)
  const token=draft?.board===board && board.tokens.find(item=>item.id===draft.token)
  const passage=token && draft.zone ? portalPassage(board,heroes,draft.zone,token.id) : undefined
  const accepts=token && (draft.zone ? passage?.accepts : gmTeleportLanding(board,token,heroes,true))
  if(!token || !accepts)return {buttons:<div className="gm-inspector-buttons" data-spell-travel>
    {[...granted].map(actor=><button key={actor.id} type="button" className="gm-button"
      disabled={!gmTeleportLanding(board,actor,heroes,true)} onClick={()=>setDraft({board,token:actor.id})}>
      {t('Teletransporte','Blink')} · {name(actor)}</button>)}
    {portals.flatMap(zone=>board.tokens.map(actor=>{
      if(!zone.cells.some(cell=>actor.x<cell.x+(zone.side??1) && actor.x+(actor.width??1)>cell.x &&
        actor.y<cell.y+(zone.side??1) && actor.y+(actor.height??1)>cell.y))return null
      const crossing=portalPassage(board,heroes,zone.id,actor.id)
      return crossing && <button type="button" className="gm-button" key={`${zone.id}-${actor.id}`}
        disabled={(crossing.caster.mana??0)<crossing.cost} onClick={()=>setDraft({board,token:actor.id,zone:zone.id})}>
        {t('Atravessar','Cross')} · {name(actor)} · {crossing.cost} Mana</button>
    }))}
  </div>}
  const cells:GmPoint[]=[]
  for(let y=0;y<board.rows;y++)for(let x=0;x<board.columns;x++)if(accepts({x,y}))cells.push({x,y})
  const place=(point:GmPoint)=>setDraft({...draft,point:accepts(point)?point:undefined,invalid:!accepts(point)})
  const cancel=()=>setDraft(undefined)
  const confirm=()=>{
    if(draft.point && commit({...draft,point:draft.point}))cancel()
    else setDraft({...draft,invalid:true,point:undefined})
  }
  const tools=<>
    <strong>{name(token)} · {passage ? 'Portal' : t('Teletransporte','Blink')}</strong>
    {passage?.cost ? <select aria-label={t('Travessia','Crossing')} value={draft.consent??''}
      onChange={event=>setDraft({...draft,consent:event.target.value as PortalConsent})}>
      <option value="" disabled>{t('Consentimento','Consent')}</option>
      <option value="willing">{t('Voluntário','Willing')}</option>
      <option value="unwilling-pass">{t('Involuntário · passou no teste','Unwilling · Cast Check passed')}</option>
      <option value="unwilling-fail">{t('Involuntário · falhou no teste','Unwilling · Cast Check failed')}</option>
    </select> : null}
    <span role="status">{draft.invalid || !cells.length ? t('Destino indisponível','Destination unavailable') :
      draft.point ? `${draft.point.x+1},${draft.point.y+1}` : t('Destino','Destination')}</span>
    <button type="button" className="gm-button" disabled={!draft.point || !!passage?.cost && (!draft.consent || draft.consent==='unwilling-fail')}
      onClick={confirm}><Check size={16}/>{passage ? `${passage.caster.name} · ${passage.cost} Mana` : t('Abrir mão do Movimento','Skip Move')}</button>
  </>
  return {tools,cells,place,cancel,preview:{marks:[token],cubes:draft.point?[draft.point]:undefined}}
}