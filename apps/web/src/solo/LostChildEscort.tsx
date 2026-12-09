import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { locationFor } from './engine'
import type { Command, SoloState } from './engine'
import { lostChildAtDestination, lostChildDestination, lostChildEscorts, lostChildName } from './icemark-lost-child'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>

export function LostChildOffer({ state, heroes, send }: { state: SoloState; heroes: HeroLink[]; send: Send }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const destination = lostChildDestination(state)
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <>
    <p>{t('Uma criança vaga sozinha pela neve, quase sem conseguir falar. Ela aponta para um assentamento ao longe.',
      'A child wanders alone in the snow, barely able to speak. They point toward a settlement in the distance.')}</p>
    {destination && <p>{t('Assentamento aliado mais próximo', 'Nearest allied settlement')} · <strong>{t(...destination.name)}</strong></p>}
    <div className="solo-actions">
      {destination && <button className="button solo-primary" type="button" disabled={busy || !heroes.length}
        onClick={() => void act({ type: 'lostChild', action: 'escort', key: 'child-' + crypto.randomUUID() })}>
        {t('Acolher e escoltar a criança', 'Take the child in and escort them')}
      </button>}
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}{(!state.icemarkReputation || state.reputation > 0) && ' · ' + t('−1 Reputação', '−1 Reputation')}
      </button>
    </div>
  </>
}

export function LostChildEscorts({ state, heroes, send, onRoute }: {
  state: SoloState; heroes: HeroLink[]; send: Send; onRoute?: (destination: string) => void
}) {
  const t = useT()
  const [receiver, setReceiver] = useState('')
  const [busy, setBusy] = useState(false)
  if (state.pending?.tactical) return null
  const recipient = heroes.find(hero => hero.id === receiver) ?? heroes[0]
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return lostChildEscorts(state).map(escort => {
    const destination = locationFor(state, escort.destination)
    if (!destination) return null
    const arrived = lostChildAtDestination(state, escort)
    return <section className="solo-card" key={escort.key}>
      <h2>{t(...lostChildName)}</h2>
      <p>{t('Destino', 'Destination')} · <strong>{t(...destination.name)}</strong></p>
      {arrived && !state.pending && (escort.silver === undefined
        ? <button className="button solo-primary" type="button" disabled={busy || !recipient}
          onClick={() => void act({ type: 'lostChild', action: 'roll', key: escort.key,
            face: rollQuickDice([{ sides: 10, count: 1 }]).groups[0]!.dice[0]![0]! })}>
          {t('Rolar recompensa da escolta · d10', 'Roll escort reward · d10')}
        </button>
        : <>
          <p role="status">{t('Recompensa', 'Reward')} · {escort.silver} {t('pratas e +1 Reputação', 'silver and +1 Reputation')}</p>
          {heroes.length > 1 && <label className="field">{t('Quem recebe as pratas?', 'Who receives the silver?')}
            <select value={recipient?.id ?? ''} disabled={busy} onChange={event => setReceiver(event.currentTarget.value)}>
              {heroes.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
            </select>
          </label>}
          <button className="button solo-primary" type="button" disabled={busy || !recipient}
            onClick={() => recipient && void act({ type: 'lostChild', action: 'deliver', key: escort.key, hero: recipient.id })}>
            {t('Concluir escolta da criança', 'Complete the child’s escort')}
          </button>
        </>)}
      {!arrived && onRoute && state.current !== escort.destination && <button className="text-button" type="button"
        onClick={() => onRoute(escort.destination)}>{t('Traçar rota da escolta', 'Plan the escort route')}</button>}
    </section>
  })
}
