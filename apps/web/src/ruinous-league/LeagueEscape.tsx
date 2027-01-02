import { gainLuckLabel } from './critical-label'
import { CheckRerolls } from './LeagueDamage'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import { StudyRoll } from './StudyRoll'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import { leagueBlessed, type SaveRoll } from './spell-bless'
import { leagueEscapeProfile, stickyProfile } from './combat-restraints'
import type { EscapeCommand, EscapeSave, StickyCommand } from './combat-restraints'
import type { LeagueBattle } from './combat-round'

export function StickyWarning({ battle, hero, target }: { battle: LeagueBattle; hero: number; target: number }) {
  const t = useT()
  const profile = stickyProfile(battle, hero, target)
  return profile && <small className="warning">{t('Contato · passe em Fortitude', 'Contact · pass Endure')} {profile.difficulty}
    {t(' ou fique Contido.', ' or be Restrained.')}</small>
}

export function LeagueEscape({ battle, hero, submit }: {
  battle: LeagueBattle; hero: number | undefined; submit: (command: EscapeCommand | StickyCommand) => boolean
}) {
  const t = useT()
  const [picked, setPicked] = useState<EscapeSave>('fortitude')
  const sticky = battle.pending?.kind === 'sticky' ? battle.pending : undefined
  const pending = battle.pending?.kind === 'escape' ? battle.pending : sticky
  const id = pending?.hero ?? hero
  const save = pending && 'save' in pending ? pending.save : sticky ? 'fortitude' : picked
  const profile = sticky ? stickyProfile(battle, sticky.hero, sticky.enemy) : id === undefined ? undefined : leagueEscapeProfile(battle, id, save)
  if (!profile || id === undefined) return null
  const group = pending?.check?.groups[0]
  const hindered = group ? group.edge?.kind === 'hinder' : profile.edgeBalance < 0
  const passed = group && edgedTotal(group.dice[0], group.edge, 0) + (pending?.blessing ?? 0) >= profile.difficulty
  const label = (choice: EscapeSave) => choice === 'fortitude' ? t('Fortitude', 'Endure') : t('Reflexo', 'Reflex')
  const roll = (choice: SaveRoll) => submit(sticky ? { kind: 'sticky-roll', hero: id, choice }
    : { kind: 'escape-roll', hero: id, save, choice })
  const accept = (takeLuck?: true) => submit({ kind: sticky ? 'sticky-accept' : 'escape-accept', hero: id, takeLuck })
  const title = sticky ? t('Contato com o cubo', 'Contact with the Cube') : t('Soltar-se · 1 Ação', 'Escape · 1 Action')
  return <section className="league-combat-controls league-decision" aria-label={title}>
    <h3>{title}</h3>
    <p>{profile.actor.name} · {'plants' in profile && profile.plants ? t('Brotar', 'Sprout') : 'web' in profile && profile.web ? t('Teia', 'Web') : profile.enemy?.name}{(group ? group.edge?.kind === 'favor' : profile.edgeBalance > 0) && ` · ${t('Vantagem', 'Favor')}`}{leagueBlessed(battle, id) && t(' · Bênção +d4', ' · Bless +d4')}{hindered && ` · ${t('Desvantagem', 'Hinder')}`}</p>
    {pending ? <p>{label(save)} {profile.difficulty}</p> : <label className="field">{t('Resistência', 'Save')}
      <select value={save} onChange={(event) => setPicked(event.target.value as EscapeSave)}>
        {(['fortitude', 'reflex'] as const).map((choice) => {
          const option = leagueEscapeProfile(battle, id, choice)
          return option && <option key={choice} value={choice}>{label(choice)} {option.difficulty}</option>
        })}
      </select>
    </label>}
    {sticky && !group && <p>{t('Falha · fica Contido. Soltar-se custa 1 Ação com Desvantagem.',
      'Failure · Restrained. Escaping costs 1 Action with Hinder.')}</p>}
    {pending?.check && <>
      <DiceResults result={pending.check} bonusDie={pending.blessing ? { label: t('Bênção', 'Bless'), face: pending.blessing, sides: 4 } : undefined} />
      <strong role="status">{sticky ? passed ? t('Sucesso · livre', 'Success · free') : t('Falha · fica Contido', 'Failure · Restrained')
        : passed ? t('Sucesso · sai com metade do movimento', 'Success · escape with half movement')
        : t('Falha · continua contido', 'Failure · still restrained')}</strong>
    </>}
    <div className="league-party-actions">
      {group ? <>
        {group.dice[0][0] >= (save === 'reflex' ? profile.actor.combat?.reflexCrit ?? 20 : 20) && <Button onClick={() => accept(true)}>
          {gainLuckLabel(t, profile.hero, true)}
        </Button>}
        <Button variant="contained" onClick={() => accept()}>
          {sticky ? t('Confirmar Resistência', 'Confirm Save') : t('Confirmar tentativa', 'Confirm attempt')}
        </Button>
        <CheckRerolls luck={profile.luck} edge={!!group.edge} d4={!!pending?.blessing} roll={roll} />
      </> : <>
        <Button variant="contained" onClick={() => roll('roll')}>
          {t('Rolar Resistência', 'Roll Save')}
        </Button>
        <StudyRoll hero={profile.hero} edge={profile.edgeBalance} roll={() => roll('study')} />
        {profile.edgeBalance <= 0 && <Button disabled={!profile.luck} onClick={() => roll('favor')}>
          {profile.edgeBalance < 0 ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck')
            : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}
        </Button>}
      </>}
    </div>
  </section>
}
