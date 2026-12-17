import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { feetPerSquare, formatDistance, formatGridDistance } from '@vagabond/domain/distance'
import { gmActionDistance, gmSpellDeliveries } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import { gmFormatMovementGrid } from '@vagabond/domain/gm-path'
import type { GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'
import type { GmCondition } from '@vagabond/domain/gm-table'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { perks } from '@vagabond/rulebook/people'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { equipment, weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { spells } from '@vagabond/rulebook/magic'
import { englishSpells } from '@vagabond/rulebook/magic-en'
import { statusRules } from '@vagabond/rulebook/status'
import { GmInspectorFacts, GmInspectorGroup, GmInspectorSection } from './GmParticipantInspector'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'

const perkCatalog = new Map(perks.map((perk) => [perk.id, perk]))
const spellCatalog = new Map(spells.map((spell) => [spell.id, spell]))
const weaponCatalog = new Map(equipment.filter(({ weapon }) => weapon).map(({ original, weapon }) => [original, weapon!]))

import { boardLevels } from '@vagabond/domain/gm-relief'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
export function GmTacticalRange({ board,actions, action, actor, targets, nameOf, delivery, selectAction, selectDelivery, aiming, aim,
  conditions, blocked, recharging, locked, showTest = true, aimOutOfRange, aimBlocked, blockedTargets, coverTargets, areaShared, toggleSharedArea }: {
  board:Parameters<typeof boardLevels>[0]
  actions: readonly GmTacticalAction[]; action?: GmTacticalAction; actor?: GmToken; targets: readonly GmToken[]
  nameOf: (target: GmToken) => string; delivery: DeliveryId; selectAction: (id: string) => void
  selectDelivery: (id: DeliveryId) => void; aiming: boolean; aim: () => void
  conditions: readonly GmCondition[]; blocked: boolean; recharging?: GmEnemy['recharges']; locked?: boolean; showTest?: boolean; aimOutOfRange?: boolean
  aimBlocked?: boolean; blockedTargets?: readonly GmToken[]; coverTargets?: ReadonlySet<number>
  areaShared: boolean; toggleSharedArea?: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const lang = english ? 1 : 0
  const range = action?.range
  const levels = boardLevels(board)
  // Use the same support as movement for wide or irregular footprints.
  const height = (token: GmToken) => levels
    ? Math.max(...gmFootprintCells(token).map(({x,y}) => levels(x,y)?.level ?? 0)) : 0
  const origin = actor && height(actor)
  function heightNote(target: GmToken) {
    const difference = height(target) - (origin ?? 0)
    if (!difference) return ''
    const distance = formatDistance(Math.abs(difference) * feetPerSquare, english, true)
    return ' · ' + distance + ' ' + (difference > 0 ? t('acima', 'above') : t('abaixo', 'below'))
  }
  const affecting = conditions.filter((id) => id !== 'fatigued' && id !== 'suffocating' && id !== 'burning')
  const { average, pool } = gmActionConsequences(action)
  const die = pool?.[0]
  const save = { reflex: t('Reflexo', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }
  const facts = action && (range || showTest && action.save || average !== undefined) && <div className="gm-action-facts">
    {action.id === 'draken-breath' ? <span>{t('Cone de 6 metros · Ação ou pular o Movimento', '15 ft cone · Action or skip movement')}</span> : range && <span>{t('Alcance', 'Range')} <strong>{range.feet === null ? t('Distante', 'Far') : formatGridDistance(range.feet, english)}</strong></span>}
    {showTest && action.save && <span>{t('Teste', 'Save')} <strong>{save[action.save]}</strong></span>}
    {average !== undefined && <span>{t('Dano', 'Damage')} <strong>{average}
      {die && ` (${die.count > 1 ? die.count : ''}d${die.sides}${die.explosion ? '!' : ''}${action.attackBonus ? ` + ${action.attackBonus}` : ''})`}</strong></span>}
  </div>
  return <div className="gm-action-range" data-locked={locked || undefined}>
      {locked && action ? <strong>{action.names[lang]}</strong> :
      <ChoiceField className="field" label={t('Ação para consultar', 'Action to inspect')}><Selection value={action?.id ?? ''}
        onChange={(selectedValue) => selectAction(selectedValue)}>
        <ChoiceOption value="">{t('Escolha uma Ação', 'Choose an Action')}</ChoiceOption>
        {actions.map(({ id, names }) => <ChoiceOption key={id} value={id}>{names[lang]}
          {recharging?.some(({ action }) => action === id) && ' · ' + t('Em recarga', 'Recharging')}</ChoiceOption>)}
      </Selection></ChoiceField>}
      {action && recharging?.some((entry) => entry.action === action.id) &&
        <small className="warning">{t('Em recarga. Consulte o registro em Recargas.', 'Recharging. See the record in Recharges.')}</small>}
      {action?.id.startsWith('spell-') && <ChoiceField className="field" label={t('Método de entrega', 'Delivery method')}>
        <Selection value={delivery} onChange={(selectedValue) => selectDelivery(selectedValue as DeliveryId)}>
          {deliveryIds.map((id) => <ChoiceOption key={id} value={id}>{english ? id[0].toUpperCase() + id.slice(1) : gmSpellDeliveries.find((row) => row.id === id)?.name}</ChoiceOption>)}
        </Selection>
      </ChoiceField>}
      {!locked && facts}
      {(locked && facts || action?.detail?.[lang] || action?.notes?.length || (action && affecting.length > 0) || actor && range && !blocked) &&
      <GmInspectorSection title={t('Regras e alcance atual', 'Rules and current range')}>
        {locked && facts}
        {action?.detail?.[lang] && <p><MechanicalText text={action.detail[lang]} /></p>}
        {action?.notes?.length ? <ul className="gm-tactical-targets">{action.notes.map((note, index) => <li key={index}><MechanicalText text={note[lang]} /></li>)}</ul> : null}
        {action && affecting.length > 0 && <ul className="gm-tactical-targets">{affecting.map((id) => <li key={id}><strong>{statusRules[id][english ? 'en' : 'pt'].name}</strong>
          {' · '}<MechanicalText text={statusRules[id][english ? 'en' : 'pt'].text} /></li>)}</ul>}
        {actor && range && !blocked && <>
          <small className="gm-tactical-note">{t('Alvos geométricos nas posições atuais. Confirme visibilidade, cobertura, audição e demais requisitos.',
            'Geometric targets at current positions. Confirm visibility, cover, hearing and other requirements.')}</small>
          {targets.length ? <ul className="gm-tactical-targets">{targets.map((target) => <li key={target.id}>
            {nameOf(target)} · {gmFormatMovementGrid(gmActionDistance(actor, target, levels), english)}{heightNote(target)}
            {coverTargets?.has(target.id) && t(' · possível cobertura', ' · possible cover')}
          </li>)}</ul> : <small className="quiet">{t('Nenhum marcador na área atual.', 'No markers in the current area.')}</small>}
        </>}
      </GmInspectorSection>}
      {blocked && <small className="warning">{t('Os PV ou Estados atuais impedem esta Ação.', 'Current HP or conditions prevent this Action.')}</small>}
      {actor && !blocked && range?.area && (range.centered === 'chosen' || range.area === 'cone' || range.area === 'line') &&
        <button type="button" className="gm-button" aria-pressed={aiming} onClick={aim}>
          {range.centered === 'chosen' ? t('Medir centro da área', 'Measure area center') : t('Medir direção da área', 'Measure area direction')}
        </button>}
      {aiming && <small>{t('Marque uma célula no mapa.', 'Choose a cell on the map.')}</small>}
      {!!blockedTargets?.length && <small className="warning">{t('Linha de visão bloqueada', 'Blocked line of sight')} · {blockedTargets.map(nameOf).join(', ')}</small>}
      {aimBlocked && <small className="warning">{t('O centro da área está atrás de uma barreira.', 'The area center is behind a barrier.')}</small>}
      {aimOutOfRange && <small className="warning">{t('O centro da área está fora do alcance.', 'The area center is out of range.')}</small>}
      {toggleSharedArea && <button type="button" className="gm-button" onClick={toggleSharedArea}>
        {areaShared ? t('Ocultar área dos jogadores', 'Hide area from players') : t('Mostrar área aos jogadores', 'Show area to players')}
      </button>}
    </div>
}

export function GmHeroProfile({ hero, actions }: { hero: GmHero; actions: readonly GmTacticalAction[] }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const lang = english ? 1 : 0
  const attacks = actions.filter(({ kind }) => kind !== 'cast')
  const knownSpells = actions.filter(({ kind }) => kind === 'cast')
  const combat = hero.combat
  const talents = combat?.perks.flatMap((id) => perkCatalog.get(id) ?? []) ?? []
  const grips = { '1h': t('Uma mão', 'One-handed'), '2h': t('Duas mãos', 'Two-handed'), versatile: t('Versátil', 'Versatile') }
  const properties = english ? weaponPropertiesEn : weaponProperties
  const modifierLabels: Record<string, string> = {
    armor: t('Armadura', 'Armor'), speed: t('Velocidade', 'Speed'), endure: t('Fortitude', 'Endure'),
    reflex: t('Reflexo', 'Reflex'), will: t('Vontade', 'Will'), 'cast-max': t('Limite de Conjuração', 'Casting limit'),
    note: t('Anotação', 'Note'),
  }
  return <>
    {attacks.length > 0 && <GmInspectorGroup title={t('Ataques', 'Attacks')}>
      <div className="gm-inspector-reference-list">
        {attacks.map(({ id, kind, names, detail, range }) => {
          const index = Number(id.split('-')[1])
          const attack = combat?.attacks[index]
          const weapon = attack && weaponCatalog.get(attack.names[1])
          const mode = kind === 'melee' ? t('Corpo a corpo', 'Melee') : kind === 'ranged' ? t('À distância', 'Ranged') : undefined
          return <GmInspectorSection key={id} title={names[lang]} meta={detail?.[lang]}>
            <GmInspectorFacts items={[
              [t('Dano', 'Damage'), detail?.[lang]],
              [t('Alcance', 'Range'), range && (range.feet === null ? t('Distante', 'Far') : formatGridDistance(range.feet, english))],
              [t('Crítico', 'Critical'), attack?.crit != null ? `${attack.crit}+` : undefined],
              [t('Tipo', 'Type'), mode],
              [t('Empunhadura da arma', 'Weapon grip'), weapon && grips[weapon.grip]],
            ]} />
            {!!weapon?.properties.length && <p><strong>{t('Propriedades', 'Properties')}</strong>
              {' · '}{weapon.properties.map((id) => properties[id].name).join(', ')}</p>}
          </GmInspectorSection>
        })}
      </div>
    </GmInspectorGroup>}
    {knownSpells.length > 0 && <GmInspectorGroup title={t('Feitiços', 'Spells')}>
      <div className="gm-inspector-reference-list">
        {knownSpells.map(({ id, names, notes }) => {
          const key = id.slice('spell-'.length)
          const reference = english ? englishSpells[key] ?? spellCatalog.get(key) : spellCatalog.get(key)
          return <GmInspectorSection key={id} title={names[lang]} meta={reference?.damageBase}>
            {notes?.map((row, index) => <p key={index}><MechanicalText text={row[lang]} /></p>)}
            {reference?.duration && <p><strong>{t('Duração', 'Duration')}</strong>{' · '}<MechanicalText text={reference.duration} /></p>}
            {reference?.critical && <p><strong>{t('Crítico', 'Critical')}</strong>{' · '}<MechanicalText text={reference.critical} /></p>}
            {reference?.upcast && <p><strong>{t('Mana adicional', 'Additional Mana')}</strong>{' · '}<MechanicalText text={reference.upcast} /></p>}
          </GmInspectorSection>
        })}
      </div>
    </GmInspectorGroup>}
    {([
      [t('Habilidades Ancestrais', 'Ancestry traits'), combat?.traits],
      [t('Habilidades de Classe', 'Class features'), combat?.features],
    ] as const).map(([title, rules]) => !!rules?.length && <GmInspectorGroup key={title} title={title}>
      <div className="gm-inspector-reference-list">
        {rules.map(({ names, text }, index) => <GmInspectorSection key={`${names[1]}-${index}`} title={names[lang]}>
          <p><MechanicalText text={text[lang]} /></p>
        </GmInspectorSection>)}
      </div>
    </GmInspectorGroup>)}
    {talents.length > 0 && <GmInspectorGroup title={t('Habilidades Gerais', 'Perks')}>
      <div className="gm-inspector-reference-list">
        {talents.map((perk, index) => <GmInspectorSection key={`${perk.id}-${index}`} title={english ? perk.original : perk.name}>
          <p><MechanicalText text={english ? perk.englishText ?? englishPeopleText[`${perk.page}:${perk.original}`] ?? perk.text : perk.text} /></p>
        </GmInspectorSection>)}
      </div>
    </GmInspectorGroup>}
    {combat && (combat.luck !== null || combat.fatigue > 0 || combat.modifiers.length > 0) &&
      <GmInspectorGroup title={t('Sorte, fadiga e modificadores', 'Luck, fatigue and modifiers')}>
        <GmInspectorFacts items={[
          [t('Sorte', 'Luck'), combat.luck], [t('Fadiga', 'Fatigue'), combat.fatigue || null],
        ]} />
        {combat.modifiers.map(({ kind, amount, note }, index) => <p key={index}>
          <strong>{modifierLabels[kind] ?? kind}{kind !== 'note' && ` ${amount >= 0 ? '+' : ''}${amount}`}</strong>
          {note && ` · ${note}`}
        </p>)}
      </GmInspectorGroup>}
    </>
}
