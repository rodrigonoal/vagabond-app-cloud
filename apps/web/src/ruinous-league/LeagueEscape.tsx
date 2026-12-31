import { edgedTotal } from '@vagabond/domain/quick-roll'
import { StudyRoll } from './StudyRoll'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import { leagueEscapeProfile } from './combat-restraints'
import type { EscapeCommand, EscapeSave } from './combat-restraints'
import type { LeagueBattle } from './combat-round'

export function LeagueEscape({ battle, hero, submit }: {
  battle: LeagueBattle; hero: number | undefined; submit: (command: EscapeCommand) => boolean
}) {
  const t = useT()
  const [picked, setPicked] = useState<EscapeSave>('fortitude')
  const pending = battle.pending?.kind === 'escape' ? battle.pending : undefined
  const id = pending?.hero ?? hero
  const save = pending?.save ?? picked
  const profile = id === undefined ? undefined : leagueEscapeProfile(battle, id, save)
  if (!profile || id === undefined) return null
  const group = pending?.check.groups[0]
  const hindered = group ? group.edge?.kind === 'hinder' : profile.edgeBalance < 0
  const passed = group && edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const label = (choice: EscapeSave) => choice === 'fortitude' ? t('Fortitude', 'Endure') : t('Reflexo', 'Reflex')
  const roll = (choice: EscapeCommand & { kind: 'escape-roll' }) => submit(choice)
  const title = t('Soltar-se · 1 Ação', 'Escape · 1 Action')
  return <section className="league-combat-controls league-decision" aria-label={title}>
    <h3>{title}</h3>
    <p>{profile.actor.name} · {profile.web ? t('Teia', 'Web') : profile.enemy?.name}{hindered && ` · ${t('Desvantagem', 'Hinder')}`}</p>
    {pending ? <p>{label(save)} {profile.difficulty}</p> : <label className="field">{t('Resistência', 'Save')}
      <select value={save} onChange={(event) => setPicked(event.target.value as EscapeSave)}>
        {(['fortitude', 'reflex'] as const).map((choice) => {
          const option = leagueEscapeProfile(battle, id, choice)
          return option && <option key={choice} value={choice}>{label(choice)} {option.difficulty}</option>
        })}
      </select>
    </label>}
    {pending && <>
      <DiceResults result={pending.check} />
      <strong role="status">{passed ? t('Sucesso · sai com metade do movimento', 'Success · escape with half movement')
        : t('Falha · continua contido', 'Failure · still restrained')}</strong>
    </>}
    <div className="league-party-actions">
      {group ? <>
        <Button disabled={!profile.luck} onClick={() => roll({ kind: 'escape-roll', hero: id, save, choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}
        </Button>
        {group.edge && <Button disabled={!profile.luck} onClick={() => roll({ kind: 'escape-roll', hero: id, save, choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}
        </Button>}
        {group.dice[0][0] === 20 && <Button onClick={() => submit({ kind: 'escape-accept', hero: id, takeLuck: true })}>
          {t('Confirmar e ganhar 1 Sorte', 'Confirm and gain 1 Luck')}
        </Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'escape-accept', hero: id })}>
          {t('Confirmar tentativa', 'Confirm attempt')}
        </Button>
      </> : <>
        <Button variant="contained" onClick={() => roll({ kind: 'escape-roll', hero: id, save, choice: 'roll' })}>
          {t('Rolar Resistência', 'Roll Save')}
        </Button>
        <StudyRoll hero={profile.hero} edge={profile.edgeBalance} roll={() => roll({ kind: 'escape-roll', hero: id, save, choice: 'study' })} />
        <Button disabled={!profile.luck} onClick={() => roll({ kind: 'escape-roll', hero: id, save, choice: 'favor' })}>
          {profile.edgeBalance < 0 ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck')
            : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}
        </Button>
      </>}
    </div>
  </section>
}
