import { criticalCast, criticalLuck } from './combat-dice'
import Button from '@mui/material/Button'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmHero, GmToken } from '@vagabond/domain/gm-table'
import { DiceResults } from '../sheet/DiceResults'
import { leagueRoomLabels } from './room-language'
import { useLanguage, useT } from '../sheet/language'
import type { LeagueBattle, LeagueBattleCommand } from './combat-round'
import { targetTotal } from './displacement'
import { passagePlan, portalLabel, travelDetails } from './spell-portal'
import { StudyRoll } from './StudyRoll'

export type Journey = { battle: LeagueBattle; zone: number; token: number; point?: GmPoint; invalid?: boolean }
type Props = { battle: LeagueBattle; heroes: GmHero[] }
type Submit = (cmd: LeagueBattleCommand) => boolean

function useTraveler({ battle, heroes }: Props) {
  const english = useLanguage() === 'en'
  const board = leagueRoomLabels(battle.encounter, english)
  return (token: GmToken) => heroes.find(h => h.id === token.heroId)?.name
    || board.enemies.find(e => e.id === token.enemyId)?.name
    || board.tokens.find(t => t.id === token.id)?.name || (english ? 'Loot' : 'Espólio')
}

export function PortalChoices({ battle, heroes, start }: Props & { start: (journey: Journey) => void }) {
  const t = useT()
  const traveler = useTraveler({ battle, heroes })
  const board = battle.encounter
  return board.spellZones?.filter(z => z.kind === 'portal').map(zone => {
    const paths = board.tokens.flatMap(token => passagePlan(board, heroes, zone.id, token) ?? [])
    return <section className="league-combat-controls" key={zone.id}>
      <strong>Portal · {zone.cells.map(portalLabel).join(' ↔ ')}</strong>
      {!paths.length && <small>{t('Entre em uma abertura para atravessar.', 'Enter an opening to cross.')}</small>}
      <div className="league-party-actions">{paths.map(({ token, cost, caster, exit }) =>
        <Button key={token.id} variant="outlined" disabled={cost > (caster.mana ?? 0)}
          onClick={() => start({ battle, zone: zone.id, token: token.id })}>
          {traveler(token)} → {portalLabel(exit)}
          {!token.heroId && cost ? t(' · Teste', ' · Check') : ''} · {cost} Mana
        </Button>)}</div>
    </section>
  })
}

export function PortalDestination({ battle, heroes, trip, cells, change, submit }: Props & {
  trip: Journey; cells: GmPoint[]; change: (journey?: Journey) => void; submit: Submit
}) {
  const t = useT()
  const traveler = useTraveler({ battle, heroes })
  const token = battle.encounter.tokens.find(item => item.id === trip.token)!
  const index = cells.findIndex(p => p.x === trip.point?.x && p.y === trip.point.y)
  const point = cells[index]
  const command = point && { kind: 'portal-cross' as const, zone: trip.zone, token: trip.token, point }
  const route = command && travelDetails(battle.encounter, heroes, battle.heroes, command)
  return <section className="league-combat-controls league-decision" aria-label="Portal"
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); change() } }}>
    <strong>Portal · {traveler(token)}</strong>
    <small role="status">{!cells.length ? t('Saída bloqueada.', 'Exit blocked.') : trip.invalid
      ? t('Destino inválido. Escolha um espaço destacado.', 'Invalid destination. Pick a highlighted space.')
      : t('Marque a chegada. Não gasta Movimento.', 'Choose a landing. No Move required.')}</small>
    <div className="league-party-actions">
      <Button autoFocus onClick={() => change()}>{t('Cancelar passagem', 'Cancel crossing')}</Button>
      {!!cells.length && <select aria-label={t('Destino do portal', 'Portal destination')} value={index}
        onChange={event => change({ ...trip, point: cells[Number(event.target.value)], invalid: false })}>
        <option value={-1}>{t('Destino', 'Destination')}</option>
        {cells.map((p, i) => <option key={i} value={i}>{portalLabel(p)}</option>)}
      </select>}
    </div>
    {route && <>
      <small>{route.caster.name} · {route.caster.mana} Mana
        {!!route.unwilling && <> · {t('Conjuração', 'Cast')} {route.difficulty}
          {route.edge > 0 ? t(' · Vantagem', ' · Favor') : route.edge < 0 && t(' · Desvantagem', ' · Hinder')}
          {route.displaced && t(' · Deslocamento −d4', ' · Displacement −d4')}</>}</small>
      <div className="league-party-actions">
        <Button variant="contained" onClick={() => submit(command)}>
          {route.unwilling ? t('Rolar passagem', 'Roll for crossing') : t('Atravessar', 'Cross')} · {route.cost} Mana</Button>
        {!!route.unwilling && route.edge <= 0 && <>
          {!!route.caster.combat?.luck && <Button onClick={() => submit({ ...command, choice: 'favor' })}>
            {route.edge < 0 ? t('Reduzir desvantagem', 'Reduce Hinder') : t('Vantagem', 'Favor')} · 1 Mana + {t('1 Sorte', '1 Luck')}</Button>}
          <StudyRoll hero={route.hero} edge={route.edge} cost="1 Mana" roll={() => submit({ ...command, choice: 'study' })} />
        </>}
      </div>
    </>}
  </section>
}

export function PortalRoll({ battle, heroes, submit }: Props & { submit: Submit }) {
  const t = useT()
  const traveler = useTraveler({ battle, heroes })
  const pending = battle.pending
  if (pending?.kind !== 'portal-check') return null
  const route = travelDetails(battle.encounter, heroes, battle.heroes, pending)
  if (!route) return null
  const { caster, difficulty } = route
  const { check, displacement } = pending
  const token = battle.encounter.tokens.find(item => item.id === pending.token)!
  const pass = targetTotal(pending) >= difficulty
  const critical = criticalCast(route.hero, check.groups[0].dice[0][0])
  return <section className="league-combat-controls league-decision">
    <strong>Portal · {traveler(token)} → {portalLabel(pending.point)}</strong>
    <span>{caster.name} · {t('Conjuração', 'Cast')} {difficulty} · −1 Mana</span>
    <DiceResults result={check} penaltyDie={displacement ? { label: t('Deslocamento', 'Displacement'), face: displacement, sides: 4 } : undefined} />
    <strong role="status">{pass ? t('Sucesso · o alvo atravessa', 'Success · the target crosses') : t('Falha · o alvo permanece', 'Failure · the target stays')}</strong>
    <div className="league-party-actions">
      {!!caster.combat?.luck && ([20, ...(check.groups[0].edge ? [6] : []), ...(displacement ? [4] : [])] as const).map(sides =>
        <Button key={sides} onClick={() => submit({ kind: 'portal-reroll', choice: sides === 20 ? 'reroll-d20' : sides === 6 ? 'reroll-d6' : 'reroll-d4' })}>
          {t('Rerrolar', 'Reroll')} d{sides} · {t('1 Sorte', '1 Luck')}</Button>)}
      <Button variant="contained" onClick={() => submit({ kind: 'portal-accept', ...(critical && { takeLuck: true }) })}>
        {t('Confirmar passagem', 'Confirm crossing')}{critical && ' · +' + criticalLuck(route.hero) + t(' Sorte', ' Luck')}</Button>
    </div>
  </section>
}
