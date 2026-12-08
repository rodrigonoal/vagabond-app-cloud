import { formatGridDistance } from '@vagabond/domain/distance'
import { gmActionDistance, gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import type { GmHero, GmToken } from '@vagabond/domain/gm-table'
import type { GmCondition } from '@vagabond/domain/gm-table'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { perks } from '@vagabond/rulebook/people'
import { statusRules } from '@vagabond/rulebook/status'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

const perkCatalog = new Map(perks.map((perk) => [perk.id, perk]))

export function GmTacticalRange({ actions, action, actor, targets, nameOf, hero, delivery, selectAction, selectDelivery, aiming, aim, conditions, blocked }: {
  actions: readonly GmTacticalAction[]; action?: GmTacticalAction; actor?: GmToken; targets: readonly GmToken[]
  nameOf: (target: GmToken) => string; hero?: GmHero; delivery: DeliveryId; selectAction: (id: string) => void
  selectDelivery: (id: DeliveryId) => void; aiming: boolean; aim: () => void
  conditions: readonly GmCondition[]; blocked: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const lang = english ? 1 : 0
  const range = action?.range
  const affecting = conditions.filter((id) => id !== 'fatigued' && id !== 'suffocating' && id !== 'burning')
  return <details className="gm-tactical-panel" open>
    <summary>{t('Alcance de ações', 'Action range')}</summary>
    <div>
      <label className="field">{t('Ação para consultar', 'Action to inspect')}<select value={action?.id ?? ''}
        onChange={(event) => selectAction(event.currentTarget.value)}>
        <option value="">{t('Escolha uma ação', 'Choose an action')}</option>
        {actions.map(({ id, names }) => <option key={id} value={id}>{names[lang]}</option>)}
      </select></label>
      {action?.id.startsWith('spell-') && <label className="field">{t('Método de entrega', 'Delivery method')}
        <select value={delivery} onChange={(event) => selectDelivery(event.currentTarget.value as DeliveryId)}>
          {deliveryIds.map((id) => <option key={id} value={id}>{english ? id[0].toUpperCase() + id.slice(1) : gmSpellDeliveries.find((row) => row.id === id)?.name}</option>)}
        </select>
      </label>}
      {action?.detail?.[lang] && <small><MechanicalText text={action.detail[lang]} /></small>}
      {action?.notes?.length ? <details>
        <summary>{t('Regras da ação', 'Action rules')}</summary>
        <ul className="gm-tactical-targets">{action.notes.map((note) => <li key={note[1]}><MechanicalText text={note[lang]} /></li>)}</ul>
      </details> : null}
      {blocked && <small className="warning">{t('Os PV ou Estados atuais impedem esta ação.', 'Current HP or conditions prevent this action.')}</small>}
      {action && affecting.length > 0 && <details>
        <summary>{t('Estados relevantes', 'Relevant conditions')}</summary>
        <ul className="gm-tactical-targets">{affecting.map((id) => <li key={id}><strong>{statusRules[id][english ? 'en' : 'pt'].name}</strong>
          {' · '}<MechanicalText text={statusRules[id][english ? 'en' : 'pt'].text} /></li>)}</ul>
      </details>}
      {action && <small>{range ? range.feet === null ? t('Distante · confirme os requisitos do alvo', 'Far · confirm targeting requirements')
        : formatGridDistance(range.feet, english) : t('Alcance definido pelo procedimento da ação.', 'Use the range specified by the action.')}</small>}
      {actor && !blocked && range?.area && (range.centered === 'chosen' || range.area === 'cone' || range.area === 'line') &&
        <button type="button" className="gm-button" aria-pressed={aiming} onClick={aim}>
          {range.centered === 'chosen' ? t('Medir centro da área', 'Measure area center') : t('Medir direção da área', 'Measure area direction')}
        </button>}
      {aiming && <small>{t('Marque uma célula no mapa.', 'Choose a cell on the map.')}</small>}
      {actor && range && !blocked && <div>
        <small className="gm-tactical-note">{t('Alvos geométricos nas posições atuais. Confirme visibilidade, cobertura, audição e demais requisitos.',
          'Geometric targets at current positions. Confirm visibility, cover, hearing and other requirements.')}</small>
        {targets.length ? <ul className="gm-tactical-targets">{targets.map((target) => <li key={target.id}>
          {nameOf(target)} · {formatGridDistance(gmActionDistance(actor, target), english)}
        </li>)}</ul> : <small className="quiet">{t('Nenhum marcador na área atual.', 'No markers in the current area.')}</small>}
      </div>}
      {hero?.combat && <details>
        <summary>{t('Contexto da ficha', 'Sheet context')}</summary>
        <ul className="gm-tactical-targets">
          {hero.combat.luck !== null && <li>{t('Sorte', 'Luck')} · {hero.combat.luck}</li>}
          {hero.combat.fatigue > 0 && <li>{t('Fadiga', 'Fatigue')} · {hero.combat.fatigue}</li>}
          {hero.combat.perks.map((id, index) => {
            const perk = perkCatalog.get(id)
            return perk && <li key={`${id}-${index}`}><details><summary>{english ? perk.original : perk.name}</summary>
              <MechanicalText text={english ? perk.englishText ?? perk.text : perk.text} /></details></li>
          })}
          {hero.combat.modifiers.map(({ kind, amount, note }, index) => <li key={index}>{kind} {amount >= 0 ? '+' : ''}{amount} {note}</li>)}
        </ul>
      </details>}
    </div>
  </details>
}
