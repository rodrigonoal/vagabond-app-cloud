import { useState } from 'react'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { localWolfMenace, locationFor } from './engine'
import type { Command, SoloState } from './engine'
import { atRoadRequestSite } from './icemark-merchant-raid'
import { activeWolfMenaces, wolfMenaceDestination, wolfMenaceName, wolfMenaceOffer, wolfMenaceReward } from './icemark-wolf-menace'
import type { HeroLink } from './PlayArea'

type Props = { state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean> }

export function WolfMenaceOffer({ state, heroes, send, reroll }: Props & { reroll: RerollLuck }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const known = localWolfMenace(state)
  const roll = state.pending?.check
  const actors = heroes.flatMap(hero => hero.survival == null ? [] : [{ id: hero.id, name: hero.name, difficulty: hero.survival }])
  const act = async (command: Command) => {
    setBusy(true)
    try { return await send(command) } finally { setBusy(false) }
  }
  return <>
    <p>{known ? t('Os pastores continuam à espera de notícias.', 'The herders are still waiting for news.') : t(...wolfMenaceOffer)}</p>
    {!known && (actors.length ? <CheckDice kind="wildernessSkill" label={t('Rolar Sobrevivência', 'Roll Survival')}
      actors={actors} roll={roll} survival onRoll={check => act({ type: 'checkRoll', roll: check })} />
      : <p>{t('Vincule uma ficha apta para seguir os rastros.', 'Link an eligible character to follow the tracks.')}</p>)}
    {roll && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    <div className="solo-actions">
      {roll ? <button className="button solo-primary" type="button" disabled={busy || !!state.pending?.luckReroll}
        onClick={() => void act({ type: 'confirm' })}>{t('Registrar rastreamento', 'Record tracking result')}</button>
        : <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
          {t('Seguir viagem', 'Continue traveling')}</button>}
    </div>
  </>
}

export function WolfMenaceCards({ state, heroes, send, onRoute }: Props & { onRoute?: (destination: string) => void }) {
  const t = useT()
  const [receiver, setReceiver] = useState('')
  const [busy, setBusy] = useState(false)
  if (state.pending?.wolfMenaceKey || state.pending?.tactical) return null
  const recipient = heroes.find(hero => hero.id === receiver) ?? heroes[0]
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return activeWolfMenaces(state).map(hunt => {
    const destination = wolfMenaceDestination(hunt)
    const place = locationFor(state, destination)
    if (!place) return null
    const here = atRoadRequestSite(state, destination)
    return <section className="solo-card" key={hunt.key} aria-label={t(...wolfMenaceName)}>
      <h2>{t(...wolfMenaceName)}</h2>
      <p><strong>{hunt.defeated ? t('Onde os pastores aguardam', 'Where the herders are waiting')
        : t('Montanha da matilha', 'The pack’s mountain')}</strong> · {t(...place.name)}</p>
      <p className="quiet">{t('Recompensa', 'Reward')} · {wolfMenaceReward} {t('pratas', 'silver')}</p>
      {here ? hunt.defeated ? <>
        {heroes.length > 1 && <label className="field">{t('Quem recebe?', 'Who receives the reward?')}
          <select value={recipient?.id ?? ''} disabled={busy} onChange={event => setReceiver(event.currentTarget.value)}>
            {heroes.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
          </select>
        </label>}
        <button className="button solo-primary" type="button" disabled={busy || !recipient}
          onClick={() => recipient && void act({ type: 'wolfMenace', action: 'claim', key: hunt.key, hero: recipient.id })}>
          {t('Receber 15 pratas dos pastores', 'Collect 15 silver from the herders')}</button>
      </> : <button className="button solo-primary" type="button" disabled={busy || !heroes.length}
        onClick={() => void act({ type: 'wolfMenace', action: 'hunt', key: hunt.key })}>
        {t('Enfrentar a matilha', 'Face the pack')}</button>
      : onRoute && state.current !== destination && <button className="text-button" type="button" onClick={() => onRoute(destination)}>
        {hunt.defeated ? t('Traçar rota de volta aos pastores', 'Plan a route back to the herders')
          : t('Traçar rota até a matilha', 'Plan a route to the pack')}</button>}
    </section>
  })
}
