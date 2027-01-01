import { useState, type ReactNode } from 'react'
import Button from '@mui/material/Button'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import type { LeagueBattle } from './combat-round'
import type { PartySave } from './party-save'
import { handsOptions, partyLayHands, type HandsReceipt, type HandsCommand } from './lay-hands'

type Place = Pick<PartySave, 'heroes'> & { encounter?: GmEncounter }
export function handsResult(group: Place, r: HandsReceipt, english: boolean) {
  const who = (id: number) => group.heroes.find(h => h.id === id)?.choices.name || '#' + id
  const to = r.creature ? '#' + r.target : who(r.target)
  const paid = r.cost === 'action' ? (english ? 'Action' : 'Ação') : r.cost === 'move' ? (english ? 'Move' : 'Movimento')
    : r.cost === 'both' ? (english ? 'Move + Action' : 'Movimento + Ação') : undefined
  return [who(r.hero) + ' → ' + to, '+' + r.restored + (english ? ' HP' : ' PV'),
    'd4(' + r.dice[0] + ')' + (r.dice[1] ? ' + d6(' + r.dice[1] + ')' : '') + ' + ' + r.level + (r.penalty ? ' − ' + r.penalty : ''),
    r.removed.length ? (english ? 'Ended ' : 'Removeu ') + r.removed.map(c => statusRules[c][english ? 'en' : 'pt'].name).join(', ') : undefined,
    '−1 Mana', paid].filter(Boolean).join(' · ')
}

type Props = { hero: number } & ({ battle: LeagueBattle; submit: (command: HandsCommand) => boolean; action: boolean; move: boolean; dazed: boolean }
  | { party: PartySave; save: (party: PartySave) => boolean; encounter?: GmEncounter; treatment?: { id: number; label: ReactNode } })

export function LeagueLayHands(props: Props) {
  const { hero } = props
  const t = useT()
  const english = useLanguage() === 'en'
  const [picked, setPicked] = useState('')
  const [failed, setFailed] = useState(false)
  const combat = 'battle' in props
  const group = combat ? props.battle : { heroes: props.party.heroes, encounter: props.encounter }
  if (group.heroes.find(h => h.id === hero)?.choices.heroClass !== 'revelator') return null
  const plan = handsOptions(group, hero)
  if (!plan) return null
  const { mana, level, inspire, options } = plan
  const key = (o: typeof options[number]) => (o.creature ? 'c' : 'h') + o.target
  const name = (o: typeof options[number]) => (o.creature ? '#' + o.target + ' · ' : '') + o.name
  const selected = options.find(o => key(o) === picked)
  const treatment = !combat && props.treatment
  const initial = treatment ? options.find(o => o.target === treatment.id && !o.creature) : options.find(o => !o.reason && !o.creature && o.target !== hero) ?? options.find(o => o.target === hero && !o.creature)
  if (!initial) return null
  const blocked = selected?.reason
  const apply = (cost: HandsCommand['cost']) => {
    if (!selected || blocked) return
    const target = { hero, target: selected.target, creature: selected.creature }
    const next = !combat && partyLayHands(props.party, target, props.party.recoveryRandom ?? crypto.getRandomValues(new Uint32Array(1))[0])
    if (combat ? props.submit({ ...target, kind: 'lay-hands', cost }) : next && props.save(next)) setPicked('')
    else setFailed(true)
  }
  const title = t('Imposição de Mãos', 'Lay on Hands')
  const hp = t(' PV', ' HP')
  const last = !combat && props.party.lastHands
  const unavailable = !mana ? t('Falta 1 Mana', 'Needs 1 Mana')
    : combat && !props.move && !props.action ? t('Sem Ação ou Movimento disponível', 'No Action or Move available') : undefined
  return <>
    {unavailable ? <small>{title} · {unavailable}</small> : <Button variant="outlined" aria-haspopup="dialog"
      onClick={() => { setPicked(key(initial)); setFailed(false) }}>
      {treatment ? treatment.label : title + ' · 1 Mana'}
    </Button>}
    {!treatment && last && last.hero === hero && <small className="league-receipt" role="status" style={{ flexBasis: '100%' }}>{t('Última cura', 'Last healing')} · {handsResult(group, last, english)}</small>}
    {selected && <PlayDialog title={title} open onClose={() => setPicked('')}
      footer={<>
        {combat && props.move && <Button variant="outlined" disabled={!!blocked} onClick={() => apply('move')}>
          {props.dazed ? t('Curar · Movimento + Ação', 'Heal · Move + Action') : t('Curar · Movimento', 'Heal · Move')}</Button>}
        {(!combat || props.action) && <Button variant="contained" disabled={!!blocked} onClick={() => apply('action')}>
          {combat ? t('Curar · 1 Ação', 'Heal · 1 Action') : t('Curar · 1 Mana', 'Heal · 1 Mana')}</Button>}
      </>}>
      <label className="field league-buyer">{t('Quem curar', 'Heal whom')}
        <select value={picked} onChange={event => { setPicked(event.target.value); setFailed(false) }}>
          {options.map(o => <option key={key(o)} value={key(o)}>{name(o)} · {o.hp}/{o.maxHp}{hp}</option>)}
        </select>
      </label>
      <p>{group.heroes.find(h => h.id === hero)?.choices.name} · Mana {mana}{!!mana && ' → ' + (mana - 1)}
        {' · d4' + (inspire ? ' + d6' : '') + ' + ' + level}
      </p>
      {!!selected.penalty && <p>{name(selected)} · {t('Enjoado', 'Sickened')} −{selected.penalty}</p>}
      {blocked ? <p role="status">{blocked === 'mana' ? t('Falta 1 Mana.', 'Needs 1 Mana.')
        : blocked === 'range' ? t('Aproxime-se até o alcance Imediato.', 'Move within Close range.')
        : blocked === 'blocked' ? t('Há um obstáculo entre vocês.', 'An obstacle is in the way.')
        : blocked === 'doom' ? t('Flagelo impede a cura.', 'Doom prevents healing.')
        : blocked === 'full' ? t('Já está com todos os PV.', 'Already at full HP.')
        : t('Não pode agir nesta condição ou forma.', 'Cannot act in this condition or form.')}</p> :
        <p role="status">{name(selected)} · {selected.hp} → {selected.min}{selected.min !== selected.max && '–' + selected.max}/{selected.maxHp}{hp}
          {!!selected.removed.length && <><br />{t('Ao curar, remove ', 'On healing, removes ')}
            {selected.removed.map(c => statusRules[c][english ? 'en' : 'pt'].name).join(', ')}</>}</p>}
      {failed && <p role="alert">{t('Não foi possível aplicar a cura.', 'Could not apply healing.')}</p>}
    </PlayDialog>}
  </>
}
