import { formatGridDistance } from '@vagabond/domain/distance'
import { gmActionDistance, gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import { gmFormatMovementGrid } from '@vagabond/domain/gm-path'
import type { GmHero, GmToken } from '@vagabond/domain/gm-table'
import type { GmCondition } from '@vagabond/domain/gm-table'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { perks } from '@vagabond/rulebook/people'
import { statusRules } from '@vagabond/rulebook/status'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

const perkCatalog = new Map(perks.map((perk) => [perk.id, perk]))

export function GmTacticalRange({ actions, action, actor, targets, nameOf, delivery, selectAction, selectDelivery, aiming, aim, conditions, blocked, locked, showTest = true, aimOutOfRange }: {
  actions: readonly GmTacticalAction[]; action?: GmTacticalAction; actor?: GmToken; targets: readonly GmToken[]
  nameOf: (target: GmToken) => string; delivery: DeliveryId; selectAction: (id: string) => void
  selectDelivery: (id: DeliveryId) => void; aiming: boolean; aim: () => void
  conditions: readonly GmCondition[]; blocked: boolean; locked?: boolean; showTest?: boolean; aimOutOfRange?: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const lang = english ? 1 : 0
  const range = action?.range
  const affecting = conditions.filter((id) => id !== 'fatigued' && id !== 'suffocating' && id !== 'burning')
  const { average, pool } = gmActionConsequences(action)
  const die = pool?.[0]
  const save = { reflex: t('Reflexos', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
  return <div className="gm-action-range" data-locked={locked || undefined}>
      {locked && action ? <strong>{action.names[lang]}</strong> :
      <label className="field">{t('Ação para consultar', 'Action to inspect')}<select value={action?.id ?? ''}
        onChange={(event) => selectAction(event.currentTarget.value)}>
        <option value="">{t('Escolha uma ação', 'Choose an action')}</option>
        {actions.map(({ id, names }) => <option key={id} value={id}>{names[lang]}</option>)}
      </select></label>}
      {action?.id.startsWith('spell-') && <label className="field">{t('Método de entrega', 'Delivery method')}
        <select value={delivery} onChange={(event) => selectDelivery(event.currentTarget.value as DeliveryId)}>
          {deliveryIds.map((id) => <option key={id} value={id}>{english ? id[0].toUpperCase() + id.slice(1) : gmSpellDeliveries.find((row) => row.id === id)?.name}</option>)}
        </select>
      </label>}
      {action && <div className="gm-action-facts">
        {range && <span>{t('Alcance', 'Range')} <strong>{range.feet === null ? t('Distante', 'Far') : formatGridDistance(range.feet, english)}</strong></span>}
        {showTest && action.save && <span>{t('Teste', 'Save')} <strong>{save[action.save]}</strong></span>}
        {average !== undefined && <span>{t('Dano', 'Damage')} <strong>{average}{die && ` (${die.count > 1 ? die.count : ''}d${die.sides})`}</strong></span>}
      </div>}
      {(action?.detail?.[lang] || action?.notes?.length || (action && affecting.length > 0) || actor && range && !blocked) && <details>
        <summary>{t('Regras e alcance atual', 'Rules and current range')}</summary>
        {action?.detail?.[lang] && <p><MechanicalText text={action.detail[lang]} /></p>}
        {action?.notes?.length ? <ul className="gm-tactical-targets">{action.notes.map((note) => <li key={note[1]}><MechanicalText text={note[lang]} /></li>)}</ul> : null}
        {action && affecting.length > 0 && <ul className="gm-tactical-targets">{affecting.map((id) => <li key={id}><strong>{statusRules[id][english ? 'en' : 'pt'].name}</strong>
          {' · '}<MechanicalText text={statusRules[id][english ? 'en' : 'pt'].text} /></li>)}</ul>}
        {actor && range && !blocked && <>
          <small className="gm-tactical-note">{t('Alvos geométricos nas posições atuais. Confirme visibilidade, cobertura, audição e demais requisitos.',
            'Geometric targets at current positions. Confirm visibility, cover, hearing and other requirements.')}</small>
          {targets.length ? <ul className="gm-tactical-targets">{targets.map((target) => <li key={target.id}>
            {nameOf(target)} · {gmFormatMovementGrid(gmActionDistance(actor, target), english)}
          </li>)}</ul> : <small className="quiet">{t('Nenhum marcador na área atual.', 'No markers in the current area.')}</small>}
        </>}
      </details>}
      {blocked && <small className="warning">{t('Os PV ou Estados atuais impedem esta ação.', 'Current HP or conditions prevent this action.')}</small>}
      {actor && !blocked && range?.area && (range.centered === 'chosen' || range.area === 'cone' || range.area === 'line') &&
        <button type="button" className="gm-button" aria-pressed={aiming} onClick={aim}>
          {range.centered === 'chosen' ? t('Medir centro da área', 'Measure area center') : t('Medir direção da área', 'Measure area direction')}
        </button>}
      {aiming && <small>{t('Marque uma célula no mapa.', 'Choose a cell on the map.')}</small>}
      {aimOutOfRange && <small className="warning">{t('O centro da área está fora do alcance.', 'The area center is out of range.')}</small>}
    </div>
}

export function GmHeroProfile({ hero, actions }: { hero: GmHero; actions: readonly GmTacticalAction[] }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const lang = english ? 1 : 0
  return <>
    {actions.length > 0 && <section>
      <h4>{t('Ataques e feitiços', 'Attacks and spells')}</h4>
      {actions.map(({ id, names, detail, notes }) => <details key={id}>
        <summary>{names[lang]}{detail && ` · ${detail[lang]}`}</summary>
        {notes?.map((row, index) => <p key={index}><MechanicalText text={row[lang]} /></p>)}
      </details>)}
    </section>}
    {hero.combat && <details>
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
    </>
}
