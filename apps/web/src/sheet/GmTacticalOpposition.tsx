import { useState } from 'react'
import type { Ref } from 'react'
import { Check } from 'lucide-react'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { formatGridDistance } from '@vagabond/domain/distance'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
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
  const zones = { Frontline: t('Vanguarda', 'Frontline'), Midline: t('Linha intermediária', 'Midline'), Backline: t('Retaguarda', 'Backline') }
  const consequences = gmActionConsequences(active)
  const damage = consequences.average !== undefined && (consequences.pool?.[0]
    ? `${consequences.average} (${consequences.pool[0].count > 1 ? consequences.pool[0].count : ''}d${consequences.pool[0].sides})`
    : String(consequences.average))
  const explanation = advice?.timing === 'positioned' ? t('Prioridade do perfil com alvos ao alcance geométrico.',
    'Statblock priority with targets in geometric range.')
    : advice?.timing === 'approach' ? t('Prioridade do perfil se puder se aproximar legalmente.',
      'Statblock priority if it can legally move into range.')
      : t('A sugestão depende do procedimento e da situação na mesa.', 'This suggestion depends on the procedure and the situation at the table.')
  const caveat = t('Confirme visibilidade, cobertura, audição e demais requisitos.', 'Confirm visibility, cover, hearing and other requirements.')
  return <div className="gm-tactical-advice">
    <div className="gm-advice-lead">
      {!inactive && active && <button type="button" className="text-button gm-advice-action" onClick={() => onConsult(active.id)}>
        {active.names[lang]}</button>}
      {zone.effective && <div className="gm-advice-zone">
        <strong>{zones[zone.effective]}</strong>
        {zone.wounded && <small>{t('Com metade dos PV ou menos.', 'At half HP or less.')}</small>}
      </div>}
    </div>
    {inactive ? <small>{t('Sem ação disponível devido aos PV ou estados atuais.', 'Current HP or conditions prevent actions.')}</small>
      : advice && active ? <>
        <dl className="gm-advice-facts">
          {active.save && <div><dt>{t('Teste do jogador', 'Player’s save')}</dt><dd>{save[active.save]}</dd></div>}
          {damage && <div><dt>{t('Dano', 'Damage')}</dt><dd>{damage}</dd></div>}
          {active.range && <div><dt>{t('Alcance', 'Range')}</dt>
            <dd>{active.range.feet === null ? t('Distante', 'Far') : formatGridDistance(active.range.feet, english)}</dd></div>}
          {active.recharge && <div><dt>{t('Recarga', 'Recharge')}</dt><dd>{active.recharge}</dd></div>}
          {advice.targets.length > 0 && <div className="gm-advice-target"><dt>{t('Alvos potenciais', 'Potential targets')}</dt>
            <dd>{advice.targets.map(({ name }) => name).join(', ')}</dd></div>}
        </dl>
        <small className="gm-advice-caveat">{advice.timing === 'approach'
          ? t('Se puder se aproximar.', 'If it can move into range.') : advice.timing === 'positioned'
            ? t('Confirme se pode atingir o alvo.', 'Confirm the target is valid.')
            : t('Confira os requisitos da ação.', 'Check the action requirements.')}</small>
        <details className="gm-advice-detail">
          <summary>{t('Motivo, requisitos e efeitos', 'Reason, requirements and effects')}</summary>
          <div>
            <p>{explanation}</p>
            {zone.rule && <p><MechanicalText text={zone.rule[lang]} /></p>}
            <p>{caveat}</p>
            {active.detail && <p><MechanicalText text={active.detail[lang]} /></p>}
          </div>
        </details>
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
export function GmOppositionTurn({ encounter, targets, inspect, markActed, selected, sectionRef }: {
  encounter: GmEncounter; targets: GmPotentialTarget[]; inspect: (id: number, action?: string) => void; markActed: (id: number) => void; selected?: number
  sectionRef?: Ref<HTMLDetailsElement>
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const pending = encounter.enemies.filter((enemy) => enemy.kind !== 'npc' && enemy.hp > 0 && !gmImmobile(enemy.conditions)
    && !encounter.acted?.enemyIds.includes(enemy.id))
  return <details ref={sectionRef} className="gm-tactical-panel gm-opposition-turn" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>{t('Turno dos inimigos', 'Opposition turn')} · {pending.length}</summary>
    {open && <div className="gm-opposition-queue">
      {pending.length === 0 && <p className="quiet">{t('Todos os inimigos aptos já agiram.', 'All eligible enemies have acted.')}</p>}
      {pending.map((enemy) => <article key={enemy.id} data-selected={enemy.id === selected} className="gm-tactical-opposition-row"
        aria-label={t(`Turno de ${enemy.name}`, `${enemy.name}’s turn`)}>
        <header className="gm-opposition-heading">
          <button type="button" className="text-button gm-opposition-name" aria-pressed={enemy.id === selected}
            onClick={() => inspect(enemy.id)}>{enemy.name}</button>
          <button type="button" className="gm-button gm-opposition-done" onClick={() => markActed(enemy.id)}
            aria-label={t('Marcar ação realizada', 'Mark action taken')} title={t('Marcar ação realizada', 'Mark action taken')}>
            <Check size={16} aria-hidden="true" />
          </button>
        </header>
        <GmEnemyAdvice encounter={encounter} enemy={enemy} targets={targets} onConsult={(action) => inspect(enemy.id, action)} compact />
      </article>)}
    </div>}
  </details>
}
