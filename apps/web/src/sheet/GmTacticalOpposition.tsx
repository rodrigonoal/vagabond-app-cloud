import { ChevronRight } from 'lucide-react'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmEnemyAbilityNotes, gmEnemyAdvice, gmEnemyZone } from '@vagabond/domain/gm-opposition'
import type { GmPotentialTarget } from '@vagabond/domain/gm-opposition'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { GmInspectorSection } from './GmParticipantInspector'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

export function GmEnemyAdvice({ encounter, enemy, actions, targets, onConsult }: {
  encounter: GmEncounter; enemy: GmEnemy; actions?: readonly GmTacticalAction[]; targets: GmPotentialTarget[]
  onConsult: (id: string) => void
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
  const save = { reflex: t('Reflexo', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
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
  return <div className="gm-tactical-advice" data-blocked={inactive || undefined}>
    <div className="gm-advice-lead">
      {!inactive && active && <button type="button" className="text-button gm-advice-action" onClick={() => onConsult(active.id)}>
        {active.names[lang]} <ChevronRight size={14} aria-hidden="true" /></button>}
      {zone.effective && <div className="gm-advice-zone">
        <strong>{zones[zone.effective]}</strong>
        {zone.wounded && <small>{t('Com metade dos PV ou menos.', 'At half HP or less.')}</small>}
      </div>}
    </div>
    {inactive ? <small>{t('Sem Ação disponível devido aos PV ou estados atuais.', 'Current HP or conditions prevent Actions.')}</small>
      : advice && active ? <>
        <dl className="gm-advice-facts">
          {active.save && <div><dt>{t('Teste do jogador', 'Player’s save')}</dt><dd>{save[active.save]}</dd></div>}
          {damage && <div><dt>{t('Dano', 'Damage')}</dt><dd>{damage}</dd></div>}
          {active.range && <div><dt>{t('Alcance', 'Range')}</dt>
            <dd>{active.range.feet === null ? t('Distante', 'Far') : gmFormatMovement(active.range.feet, english)}</dd></div>}
          {active.recharge && <div><dt>{t('Recarga', 'Recharge')}</dt><dd>{active.recharge}</dd></div>}
          {advice.targets.length > 0 && <div className="gm-advice-target"><dt>{t('Alvos potenciais', 'Potential targets')}</dt>
            <dd>{advice.targets.map(({ name }) => name).join(', ')}</dd></div>}
        </dl>
        <small className="gm-advice-caveat">{advice.timing === 'approach'
          ? t('Se puder se aproximar.', 'If it can move into range.') : advice.timing === 'positioned'
            ? t('Confirme se pode atingir o alvo.', 'Confirm the target is valid.')
            : t('Confira os requisitos da Ação.', 'Check the Action requirements.')}</small>
        <GmInspectorSection title={t('Motivo, requisitos e efeitos', 'Reason, requirements and effects')} className="gm-advice-detail">
            <p>{explanation}</p>
            {zone.rule && <p><MechanicalText text={zone.rule[lang]} /></p>}
            <p>{caveat}</p>
            {active.detail && <p><MechanicalText text={active.detail[lang]} /></p>}
        </GmInspectorSection>
      </> : <small>{t('Confira outras Ações e o posicionamento. Nenhuma prioridade foi identificada pelos dados atuais.',
        'Check other Actions and positioning. The current data does not establish a priority.')}</small>}
    {conditions.length > 0 && <GmInspectorSection title={t('Estados que afetam a Ação', 'Conditions affecting the Action')}>
      <ul className="gm-tactical-targets">{conditions.map((id) =>
        <li key={id}><strong>{statusRules[id][language].name}</strong> · <MechanicalText text={statusRules[id][language].text} /></li>)}</ul>
    </GmInspectorSection>}
    {gmEnemyAbilityNotes(enemy).map((text) => <small key={text[1]}><MechanicalText text={text[lang]} /></small>)}
  </div>
}
