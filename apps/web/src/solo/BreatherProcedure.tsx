import { useState } from 'react'
import { useT } from '../sheet/language'
import { breatherUsed } from './journey'
import type { BreatherChoice } from './journey'
import type { SoloState } from './engine'
import type { HeroLink } from './PlayArea'

export type ConfirmBreather = (choices: readonly BreatherChoice[], water: boolean) => Promise<boolean>

export function BreatherProcedure({ state, heroes, headingId, confirm, cancel }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; confirm: ConfirmBreather; cancel: () => void
}) {
  const t = useT()
  const [picked, setPicked] = useState(() => new Map<string, string>())
  const [water, setWater] = useState(false)
  const [busy, setBusy] = useState(false)
  const party = state.party.flatMap(id => heroes.find(hero => hero.id === id) ?? [])
  const carriers = party.filter(hero => (hero.rations ?? 0) > 0)
  const saved = state.pending?.breatherReview
  const counts = new Map<string, number>()
  for (const id of picked.values()) counts.set(id, (counts.get(id) ?? 0) + 1)
  const overdrawn = [...counts].some(([id, portions]) => portions > (carriers.find(hero => hero.id === id)?.rations ?? 0))
  const setDonor = (hero: string, from?: string) => setPicked(current => {
    const updated = new Map(current)
    if (from) updated.set(hero, from)
    else updated.delete(hero)
    return updated
  })
  const submit = async () => {
    if (busy) return
    setBusy(true)
    try { await confirm([...picked].map(([hero, rationFrom]) => ({ hero, rationFrom })), water) }
    finally { setBusy(false) }
  }
  const name = (id: string) => party.find(hero => hero.id === id)?.name ?? id

  return <section className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t('Fazer uma Pausa', 'Take a Breather')}</h2>
    <p>{t('Uma Cena · 10 min. Uma vez por Jornada, cada participante pode comer uma ração, beber água e recuperar PV iguais à sua Força.',
      'One Scene · 10 min. Once per Shift, each participant can eat one ration, drink water, and recover HP equal to their Might.')}</p>
    {saved ? <ul className="solo-records" aria-label={t('Efeitos da Pausa', 'Breather effects')}>
      {saved.effects.map(({ hero, rationFrom, hp, nextHp }) => <li key={hero}>
        <strong>{name(hero)}</strong><span>{hp} → {nextHp} {t('PV', 'HP')}</span>
        <small>{t('Ração de ', 'Ration from ')}{name(rationFrom)}</small>
      </li>)}
    </ul> : <>
      <ul className="solo-records" aria-label={t('Participantes da Pausa', 'Breather participants')}>
        {party.map(hero => {
          const used = breatherUsed(state, hero.id)
          const donor = picked.get(hero.id)
          const hasSpare = (carrier: HeroLink) => (carrier.rations ?? 0) > (counts.get(carrier.id) ?? 0)
          const firstDonor = carriers.find(item => item.id === hero.id && hasSpare(item)) ?? carriers.find(hasSpare)
          return <li key={hero.id}>
            <label className="solo-check-label"><input type="checkbox" checked={!!donor}
              disabled={busy || used || !hero.breather || !donor && !firstDonor}
              onChange={event => setDonor(hero.id, event.currentTarget.checked ? firstDonor?.id : undefined)} />{hero.name}</label>
            {used ? <small>{t('Já fez uma Pausa nesta Jornada', 'Already took a Breather this Shift')}</small>
              : hero.breather ? <span>{hero.breather.hp} → {hero.breather.nextHp} {t('PV', 'HP')}</span>
                : <small>{t('Sem condições de se alimentar agora', 'Unable to eat right now')}</small>}
            {donor && carriers.length > 1 && <label className="field">{t('Ração para ', 'Ration for ')}{hero.name}
              <select value={donor} disabled={busy} onChange={event => setDonor(hero.id, event.currentTarget.value)}>
                {carriers.map(carrier => <option key={carrier.id} value={carrier.id}>{carrier.name} · {carrier.rations} {t('na carga', 'carried')}</option>)}
              </select>
            </label>}
            {donor && carriers.length === 1 && <small>{t('Ração de ', 'Ration from ')}{name(donor)}</small>}
          </li>
        })}
      </ul>
      {!carriers.length && <p>{t('A companhia precisa de rações na carga.', 'The company needs carried rations.')}</p>}
      {overdrawn && <p role="status">{t('Redistribua as rações. Um integrante foi escolhido mais vezes do que tem na carga.',
        'Redistribute the rations. One member was selected more times than they can supply.')}</p>}
      <label className="solo-check-label"><input type="checkbox" checked={water} onChange={event => setWater(event.currentTarget.checked)} />
        {t('A companhia tem água para quem vai fazer a Pausa', 'The company has water for everyone taking a Breather')}</label>
    </>}
    <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy || !saved && (!picked.size || !water || overdrawn)} onClick={() => void submit()}>
        {saved ? t('Concluir registro', 'Finish recording') : t('Confirmar Pausa', 'Confirm Breather')}</button>
      {!saved && <button type="button" className="text-button solo-cancel" disabled={busy} onClick={cancel}>{t('Cancelar', 'Cancel')}</button>}
    </div>
  </section>
}
