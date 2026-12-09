import { useState } from 'react'
import { useT } from '../sheet/language'
import { calendar, locationFor } from './engine'
import type { Command, SoloState } from './engine'
import { carriesFieldDispatch, fieldDispatchAtCapital, fieldDispatchCapital, fieldDispatchExpired, fieldDispatchName, fieldDispatchReward } from './icemark-field-dispatch'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>

export function FieldDispatchOffer({ state, heroes, send }: { state: SoloState; heroes: HeroLink[]; send: Send }) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const [busy, setBusy] = useState(false)
  const capital = locationFor(state, fieldDispatchCapital(state.geographicHome))
  const holder = heroes.find(hero => hero.id === picked) ?? heroes[0]
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <>
    <p>{t('Entre os caídos, um soldado do seu reino lhe entrega um bilhete manchado de sangue. Com o último fôlego, pede que você o leve aos comandantes.', 'Among the fallen, a soldier of your kingdom hands you a bloodstained dispatch. With their last breath, they ask you to carry it to their commanders.')}</p>
    {capital && <p><strong>{t(...capital.name)}</strong> · {t('Chegue em até cinco dias com o bilhete na carga.', 'Arrive within five days with the dispatch in your inventory.')}</p>}
    {capital && heroes.length > 1 && <label className="field">{t('Quem leva o bilhete?', 'Who carries the dispatch?')}
      <select value={holder?.id ?? ''} disabled={busy} onChange={event => setPicked(event.currentTarget.value)}>
        {heroes.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>}
    {capital && !holder && <p>{t('Vincule uma ficha apta para levar o bilhete.', 'Link an available sheet to carry the dispatch.')}</p>}
    <div className="solo-actions">
      {capital && holder && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void act({ type: 'fieldDispatch', action: 'take', hero: holder.id, key: 'note-' + crypto.randomUUID() })}>
        {t('Levar o bilhete', 'Take the dispatch')}
      </button>}
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}
      </button>
    </div>
  </>
}

export function FieldDispatches({ state, heroes, send, onRoute }: {
  state: SoloState; heroes: HeroLink[]; send: Send; onRoute?: (destination: string) => void
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  if (state.pending?.tactical) return null
  return state.fieldDispatches?.filter(dispatch => dispatch.deliveredAt === undefined && !fieldDispatchExpired(dispatch, state.minute)).map(dispatch => {
    const capital = locationFor(state, dispatch.destination)
    if (!capital) return null
    const holder = heroes.find(hero => carriesFieldDispatch(hero.inventory, dispatch.key))
    const atCapital = fieldDispatchAtCapital(state, dispatch)
    return <section className="solo-card" key={dispatch.key}>
      <h2>{t(...fieldDispatchName)}</h2>
      <p><strong>{t(...capital.name)}</strong> · {dispatch.arrivedAt !== undefined
        ? t('Chegada dentro do prazo', 'Arrived before the deadline')
        : t('Até ' + calendar(dispatch.deadline, false), 'By ' + calendar(dispatch.deadline, true))}</p>
      <p className="quiet">{holder ? t('Na carga de ', 'Carried by ') + holder.name : t('Bilhete fora da carga da companhia.', 'The company is not carrying the dispatch.')}
        {' · '}{t(fieldDispatchReward.silver + ' pratas e +' + fieldDispatchReward.reputation + ' Reputação',
          fieldDispatchReward.silver + ' silver and +' + fieldDispatchReward.reputation + ' Reputation')}</p>
      {atCapital && !state.pending && holder && <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
        setBusy(true)
        void send({ type: 'fieldDispatch', action: 'deliver', hero: holder.id, key: dispatch.key }).finally(() => setBusy(false))
      }}>{t('Entregar o bilhete', 'Deliver the dispatch')}</button>}
      {!atCapital && onRoute && state.current !== dispatch.destination && <button className="text-button" type="button"
        onClick={() => onRoute(dispatch.destination)}>{t('Traçar rota até a capital', 'Plan a route to the capital')}</button>}
    </section>
  })
}
