import { useState } from 'react'
import { Dices } from 'lucide-react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { isXryBet, preview, prompt, xryMatch, xryStakes, xryTournamentAt } from './engine'
import type { Command, SoloState } from './engine'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

export function XryProcedure({ state, heroes, headingId, send }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const pending = state.pending!
  const tournament = xryTournamentAt(state)
  const [selected, setSelected] = useState('')
  const [amount, setAmount] = useState('5')
  const [busy, setBusy] = useState(false)
  const actors = heroes.filter(canFight)
  const actor = actors.find(hero => hero.id === selected) ?? actors[0]
  const wager = pending.xryWager
  const silver = tournament ? xryStakes[tournament.wins]! : Number(amount)
  const canBet = !!actor && isXryBet(silver)
    && (tournament ? tournament.purse >= silver : (actor.currency ?? 0) >= silver * coin.silver)
  const match = xryMatch(pending.faces)
  const title = prompt(state)!.title
  const report = match ? preview(state)?.detail : pending.xryOpened && !wager
    ? state.journal.findLast(entry => entry.id === 'xry' && entry.faces)?.detail : undefined

  async function record(command: Command) {
    if (busy) return
    setBusy(true)
    try { await send(command) }
    finally { setBusy(false) }
  }

  return <section className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(...title)}</h2>
    {tournament && <dl className="solo-resources solo-xry-summary">
      <div><dt>{t('Partidas vencidas', 'Matches won')}</dt><dd>{tournament.wins} / {xryStakes.length}</dd></div>
      <div><dt>{t('Caixa do torneio', 'Tournament purse')}</dt><dd>{tournament.purse} {t('pratas', 'silver')}</dd></div>
      <div><dt>{t('Aposta da partida', 'Match stake')}</dt><dd>{silver} {t('pratas', 'silver')}</dd></div>
    </dl>}
    {report && <p className="solo-review" role="status">{t(...report)}</p>}
    {match && <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={busy} onClick={() => void record({ type: 'confirm' })}>
        {match.result === 'tie' ? t('Manter a aposta e jogar de novo', 'Keep the stake and play again')
          : t('Registrar resultado', 'Record result')}
      </button>
    </div>}
    {wager && !match && <>
      <p>{t('Em jogo', 'On the table')} · <strong>{wager.silver} {t('pratas', 'silver')}</strong></p>
      <div className="solo-actions">
        <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
          const faces = rollQuickDice([{ sides: 6, count: 4 }]).groups[0]!.dice.map(chain => chain[0]!)
          void record({ type: 'rollPool', faces })
        }}><Dices size={16} aria-hidden="true" />{t('Rolar Xry · 2d6 por lado', 'Roll Xry · 2d6 per side')}</button>
      </div>
    </>}
    {!wager && <form className="solo-inline" onSubmit={event => {
      event.preventDefault()
      if (canBet) void record({ type: 'xryBet', hero: actor.id, silver })
    }}>
      <label className="field">{t('Quem joga?', 'Who plays?')}
        <select value={actor?.id ?? ''} disabled={busy || !actors.length} onChange={event => setSelected(event.currentTarget.value)}>
          {!actors.length && <option value="">{t('Nenhum personagem disponível', 'No character available')}</option>}
          {actors.map(hero => <option value={hero.id} key={hero.id}>{hero.name}
            {!tournament && ' · ' + Math.floor((hero.currency ?? 0) / coin.silver) + ' ' + t('pratas', 'silver')}</option>)}
        </select>
      </label>
      {!tournament && <label className="field">{t('Aposta em pratas', 'Stake in silver')}
        <input type="number" min={5} max={20} step={1} value={amount} onChange={event => setAmount(event.currentTarget.value)} />
      </label>}
      <div className="solo-actions">
        <button className="button solo-primary" disabled={busy || !canBet}>{t('Fazer aposta', 'Place bet')}</button>
        <button className="button" type="button" disabled={busy} onClick={() => void record({ type: 'cancel' })}>
          {tournament ? t('Voltar às opções', 'Back to options') : t('Sair da mesa', 'Leave the table')}
        </button>
      </div>
    </form>}
    {pending.xryFree ? <p className="quiet">{t('O convite da taverna cobre esta partida sem gastar tempo.', 'The tavern invitation lets you play this match without spending time.')}</p>
      : !pending.xryOpened && !tournament?.wins && <p className="quiet">{t('A primeira aposta consome uma Jornada (6 h).', 'The first bet takes one Shift (6 h).')}</p>}
  </section>
}
