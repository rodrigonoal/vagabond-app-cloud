import { useState } from 'react'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { formatGridDistance } from '@vagabond/domain/distance'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmEnemyAbilityNotes, gmEnemyAdvice, gmEnemyZone } from '@vagabond/domain/gm-opposition'
import type { GmPotentialTarget } from '@vagabond/domain/gm-opposition'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

export function GmEnemyAdvice({ encounter, enemy, actions, targets, onConsult, compact = false }: {
  encounter: GmEncounter; enemy: GmEnemy; actions?: readonly GmTacticalAction[]; targets: GmPotentialTarget[]
  onConsult: (id: string) => void; compact?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const lang = english ? 1 : 0
  const options = actions ? Array.from(actions) : gmCreatureActions(enemy)
  const zone = gmEnemyZone(enemy)
  const advice = gmEnemyAdvice(encounter, enemy, targets, options)
  const inactive = enemy.hp === 0 || gmImmobile(enemy.conditions)
  const conditions = enemy.conditions.filter((id) =>
    id === 'dazed' || id === 'restrained' || id === 'charmed' || id === 'blinded' || id === 'prone' ||
    id === 'confused' || id === 'frightened' || id === 'berserk')
  const save = { reflex: t('Reflexos', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
  const active = advice?.action
  return <div className="gm-tactical-advice">
    {zone.rule && <small><MechanicalText text={zone.rule[lang]} />{' '}
      {zone.wounded && t('Com metade dos PV ou menos.', 'At half HP or less.')}</small>}
    {inactive ? <small>{t('Sem ação disponível devido aos PV ou estados atuais.', 'Current HP or conditions prevent actions.')}</small>
      : advice && active ? <>
        <button type="button" className="text-button" onClick={() => onConsult(active.id)}>{active.names[lang]}</button>
        <small>{advice.timing === 'positioned' ? t('Prioridade do perfil com alvos ao alcance geométrico.',
          'Statblock priority with targets in geometric range.')
          : advice.timing === 'approach' ? t('Prioridade do perfil se puder se aproximar legalmente.',
            'Statblock priority if it can legally move into range.')
            : t('A sugestão depende do procedimento e da situação na mesa.', 'This suggestion depends on the procedure and the situation at the table.')}</small>
        {advice.targets.length > 0 && <small>{t('Alvos potenciais', 'Potential targets')} · {advice.targets.map(({ name }) => name).join(', ')}</small>}
        <small>{t('Confirme visibilidade, cobertura, audição e demais requisitos.',
          'Confirm visibility, cover, hearing and other requirements.')}</small>
        {active.save && <small>{t('Resistência', 'Save')} · {save[active.save]}</small>}
        {active.range && <small>{t('Alcance', 'Range')} · {active.range.feet === null ? t('Distante', 'Far') : formatGridDistance(active.range.feet, english)}</small>}
        {active.detail && <small><MechanicalText text={active.detail[lang]} /></small>}
        {active.recharge && <small>{t('Recarga', 'Recharge')} · {active.recharge}</small>}
      </> : <small>{t('Confira outras ações e o posicionamento. Nenhuma prioridade foi identificada pelos dados atuais.',
        'Check other actions and positioning. The current data does not establish a priority.')}</small>}
    {!compact && conditions.length > 0 && <details>
      <summary>{t('Estados que afetam a ação', 'Conditions affecting the action')}</summary>
      <ul className="gm-tactical-targets">{conditions.map((id) =>
        <li key={id}><strong>{statusRules[id][language].name}</strong> · <MechanicalText text={statusRules[id][language].text} /></li>)}</ul>
    </details>}
    {!compact && gmEnemyAbilityNotes(enemy).map((text) => <small key={text[1]}><MechanicalText text={text[lang]} /></small>)}
  </div>
}
export function GmOppositionTurn({ encounter, targets, inspect, markActed }: {
  encounter: GmEncounter; targets: GmPotentialTarget[]; inspect: (id: number, action?: string) => void; markActed: (id: number) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const pending = encounter.enemies.filter((enemy) => enemy.kind !== 'npc' && enemy.hp > 0 && !gmImmobile(enemy.conditions)
    && !encounter.acted?.enemyIds.includes(enemy.id))
  return <details className="gm-tactical-panel" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>{t('Turno dos inimigos', 'Opposition turn')} · {pending.length}</summary>
    {open && <div>
      {pending.length === 0 && <small>{t('Nenhum inimigo disponível ainda por agir.', 'No available enemies left to act.')}</small>}
      {pending.map((enemy) => <article key={enemy.id} className="gm-tactical-opposition-row" aria-label={t(`Turno de ${enemy.name}`, `${enemy.name}’s turn`)}>
        <button type="button" className="text-button" onClick={() => inspect(enemy.id)}>{enemy.name}</button>
        <GmEnemyAdvice encounter={encounter} enemy={enemy} targets={targets} onConsult={(action) => inspect(enemy.id, action)} compact />
        <button type="button" className="gm-button" onClick={() => markActed(enemy.id)}>{t('Marcar ação realizada', 'Mark action taken')}</button>
      </article>)}
    </div>}
  </details>
}
