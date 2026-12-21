import { useState, type RefObject } from 'react'
import { Flame, Orbit, Play, Zap } from 'lucide-react'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { CombatEffect, SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { gmDruidDamageTypes, type GmDruidDamageType } from '@vagabond/domain/gm-druid'
import { gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import { deliveryIds, type DeliveryId } from '@vagabond/domain/spell-calculator'
import { effectField } from './gm-effect-field'
import { beastStatText } from './BeastReference'
import { useLanguage, useT } from './language'

const samples: Record<GmDruidDamageType, SpellVisual> = {
  acid: 'goop', blunt: 'kinesis', cold: 'freeze', fire: 'burn', magic: 'missile',
  pierce: 'kinesis', poison: 'gas', shock: 'zap', slash: 'kinesis',
}

export function GmSpellPreview({ grid, board, name }: {
  grid: RefObject<HTMLDivElement | null>
  board: GmEncounter
  name: (token: GmToken) => string
}) {
  const translate = useT()
  const english = useLanguage() === 'en'
  const [damage, setDamage] = useState<GmDruidDamageType>('fire')
  const [method, setMethod] = useState<DeliveryId>('remote')
  const [blocked, setBlocked] = useState(false)
  const [caster, setCaster] = useState<number>()
  const [target, setTarget] = useState<number>()
  const actors = board.tokens.filter(token => token.kind === 'hero' || token.kind === 'enemy')
  const attacker = actors.find(token => token.id === caster) ?? actors.find(token => token.kind === 'hero') ?? actors[0]
  const others = actors.filter(token => token !== attacker)
  const victim = others.find(token => token.id === target) ?? others.find(token => token.kind !== attacker?.kind) ?? others[0]
  const cast = (damageType: GmDruidDamageType) => {
    if (!attacker || !victim) return
    setDamage(damageType)
    setBlocked(false)
    const visual = samples[damageType]
    const detail: CombatEffect = {
      attacker: attacker.id, targets: [], result: 'damage', visual, method, damageType,
      mode: visual === 'missile' ? 'effect' : 'damage', gesture: 'cast',
    }
    if (method === 'remote' || method === 'touch' || method === 'imbue') {
      detail.targets = [victim.id]
      if (method !== 'imbue') detail.delivery = method
      if (method === 'remote' && visual === 'missile') {
        detail.gesture = 'missile'
        detail.bolts = 3
      }
    } else {
      const centered = method === 'cube' || method === 'sphere' || method === 'glyph' ? 'chosen' : 'actor'
      const cue = effectField(board, undefined, attacker, {
        feet: null, area: method, centered, size: 0, deliverySteps: method === 'cube' ? 3 : 0,
      }, victim)
      if (!cue) {
        setBlocked(true)
        return
      }
      detail.field = cue.field
    }
    grid.current?.dispatchEvent(new CustomEvent('battlefield-impact', { cancelable: true, detail }))
  }
  const option = (token: GmToken) => <option key={token.id} value={token.id}>{name(token) || `#${token.id}`}</option>
  return <div role="group" aria-label={translate('Prévia de magia', 'Spell preview')}
    style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5, paddingBlock: 6, minWidth: 0 }}>
    {victim ? <>
      <div style={{ display: 'flex', gap: 5, flex: '1 1 230px', minWidth: 0 }}>
        <select className="gm-button" aria-label={translate('Conjurador', 'Caster')} value={attacker.id}
          style={{ minWidth: 0, flex: 1 }} onChange={event => setCaster(Number(event.target.value))}>{actors.map(option)}</select>
        <select className="gm-button" aria-label={translate('Alvo', 'Target')} value={victim.id}
          style={{ minWidth: 0, flex: 1 }} onChange={event => setTarget(Number(event.target.value))}>{others.map(option)}</select>
      </div>
      <div style={{ display: 'flex', gap: 5, flex: '1 1 248px', minWidth: 0 }}>
        <select className="gm-button" aria-label={translate('Tipo de dano', 'Damage type')} value={damage}
          style={{ minWidth: 0, flex: 1 }} onChange={event => setDamage(event.target.value as GmDruidDamageType)}>
          {gmDruidDamageTypes.map(kind => <option key={kind} value={kind}>{beastStatText(kind[0].toUpperCase() + kind.slice(1), english)}</option>)}
        </select>
        <select className="gm-button" aria-label={translate('Entrega', 'Delivery')} value={method}
          style={{ minWidth: 0, flex: 1 }} onChange={event => { setMethod(event.target.value as DeliveryId); setBlocked(false) }}>
          {deliveryIds.map(id => <option key={id} value={id} disabled={board.grid?.mode === 'hex' && !['remote','touch','imbue'].includes(id)}>
            {english ? id[0].toUpperCase() + id.slice(1) : gmSpellDeliveries.find(item => item.id === id)?.name}
          </option>)}
        </select>
        <button className="gm-button" type="button" title={translate('Reproduzir magia', 'Play spell')} onClick={() => cast(damage)}>
          <Play size={16} />
        </button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        <button className="gm-button" type="button" onClick={() => cast('fire')}><Flame size={16} />{translate('Fogo', 'Fire')}</button>
        <button className="gm-button" type="button" onClick={() => cast('magic')}><Orbit size={16} />{translate('Mísseis', 'Missiles')}</button>
        <button className="gm-button" type="button" onClick={() => cast('shock')}><Zap size={16} />{translate('Raio', 'Lightning')}</button>
      </div>
      {blocked && <output>{translate('Área bloqueada ou fora do mapa.', 'Area blocked or outside the map.')}</output>}
    </> : <span className="quiet">{translate('São necessários dois combatentes.', 'Two combatants required.')}</span>}
  </div>
}