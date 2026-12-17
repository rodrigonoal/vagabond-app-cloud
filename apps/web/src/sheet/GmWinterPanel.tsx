import {winterDarkness} from '@vagabond/domain/gm-winter-light'
import { useState } from 'react'
import { winterById } from '@vagabond/rulebook/gm-titio'
import { patchGmEnemy, type EncounterEdit, type GmEnemy, type GmHero, type GmEncounter } from '@vagabond/domain/gm-table'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmAddTimedCondition } from '@vagabond/domain/gm-tactical-events'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { resolveEnemyDeath } from '@vagabond/domain/gm-remains'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { winterArms, winterProtection, winterCountdown } from '@vagabond/domain/gm-winter'

export function GmWinterPanel({enemy, board, edit, heroes, changeHero, selected, clear}:{
  enemy:GmEnemy; board:GmEncounter; edit:EncounterEdit; heroes:GmHero[]; selected?:string; clear:()=>void
  changeHero:(id:number, patch:(h:GmHero)=>GmHero, label:string)=>void
}) {
  const [id,choose] = useState<number>()
  const profile = winterById.get(enemy.profileId ?? '')
  if (!profile) return null
  const {key, abilities,actions} = profile.entry
  const state = enemy.winter ?? {}
  const patch = (change:(e:GmEnemy)=>GmEnemy,label=enemy.name) => edit(b=>patchGmEnemy(b,enemy.id,change),true,label)
  const toggle = (field:'covered'|'darkness'|'song'|'occupied'|'ink'|'sunlight',label:string) =>
    <button className="gm-button" type="button" aria-pressed={!!state[field]} onClick={()=>{
      patch(e=>{
        const winter = {...e.winter,[field]:!state[field]}
        if (key==='duende' && field==='sunlight') {
          const conditions = e.conditions.filter(c=>c!=='blinded')
          return {...e,winter,conditions:winter.sunlight?[...conditions,'blinded']:conditions}
        }
        return {...e,winter}
      },label)
      if (selected) clear()
    }}>{label}</button>
  const arms = winterArms(enemy)
  const target = heroes.find(h=>board.heroIds.includes(h.id)&&h.id===id)
  const condition = key==='doce' ? 'charmed' : 'frightened'
  const immune = target && gmRecipientImmune({type:'hero',id:target.id,name:target.name,participant:target,form:gmHeroForm(board,target.id)},condition)
  const summon = (kind:'rodolpho'|'geleia',label:string) => <button className="gm-button" type="button"
    onClick={()=>edit(b=>addProfileEnemies(b,'titio-'+kind,kind==='geleia'?'Geleia de Natal':'Rodolpho',1),true,label)}>{label}</button>
  const daily = (action:string,name:string,storm=false) => {
    const used=enemy.dailyUses?.some(u=>u.action===action && u.spent>0)
    return <button type="button" className="gm-button" disabled={!used && (!enemy.hp || (enemy.effects?.length??0)>=24)}
      onClick={()=>{
        edit(b=>{
          const next=patchGmEnemy(b,enemy.id,e=>{
            const rest=e.dailyUses?.filter(u=>u.action!==action)??[]
            return used ? {...e,dailyUses:rest} : {...winterCountdown(e,name,storm?'hour':'round'),dailyUses:[...rest,{action,spent:1}]}
          })
          return storm && !used ? {...next,weather:{...next.weather,snow:true}} : next
        },true,name)
        if(selected)clear()
      }}>{used?'Repor · ':''}{name} · Cd4{storm?' h':''}</button>
  }
  return <section className="gm-winter" aria-label="Regras da aventura">
    {key==='doce' && <>
      <strong>{winterProtection(board,enemy)?'Imortal do Inverno · mínimo 1 PV':'Sem proteção do inverno'}</strong>
      {toggle('covered','Sob cobertura')}
      {(!selected||selected==='creature-3') && daily('creature-3','Natal Branco',true)}
      {(!selected||selected==='creature-0') && daily('creature-0','Chamado de Rodolpho')}
      {(!selected||selected==='creature-1') && toggle('song','Cantiga do Titio')}
      {!board.enemies.some(e=>e.profileId==='titio-rodolpho' && e.hp) && summon('rodolpho','Adicionar Rodolpho')}
    </>}
    {(key==='rodolpho' || key==='doce' && state.song) && <>
      <strong>{key==='doce'?'Cantiga · Vontade · Enfeitiçado Cd4':'Terror III · Vontade · Amedrontado Cd8'}</strong>
      <select aria-label="Alvo de Vontade" value={id??''} onChange={event=>choose(Number(event.target.value)||undefined)}>
        <option value="">Escolher alvo</option>
        {heroes.filter(h=>board.heroIds.includes(h.id)&&!h.archived).map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
      </select>
      <button type="button" className="gm-button" disabled={!target||!!immune||target.conditions.includes(condition)}
        onClick={()=>target&&changeHero(target.id,h=>({...gmAddTimedCondition(h,condition,key==='doce'?4:8,'round'),conditions:[...h.conditions,condition]}),enemy.name)}>
        {immune?'Imune':'Registrar falha'}</button>
      <small>{key==='doce'?'Movimento apenas em direção ao Titio.':'Dano dobrado contra veículos. Pancada empurra alvos até Grandes.'}</small>
    </>}
    {(key==='homem-de-ferro'||key==='saco') && toggle('occupied',state.occupied?'Ocupado · libertar':'Vazio · ocupar')}
    {key==='saco' && <><button type="button" className="gm-button"
      disabled={!state.darkness && !board.tokens.some(t=>t.enemyId===enemy.id)} aria-pressed={!!state.darkness}
      onClick={()=>{edit(b=>winterDarkness(b,heroes,enemy),true,'Manto de escuridão');clear()}}>
      {state.darkness?'Encerrar manto':'Manto de escuridão · apagar luzes'}</button><small>Aura Próxima · dissipe fontes mágicas.</small></>}
    {key==='quebra-nozes' && <>{toggle('sunlight','Sob o sol')}<small>Mordida exige Contido. Mínimo 1 PV salvo crítico, fraqueza ou sol.</small></>}
    {key==='duende' && toggle('sunlight','Sob o sol · Cego')}
    {key==='geleia' && <>
      <button type="button" className="gm-button" disabled={!enemy.hp} onClick={()=>patch(e=>resolveEnemyDeath(e,{...e,hp:0}))}>Sol ou cura · eliminar</button>
      {summon('geleia','Vítima morta · criar Geleia')}
    </>}
    {key==='homem-de-ferro' && <small>Proteção mágica · −d4 em testes de Conjuração contra este alvo.</small>}
    {key==='bengala' && <small>Requer água. Choque · falha por 5 ou mais paralisa (Cd4).</small>}
    {key==='embrulhadora' && toggle('ink','Tinta · 6 m de água · 1 min')}
    {(key==='embrulhadora'||key==='boneco') && <>
      <strong>Braços · {arms.length} {key==='boneco'?'(−1, 2+ de dano)':'(−3, 6+ de dano)'}</strong>
      {Array.from({length:key==='boneco'?4:8},(_,i)=>i+1).map(n=>
        <button type="button" className="gm-button" key={n} aria-label={'Braço '+n} aria-pressed={arms.includes(n)}
          onClick={()=>patch(e=>({...e,winter:{...e.winter,arms:arms.includes(n)?[...state.arms??[],n]:state.arms?.filter(a=>a!==n)}}))}>{n}</button>)}
    </>}
    <details><summary>Regras de {profile.name}</summary>{[...actions,...abilities].map(text=><p key={text}>{text}</p>)}</details>
  </section>
}
