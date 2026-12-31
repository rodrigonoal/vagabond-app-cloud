import { StudyRoll } from './StudyRoll'
import Button from '@mui/material/Button'
import { Sparkles } from 'lucide-react'
import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import { explorationKnockProfile } from './exploration-knock'
import type { KnockCommand } from './exploration-knock'
import type { PartySave } from './party-save'

export function LeagueKnock({ party, hero, door, submit }: {
  party: PartySave; hero: number; door: number; submit: (command: KnockCommand) => boolean;
}) {
  const t = useT()
  const { exploration } = party
  if (!exploration) return null
  const pending = exploration.knock
  const label = t('Conjurar Abrir', 'Cast Knock')
  if (!pending) {
    const options = (['touch', 'remote'] as const).flatMap((delivery) => {
      const target = { hero, door, delivery }
      const profile = explorationKnockProfile(exploration, party.heroes, target)
      return profile ? [{ target, profile, name: delivery === 'touch' ? t('Toque', 'Touch') : t('Remota', 'Remote') }] : []
    })
    if (!options.length) return null
    return <details className="league-combat-controls league-cast-setup">
      <summary className="league-cast-label"><Sparkles size={16} aria-hidden="true" />{label}</summary>
      <p>{t('Uma fechadura aberta por magia faz barulho e provoca um teste de encontro.', 'Opening the lock by magic makes noise and triggers an encounter check.')}</p>
      <div className="league-party-actions">{options.map(({ target, profile, name }) => <Button key={target.delivery} variant="outlined"
        onClick={() => submit({ kind: 'knock-start', ...target })}>{name} · {profile.cost} Mana · {t('1 Cena', '1 Scene')}</Button>)}</div>
    </details>
  }
  const profile = explorationKnockProfile(exploration, party.heroes, pending)
  if (!profile) return null
  const check = pending.check
  const critical = !profile.blocked && check?.groups[0].dice[0][0] === 20
  return <section className="league-combat-controls" aria-label={label}>
    <h3>{label}</h3>
    <p>{t('Dificuldade', 'Difficulty')} {profile.difficulty} · {profile.cost} Mana · {t('1 Cena', '1 Scene')}</p>
    {profile.blocked && <p>{t('Falha por antimagia', 'Fails in antimagic')}</p>}
    {profile.edge !== 0 && <p>{profile.edge > 0 ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')}</p>}
    {check && <DiceResults result={check} />}
    <div className="league-party-actions">
      {check ? <>
        <Button disabled={!profile.luck || profile.blocked} onClick={() => submit({ kind: 'knock-roll', choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.groups[0].edge && <Button disabled={!profile.luck || profile.blocked} onClick={() => submit({ kind: 'knock-roll', choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'knock-confirm', ...(critical && { takeLuck: true as const }) })}>
          {critical ? t('Confirmar e ganhar 1 Sorte', 'Confirm and gain 1 Luck') : t('Confirmar Conjuração', 'Confirm Cast')}</Button>
      </> : <>
        <Button variant="contained" onClick={() => submit({ kind: 'knock-roll', choice: 'roll' })}>{t('Rolar Conjuração', 'Roll Cast')}</Button>
        {!profile.blocked && <StudyRoll hero={profile.hero} edge={profile.edge} roll={() => submit({ kind: 'knock-roll', choice: 'study' })} />}
        {profile.edge <= 0 && <Button disabled={!profile.luck || profile.blocked} onClick={() => submit({ kind: 'knock-roll', choice: 'favor' })}>
          {profile.edge < 0 ? t('Reduzir Desvantagem · 1 Sorte', 'Reduce Hinder · 1 Luck') : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>}
        <Button onClick={() => submit({ kind: 'knock-cancel' })}>{t('Cancelar', 'Cancel')}</Button>
      </>}
    </div>
  </section>
}
