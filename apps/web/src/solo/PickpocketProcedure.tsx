import { Dices } from 'lucide-react'
import { useRef, useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useLanguage, useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { checkPassed } from './checks'
import { calendar, canPickpocket, currentPickpocketAttempt, shiftMinutes } from './engine'
import type { Command, SoloState } from './engine'
import { arrestResult, bribeSilver, detentionRelease, pickpocketDamage, pickpocketEnds, pickpocketLabel, pickpocketQuantityDie } from './icemark-urban'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>
export type ConfirmPickpocket = (bribe?: boolean) => Promise<boolean>

const rollDie = (sides: 6 | 10) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!

export function PickpocketSetup({ state, heroes, send, close }: { state: SoloState; heroes: HeroLink[]; send: Send; close: () => void }) {
  const t = useT()
  const actors = heroes.filter(hero => canPickpocket(state, hero.id) && (hero.hp ?? 0) > 0 && hero.finesse != null)
  const [picked, setPicked] = useState('')
  const actor = actors.find(hero => hero.id === picked) ?? actors[0]
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (actor && await send({ type: 'begin', id: 'pickpocket', target: actor.id, guided: true, sourceWorld: true })) close()
  }}>
    <label className="field">{t('Quem vai furtar?', 'Who will pick pockets?')}
      <select value={actor?.id ?? ''} required onChange={event => setPicked(event.currentTarget.value)}>
        <option value="" disabled>{t('Escolha um integrante', 'Choose a member')}</option>
        {actors.map(hero => <option key={hero.id} value={hero.id}>{hero.name} · {t('Acuidade', 'Finesse')} {hero.finesse}</option>)}
      </select>
    </label>
    <div className="solo-actions">
      <button className="button solo-primary" disabled={!actor}>{t('Ir à praça', 'Go to the plaza')}</button>
      <button type="button" className="button" onClick={close}>{t('Voltar às opções', 'Back to options')}</button>
    </div>
  </form>
}

export function PickpocketProcedure({ state, heroes, headingId, send, confirm, rerollLuck }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: Send; confirm: ConfirmPickpocket; rerollLuck: RerollLuck
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const run = async (action: () => Promise<boolean>) => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    try { await action() } finally { inFlight.current = false; setBusy(false) }
  }
  const pending = state.pending!
  const hero = heroes.find(candidate => candidate.id === pending.target)
  const { attempts, review } = pending.pickpocketing!
  const latest = attempts.at(-1)
  const closed = attempts.length === 3 || !!latest && pickpocketEnds(latest)
  const attempt = currentPickpocketAttempt(state)
  const die = attempt && pickpocketQuantityDie(attempt.check, attempt.face)
  const awaitingQuantity = !!die && attempt?.quantity === undefined
  const arrests = attempt && arrestResult(attempt)
  const amount = attempt?.quantity
  const ends = !pending.check && attempts.length > 0
  let consequence = ''
  if (attempt) {
    if (checkPassed(attempt.check) && amount) {
      consequence = attempt.face === 4 ? t(`${amount} rações para o inventário`, `${amount} rations added to inventory`)
        : attempt.face === 5 ? t(`${amount} Raízes da Geada para o inventário`, `${amount} Frostbite Roots added to inventory`)
          : t(`+${amount} pratas`, `+${amount} silver`)
    } else if (arrests) {
      const release = calendar(detentionRelease(state.minute + shiftMinutes), english)
      consequence = t('A companhia perde até 5 de reputação. Sem suborno, a soltura fica marcada para ',
        'The company loses up to 5 reputation. Without a bribe, release is scheduled for ') + release + '.'
    } else if (attempt.face === 5) {
      consequence = t('Até −3 de reputação. Esta ficha fica proibida de furtar neste assentamento.',
        'Up to −3 reputation. This character can no longer pick pockets in this settlement.')
    } else if (amount) {
      const damage = pickpocketDamage(hero?.armor, attempt)
      const lost = Math.min(damage, hero?.hp ?? damage)
      consequence = t(`${amount} rolado, ${lost} PV perdidos após Armadura.`, `${amount} rolled, ${lost} HP lost after Armor.`)
      if (attempt.face === 4 && (hero?.hp ?? 0) > lost) consequence += ' ' + (pending.sourceWorld
        ? t('O espancamento causa +1 Fadiga.', 'The beating adds 1 Fatigue.') + (hero?.fatigue === 4 ? ' ' + t('Com Fadiga 5, seus PV ficam em 0.', 'At Fatigue 5, their HP drops to 0.') : '')
        : t('Sangramento registrado na Companhia.', 'Bleeding recorded in Company.'))
    } else {
      consequence = t('A tentativa termina. Este integrante não pode furtar de novo hoje.',
        'The attempt ends. This member cannot pick pockets again today.')
    }
  }
  if (pending.luckReroll) return <div className="solo-procedure">
    <h2 id={headingId}>{t('Furtar na Praça Pública', 'Pick pockets in the Public Plaza')}</h2>
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
  </div>
  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t('Furtar na Praça Pública', 'Pick pockets in the Public Plaza')}</h2>
    <p>{t('Uma Jornada, até três tentativas de Acuidade.', 'One Shift, up to three Finesse checks.')}</p>
    {!!attempts.length && <ol className="solo-records" aria-label={t('Tentativas registradas', 'Recorded attempts')}>
      {attempts.map((entry, index) => <li key={index}>{t(...pickpocketLabel(entry.check, entry.face))}
        {' · d6 ' + entry.face}{entry.quantity !== undefined && ' · d' + pickpocketQuantityDie(entry.check, entry.face) + ' ' + entry.quantity}</li>)}
    </ol>}
    {!closed && hero?.finesse != null && <CheckDice key={attempts.length} kind="pickpocket"
      actors={[{ id: hero.id, name: hero.name, difficulty: hero.finesse }]} roll={pending.check}
      label={t('Rolar Acuidade', 'Roll Finesse')} onRoll={roll => send({ type: 'checkRoll', roll })} />}
    {pending.check && !attempt && <div className="solo-pickpocket-decision">
      <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
      <button type="button" className={checkPassed(pending.check) ? 'button solo-primary' : 'button'} disabled={busy}
      onClick={() => void run(() => {
        const face = rollDie(6)
        const amountDie = pickpocketQuantityDie(pending.check!, face)
        return send({ type: 'pickpocketDraw', face, quantity: amountDie && rollDie(amountDie) })
      })}>
        <Dices size={16} aria-hidden="true" />{t('Rolar consequência · d6', 'Roll consequence · d6')}
      </button>
    </div>}
    {attempt && <div className="solo-consequence" role="status">
      <strong>{t(...pickpocketLabel(attempt.check, attempt.face))} · d6 {attempt.face}</strong>
      {!awaitingQuantity && <p>{consequence}</p>}
    </div>}
    {awaitingQuantity && die && <button type="button" className="button solo-primary" disabled={busy}
      onClick={() => void run(() => send({ type: 'pickpocketQuantity', face: rollDie(die) }))}>
      <Dices size={16} aria-hidden="true" />{t('Rolar valor', 'Roll amount')} · d{die}
    </button>}
    {attempt && !awaitingQuantity && <div className="solo-actions">
      {arrests && !review && <button type="button" className="button" disabled={busy || (hero?.currency ?? 0) < bribeSilver * coin.silver}
        onClick={() => void run(() => confirm(true))}>{t(`Subornar por ${bribeSilver} pratas`, `Bribe for ${bribeSilver} silver`)}</button>}
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => void run(() => confirm())}>
        {review ? t('Concluir registro', 'Finish recording') : arrests ? t('Aceitar detenção', 'Accept detention') : t('Registrar consequência', 'Apply consequence')}
      </button>
    </div>}
    {ends && <button type="button" className={closed ? 'button solo-primary' : 'button'} disabled={busy}
      onClick={() => void run(() => send({ type: 'confirm' }))}>{t('Encerrar a Jornada', 'End the Shift')}</button>}
    {!pending.check && !attempts.length && <button type="button" className="text-button" onClick={() => void send({ type: 'cancel' })}>
      {t('Cancelar', 'Cancel')}</button>}
  </div>
}
