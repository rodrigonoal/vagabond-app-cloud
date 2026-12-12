import { ChoiceField, ChoiceOption, Selection } from './Selection'
import type { SelectionFocus } from './Selection'
import type { Ref } from 'react'
import { gmActionConsequences, gmCombatValue, gmIsAttack, gmMatchingRecipient, gmRecipientKey, gmResistanceHints, gmResolutionPreview } from '@vagabond/domain/gm-resolution'
import type { GmResolutionDraft, GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmDruidDamageTypes, gmDruidFeatures } from '@vagabond/domain/gm-druid'
import { beastStatText } from './BeastReference'
import { GmInspectorSection } from './GmParticipantInspector'
import { gmDefenses, gmLimits, gmOutcomes } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { openQuickDice } from './QuickDiceRoller'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

export function GmTacticalResolution({ enemy, actions, recipients, update, confirm, markActed, acted, flanked, targetRef, picking, pickTarget, chooseTarget, outsideRange }: {
  enemy: GmEnemy; actions: readonly GmTacticalAction[]; recipients: readonly GmResolutionRecipient[]
  update: (apply: (draft?: GmResolutionDraft) => GmResolutionDraft | undefined) => void
  confirm: (draft: GmResolutionDraft, action: GmTacticalAction) => void; markActed: () => void; acted: boolean
  flanked: (target: GmToken) => boolean
  targetRef?: Ref<SelectionFocus>; picking: boolean; pickTarget: () => void
  chooseTarget: (target?: GmResolutionRecipient) => void
  outsideRange: boolean
}) {
  const t = useT()
  const locale = useLanguage()
  const lang = locale === 'en' ? 1 : 0
  const draft = enemy.pendingResolution
  const pendingAction = draft && actions.find(({ id }) => id === draft.action)
  const target = gmMatchingRecipient(recipients, draft?.target)
  const flank = !!(target?.token && gmIsAttack(pendingAction) && flanked(target.token))
  const review = draft && target && gmResolutionPreview(draft, pendingAction, enemy, target)
  const receipt = enemy.lastResolution
  const saveNames = { reflex: t('Reflexo', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
  const outcomeNames = { pass: t('Êxito', 'Pass'), fail: t('Fracasso', 'Fail'), critical: t('Crítico', 'Critical') }
  const defenseNames = { save: t('Resistência', 'Save'), guard: t('Defesa com arma', 'Guard with a weapon'), manual: t('Procedimento manual', 'Manual procedure') }
  const rules = gmActionConsequences(pendingAction)
  const hero = target?.type === 'hero' ? target.participant as GmHero | undefined : undefined
  const ancestry = target?.form ? undefined : hero?.combat
  const typeMatters = !!target?.form || !!hero && gmDruidFeatures(hero).tempest > 0
    || !!ancestry?.damageImmunities?.length || !!ancestry?.damageReduction || !!ancestry?.halfDamageType
  const recordDamage = !!review?.outcome && (review.damage === undefined || draft?.rawDamage !== undefined)
  const guards = target?.type === 'hero' ? (target.participant as GmHero | undefined)?.combat?.attacks.filter((attack) => attack.defense !== undefined) : undefined
  const hints = gmResistanceHints(enemy, target, pendingAction, draft?.defense === 'save' ? pendingAction?.save : undefined)
  const secondaryHints = rules.secondary && gmResistanceHints(enemy, target, pendingAction, rules.secondary)
  const patch = (change: Partial<GmResolutionDraft>) => update((current) => current && ({ ...current, ...change }))
  const outcome = (value: string) => gmOutcomes.find((outcome) => outcome === value)
  const numberField = (label: string, field: 'roll' | 'modifier' | 'difficulty' | 'guardCrit' | 'rawDamage' | 'armor' | 'reduction' | 'damage' | 'weakRoll',
    options: { min?: number; max?: number; placeholder?: string; short?: string } = {}) => {
    const { min = 0, max = gmLimits.number, placeholder, short } = options
    return <label className={short ? 'field gm-inline-field' : 'field'}><span>{short ?? label}</span>
      <input aria-label={short ? label : undefined} type="number" min={min} max={max} placeholder={placeholder} value={draft?.[field] ?? ''} onChange={(event) => {
        const value = event.currentTarget.value
        patch({ [field]: value === '' ? field === 'modifier' || field === 'reduction' ? 0 : undefined
          : Math.min(max, Math.max(min, gmCombatValue(Number(value)))) })
      }} />
    </label>
  }
  if (!draft && !receipt) return null
  const discard = <button type="button" className="text-button" onClick={() => update(() => undefined)}
    aria-label={t('Descartar resolução', 'Discard resolution')}>{t('Descartar', 'Discard')}</button>
  return <div className="gm-resolution-flow">
      {!draft && receipt && <small className="gm-resolution-receipt" aria-live="polite">
        {t('Último resultado', 'Last result')} · {receipt.target?.name} · {outcomeNames[receipt.confirmedOutcome]} · {receipt.confirmedDamage} {t('de dano', 'damage')}
        {receipt.confirmedCondition && ` · ${statusRules[receipt.confirmedCondition][locale].name}`}
        {receipt.usedLuck && ` · ${t('Sorte informada', 'Luck reported')}`}{receipt.special && ` · ${receipt.special}`}
      </small>}
      {!draft && receipt && !acted && <button className="gm-button" type="button" onClick={markActed}>{t('Marcar Ação realizada', 'Mark Action taken')}</button>}
      {draft && <>
        <div className="gm-resolution-target">
        <ChoiceField className="field" label={<span className="sr-only">{t('Alvo', 'Target')}</span>}>
          <Selection ref={targetRef} aria-label={t('Alvo escolhido pelo mestre', 'GM’s chosen target')}
            value={target ? gmRecipientKey(target) : ''} onChange={(selectedValue) => chooseTarget(recipients.find((recipient) => gmRecipientKey(recipient) === selectedValue))}>
            <ChoiceOption value="">{t('Escolha um alvo', 'Choose a target')}</ChoiceOption>
            {recipients.map((recipient) => <ChoiceOption key={gmRecipientKey(recipient)} value={gmRecipientKey(recipient)}>{recipient.name}</ChoiceOption>)}
          </Selection>
        </ChoiceField>
        {recipients.some(({ token }) => token) && <button type="button" className="gm-button" aria-pressed={picking} onClick={pickTarget}>
          {picking ? t('Cancelar seleção', 'Cancel selection') : t('Visar no mapa', 'Target on map')}</button>}
        </div>
        {target && <>
          {outsideRange && <small className="warning">{t('Alvo fora do alcance geométrico.', 'Target outside geometric range.')}</small>}
          {draft.defense === 'save' && pendingAction?.alwaysHits && <small>{t('Este ataque acerta automaticamente.', 'This attack hits automatically.')}</small>}
          {draft.defense === 'save' && pendingAction?.save && <div className="gm-player-prompt">
            <span>{t('Peça ao jogador', 'Ask the player for')}</span>
            <strong>{saveNames[pendingAction.save]} · {review?.difficulty ?? t('dificuldade em aberto', 'difficulty unknown')}</strong>
          </div>}
          <div className="gm-resolution-result">
          <ChoiceField className="field" label={<span className="sr-only">{t('Resultado do jogador', 'Player result')}</span>}>
            <Selection aria-label={t('Resultado informado pelo jogador', 'Player-reported outcome')}
              value={draft.outcome ?? ''} onChange={(selectedValue) => patch({ outcome: outcome(selectedValue) })}>
              <ChoiceOption value="">{t('Calcular pelo d20', 'Calculate from d20')}</ChoiceOption>
              {gmOutcomes.map((id) => <ChoiceOption key={id} value={id}>{outcomeNames[id]}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          {!draft.outcome && !(draft.defense === 'save' && pendingAction?.alwaysHits) && numberField(t('Valor d20 informado', 'Reported d20 face'), 'roll', { min: 1, max: 20, short: 'd20' })}
          </div>
          {rules.secondary && (review?.outcome === 'fail' || draft.defense === 'guard' && (review?.damage ?? 0) > 0) && <>
            <ChoiceField className="field" label={<>{t('Resultado secundário', 'Secondary outcome')} · {saveNames[rules.secondary]}</>}>
              <Selection value={draft.secondary ?? ''} onChange={(selectedValue) => patch({ secondary: outcome(selectedValue) })}>
                <ChoiceOption value="">{t('Aguardando resultado', 'Awaiting outcome')}</ChoiceOption>
                {gmOutcomes.map((id) => <ChoiceOption key={id} value={id}>{outcomeNames[id]}</ChoiceOption>)}
              </Selection>
            </ChoiceField>
            {(target.participant as GmHero | undefined)?.saves?.[rules.secondary] != null && <small>
              {t('Dificuldade', 'Difficulty')} · {(target.participant as GmHero).saves[rules.secondary]}
            </small>}
            {secondaryHints && secondaryHints.saveNotes.map((note) => <small key={note[1]}><MechanicalText text={note[lang]} /></small>)}
          </>}
          {recordDamage && <div className="gm-resolution-target">
            {numberField(t('Dano bruto informado', 'Reported raw damage'), 'rawDamage', { short: t('Dano bruto', 'Raw damage') })}
            {rules.average !== undefined && <button type="button" className="gm-button" onClick={() => patch({ rawDamage: rules.average })}
              aria-label={t(`Usar média do perfil · ${rules.average}`, `Use statblock average · ${rules.average}`)}>
              {t('Média', 'Average')} · {rules.average}</button>}
          </div>}
          <GmInspectorSection title={t('Ajustes da resolução', 'Resolution adjustments')}>
          <div className="gm-resolution-options">
          <ChoiceField className="field" label={t('Defesa declarada', 'Reported defense')}>
            <Selection value={draft.defense} onChange={(selectedValue) => patch({ defense: gmDefenses.find((value) => value === selectedValue) ?? 'save',
              difficulty: undefined, guardCrit: undefined })}>
              {gmDefenses.map((defense) => <ChoiceOption key={defense} value={defense}>{defenseNames[defense]}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          {draft.defense === 'guard' && guards && guards.length > 0 && <ChoiceField className="field" label={t('Arma de defesa', 'Defense weapon')}>
            <Selection value="" onChange={(selectedValue) => {
              const weapon = selectedValue === '' ? undefined : guards[Number(selectedValue)]
              patch({ difficulty: weapon?.defense, guardCrit: weapon?.crit })
            }}>
              <ChoiceOption value="">{t('Use a dificuldade declarada', 'Use the reported difficulty')}</ChoiceOption>
              {guards.map((guard, index) => <ChoiceOption key={index} value={index}>{guard.names[lang]} · {guard.defense} · {guard.damage}</ChoiceOption>)}
            </Selection>
          </ChoiceField>}
          {draft.defense === 'guard' && <small><MechanicalText text={lang === 1 ? weaponPropertiesEn.defense.description : weaponProperties.defense.description} /></small>}
          {hints.unable && draft.defense === 'save' && <small className="warning">{t('Os estados atuais determinam falha em Reflexo.', 'Current conditions cause Reflex to fail.')}</small>}
          {draft.defense === 'save' && (hints.ward || hints.exposed || hints.enemyExposed) && <small>
            {hints.exposed || hints.ward ? t('Estados do alvo podem impor Desvantagem. ', 'The target’s conditions can impose Hinder. ') : ''}
            {hints.enemyExposed ? t('Estados do inimigo podem conceder Vantagem. ', 'The enemy’s conditions can grant Favor. ') : ''}
            {hints.ignoresReflexHinder ? t('A ficha ignora Desvantagem em Reflexo.', 'The sheet ignores Hinder on Reflex.') : ''}
          </small>}
          {draft.defense === 'save' && hints.saveNotes.map((note) => <small key={note[1]}><MechanicalText text={note[lang]} /></small>)}
          <div className="gm-fields">
            {numberField(t('Modificador informado', 'Reported modifier'), 'modifier', { min: -gmLimits.number })}
            {numberField(t('Dificuldade da mesa', 'Table difficulty'), 'difficulty', { min: -gmLimits.number, placeholder: String(review?.difficulty ?? '—') })}
            {draft.defense === 'guard' && numberField(t('Crítico da arma de defesa', 'Defense weapon crit'), 'guardCrit', { min: 1, max: 20, placeholder: '20' })}
          </div>
          <label><input type="checkbox" checked={!!draft.usedLuck} onChange={(event) => patch({ usedLuck: event.currentTarget.checked })} />
            {' '}{t('Jogador informou uso de Sorte', 'Player reported using Luck')}</label>
            <h4>{t('Dano e efeitos', 'Damage and effects')}</h4>
            {typeMatters && <>
              <ChoiceField className="field" label={t('Tipo de dano', 'Damage type')}>
                <Selection value={review?.damageType ?? ''} onChange={(selectedValue) => patch({ damageType: gmDruidDamageTypes.find((type) => type === selectedValue), damageSpell: undefined, weakRoll: undefined })}>
                  <ChoiceOption value="">{t('Use o tipo indicado na Ação', 'Use the type shown in the Action')}</ChoiceOption>
                  {gmDruidDamageTypes.map((type) => <ChoiceOption key={type} value={type}>{beastStatText(type[0].toUpperCase() + type.slice(1), locale === 'en')}</ChoiceOption>)}
                </Selection>
              </ChoiceField>
              {target.form && <label><input type="checkbox" checked={!!draft.relicDamage}
                onChange={(event) => patch({ relicDamage: event.currentTarget.checked })} />
                {t('O dano vem de uma relíquia', 'Damage is from a Relic')}</label>}
              {review?.damageDefense?.weak && <>
                <small>{t('Fraqueza ignora Armadura e Imunidade e acrescenta um dado de dano.',
                  'Weak ignores Armor and Immunity and adds one damage die.')}</small>
                {numberField(t('Resultado do dado adicional', 'Extra damage die result'), 'weakRoll', { min: 1 })}
              </>}
            </>}
            {review?.damageDefense?.immune && !review.damageDefense.weak && <small>
              {target.form ? t('A forma é imune a este dano.', 'The form is immune to this damage.')
                : t('A ancestralidade é imune a este dano.', 'The ancestry is immune to this damage.')}
            </small>}
            {!!review?.druidReduction && <small>{t('Tempestade interior', 'Tempest Within')} · −{review.druidReduction} {t('por aplicação de dano', 'per instance of damage')}</small>}
            {!!review?.ancestryReduction && <small>{t('Redução de dano ancestral', 'Ancestral damage reduction')} · −{review.ancestryReduction}</small>}
            {review?.ancestryHalf && <small>{t('Resiliência dracônica · metade do dano sofrido, arredondada para baixo.',
              'Draconic Resilience · half damage taken, rounded down.')}</small>}
            {rules.pool && <button type="button" className="gm-button" onClick={() => openQuickDice(rules.pool!)}>
              {t('Abrir dados de dano', 'Open damage dice')}</button>}
            {!recordDamage && rules.average !== undefined && <button type="button" className="text-button" onClick={() => patch({ rawDamage: rules.average })}>
              {t('Usar média do perfil', 'Use statblock average')} · {rules.average}</button>}
            {!recordDamage && numberField(t('Dano bruto informado', 'Reported raw damage'), 'rawDamage')}
            {(flank || draft.flankingBonus) && <label><input type="checkbox" checked={!!draft.flankingBonus}
              onChange={(event) => patch({ flankingBonus: event.currentTarget.checked })} disabled={!flank && !draft.flankingBonus} />
              {' '}{t('Aplicar +2 de dano por flanqueamento confirmado', 'Apply +2 damage for confirmed flanking')}</label>}
            {!flank && draft.flankingBonus && <small className="warning">{t('Revise o flanqueamento após a mudança de posição.',
              'Review flanking after the position changed.')}</small>}
            <div className="gm-fields">
              {numberField(t('Armadura de referência', 'Armor to use'), 'armor', { placeholder: String(target.participant?.armor ?? 0) })}
              {numberField(t('Redução adicional', 'Additional reduction'), 'reduction')}
            </div>
            {numberField(t('Ajuste de dano final', 'Final damage override'), 'damage', { placeholder: String(review?.damage ?? '—') })}
            <ChoiceField className="field" label={t('Estado confirmado', 'Confirmed condition')}>
              <Selection value={draft.condition ?? ''} onChange={(selectedValue) => {
                const value = selectedValue as GmResolutionDraft['condition']
                patch({ condition: value || undefined })
              }}>
                <ChoiceOption value="">{t('Conforme o procedimento', 'From the procedure')}</ChoiceOption>
                <ChoiceOption value="none">{t('Nenhum estado', 'No condition')}</ChoiceOption>
                {Object.entries(statusRules).map(([id, status]) => <ChoiceOption key={id} value={id}>{status[locale].name}</ChoiceOption>)}
              </Selection>
            </ChoiceField>
            {review?.immunity && <small>{t('O perfil indica imunidade a esse estado.', 'The profile indicates immunity to this condition.')}</small>}
            <label className="field">{t('Consequências especiais', 'Special consequences')}
              <textarea rows={2} maxLength={gmLimits.description} value={draft.special} onChange={(event) => patch({ special: event.currentTarget.value })} />
            </label>
            {rules.recharge !== undefined && <label><input type="checkbox" checked={!!draft.registerRecharge}
              onChange={(event) => patch({ registerRecharge: event.currentTarget.checked })} />
              {' '}{t('Registrar recarga ao confirmar', 'Record recharge on confirmation')}</label>}
            </div>
          </GmInspectorSection>
          {review?.outcome && <output className="gm-resolution-receipt" aria-live="polite">
            {outcomeNames[review.outcome]} · {review.damage ?? '—'} {t('de dano final', 'final damage')}
            {review.condition && ` · ${statusRules[review.condition][locale].name}`}
          </output>}
          <div className="gm-resolution-actions">
            <button type="button" className="gm-button" disabled={!pendingAction || !review?.outcome || review.damage === undefined || review.needsSecondary
              || draft.flankingBonus && !flank}
              onClick={() => { if (pendingAction) confirm(draft, pendingAction) }}>{t('Confirmar consequências', 'Confirm consequences')}</button>
            {discard}
          </div>
        </>}
        {!target && discard}
      </>}
    </div>
}
