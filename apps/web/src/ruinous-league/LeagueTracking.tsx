import { gainLuckLabel } from './critical-label'
import { StudyRoll } from './StudyRoll'
import Button from '@mui/material/Button'
import { Footprints } from 'lucide-react'
import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import { canFollowTracks, trackingProfile, trackingSuccess } from './exploration-tracking'
import type { TrackCommand } from './exploration-tracking'
import type { PartySave } from './party-save'

export function LeagueTracking({ party, hero, submit }: { party: PartySave; hero?: number; submit: (command: TrackCommand) => boolean }) {
  const t = useT()
  const exploration = party.exploration
  if (!exploration) return null
  if (exploration.tracks === 'found') return <p role="status">{exploration.tracksRoom !== undefined ? t(
    `Rastros do alvo marcado · Área ${exploration.tracksRoom}`, `Tracks of the marked target · Area ${exploration.tracksRoom}`,
  ) : t(
    'Rastros encontrados. O grupo surpreende os inimigos na próxima área inédita.',
    'Tracks found. The party surprises enemies in the next unexplored area.',
  )}</p>
  const pending = exploration.tracking
  const member = party.heroes.find(({ id }) => id === (pending?.hero ?? hero))
  const profile = trackingProfile(member)
  if (!pending) return <>
    {member && profile && !exploration.check && !exploration.trap && !exploration.pickpocket && !exploration.knock && canFollowTracks(exploration, member) &&
      <Button variant="outlined" startIcon={<Footprints size={15} aria-hidden="true" />}
        onClick={() => submit({ kind: 'track-start', hero: member.id })}>{t('Rastrear', 'Track')}</Button>}
    {exploration.tracks === 'missed' && <p role="status">{t('O grupo não encontrou rastros.', 'The party found no tracks.')}</p>}
  </>
  if (!profile) return null
  const check = pending.check
  const critical = check?.groups[0].dice[0][0] === 20
  return <section className="league-combat-controls league-decision" aria-label={t('Rastrear', 'Track')}>
    <h3>{t('Rastrear', 'Track')} · {member?.choices.name}</h3>
    <p>{t(`Sobrevivência ${profile.difficulty} · 1 Cena`, `Survival ${profile.difficulty} · 1 Scene`)}
      {!exploration.conclusion && t(' · +1 segmento', ' · +1 segment')}</p>
    {pending.markedRoom !== undefined && <p>{t('Marca do Caçador · 2d20, use o maior', 'Hunter’s Mark · 2d20, keep the higher')}
      {pending.markedDice && ` (${pending.markedDice.join(', ')})`}</p>}
    {!check && profile.edge !== 0 && <strong>{profile.edge > 0
      ? t('Vantagem · +1d6', 'Favor · +1d6') : t('Desvantagem · −1d6', 'Hinder · −1d6')}</strong>}
    {check && <DiceResults result={check} />}
    <p role="status">{check && <strong>{critical ? t('Crítico', 'Critical') : trackingSuccess(check, profile.difficulty)
      ? t('Sucesso', 'Success') : t('Falha', 'Failure')} · </strong>}
      {check && !trackingSuccess(check, profile.difficulty) ? t('Sem surpresa.', 'No surprise.') : pending.markedRoom !== undefined
        ? t(`Surpreenda os inimigos na Área ${pending.markedRoom}.`, `Surprise enemies in Area ${pending.markedRoom}.`)
        : t('Surpreenda os inimigos na próxima área inédita. Eles perdem o primeiro turno.',
          'Surprise enemies in the next unexplored area. They miss their first turn.')}</p>
    <div className="league-party-actions">
      {check ? <>
        <Button variant="contained" onClick={() => submit({ kind: 'track-confirm', ...(critical && { takeLuck: true as const }) })}>
          {critical ? gainLuckLabel(t, member, true) : t('Confirmar rastreamento', 'Confirm tracking')}</Button>
        <Button disabled={!profile.luck} onClick={() => submit({ kind: 'track-roll', choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.groups[0].edge && <Button disabled={!profile.luck} onClick={() => submit({ kind: 'track-roll', choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
      </> : <>
        <Button variant="contained" onClick={() => submit({ kind: 'track-roll', choice: 'roll' })}>
          {t('Rolar Sobrevivência', 'Roll Survival')}</Button>
        <StudyRoll hero={member} edge={profile.edge} roll={() => submit({ kind: 'track-roll', choice: 'study' })} />
        {profile.edge <= 0 && <Button disabled={!profile.luck} onClick={() => submit({ kind: 'track-roll', choice: 'favor' })}>
          {profile.edge < 0 ? t('Reduzir Desvantagem · 1 Sorte', 'Reduce Hinder · 1 Luck')
            : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>}
        <Button onClick={() => submit({ kind: 'track-cancel' })}>{t('Cancelar', 'Cancel')}</Button>
      </>}
    </div>
  </section>
}
