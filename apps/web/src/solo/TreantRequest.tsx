import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { treantMace } from '@vagabond/rulebook/gear'
import { useT } from '../sheet/language'
import { locationFor } from './engine'
import type { Command, SoloState } from './engine'
import { atTreantSite, treantCampName, treantRequestName } from './icemark-treant'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>

export function TreantOffer({ state, heroes, send }: { state: SoloState; heroes: HeroLink[]; send: Send }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  const previous = state.pending?.treantCampRoll
  return <>
    <p>{state.treantRequest?.delivered ? t('O Treant já recebeu os machados e voltou a criar raízes.', 'The Treant has received the axes and taken root.')
      : state.treantRequest ? t('O Treant ainda espera os machados da companhia.', 'The Treant is still waiting for the company’s axes.')
        : t('Bandidos cortam as árvores sagradas. O Treant aponta seu acampamento e promete uma recompensa se a companhia trouxer os machados.',
          'Bandits are felling the sacred trees. The Treant offers a reward if the company brings back their axes.')}</p>
    {previous && <p role="status">{t('O sorteio apontou para fora da área disponível. Sorteie o acampamento novamente.',
      'The roll pointed outside the available area. Roll for the camp again.')}</p>}
    <div className="solo-actions">
      {!state.treantRequest && <button className="button solo-primary" type="button" disabled={busy || !heroes.length} onClick={() => {
        const dice = rollQuickDice([{ sides: 6, count: 2 }]).groups[0]!.dice
        void act({ type: 'treantRequest', action: 'accept', key: 'treant-' + crypto.randomUUID(), distance: dice[0]![0]!, direction: dice[1]![0]! })
      }}>{previous ? t('Sortear acampamento novamente · 2d6', 'Roll for the camp again · 2d6')
        : t('Aceitar e sortear acampamento · 2d6', 'Accept and roll for the camp · 2d6')}</button>}
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}
      </button>
    </div>
  </>
}

export function TreantRequestCard({ state, heroes, send, onRoute }: {
  state: SoloState; heroes: HeroLink[]; send: Send; onRoute?: (destination: string) => void
}) {
  const t = useT()
  const [carrier, setCarrier] = useState('')
  const [pickedAmount, setAmount] = useState(1)
  const [busy, setBusy] = useState(false)
  const request = state.treantRequest
  if (!request || request.delivered || state.pending?.target === 'treantCamp' || state.pending?.tactical) return null
  const remaining = request.bandits - request.collected
  const site = remaining ? request.camp : request.origin
  const location = locationFor(state, site)
  const arrived = atTreantSite(state, site)
  const pickup = arrived && request.cleared && remaining > 0
  const recipient = heroes.find(hero => hero.id === carrier) ?? heroes.find(hero => !pickup || (hero.freeLoad ?? remaining) > 0) ?? heroes[0]
  const space = Math.min(remaining, recipient?.freeLoad ?? remaining)
  const amount = Math.min(pickedAmount, space)
  let owed = request.bandits
  const shares = (recipient ? [recipient, ...heroes.filter(hero => hero !== recipient)] : heroes).flatMap(hero => {
    const contribution = Math.min(owed, hero.lumberAxes ?? 0)
    owed -= contribution
    return contribution ? [{ hero: hero.id, amount: contribution }] : []
  })
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  const recipientSelect = (label: string) => <label className="field">{label}
    <select value={recipient?.id ?? ''} disabled={busy} onChange={event => {
      setCarrier(event.currentTarget.value)
      setAmount(1)
    }}>
      {heroes.map(hero => <option key={hero.id} value={hero.id}>{hero.name}{pickup && hero.freeLoad !== undefined
        && ' · ' + hero.freeLoad + ' ' + t('espaços livres', 'free slots')}</option>)}
    </select>
  </label>
  return <section className="solo-card">
    <h2>{t(...treantRequestName)}</h2>
    <p><strong>{remaining ? t(...treantCampName) : t('Voltar ao Treant', 'Return to the Treant')}</strong>
      {location && ' · ' + t(...location.name)}</p>
    <p>{request.collected} / {request.bandits} {t('machados recolhidos', 'axes recovered')}</p>
    {arrived && !request.cleared && <button className="button solo-primary" type="button" disabled={busy || !heroes.length}
      onClick={() => void act({ type: 'treantRequest', action: 'battle', key: request.key })}>
      {t('Enfrentar os bandidos', 'Confront the bandits')}
    </button>}
    {pickup && <>
      {recipientSelect(t('Quem carrega os machados?', 'Who carries the axes?'))}
      {space > 1 && <label className="field">{t('Machados para recolher', 'Axes to collect')}
        <select value={amount} disabled={busy} onChange={event => setAmount(Number(event.currentTarget.value))}>
          {Array.from({ length: space }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
      </label>}
      {space === 0 && <p>{t('Escolha outra ficha ou libere espaço na carga.', 'Choose another character or free up carrying space.')}</p>}
      <button className="button solo-primary" type="button" disabled={busy || !recipient || amount < 1} onClick={() => recipient
        && void act({ type: 'treantRequest', action: 'collect', key: request.key, hero: recipient.id, amount, collected: request.collected })}>
        {t('Recolher machados', 'Collect axes')}
      </button>
    </>}
    {arrived && !remaining && <>
      {recipientSelect(t('Quem recebe a maça?', 'Who receives the mace?'))}
      {owed > 0 ? <p>{t('Machados que faltam na carga', 'Axes missing from inventory')} · {owed}</p>
        : <p>{t('Entregar', 'Hand over')} · {shares.map(share => heroes.find(hero => hero.id === share.hero)!.name + ' × ' + share.amount).join(' · ')}</p>}
      <button className="button solo-primary" type="button" disabled={busy || !recipient || owed > 0} onClick={() => recipient
        && void act({ type: 'treantRequest', action: 'deliver', key: request.key, hero: recipient.id, shares })}>
        {t('Entregar machados', 'Hand over the axes')} · {t(treantMace.name, treantMace.original)}
      </button>
    </>}
    {!arrived && onRoute && state.current !== site && <button className="text-button" type="button" onClick={() => onRoute(site)}>
      {remaining ? t('Traçar rota do acampamento', 'Plan a route to the camp') : t('Traçar rota de volta ao Treant', 'Plan a route back to the Treant')}
    </button>}
  </section>
}
