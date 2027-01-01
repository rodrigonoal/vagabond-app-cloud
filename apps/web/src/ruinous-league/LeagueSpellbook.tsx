import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { spellById } from '@vagabond/domain/abilities'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { useStudyChoice } from '../sheet/useStudyChoice'
import { PlayDialog } from '../sheet/PlayDialog'
import { SpellPicker } from '../sheet/SpellPicker'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { PartyHero, PartySave } from './party-save'
import { prepareSpellbook, type SpellbookCommand } from './spellbook'

type Submit = (command: SpellbookCommand) => boolean
type Props = {
  hero: PartyHero; sheet: Character; submit: Submit
  combat?: { action: boolean; move: boolean; reacting: boolean; dazed: boolean; focus?: readonly { spell: string }[] }
}

export function TravelSpellbook({ party, hero, save }: {
  party: PartySave; hero: PartyHero; save: (party: PartySave) => boolean
}) {
  return <LeagueSpellbook key={hero.id + "-" + party.elapsedShifts} hero={hero} sheet={deriveCharacter(hero.choices)} submit={command => {
    const next = prepareSpellbook(party, command)
    return !!next && save(next)
  }} />
}

export function LeagueSpellbook(props: Props) {
  const { hero, sheet, combat, submit } = props
  const t = useT()
  const language = useLanguage()
  const [dialog, open] = useState<'recall' | 'learn'>()
  const [spell, setSpell] = useState('')
  const [receipt, setReceipt] = useState<string>()
  const [error, setError] = useState(false)
  const { tracking } = hero.choices
  const count = tracking?.counters?.study ?? 0
  const pages = !combat?.reacting && sheet.features.some(f => f.id === 'page-master')
  const recall = !!sheet.countPerk('esoteric-recall')
  if (!recall && !pages || hero.fallen || hero.stoneCurse || tracking?.wildShape) return null
  const conditions = sheetConditionEffects(sheet, tracking).active
  if (!currentResources(sheet, tracking).hp || conditions.has('incapacitated') || conditions.has('berserk')) return null
  const canLearn = ({ id }: { id: string }) => !sheet.spells.some(({ entry }) => entry.id === id)
  const show = (name?: 'recall' | 'learn') => { setSpell(''); setError(false); open(name) }
  const commit = (command: SpellbookCommand, text: string) => {
    if (!submit(command)) { setError(true); return false }
    setReceipt(text)
    show()
    return true
  }
  const failure = error && <p role="alert">{t('Não foi possível salvar o feitiço.', 'Could not save the spell.')}</p>
  const label = t('Repertório flexível', 'Esoteric Recall')
  const exhausted = combat && !combat.action && !combat.move
  return <>
    {recall && <Button disabled={exhausted} variant="outlined" aria-haspopup="dialog" onClick={() => show('recall')}>
      {label}{exhausted && t(' · requer Ação ou Movimento', ' · needs Action or Move')}
    </Button>}
    {pages && (count > 0 || !combat) && <Button disabled={!count} aria-haspopup="dialog" onClick={() => show('learn')}>
      {count ? t('Estudar feitiço', 'Study a spell') : t('Estudar feitiço · requer 1 Dado de Estudo', 'Study a spell · needs 1 Studied Die')}
    </Button>}
    {dialog === 'learn' && <PlayDialog title={t('Mestre dos Grimórios', 'Page Master')} open onClose={() => show()}
      footer={<Button variant="contained" disabled={!count || !spell || !canLearn({ id: spell })} onClick={() =>
        commit({ kind: 'page-master', hero: hero.id, spell }, '')}>
        {t('Gastar 1 Dado de Estudo', 'Spend 1 Studied Die')}</Button>}>
      <strong>{hero.choices.name} · {t('Dados de Estudo', 'Studied Dice')} {count} → {count - 1}</strong>
      <p>{t('Aprenda até a próxima Jornada. Não gasta Ação nem Movimento.',
        'Learn until the next Shift. Costs no Action or Move.')}</p>
      <SpellPicker id={`league-study-${hero.id}`} label={t('Feitiço para esta Jornada', 'Spell for this Shift')}
        value={spell} available={canLearn} canRoll={() => false} onChange={setSpell} />
      {failure}
    </PlayDialog>}
    {dialog === 'recall' && <Recall {...props} title={label} close={() => show()} commit={commit} error={failure} />}
    {receipt && !combat && <span role="status" className="league-receipt">{receipt}</span>}
    {!combat && tracking?.temporarySpells?.flatMap(id => {
      const entry = spellById.get(id)
      return entry ? [<span key={id} className="league-studied-spell">{displayName(language, entry)} · {t('Esta Jornada', 'This Shift')}</span>] : []
    })}
  </>
}

function Recall({ hero, sheet, title, close, combat, commit, error }: Props & {
  title: string; close: () => void; commit: (command: SpellbookCommand, text: string) => boolean; error: React.ReactNode
}) {
  const t = useT()
  const { fields, spent, accept, setAccept, patch, replacement, summary } = useStudyChoice({ state: hero.choices, sheet }, 'recall')
  const fatigue = hero.choices.tracking?.fatigue ?? 0
  const focused = combat?.focus?.some(f => f.spell === replacement?.before)
  const disabled = !patch || focused
  const change = (cost: 'move' | 'action') => replacement && summary && commit({
    kind: 'recall', hero: hero.id, cost, replacement, acceptFatigue: accept,
  }, summary + (spent ? t(' · +1 Fadiga', ' · +1 Fatigue') : ''))
  return <PlayDialog title={title} open onClose={close} footer={<div className="league-party-actions">
    {combat?.move && !combat.dazed && <Button variant="contained" disabled={disabled} onClick={() => change('move')}>
      {t('Trocar · abrir mão do Movimento', 'Swap · skip Move')}</Button>}
    {(!combat || combat.action) && <Button variant="contained" disabled={disabled} onClick={() => change('action')}>
      {!combat ? t('Confirmar troca', 'Confirm swap') : combat.dazed ? t('Trocar · Ação e Movimento', 'Swap · Action and Move')
        : t('Trocar · 1 Ação', 'Swap · 1 Action')}</Button>}
  </div>}>
    <p>{hero.choices.name} · {t('Troque um feitiço conhecido sem gastar dados.', 'Swap a known spell without spending dice.')}</p>
    {fields}
    {focused && <p className="warning">{t('Encerre a Concentração nesse feitiço antes de trocá-lo.', 'End Focus on this spell before swapping it.')}</p>}
    {spent ? <label className="check-field">
      <input type="checkbox" checked={accept} onChange={event => setAccept(event.target.checked)} />
      <span>{t('Usar de novo antes de descansar · Fadiga', 'Use again before Rest · Fatigue')} {fatigue} → {fatigue + 1}
        {fatigue === 4 && <strong className="warning"> · {t('Morte · 0 PV', 'Death · 0 HP')}</strong>}</span>
    </label> : <p>{t('Primeira troca desde o Descanso · sem Fadiga.', 'First swap since Rest · no Fatigue.')}</p>}
    {error}
  </PlayDialog>
}
