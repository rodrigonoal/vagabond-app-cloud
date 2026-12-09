import { useState } from 'react'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { towerBonusText } from './icemark-towers'
import { preview, prompt } from './engine'
import type { Command, SoloState } from './engine'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import type { HeroLink } from './PlayArea'

export function ChildAid({ state, heroes, send, headingId, rerollLuck }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; headingId: string; rerollLuck: RerollLuck
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const pending = state.pending!
  const info = prompt(state)!
  const plan = preview(state)
  const healers = heroes.flatMap(hero => state.party.includes(hero.id) && hero.medicine != null
    && (pending.check?.actor === hero.id || (hero.hp ?? 0) > 0 && hero.woundSupplies?.bandage
      && !hero.conditionIds?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition)))
    ? [{ id: hero.id, name: hero.name, difficulty: hero.medicine }] : [])
  const reply = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId}>{t(...info.title)}</h2>
    {info.detail && <p>{t(...info.detail)}</p>}
    {!pending.childWithoutAid && healers.length > 0 && <CheckDice kind="childMedicine" actors={healers} roll={pending.check} favorSource={towerBonusText(state, 'healer')}
      label={t('Rolar Medicina', 'Roll Medicine')}
      onRoll={roll => send({ type: 'childMedicine', roll, key: 'child-aid-' + globalThis.crypto.randomUUID() })} />}
    {!pending.check && !pending.childWithoutAid && !healers.length && <p className="quiet">
      {t('Um integrante apto precisa carregar uma bandagem na Ficha para tentar o socorro.',
        'An eligible member must carry a bandage on their sheet to attempt aid.')}
    </p>}
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
    {plan?.detail && <div className="solo-consequence" role="status"><p>{t(...plan.detail)}</p>
      {pending.check && <p>{t('1 bandagem · 1 Cena', '1 bandage · 1 Scene')}
        {pending.check.d20 === 20 && t(' · +1 Sorte pelo crítico', ' · +1 Luck for the critical')}</p>}</div>}
    <div className="solo-actions">
      {plan && <button className="button solo-primary" type="button" disabled={busy} onClick={() => void reply({ type: 'confirm' })}>
        {t('Confirmar resgate', 'Confirm recovery')}</button>}
      {!pending.check && !pending.childWithoutAid && <button className="button" type="button" disabled={busy}
        onClick={() => void reply({ type: 'childWithoutAid' })}>{t('Recolher sem tratar', 'Recover without aid')}</button>}
      {pending.id === 'recoverChild' && !pending.check && <button className="text-button solo-cancel" type="button" disabled={busy}
        onClick={() => void reply({ type: 'cancel' })}>{t('Voltar à câmara', 'Return to the chamber')}</button>}
    </div>
  </section>
}
