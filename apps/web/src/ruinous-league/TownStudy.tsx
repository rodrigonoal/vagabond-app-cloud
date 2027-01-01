import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { BookOpen } from 'lucide-react'
import type { Character } from '@vagabond/domain/character'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { PlayDialog } from '../sheet/PlayDialog'
import { useStudyChoice } from '../sheet/useStudyChoice'
import { useT } from '../sheet/language'
import type { PartyHero, PartySave } from './party-save'
import { gainStudiedDie, heldStudy, leagueDate } from './town-time'

export function TownStudy({ party, hero, sheet, save }: {
  party: PartySave; hero: PartyHero; sheet: Character; save: (party: PartySave) => boolean
}) {
  const t = useT()
  const [receipt, setReceipt] = useState<{ shift: number; summary: string }>()
  const [studying, setStudying] = useState(false)
  const name = hero.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
  const tracking = hero.choices.tracking
  const count = tracking?.counters?.study ?? 0
  const available = !!currentResources(sheet, tracking).hp && !sheetConditionEffects(sheet, tracking).active.has('incapacitated')
  return <>
    <Button disabled={!available} aria-haspopup="dialog" aria-label={t(`Estudar com ${name}`, `Study with ${name}`)}
      startIcon={<BookOpen size={16} aria-hidden="true" />} onClick={() => setStudying(true)}>{t('Estudar', 'Study')}</Button>
    {studying && <StudyDialog party={party} hero={hero} sheet={sheet} name={name} count={count} available={available}
      close={() => setStudying(false)} save={(next, summary) => {
        if (!save(next)) return false
        setReceipt(summary ? { shift: next.elapsedShifts, summary } : undefined)
        setStudying(false)
        return true
      }} />}
    {receipt?.shift === party.elapsedShifts && <span role="status" className="league-receipt">{receipt.summary}</span>}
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
