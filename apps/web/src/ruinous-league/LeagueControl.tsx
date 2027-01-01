import { gainLuckLabel } from './critical-label'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { itemById } from '@vagabond/domain/gear'
import { DiceResults } from '../sheet/DiceResults'
import { displayName, useLanguage, useT } from '../sheet/language'
import { controlPayment, type LeagueBattle, type LeagueBattleCommand } from './combat-round'
import { controlPass, controlProfile, controlTargets } from './potion-control'
import { controlDrinks } from './control-dose'
import { CheckRerolls } from './LeagueDamage'
import { StudyRoll } from './StudyRoll'
import { leagueBlessed, type SaveRoll } from './spell-bless'

export function LeagueControl({ battle, hero, submit }: {
  battle: LeagueBattle; hero: number; submit: (command: LeagueBattleCommand) => boolean
}) {
  const language = useLanguage()
  const t = useT()
  const [picked, setPicked] = useState('')
  const [price, setPrice] = useState<'action' | 'move'>()
  const pending = battle.pending?.kind === 'control' ? battle.pending : undefined
  const doses = controlDrinks.filter(p => battle.heroes.some(h => h.id === hero && h.potions?.some(d => d.id === p)))
  if (!doses.length || battle.control?.some(c => c.hero === hero)) return null
  const options = doses.flatMap(potion => controlTargets(battle, hero, potion).map(o => ({
    ...o, potion, key: potion + ':' + o.enemy.id,
  })))
  const selected = pending ? options.find(o => o.potion === pending.potion && o.enemy.id === pending.enemy)
    : options.find(o => !o.reason && o.key === picked) ?? options.find(o => !o.reason)
  const target = selected?.enemy
  const potion = selected?.potion
  const costs = (['move', 'action'] as const).filter(cost => controlPayment(battle, hero, cost))
  const cost = pending?.cost ?? costs.find(c => c === price) ?? costs[0]
  const profile = target && potion && controlProfile(battle, { hero, enemy: target.id, potion, cost })
  const title = t('Controle', 'Control')
  const label = (payment: string) => payment === 'action' ? t('1 Ação', '1 Action') : t('Pular Movimento', 'Skip Move')
  const reasons = { type: t('tipo incompatível', 'wrong type'), immune: t('imune', 'immune'),
    wall: t('linha bloqueada', 'blocked'), antimagic: t('antimagia', 'antimagic'), full: t('limite de efeitos', 'effect limit') }
  if (!profile || !cost || !target || !potion) return <small>{title} · {!selected
    ? t('Sem alvo válido', 'No valid target') + (options.length ? ' · ' + options.map(o =>
      '#' + o.enemy.id + ' ' + (o.reason && reasons[o.reason as keyof typeof reasons])).join(', ') : '')
    : !profile ? t('Foco indisponível', 'Cannot focus') : t('Exige Ação ou Movimento disponível.', 'Requires an Action or unused Move.')}</small>
  const group = pending?.check.groups[0]
  const roll = (choice: SaveRoll) => submit({ kind: 'control-roll', hero, enemy: target.id, potion, cost, choice })
  const passed = pending && controlPass(pending.check, profile.difficulty, pending.blessing)
  return <section className="league-combat-controls league-decision" aria-label={title}>
    <strong>{displayName(language, itemById.get(potion)!)} · {t('Vontade', 'Will')} {profile.difficulty}</strong>
    {pending ? <>
      <small>#{target.id} · {target.name} · {label(cost)}</small>
      <DiceResults result={pending.check} bonusDie={pending.blessing ? { label: t('Bênção', 'Bless'), face: pending.blessing, sides: 4 } : undefined} />
      <strong role="status">{passed ? t('Sucesso · sob controle', 'Success · controlled') : t('Falha · continua hostil', 'Failure · still hostile')}</strong>
      <div className="league-party-actions">
        <Button variant="contained" onClick={() => submit({ kind: 'control-accept' })}>{t('Confirmar Controle', 'Confirm Control')}</Button>
        {group?.dice[0][0] === 20 && <>
          <Button onClick={() => submit({ kind: 'control-accept', takeLuck: true })}>{gainLuckLabel(t, profile.member, true)}</Button>
          {passed && <Button onClick={() => submit({ kind: 'control-accept', useAction: true })}>
            {t('Confirmar e dar ordens grátis', 'Confirm and command for free')}</Button>}
        </>}
        <CheckRerolls luck={profile.luck} edge={!!group?.edge} d4={!!pending.blessing} roll={roll} />
      </div>
    </> : <>
      <select aria-label={t('Alvo do controle', 'Control target')} value={selected.key} onChange={event => setPicked(event.target.value)}>
        {options.map(o => <option key={o.key} value={o.key} disabled={!!o.reason}>
          #{o.enemy.id} · {o.enemy.name}{o.reason ? ' · ' + reasons[o.reason as keyof typeof reasons] : ''}
        </option>)}
      </select>
      <small>{t('Foco · dar ordens custa outra Ação ou Movimento.', 'Focus · orders cost another Action or Move.')}
        {profile.replaces && t(' Substitui o Foco atual mesmo se falhar.', ' Replaces current Focus even on failure.')}
        {profile.edge < 0 && t(' · Desvantagem', ' · Hinder')}{leagueBlessed(battle, hero) && t(' · Bênção +d4', ' · Bless +d4')}</small>
      <div className="league-party-actions">
        {costs.length > 1 && <select aria-label={t('Custo do controle', 'Control cost')} value={cost}
          onChange={event => setPrice(event.target.value === 'move' ? 'move' : 'action')}>
          {costs.map(c => <option key={c} value={c}>{label(c)}</option>)}
        </select>}
        <Button variant="contained" onClick={() => roll('roll')}>{t('Controlar', 'Control')}{costs.length === 1 && ' · ' + label(cost)}</Button>
        <StudyRoll hero={profile.member} edge={profile.edge} roll={() => roll('study')} />
        <Button disabled={!profile.luck} onClick={() => roll('favor')}>
          {profile.edge < 0 ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck')
            : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>
      </div>
    </>}
  </section>
}
