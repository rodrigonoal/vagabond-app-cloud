import { criticalCast } from './combat-dice'
import { gainLuckLabel } from './critical-label'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import { StudyRoll } from './StudyRoll'
import Button from '@mui/material/Button'
import { Sparkles } from 'lucide-react'
import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import { doorSilence, explorationKnockProfile } from './exploration-knock'
import type { KnockCommand } from './exploration-knock'
import type { PartySave } from './party-save'

export function LeagueKnock({ party, hero, door, submit }: {
  party: PartySave; hero: number; door: number; submit: (command: KnockCommand) => boolean;
}) {
  const t = useT()
  const { exploration } = party
  if (!exploration) return null
  const pending = exploration.knock
  const clock = exploration.conclusion ? null : <strong>{exploration.progress === 35
    ? t('35 → 36/36 · Desabamento fatal', '35 → 36/36 · Lethal collapse')
    : (exploration.progress ?? 0) + ' → ' + ((exploration.progress ?? 0) + 1) + '/36'}</strong>
  const muteLabel = t('Conjurar Silêncio', 'Cast Mute')
  const label = pending?.spell === 'mute' ? muteLabel : t('Conjurar Abrir', 'Cast Knock')
  const held = doorSilence(exploration, door)
  if (!pending) {
    const cast = (spell?: 'mute') => {
      const options = (['touch', 'remote'] as const).flatMap((delivery) => {
        const target = { hero, door, delivery, spell }
        const profile = explorationKnockProfile(exploration, party.heroes, target)
        return profile ? [{ target, profile, name: delivery === 'touch' ? t('Toque', 'Touch') : t('Remota', 'Remote') }] : []
      })
      if (!options.length) return null
      return <details className="league-combat-controls league-cast-setup" onToggle={event => {
        const panel = event.currentTarget
        const pane = panel.closest('.league-combat-side')
        if (panel.open && pane) pane.scrollTop += Math.max(0, panel.getBoundingClientRect().top - pane.getBoundingClientRect().top - 4)
      }}>
        <summary className="league-cast-label"><Sparkles size={16} aria-hidden="true" />{spell ? muteLabel : label}</summary>
        <p>{spell ? t('Abafe o ruído da porta até abrir, sair da sala ou entrar em combate. A travessia ainda pode atrair inimigos.',
          'Silence the door until it opens, you leave the room or combat starts. Crossing still risks an encounter.')
          : held ? t('Silêncio evita o teste de ruído ao abrir.', 'Mute prevents the noise check on opening.') : t('Uma fechadura aberta por magia faz barulho e provoca um teste de encontro.', 'Opening the lock by magic makes noise and triggers an encounter check.')}</p>
        {clock}
        <div className="league-party-actions">{options.map(({ target, profile, name }) => <Button key={target.delivery} variant="outlined"
          onClick={() => submit({ kind: 'knock-start', ...target })}>{name} · {profile.cost} Mana · {t('1 Cena', '1 Scene')}</Button>)}</div>
      </details>
    }
    return <>
      {held ? <div className="league-party-actions">
        <Button onClick={() => submit({ kind: 'mute-end', door })}>{t('Encerrar Silêncio', 'End Mute')} · {held.continual
          ? t('Contínuo', 'Continual') : t('Concentração', 'Focus')} · {party.heroes.find(h => h.id === held.hero)?.choices.name}</Button>
      </div> : cast('mute')}
      {cast()}
    </>
  }
  const profile = explorationKnockProfile(exploration, party.heroes, pending)
  if (!profile) return null
  const check = pending.check
  const total = check && edgedTotal(check.groups[0].dice[0], check.groups[0].edge, 0)
  const critical = !profile.blocked && criticalCast(profile.hero, check?.groups[0].dice[0][0])
  return <section className="league-combat-controls" aria-label={label}>
    <h3>{label}</h3>
    <p>{t('Dificuldade', 'Difficulty')} {profile.difficulty} · {profile.cost} Mana · {t('1 Cena', '1 Scene')}</p>
    {clock}
    {profile.blocked && <p>{t('Falha por antimagia', 'Fails in antimagic')}</p>}
    {profile.edge !== 0 && <p>{profile.edge > 0 ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')}</p>}
    {check && <DiceResults result={check} />}
    {total !== undefined && !profile.blocked && <strong role="status">{total} / {profile.difficulty} · {critical
      ? t('Crítico', 'Critical') : total >= profile.difficulty ? t('Sucesso', 'Success') : t('Falha', 'Failure')}</strong>}
    <div className="league-party-actions">
      {check ? <>
        <Button disabled={!profile.luck || profile.blocked} onClick={() => submit({ kind: 'knock-roll', choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.groups[0].edge && <Button disabled={!profile.luck || profile.blocked} onClick={() => submit({ kind: 'knock-roll', choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        {critical && pending.spell === 'mute' && <Button data-league-response variant="contained" onClick={() => submit({ kind: 'knock-confirm' })}>
          {t('Silêncio contínuo', 'Continual Mute')}</Button>}
        <Button data-league-response variant="contained" onClick={() => submit({ kind: 'knock-confirm', ...(critical && { takeLuck: true as const }) })}>
          {critical ? gainLuckLabel(t, profile.hero, true) : t('Confirmar Conjuração', 'Confirm Cast')}</Button>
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
