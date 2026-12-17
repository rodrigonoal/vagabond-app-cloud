import { spread, throwPlate, tempo, residue } from './gm-living'
import { useState } from 'react'
import { impactResults, type CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import { useT } from './language'
import './gm-combat-effects.css'

// Aligned with the rows of the illustrated impacts sheet.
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

const rhythm = {
  slash: 460, blunt: 520, pierce: 410, fire: 810, acid: 870, shock: 660,
  cold: 805, poison: 770, magic: 740, untyped: 485,
} satisfies Record<CombatEffect['damageType'], number>

export function impactDuration({damageType,result}: Pick<CombatEffect,'damageType'|'result'>) {
  if(result==='absorb')return 915
  if(result==='immune'||result==='resist')return 655
  if(result==='miss')return 385
  return rhythm[damageType]+(result==='weak'?85:0)
}

// Use the actual positioned sprite, including pitch, camera, support and elevation.
// Batch geometry reads before writing. No animation state goes through the map.
export function showImpact(event: CombatEffect, selector = '.gm-public-map') {
  const grid = document.querySelector<HTMLElement>(selector)
  if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if(event.field)spread(grid,event.field,event.damageType,event.attacker)
  if(!event.targets.length)return
  const factor=tempo(grid)
  const bounds = grid.getBoundingClientRect()
  const measure = (id: number) => {
    const marker = grid.querySelector<HTMLElement>('[data-token="' + id + '"]')
    if (!marker) return
    const pose = marker.querySelector<HTMLCanvasElement>('canvas.pixel-sprite:not([data-remains])')
    const box = (pose ?? marker.querySelector('canvas[data-remains]') ?? marker).getBoundingClientRect()
    return { marker, x: box.left + box.width/2 - bounds.left, y: box.top + box.height/2 - bounds.top,
      size: Math.max(18, Math.min(88, Math.max(box.width, box.height)*.70)),material:marker.dataset.receiver }
  }
  const origin = measure(event.attacker)
  if (!origin) return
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
    element.dataset.target = String(id)
    const duration=impactDuration(event)*factor
    const delay=event.flight&&id===event.targets[0]?throwPlate(grid,event.flight,origin,target,event.result==='miss')
      : event.delivery==='wave'?290*factor:event.delivery==='remote'?155*factor:0
    if(event.result!=='miss')residue(grid,target,event.damageType,delay,event.delivery==='remote')
    if(event.delivery)element.dataset.delivery=event.delivery
    if(delay)element.style.setProperty('--arrival',delay+'ms')
    element.style.setProperty('--duration',duration+'ms')
    element.dataset.ends = String(performance.now() + delay + duration*.68)
    if(target.material)element.dataset.medium=target.material
    element.dataset.attacker = String(event.attacker)
    element.style.left = x + 'px'
    element.style.top = y + 'px'
    element.style.width = size + 'px'
    const index = Object.keys(impacts).indexOf(event.damageType)
    element.style.setProperty('--impact-row', Math.max(0,index) * 12.5 + '%')
    const angle = Math.atan2(y-origin.y, x-origin.x)
    element.style.setProperty('--incoming', angle + 'rad')
    element.style.setProperty('--direction', index === 0 || index === 2 ? angle + 'rad' : '0rad')
    layer.append(element)
    window.setTimeout(() => element.remove(), duration+delay+38)
  }
  const updated = new Set(event.targets)
  grid.querySelectorAll<HTMLElement>('.gm-impact').forEach(previous => {
    if (updated.has(Number(previous.dataset.target))) previous.remove()
  })
  grid.append(layer)
}
