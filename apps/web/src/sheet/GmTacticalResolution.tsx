import type { Ref } from 'react'
import { gmActionConsequences, gmCombatValue, gmIsAttack, gmMatchingRecipient, gmRecipientKey, gmResistanceHints, gmResolutionPreview, newGmResolution } from '@vagabond/domain/gm-resolution'
import type { GmResolutionDraft, GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmDefenses, gmLimits, gmOutcomes } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { openQuickDice } from './QuickDiceRoller'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

export function GmTacticalResolution({ enemy, action, actions, recipients, update, confirm, markActed, acted, flanked, summaryRef }: {
  enemy: GmEnemy; action?: GmTacticalAction; actions: readonly GmTacticalAction[]; recipients: readonly GmResolutionRecipient[]
  update: (apply: (draft?: GmResolutionDraft) => GmResolutionDraft | undefined) => void
  confirm: (draft: GmResolutionDraft, action: GmTacticalAction) => void; markActed: () => void; acted: boolean
  flanked: (target: GmToken) => boolean
  summaryRef?: Ref<HTMLElement>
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
  const saveNames = { reflex: t('Reflexos', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
  const outcomeNames = { pass: t('Êxito', 'Pass'), fail: t('Fracasso', 'Fail'), critical: t('Crítico', 'Critical') }
  const defenseNames = { save: t('Resistência', 'Save'), guard: t('Defesa com arma', 'Guard with a weapon'), manual: t('Procedimento manual', 'Manual procedure') }
  const rules = gmActionConsequences(pendingAction)
  const guards = target?.type === 'hero' ? (target.participant as GmHero | undefined)?.combat?.attacks.filter((attack) => attack.defense !== undefined) : undefined
  const hints = gmResistanceHints(enemy, target, pendingAction, draft?.defense === 'save' ? pendingAction?.save : undefined)
  const secondaryHints = rules.secondary && gmResistanceHints(enemy, target, pendingAction, rules.secondary)
  const patch = (change: Partial<GmResolutionDraft>) => update((current) => current && ({ ...current, ...change }))
  const outcome = (value: string) => gmOutcomes.find((outcome) => outcome === value)
  const numberField = (label: string, field: 'roll' | 'modifier' | 'difficulty' | 'guardCrit' | 'rawDamage' | 'armor' | 'reduction' | 'damage',
    options: { min?: number; max?: number; placeholder?: string } = {}) => {
    const { min = 0, max = gmLimits.number, placeholder } = options
    return <label className="field">{label}
      <input type="number" min={min} max={max} placeholder={placeholder} value={draft?.[field] ?? ''} onChange={(event) => {
        const value = event.currentTarget.value
        patch({ [field]: value === '' ? field === 'modifier' || field === 'reduction' ? 0 : undefined
          : Math.min(max, Math.max(min, gmCombatValue(Number(value)))) })
      }} />
    </label>
  }
  return <details className="gm-tactical-panel" open={!!action || !!draft || !!receipt && !acted}>
    <summary ref={summaryRef}>{t('Resolução assistida', 'Assisted resolution')}{draft && ` · ${t('pendente', 'pending')}`}</summary>
    <div>
      {receipt && <small className="gm-resolution-receipt" aria-live="polite">
        {t('Último resultado', 'Last result')} · {receipt.target?.name} · {outcomeNames[receipt.confirmedOutcome]} · {receipt.confirmedDamage} {t('de dano', 'damage')}
        {receipt.confirmedCondition && ` · ${statusRules[receipt.confirmedCondition][locale].name}`}
        {receipt.usedLuck && ` · ${t('Sorte informada', 'Luck reported')}`}{receipt.special && ` · ${receipt.special}`}
      </small>}
      {receipt && !acted && <button className="gm-button" type="button" onClick={markActed}>{t('Marcar ação realizada', 'Mark action taken')}</button>}
      {!draft && <button type="button" className="gm-button" disabled={!action} onClick={() => {
        if (!action) return
        const next = newGmResolution(action, crypto.randomUUID())
        update((current) => current ?? next)
      }}>{action ? t(`Preparar ${action.names[lang]}`, `Prepare ${action.names[lang]}`) : t('Escolha uma ação', 'Choose an action')}</button>}
      {draft && <>
        <strong>{pendingAction?.names[lang] ?? t('Procedimento registrado', 'Recorded procedure')}</strong>
        {pendingAction?.detail && <details>
          <summary>{t('Procedimento da ação', 'Action procedure')}</summary>
          <small><MechanicalText text={pendingAction.detail[lang]} /></small>
        </details>}
        <label className="field">{t('Alvo escolhido pelo mestre', 'GM’s chosen target')}
          <select value={target ? gmRecipientKey(target) : ''} onChange={(event) => {
            const chosen = recipients.find((recipient) => gmRecipientKey(recipient) === event.currentTarget.value)
            patch({ target: chosen && { id: chosen.id, name: chosen.name, type: chosen.type },
              outcome: undefined, roll: undefined, secondary: undefined, difficulty: undefined, guardCrit: undefined, damage: undefined, armor: undefined,
              condition: undefined, rawDamage: undefined, reduction: 0, usedLuck: undefined, flankingBonus: undefined })
          }}>
            <option value="">{t('Escolha um alvo', 'Choose a target')}</option>
            {recipients.map((recipient) => <option key={gmRecipientKey(recipient)} value={gmRecipientKey(recipient)}>{recipient.name}</option>)}
          </select>
        </label>
        {target && <>
          {draft.defense === 'save' && pendingAction?.save && <div className="gm-player-prompt">
            <span>{t('Peça ao jogador', 'Ask the player for')}</span>
            <strong>{saveNames[pendingAction.save]} · {review?.difficulty ?? t('dificuldade em aberto', 'difficulty unknown')}</strong>
            <small>{target.name}</small>
          </div>}
          <label className="field">{t('Defesa declarada', 'Reported defense')}
            <select value={draft.defense} onChange={(event) => patch({ defense: gmDefenses.find((value) => value === event.currentTarget.value) ?? 'save',
              difficulty: undefined, guardCrit: undefined })}>
              {gmDefenses.map((defense) => <option key={defense} value={defense}>{defenseNames[defense]}</option>)}
            </select>
          </label>
          {draft.defense === 'guard' && guards && guards.length > 0 && <label className="field">{t('Arma de defesa', 'Defense weapon')}
            <select value="" onChange={(event) => {
              const weapon = event.currentTarget.value === '' ? undefined : guards[Number(event.currentTarget.value)]
              patch({ difficulty: weapon?.defense, guardCrit: weapon?.crit })
            }}>
              <option value="">{t('Use a dificuldade declarada', 'Use the reported difficulty')}</option>
              {guards.map((guard, index) => <option key={index} value={index}>{guard.names[lang]} · {guard.defense} · {guard.damage}</option>)}
            </select>
          </label>}
          {draft.defense === 'guard' && <small><MechanicalText text={lang === 1 ? weaponPropertiesEn.defense.description : weaponProperties.defense.description} /></small>}
          {hints.unable && draft.defense === 'save' && <small className="warning">{t('Os estados atuais determinam falha em Reflexos.', 'Current conditions cause Reflex to fail.')}</small>}
          {draft.defense === 'save' && (hints.ward || hints.exposed || hints.enemyExposed) && <small>
            {hints.exposed || hints.ward ? t('Estados do alvo podem impor Desvantagem. ', 'The target’s conditions can impose Hinder. ') : ''}
            {hints.enemyExposed ? t('Estados do inimigo podem conceder Vantagem. ', 'The enemy’s conditions can grant Favor. ') : ''}
            {hints.ignoresReflexHinder ? t('A ficha ignora Desvantagem em Reflexos.', 'The sheet ignores Hinder on Reflex.') : ''}
          </small>}
          {draft.defense === 'save' && hints.saveNotes.map((note) => <small key={note[1]}><MechanicalText text={note[lang]} /></small>)}
          <label className="field">{t('Resultado informado pelo jogador', 'Player-reported outcome')}
            <select value={draft.outcome ?? ''} onChange={(event) => patch({ outcome: outcome(event.currentTarget.value) })}>
              <option value="">{t('Calcular com o valor registrado', 'Calculate from the reported value')}</option>
              {gmOutcomes.map((id) => <option key={id} value={id}>{outcomeNames[id]}</option>)}
            </select>
          </label>
          <details>
            <summary>{t('Valor do dado e ajustes da resistência', 'Die result and save adjustments')}</summary>
            {numberField(t('Valor d20 informado', 'Reported d20 face'), 'roll', { min: 1, max: 20 })}
            {numberField(t('Modificador informado', 'Reported modifier'), 'modifier', { min: -gmLimits.number })}
            {numberField(t('Dificuldade da mesa', 'Table difficulty'), 'difficulty', { min: -gmLimits.number, placeholder: String(review?.difficulty ?? '—') })}
            {draft.defense === 'guard' && numberField(t('Crítico da arma de defesa', 'Defense weapon crit'), 'guardCrit', { min: 1, max: 20, placeholder: '20' })}
          </details>
          <label><input type="checkbox" checked={!!draft.usedLuck} onChange={(event) => patch({ usedLuck: event.currentTarget.checked })} />
            {' '}{t('Jogador informou uso de Sorte', 'Player reported using Luck')}</label>
          {rules.secondary && (review?.outcome === 'fail' || draft.defense === 'guard' && (review?.damage ?? 0) > 0) && <>
            <label className="field">{t('Resultado secundário', 'Secondary outcome')} · {saveNames[rules.secondary]}
              <select value={draft.secondary ?? ''} onChange={(event) => patch({ secondary: outcome(event.currentTarget.value) })}>
                <option value="">{t('Aguardando resultado', 'Awaiting outcome')}</option>
                {gmOutcomes.map((id) => <option key={id} value={id}>{outcomeNames[id]}</option>)}
              </select>
            </label>
            {(target.participant as GmHero | undefined)?.saves?.[rules.secondary] != null && <small>
              {t('Dificuldade', 'Difficulty')} · {(target.participant as GmHero).saves[rules.secondary]}
            </small>}
            {secondaryHints && secondaryHints.saveNotes.map((note) => <small key={note[1]}><MechanicalText text={note[lang]} /></small>)}
          </>}
          <details open={!!review?.outcome}>
            <summary>{t('Dano e efeitos', 'Damage and effects')}</summary>
            {rules.pool && <button type="button" className="gm-button" onClick={() => openQuickDice(rules.pool!)}>
              {t('Abrir dados de dano', 'Open damage dice')}</button>}
            {rules.average !== undefined && <button type="button" className="text-button" onClick={() => patch({ rawDamage: rules.average })}>
              {t('Usar média do perfil', 'Use statblock average')} · {rules.average}</button>}
            {numberField(t('Dano bruto informado', 'Reported raw damage'), 'rawDamage')}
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
            <label className="field">{t('Estado confirmado', 'Confirmed condition')}
              <select value={draft.condition ?? ''} onChange={(event) => {
                const value = event.currentTarget.value as GmResolutionDraft['condition']
                patch({ condition: value || undefined })
              }}>
                <option value="">{t('Conforme o procedimento', 'From the procedure')}</option>
                <option value="none">{t('Nenhum estado', 'No condition')}</option>
                {Object.entries(statusRules).map(([id, status]) => <option key={id} value={id}>{status[locale].name}</option>)}
              </select>
            </label>
            {review?.immunity && <small>{t('O perfil indica imunidade a esse estado.', 'The profile indicates immunity to this condition.')}</small>}
            <label className="field">{t('Consequências especiais', 'Special consequences')}
              <textarea rows={2} maxLength={gmLimits.description} value={draft.special} onChange={(event) => patch({ special: event.currentTarget.value })} />
            </label>
            {rules.recharge !== undefined && <label><input type="checkbox" checked={!!draft.registerRecharge}
              onChange={(event) => patch({ registerRecharge: event.currentTarget.checked })} />
              {' '}{t('Registrar recarga ao confirmar', 'Record recharge on confirmation')}</label>}
          </details>
          {review?.outcome && <output className="gm-resolution-receipt" aria-live="polite">
            {outcomeNames[review.outcome]} · {review.damage ?? '—'} {t('de dano final', 'final damage')}
            {review.condition && ` · ${statusRules[review.condition][locale].name}`}
          </output>}
          <button type="button" className="gm-button" disabled={!pendingAction || !review?.outcome || review.damage === undefined || review.needsSecondary
            || draft.flankingBonus && !flank}
            onClick={() => { if (pendingAction) confirm(draft, pendingAction) }}>{t('Confirmar consequências', 'Confirm consequences')}</button>
        </>}
        <button type="button" className="text-button" onClick={() => update(() => undefined)}>{t('Descartar resolução', 'Discard resolution')}</button>
      </>}
    </div>
  </details>
}
