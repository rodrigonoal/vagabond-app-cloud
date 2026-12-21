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

export function showImpact(event: CombatEffect, selector = '.gm-public-map') {
  const grid = document.querySelector<HTMLElement>(selector)
  grid?.dispatchEvent(new CustomEvent('battlefield-impact', { detail: event, cancelable: true }))
}
