import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { BookOpen } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { PlayDialog } from '../sheet/PlayDialog'
import { useStudyChoice } from '../sheet/useStudyChoice'
import { SpellPicker } from '../sheet/SpellPicker'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { PartyHero, PartySave } from './party-save'
import { spendLeagueStudy } from './study'
import { gainStudiedDie, heldStudy, leagueDate } from './town-time'

export function TownStudy({ party, hero, sheet, save }: {
  party: PartySave; hero: PartyHero; sheet: Character; save: (party: PartySave) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [receipt, setReceipt] = useState<{ shift: number; summary: string }>()
  const [dialog, setDialog] = useState<'study' | 'spell'>()
  const [spell, setSpell] = useState('')
  const [error, setError] = useState(false)
  const name = hero.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
  const tracking = hero.choices.tracking
  const count = tracking?.counters?.study ?? 0
  const available = !!currentResources(sheet, tracking).hp && !sheetConditionEffects(sheet, tracking).active.has('incapacitated')
  const pageMaster = count > 0 && sheet.features.some(({ id }) => id === 'page-master')
  const canLearn = ({ id }: { id: string }) => !sheet.spells.some(({ entry }) => entry.id === id)
  const open = (next: 'study' | 'spell') => {
    setError(false)
    setSpell('')
    setDialog(next)
  }
  const commit = (next?: PartySave) => {
    if (next && save(next)) setDialog(undefined)
    else setError(true)
  }
  const learn = () => {
    if (!available || !pageMaster || !spellById.has(spell) || !canLearn({ id: spell })) return
    const paid = spendLeagueStudy(hero)
    if (!paid) return
    const choices = { ...paid.choices, tracking: { ...paid.choices.tracking, temporarySpells: [...tracking?.temporarySpells ?? [], spell] } }
    commit({ ...party, heroes: party.heroes.map((entry) => entry.id === hero.id ? { ...paid, choices } : entry) })
  }

  return <>
    <Button disabled={!available} aria-haspopup="dialog" aria-label={t(`Estudar com ${name}`, `Study with ${name}`)}
      startIcon={<BookOpen size={16} aria-hidden="true" />} onClick={() => open('study')}>{t('Estudar', 'Study')}</Button>
    {pageMaster && <Button disabled={!available} aria-haspopup="dialog" onClick={() => open('spell')}>
      {t('Estudar feitiço', 'Study a spell')}
    </Button>}
    {dialog === 'study' && <StudyDialog party={party} hero={hero} sheet={sheet} name={name} count={count} available={available}
      close={() => setDialog(undefined)} save={(next, summary) => {
        if (!save(next)) return false
        setReceipt(summary ? { shift: next.elapsedShifts, summary } : undefined)
        setDialog(undefined)
        return true
      }} />}
    {receipt?.shift === party.elapsedShifts && <span role="status" className="league-receipt">{receipt.summary}</span>}
    {dialog === 'spell' && <PlayDialog title={t('Mestre dos Grimórios', 'Page Master')} open onClose={() => setDialog(undefined)}
      footer={<Button variant="contained" disabled={!available || !pageMaster || !spell} onClick={learn}>
        {t('Gastar 1 Dado de Estudo', 'Spend 1 Studied Die')}</Button>}>
      <SpellPicker id={`league-study-${hero.id}`} label={t('Feitiço para esta Jornada', 'Spell for this Shift')}
        value={spell} available={canLearn} canRoll={() => false} onChange={setSpell} />
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('O feitiço não foi salvo.', 'The spell was not saved.')}</Toast>}
    </PlayDialog>}
    {tracking?.temporarySpells?.flatMap((id) => {
      const entry = spellById.get(id)
      return entry ? [<span key={id} className="league-studied-spell">{displayName(language, entry)} · {t('Esta Jornada', 'This Shift')}</span>] : []
    })}
  </>
}

function StudyDialog({ party, hero, sheet, name, count, available, close, save }: {
  party: PartySave; hero: PartyHero; sheet: Character; name: string; count: number; available: boolean
  close: () => void; save: (next: PartySave, summary?: string) => boolean
}) {
  const t = useT()
  const [error, setError] = useState(false)
  const end = leagueDate(party.elapsedShifts + 1)
  const expires = leagueDate(party.elapsedShifts + 5)
  const batches = heldStudy(hero, party.elapsedShifts)
  const swap = useStudyChoice({ state: hero.choices, sheet }, 'study')
  const bonus = sheet.countPerk('bookworm')
  const expiring = batches.filter(batch => batch.expiresAt <= party.elapsedShifts + 1).reduce((n, batch) => n + batch.count, 0)
  const firstExpiry = batches[0] && leagueDate(batches[0].expiresAt)

  const commit = () => {
    const next = gainStudiedDie(party, hero.id, swap.replacement)
    const result = next?.heroes.find(member => member.id === hero.id)
    if (!next || !result || !save(next, result.fallen ? undefined : swap.summary)) setError(true)
  }
  return <PlayDialog title={t('Estudar em Llerirell', 'Study in Llerirell')} open
      onClose={close} footer={<Button variant="contained" disabled={!available || !swap.patch}
        onClick={commit}>{t('Estudar por uma Jornada', 'Study for one Shift')}</Button>}>
      <p><strong>{name} · {t('Dados de Estudo', 'Studied Dice')} {count} → {count - expiring + 1 + bonus}</strong></p>
      <p>{t(`+1d6 no dia ${end.day}, Jornada ${end.shift}`, `+1d6 on Day ${end.day}, Shift ${end.shift}`)}
        {bonus > 0 && <strong> · {t('Rato de biblioteca', 'Bookworm')} +{bonus}d6</strong>}
        {expiring > 0 && <strong> · {t('Expiração', 'Expiry')} −{expiring}d6</strong>}</p>
      <p>{t(`Use cada dado para obter Vantagem num d20. Expiração no dia ${expires.day}, Jornada ${expires.shift}.`,
        `Each die grants Favor on one d20 roll. Expires on Day ${expires.day}, Shift ${expires.shift}.`)}</p>
      {swap.fields}
      {party.heroes.some(({ sickness, fallen }) => sickness && !fallen) && <p className="warning">
        {t('O dano por enjoo continua durante o estudo.', 'Sickness damage continues during study.')}</p>}
      {firstExpiry && <p className="quiet">{t(`Próximo dado a expirar: dia ${firstExpiry.day}, Jornada ${firstExpiry.shift}.`,
        `Next die expires on Day ${firstExpiry.day}, Shift ${firstExpiry.shift}.`)}</p>}
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('O Estudo não foi salvo.', 'The Study was not saved.')}</Toast>}
  </PlayDialog>
}
