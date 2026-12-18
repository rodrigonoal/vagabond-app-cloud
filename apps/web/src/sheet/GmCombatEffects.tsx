import {interruptIdle} from '../art/idle'
import { performGesture } from './gm-gesture'
import { playMotion } from '../marionette/player'
import { launch } from './gm-projectile'
import { throwPlate, tempo } from './gm-living'
import { impactPose } from './gm-impact-pose'
import { bolt,spread, strike, rhythm } from './gm-vfx'
import { useState } from 'react'
import { impactResults, type CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import { useT } from './language'
import './gm-combat-effects.css'

export const impacts = {
  slash: ['Corte','Slashing'], blunt: ['Impacto','Blunt'], pierce: ['Perfuração','Piercing'],
  fire: ['Fogo','Fire'], acid: ['Ácido','Acid'], shock: ['Choque','Shock'],
  cold: ['Frio','Cold'], poison: ['Veneno','Poison'], magic: ['Magia','Magic'],
} as const satisfies Record<Exclude<CombatEffect['damageType'], 'untyped'>, readonly [string, string]>
export const feedback = {
  damage: ['Dano','Damage'], miss: ['Erro','Miss'], resist: ['Resistência','Resistance'],
  weak: ['Fraqueza','Weakness'], immune: ['Imunidade','Immunity'], absorb: ['Absorção','Absorption'],
  contact: ['Sem dano confirmado','No confirmed damage'],
} as const

export function AreaControls({area,send,resolve,hidden,toggle}:{
  area:import('@vagabond/domain/gm-table').GmAreaGeometry
  send:(event:import('./gm-effect-field').AreaPlayback)=>void
  resolve?:(event:import('./gm-effect-field').AreaPlayback)=>void
  hidden:boolean;toggle:()=>void
}) {
  const t=useT()
  const [type,choose]=useState<keyof typeof impacts>('fire')
  const [wall,connect]=useState(false)
  const event={area,type,wall:wall&&area.tool==='line'}
  return <div className="gm-field-controls">
    <select aria-label={t('Efeito visual','Visual effect')} value={type} onChange={e=>choose(e.target.value as keyof typeof impacts)}>
      {Object.entries(impacts).map(([id,n])=><option key={id} value={id}>{t(n[0],n[1])}</option>)}
    </select>
    {area.tool==='line'&&<label><input type="checkbox" checked={wall} onChange={e=>connect(e.target.checked)}/>{t('Muralha','Wall')}</label>}
    <button className="gm-button" type="button" onClick={toggle}>{hidden?t('Exibir área','Show area'):t('Ocultar área','Hide area')}</button>
    <button className="gm-button" type="button" onClick={()=>send(event)}>{t('Reproduzir efeito','Play effect')}</button>
    {resolve&&<button className="gm-button" type="button" onClick={()=>resolve(event)}>{t('Resolver efeito','Resolve effect')}</button>}
  </div>
}

export function ManualImpact({ tokens, send }: { tokens: PublicToken[]; send: (event: CombatEffect) => void }) {
  const [open, setOpen] = useState(false)
  const t = useT()
  return <details className="gm-impact-picker" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{t('Mostrar ataque manual','Show manual attack')}</summary>
    {open && <ImpactFields tokens={tokens} send={send} />}
  </details>
}

function ImpactFields({ tokens, send }: { tokens: PublicToken[]; send: (event: CombatEffect) => void }) {
  const t = useT()
  const actors = tokens.filter(token => token.kind !== 'object' && !token.remains)
  const [actor, choose] = useState<number>()
  const [targets, aim] = useState<number[]>([])
  const [type, setType] = useState<CombatEffect['damageType']>('slash')
  const [result, setResult] = useState<CombatEffect['result']>('damage')
  const attacker = actors.find(a => a.id === actor) ?? actors[0]
  if (!attacker) return null
  const name = (a: PublicToken) => (a.name || t('Marcador','Marker')) + ' · ' + (a.x+1) + ', ' + (a.y+1)
  const recipients = actors.filter(a => a.id !== attacker.id)
  const selected = recipients.filter(a => targets.includes(a.id)).map(a => a.id)
  return <>
    <label>{t('Atacante','Attacker')}<select value={attacker.id} onChange={e => { choose(+e.target.value); aim([]) }}>
      {actors.map(a => <option key={a.id} value={a.id}>{name(a)}</option>)}
    </select></label>
    <fieldset><legend>{t('Alvos públicos','Public targets')}</legend>
      {recipients.map(a => <label key={a.id}><input type="checkbox" checked={targets.includes(a.id)}
        onChange={e => aim(e.target.checked ? [...targets, a.id] : targets.filter(id => id !== a.id))} /> {name(a)}</label>)}
    </fieldset>
    <label>{t('Tipo de dano','Damage type')}<select value={type} onChange={e => setType(e.target.value as CombatEffect['damageType'])}>
      {Object.entries(impacts).map(([id, names]) => <option key={id} value={id}>{t(names[0], names[1])}</option>)}
    </select></label>
    <label>{t('Resultado','Result')}<select value={result} onChange={e => setResult(e.target.value as CombatEffect['result'])}>
      {impactResults.map(id => <option key={id} value={id}>{t(feedback[id][0], feedback[id][1])}</option>)}
    </select></label>
    <button className="gm-button" type="button" disabled={!selected.length}
      onClick={() => send({ attacker: attacker.id, targets: selected, damageType:type, result })}>
      {t('Exibir efeito','Show effect')}
    </button>
    <small>{t('Apenas visual. Não altera PV.','Visual only. Does not change HP.')}</small>
  </>
}

export function impactDuration({damageType,result}: Pick<CombatEffect,'damageType'|'result'>) {
  if(result==='absorb')return 915
  if(result==='immune'||result==='resist')return 655
  if(result==='miss')return 385
  return rhythm[damageType]+(result==='weak'?85:0)
}

// Hold only the visual contacts until the source gesture releases its field.
// Each attacker has its own queue. Table writes and controls remain synchronous.
const casting=new WeakMap<HTMLElement,Map<number,CombatEffect[]>>()

// Use the actual positioned sprite, including pitch, camera, support and elevation.
// Batch geometry reads before writing. No animation state goes through the map.
export function showImpact(event: CombatEffect, selector = '.gm-public-map', elapsed=0) {
  const grid = document.querySelector<HTMLElement>(selector)
  if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!grid.dispatchEvent(new CustomEvent('battlefield-impact', { detail: event, cancelable: true }))) return
  const pending=casting.get(grid)
  const batch=pending?.get(event.attacker)
  if (event.delivery==='wave' && batch && !elapsed) {
    batch.push(event)
    return
  }
  const factor=tempo(grid)
  const bounds = grid.getBoundingClientRect()
  const measure = (id: number) => {
    const marker = grid.querySelector<HTMLElement>('[data-token="' + id + '"]')
    if (!marker) return
    interruptIdle(marker,1600*factor)
    return impactPose(marker,bounds,event.damageType)
  }
  const origin = measure(event.attacker)
  const release = origin ? performGesture(grid,origin,event) : 0
  const field = event.field
  if (field) {
    const paint = () => { if (grid.isConnected) spread(grid,field,event.visual==='frostburn'?'fire':event.damageType,event.attacker,origin?.cast,event.visual) }
    if (release) {
      const byActor=pending??new Map<number,CombatEffect[]>()
      const contacts:CombatEffect[]=[]
      casting.set(grid,byActor)
      byActor.set(event.attacker,contacts)
      window.setTimeout(()=>{
        if(byActor.get(event.attacker)===contacts)byActor.delete(event.attacker)
        if(!grid.isConnected)return
        paint()
        for(const contact of contacts)showImpact(contact,selector,release)
      },release)
    } else {
      pending?.delete(event.attacker)
      paint()
    }
  }
  if (origin && release && !field && !event.targets.length && event.gesture === 'cast')
    launch(grid,event,origin,origin,release)
  if (!origin || !event.targets.length) return
  const layer = document.createDocumentFragment()
  for (const id of event.targets) {
    const target = measure(id)
    if (!target) continue
    const { x, y, size } = target
    const element = document.createElement('span')
    element.setAttribute('aria-hidden', 'true')
    element.className = 'gm-impact'
    element.dataset.result = event.result
    element.dataset.hit = event.damageType
    if(event.visual) element.dataset.visual=event.visual
    element.dataset.target = String(id)
    const duration=impactDuration(event)*factor
    const delay = event.flight && event.gesture !== 'card' && id===event.targets[0] ? throwPlate(grid,event.flight,origin,{...target,...target.chest},event.result==='miss',origin.cast,release)
      : event.delivery==='wave' ? Math.max(0,530*factor-elapsed) : release ? launch(grid,event,origin,target,release) : event.delivery==='remote' ? 155*factor : 0
    if (event.result!=='miss' && event.result!=='immune' && event.visual==='leech') {
      const spark = document.createElement('span')
      spark.className = 'gm-life-return'
      spark.style.left = target.chest.x+'px'
      spark.style.top = target.chest.y+'px'
      layer.append(spark)
      const dx = origin.chest.x-target.chest.x, dy=origin.chest.y-target.chest.y
      spark.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'translate('+dx*.45+'px,'+(dy*.45-size*.5)+'px)'},
        {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.5)'}],{duration:540*factor,delay:delay+100*factor,easing:'ease-in-out'})
      window.setTimeout(()=>spark.remove(),delay+700*factor)
    }
    element.style.setProperty('--spell-delay', delay+'ms')
    if (event.guard && id !== event.attacker) performGesture(grid,target,event,delay)
    if (!event.guard && id !== event.attacker && (event.result === 'damage' || event.result === 'weak'))
      window.setTimeout(() => {
        if (target.marker.isConnected && target.sprite?.isConnected) playMotion(target.marker, factor)
      }, delay)
    if(event.delivery)element.dataset.delivery=event.delivery
    element.dataset.ends = String(performance.now() + delay + duration*.68)
    if(target.material)element.dataset.medium=target.material
    element.dataset.attacker = String(event.attacker)
    element.style.left = x + 'px'
    element.style.top = y + 'px'
    element.style.width = size + 'px'
    if(!event.field&&!event.flight&&event.damageType==='shock'&&event.delivery!=='wave'&&event.delivery!=='touch'&&event.result!=='miss')
      window.setTimeout(() => { if (grid.isConnected) bolt(grid,origin,target,factor) },release)
    strike(element,event.visual==='frostburn'?{...event,damageType:'fire'}:event,Math.atan2(target.chest.y-origin.cast.y,target.chest.x-origin.cast.x),delay,duration,target,grid)
    layer.append(element)
    window.setTimeout(() => element.remove(), duration+delay+38)
  }
  const updated = new Set(event.targets)
  grid.querySelectorAll<HTMLElement>('.gm-impact').forEach(previous => {
    if (updated.has(Number(previous.dataset.target))) previous.remove()
  })
  grid.append(layer)
}
