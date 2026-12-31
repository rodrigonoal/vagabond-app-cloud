import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { money } from '@vagabond/domain/choices'
import type { Hand } from '@vagabond/domain/choices'
import { handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'
import type { GmHero } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { displayName, englishSkills, localizedSkillList, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import { LeagueEnchantment } from './LeagueEnchantment'
import type { PartyHero } from './party-save'

export function LeagueHeroSheet({ member, hero, close, change, combat, read, conclusion }: {
  member: PartyHero; hero: GmHero; close: () => void
  change?: (hand: Hand, item: string, cost: 'action' | 'move') => boolean
  read?: (weapon: string) => boolean; conclusion?: boolean
  combat?: { action: boolean; move: boolean }
}) {
  const t = useT()
  const language = useLanguage()
  const [preferredCost, setPreferredCost] = useState<'action' | 'move'>('move')
  const [failed, setFailed] = useState(false)
  const cost = !combat || combat[preferredCost] ? preferredCost : preferredCost === 'move' ? 'action' : 'move'
  const editable = !!change && (!combat || combat[cost])
  const { choices } = member
  const sheet = deriveCharacter(choices)
  const loadout = handLoadout(choices, sheet.gear)
  const carried = sheet.gear.inventoryLines.filter(({ carried }) => carried > 0)
  const stats = [
    [t('PV', 'HP'), `${hero.hp ?? '—'}/${hero.maxHp ?? '—'}`],
    ...(hero.maxMana != null ? [['Mana', `${hero.mana ?? 0}/${hero.maxMana}`]] : []),
    [t('Armadura', 'Armor'), hero.armor ?? '—'],
    [t('Sorte', 'Luck'), hero.combat?.luck ?? 0],
    [t('Saldo', 'Balance'), money(currentResources(sheet, choices.tracking).currency, language === 'en')],
    [t('Fadiga', 'Fatigue'), hero.combat?.fatigue ?? 0],
  ]
  const saves = [
    [t('Fortitude', 'Endure'), hero.saves.fortitude],
    [t('Reflexo', 'Reflex'), hero.saves.reflex],
    [t('Vontade', 'Will'), hero.saves.will],
  ]
  const handName = (hand: Hand) => hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')
  const hands = (count: number) => count === 2 ? t('Duas mãos', 'Two hands') : t('Uma mão', 'One hand')
  return <PlayDialog title={hero.name} open onClose={close}>
    <p>{[sheet.ancestry && displayName(language, sheet.ancestry), sheet.heroClass && displayName(language, sheet.heroClass),
      t(`Nível ${sheet.level}`, `Level ${sheet.level}`)].filter(Boolean).join(' · ')}</p>
    <dl className="reference-facts">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {!!hero.conditions.length && <p>{hero.conditions.map((id) => statusRules[id]?.[language].name ?? id).join(' · ')}</p>}
    <h3>{t('Equipamento em mãos', 'Held equipment')}</h3>
    {combat && editable && <label className="field">{t('Custo da troca', 'Swap cost')}
      <select value={cost} onChange={(event) => setPreferredCost(event.target.value === 'action' ? 'action' : 'move')}>
        <option value="move" disabled={!combat.move}>{t('Abrir mão do Movimento', 'Skip Move')}</option>
        <option value="action" disabled={!combat.action}>{t('Gastar uma Ação', 'Spend an Action')}</option>
      </select>
    </label>}
    {combat && !editable && <p>{t('Trocar equipamento requer uma Ação ou um Movimento disponível no seu turno.',
      'Swapping equipment requires an available Action or Move on your turn.')}</p>}
    {handIds.map((hand) => {
      const current = loadout[hand]
      const options = handChoices(sheet.gear, loadout, hand)
      if (current && !options.some(({ id }) => id === current.id)) options.unshift(current)
      return <label className="field" key={hand}>{handName(hand)}
        <select value={current?.id ?? ''} disabled={!editable} onChange={(event) =>
          setFailed(!change?.(hand, event.target.value, cost))}>
          <option value="">{t('Mão livre', 'Free hand')}</option>
          {options.map((option) => <option key={option.id} value={option.id}>
            {displayName(language, option.line.item)}{option.line.metal && ` · ${displayName(language, option.line.metal)}`} · {hands(option.hands)}
            {option.kind === 'weapon' && option.line.carried > 1 && ` · #${option.copy}`}
          </option>)}
        </select>
      </label>
    })}
    {failed && <Toast severity="error">{t('A troca de equipamento não foi concluída.', 'The equipment swap could not be completed.')}</Toast>}
    <LeagueEnchantment state={choices} sheet={sheet} mode={combat ? 'combat' : conclusion ? 'conclusion' : 'ruins'} read={read} />
    <h3>{t('Resistências', 'Saves')}</h3>
    <dl className="reference-facts">{saves.map(([label, value]) => <div key={label ?? ''}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
    <details><summary>{t('Perícias', 'Skills')}</summary>
      <dl className="reference-facts">{localizedSkillList(language, sheet.skillList).map(({ id, name, difficulty }) =>
        <div key={id}><dt>{language === 'en' ? englishSkills[id] : name}</dt><dd>{difficulty ?? '—'}</dd></div>)}</dl>
    </details>
    {!!sheet.spells.length && <details><summary>{t('Feitiços', 'Spells')}</summary>
      <ul>{sheet.spells.map(({ entry }) => <li key={entry.id}>{displayName(language, entry)}</li>)}</ul>
    </details>}
    <details><summary>{t('Carga', 'Carried gear')} · {sheet.gear.occupied ?? '—'}/{sheet.gear.capacity ?? '—'}</summary>
      {carried.length ? <ul>{carried.map(({ key, item, carried, metal }) => <li key={key}>
        {displayName(language, item)}{metal && ` · ${displayName(language, metal)}`} ×{carried}
      </li>)}</ul> : <p>{t('Nenhum item na carga.', 'No carried items.')}</p>}
    </details>
  </PlayDialog>
}
