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

// Use the actual positioned sprite, including pitch, camera, support and elevation.
// Batch geometry reads before writing. No animation state goes through the map.
export function showImpact(event: CombatEffect, selector = '.gm-public-map') {
  const grid = document.querySelector<HTMLElement>(selector)
  if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bounds = grid.getBoundingClientRect()
  const measure = (id: number) => {
    const marker = grid.querySelector<HTMLElement>('[data-token="' + id + '"]')
    if (!marker) return
    const box = (marker.querySelector('.pixel-sprite') ?? marker).getBoundingClientRect()
    return { x: box.left + box.width/2 - bounds.left, y: box.top + box.height/2 - bounds.top,
      size: Math.max(16, Math.min(72, Math.max(box.width, box.height)*.58)) }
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
    element.dataset.ends = String(performance.now() + 370)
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
    window.setTimeout(() => element.remove(), 510)
  }
  const updated = new Set(event.targets)
  grid.querySelectorAll<HTMLElement>('.gm-impact').forEach(previous => {
    if (updated.has(Number(previous.dataset.target))) previous.remove()
  })
  grid.append(layer)
}
