import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { traitText } from '@vagabond/rulebook/draconic'
import { PotionBody } from './LeaguePotionShape'
import { RelicPowerLabels } from '../sheet/EnchantPowers'
import { SpellText } from '../sheet/SpellText'
import { Toast } from '../sheet/Toast'
import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { changeLeagueHand } from './hero-hands'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { money } from '@vagabond/domain/choices'
import type { Hand } from '@vagabond/domain/choices'
import { handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'
import type { GmHero } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { displayName, englishSkills, localizedSkillList, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import { LeagueArmor } from './LeagueArmor'
import { LeagueEnchantment } from './LeagueEnchantment'
import { leagueDate } from './town-time'
import type { PartyHero } from './party-save'

function showSection({ currentTarget, target }: React.SyntheticEvent<HTMLDetailsElement>) {
  if (target === currentTarget && currentTarget.open) currentTarget.scrollIntoView({ block: 'nearest' })
}

export function LeagueHeroSheet({ member, hero, close, change, combat, read, conclusion, armor }: {
  member: PartyHero; hero: GmHero; close: () => void
  change?: (hand: Hand, item: string, cost: 'action' | 'move') => boolean
  read?: (weapon: string) => boolean; conclusion?: boolean
  armor?: { progress: number; change: (item: string) => boolean }
  combat?: { action: boolean; move: boolean }
}) {
  const t = useT()
  const language = useLanguage()
  const [preferredCost, setPreferredCost] = useState<'action' | 'move'>('move')
  const [failed, setFailed] = useState(false)
  const [draft, setDraft] = useState<{ hand: Hand; item: string }>()
  const origin = useRef<HTMLSelectElement | null>(null)
  const [receipt, setReceipt] = useState<string>()
  const cost = !combat || combat[preferredCost] ? preferredCost : preferredCost === 'move' ? 'action' : 'move'
  const editable = !hero.gaseous && !!change && (!combat || combat[cost])
  const { choices } = member
  const sheet = deriveCharacter(choices)
  const loadout = handLoadout(choices, sheet.gear)
  const enchantment = choices.tracking?.localSpellEffects?.enchant
  const carried = sheet.gear.inventoryLines.filter(({ carried }) => carried > 0)
  const stats = [
    [t('PV', 'HP'), `${hero.hp ?? '—'}/${hero.maxHp ?? '—'}`],
    ...(hero.maxMana != null ? [['Mana', `${hero.mana ?? 0}/${hero.maxMana}`]] : []),
    [t('Armadura', 'Armor'), hero.armor ?? '—'],
    [t('Sorte', 'Luck'), hero.combat?.luck ?? 0],
    [t('Saldo', 'Balance'), money(currentResources(sheet, choices.tracking).currency, language === 'en')],
    [t('Fadiga', 'Fatigue'), hero.combat?.fatigue ?? 0],
    ...(choices.tracking?.counters?.study ? [[t('Dados de Estudo', 'Studied Dice'), choices.tracking.counters.study]] : []),
  ]
  const saves = [
    [t('Fortitude', 'Endure'), hero.saves.fortitude],
    [t('Reflexo', 'Reflex'), hero.saves.reflex],
    [t('Vontade', 'Will'), hero.saves.will],
  ]
  const handName = (hand: Hand) => hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')
  const hands = (count: number) => count === 2 ? t('Duas mãos', 'Two hands') : t('Uma mão', 'One hand')
  const proposed = editable && draft && changeLeagueHand(member, draft.hand, draft.item)
  const gear = proposed && deriveCharacter(proposed.choices).gear
  const projected = gear && handLoadout(proposed.choices, gear)
  const price = !combat ? t('Sem custo', 'Free') : cost === 'action' ? t('1 Ação', '1 Action')
    : hero.conditions.includes('dazed') ? t('Movimento e Ação', 'Move and Action') : t('Movimento', 'Move')
  const label = (item: typeof loadout.left) => item ? displayName(language, item.line.item)
    + (item.kind === 'weapon' && item.line.carried > 1 ? ' #' + item.copy : '') : t('Mão livre', 'Free hand')
  const apply = () => {
    if (!draft || !proposed) return
    if (!change?.(draft.hand, draft.item, cost)) { setFailed(true); return }
    setDraft(undefined)
    setFailed(false)
    origin.current?.focus()
    setReceipt(t('Troca concluída', 'Equipment changed') + ' · ' + price)
  }
  return <PlayDialog title={hero.name} open onClose={close} className="league-hero-sheet"
    footer={draft && <div className="league-swap">
      {projected && gear ? <div role="status">
        {handIds.map(hand => loadout[hand]?.id !== projected[hand]?.id && <p key={hand}>
          <b>{handName(hand)}</b> · {label(loadout[hand])} → {label(projected[hand])}
          {projected[hand] && ' · ' + hands(projected[hand].hands)}
        </p>)}
        <p>{t('Carga', 'Load')} · {sheet.gear.occupied} → {gear.occupied}/{gear.capacity}</p>
      </div> : <p role="alert">{t('Troca indisponível. Confira as mãos e o espaço na carga.',
        'Cannot swap. Check your hands and carrying capacity.')}</p>}
      <div className="league-party-actions">
        <Button variant="contained" disabled={!proposed} onClick={apply}>{t('Trocar', 'Swap')} · {price}</Button>
        <Button onClick={() => { setDraft(undefined); setFailed(false); origin.current?.focus() }}>{t('Cancelar', 'Cancel')}</Button>
      </div>
    </div>}>
    <p>{[sheet.ancestry && displayName(language, sheet.ancestry), sheet.heroClass && displayName(language, sheet.heroClass),
      t(`Nível ${sheet.level}`, `Level ${sheet.level}`)].filter(Boolean).join(' · ')}</p>
    {choices.tracking?.potionForm && <p><PotionBody hero={member} /></p>}
    <dl className="reference-facts">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {!!member.studied?.length && <p className="quiet">{t('Expiração', 'Expiry')} · {member.studied.map(batch => {
      const { day, shift } = leagueDate(batch.expiresAt)
      return t(`${batch.count}d6 no dia ${day}, Jornada ${shift}`, `${batch.count}d6 on Day ${day}, Shift ${shift}`).replaceAll(' ', '\u00a0')
    }).join(' · ')}</p>}
    {!!hero.conditions.length && <p>{hero.conditions.map((id) => statusRules[id]?.[language].name ?? id).join(' · ')}</p>}
    <h3>{t('Equipamento em mãos', 'Held equipment')}</h3>
    {receipt && <p role="status" className="league-receipt">{receipt}</p>}
    {combat && editable && <label className="field">{t('Custo da troca', 'Swap cost')}
      <select value={cost} onChange={(event) => setPreferredCost(event.target.value === 'action' ? 'action' : 'move')}>
        <option value="move" disabled={!combat.move}>{t('Abrir mão do Movimento', 'Skip Move')}</option>
        <option value="action" disabled={!combat.action}>{t('Gastar uma Ação', 'Spend an Action')}</option>
      </select>
    </label>}
    {hero.gaseous && <p>{t('Forma Gasosa · não pode equipar itens.', 'Gaseous Form · cannot equip items.')}</p>}
    {combat && !hero.gaseous && !editable && <p>{t('Trocar equipamento requer uma Ação ou um Movimento disponível no seu turno.',
      'Swapping equipment requires an available Action or Move on your turn.')}</p>}
    {handIds.map((hand) => {
      const current = loadout[hand]
      const options = handChoices(sheet.gear, loadout, hand)
      const shown = projected ? projected[hand] : current
      for (const choice of [current, shown]) {
        if (choice && !options.some(({ id }) => id === choice.id)) options.unshift(choice)
      }
      return <label className="field" key={hand}>{handName(hand)}
        <select value={draft?.hand === hand ? draft.item : shown?.id ?? ''} disabled={!editable} onChange={(event) => {
          origin.current = event.currentTarget
          const item = event.target.value
          setReceipt(undefined)
          setFailed(false)
          setDraft(item === (current?.id ?? '') ? undefined : { hand, item })
        }}>
          <option value="">{t('Mão livre', 'Free hand')}</option>
          {options.map((option) => <option key={option.id} value={option.id}>
            {displayName(language, option.line.item)}{option.line.metal && ` · ${displayName(language, option.line.metal)}`} · {hands(option.hands)}
            {option.kind === 'weapon' && option.line.carried > 1 && ` · #${option.copy}`}
          </option>)}
        </select>
      </label>
    })}
    {failed && <Toast severity="error">{t('A troca de equipamento não foi concluída.', 'The equipment swap could not be completed.')}</Toast>}
    {!hero.gaseous && !draft && <LeagueArmor member={member} progress={armor?.progress ?? 0} conclusion={conclusion} change={armor?.change} />}
    {!draft && <LeagueEnchantment state={choices} sheet={sheet} mode={combat ? 'combat' : conclusion ? 'conclusion' : 'ruins'} read={read} />}
    <h3>{t('Resistências', 'Saves')}</h3>
    <dl className="reference-facts">{saves.map(([label, value]) => <div key={label ?? ''}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
    {!!sheet.spells.length && <details onToggle={showSection}><summary>{t('Feitiços', 'Spells')}</summary>
      {sheet.spells.map(({ entry }) => <details key={entry.id} onToggle={showSection}>
        <summary>{displayName(language, entry)}</summary>
        <SpellText entry={entry} />
      </details>)}
    </details>}
    <details onToggle={showSection}><summary>{t('Traços, habilidades e talentos', 'Traits, features and perks')}</summary>
      {sheet.traits.map(entry => <details key={'trait-' + entry.id} onToggle={showSection}>
        <summary>{displayName(language, entry)}</summary>
        <p>{traitText(entry, sheet.draconicElement, language === 'en')}</p>
      </details>)}
      {[...sheet.features, ...sheet.perks.map(perk => perk.entry)].map((entry, i) =>
        <details key={entry.id + '-' + i} onToggle={showSection}>
          <summary>{displayName(language, entry)}</summary>
          <p>{language === 'en' ? entry.englishText ?? englishPeopleText[entry.page + ':' + entry.original] ?? entry.text : entry.text}</p>
        </details>)}
    </details>
    <details onToggle={showSection}><summary>{t('Perícias', 'Skills')}</summary>
      <dl className="reference-facts">{localizedSkillList(language, sheet.skillList).map(({ id, name, difficulty }) =>
        <div key={id}><dt>{language === 'en' ? englishSkills[id] : name}</dt><dd>{difficulty ?? '—'}</dd></div>)}</dl>
    </details>
    <details onToggle={showSection}><summary>{t('Carga', 'Carried gear')} · {sheet.gear.occupied ?? '—'}/{sheet.gear.capacity ?? '—'}</summary>
      {carried.length ? <ul>{carried.map(({ key, item, carried, metal, carriedMaterials }) => <li key={key}>
        {choices.tracking?.equipmentState?.filter(e => e.item === key && e.forged).map(e =>
          <strong key={e.copy}>#{e.copy}{e.forged?.round ? t(' até o fim da rodada', ' until round end') : t(' enquanto houver Concentração', ' while Focus lasts')} · </strong>)}
        {displayName(language, item)}{metal && ` · ${displayName(language, metal)}`} ×{carried}{carriedMaterials !== undefined && ' · ' + money(carriedMaterials, language === 'en')}
        {enchantment && enchantment.target !== 'self' && enchantment.target.item === key &&
          <strong> · #{enchantment.target.copy} · {enchantment.relicPowers?.length ? <RelicPowerLabels powers={enchantment.relicPowers} /> : t('Relíquia temporária', 'Temporary Relic')}</strong>}
      </li>)}</ul> : <p>{t('Nenhum item na carga.', 'No carried items.')}</p>}
    </details>
  </PlayDialog>
}
