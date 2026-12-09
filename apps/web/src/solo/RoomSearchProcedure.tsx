import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { rollPercentile } from './icemark-missions'
import { CheckDice } from './CheckDice'
import { checkPassed } from './checks'
import { PhysicalDungeonDice } from './DungeonPassages'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { carriesRoomFind, roomFind } from './icemark-room-search'
import { secretRoomRune } from './icemark-runes'
import { inSecretRoom } from './engine'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'

export type FinishRoomSearch = (carrier?: string, note?: string, splitSilver?: true) => Promise<boolean>

export function RoomSearchProcedure({ state, heroes, headingId, send, finish, reroll, inspect }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (action: Command) => Promise<boolean>
  finish: FinishRoomSearch; reroll: RerollLuck; inspect: (id: string) => void
}) {
  const t = useT()
  const p = state.pending!
  const [pickedCarrier, setCarrier] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const present = heroes.filter(hero => state.party.includes(hero.id))
  const actors = present.flatMap(hero => hero.detect != null && ((hero.hp ?? 0) > 0 || p.check?.actor === hero.id)
    ? [{ id: hero.id, name: hero.name, difficulty: hero.detect }] : [])
  const secret = inSecretRoom(state)
  const special = p.roomSearch?.special
  const find = roomFind(p.roomSearch?.dice, secret, special)
  const rune = find?.rune && p.roomSearch?.quantity ? secretRoomRune(p.roomSearch.quantity) : undefined
  const saved = p.roomSearch?.review
  const recipients = present.filter(hero => (hero.hp ?? 0) > 0)
  const carrier = recipients.find(hero => hero.id === pickedCarrier) ?? recipients.find(hero => hero.id === p.check?.actor) ?? recipients[0]
  const passed = p.check && checkPassed(p.check)
  const missed = p.check && !passed
  const mainRoll = passed && !find
  const quantityRoll = find?.quantity && !p.roomSearch?.quantity
  const sides = mainRoll ? 10 : find?.quantity ?? 6
  const searchDice = special ? 'd100' : '2d10'
  const auxiliaryLabel = find?.rollLabel ? t(...find.rollLabel) : t('Quantidade', 'Quantity')
  const carrying = carriesRoomFind(find)
  const splitSilver = find?.silver && !saved && !!present.length ? true : undefined
  const ready = p.check && (missed || find && !quantityRoll) && (saved || ((!carrying || splitSilver || carrier) && (!find?.guided || note.trim())))
  const recordDice = async (faces: number[]) => {
    if (busy) return
    setBusy(true)
    try { await send(mainRoll ? { type: 'roomSearchDice', faces } : { type: 'roomSearchQuantity', face: faces[0]! }) }
    finally { setBusy(false) }
  }
  const complete = async (recipient?: string, split?: true) => {
    if (busy) return
    setBusy(true)
    try { await finish(recipient, note.trim() || undefined, split) } finally { setBusy(false) }
  }
  const title = secret ? t('Vasculhar sala secreta', 'Search the secret room') : t('Vasculhar sala', 'Search the room')
  if (p.luckReroll) return <div className="solo-procedure">
    <h2 id={headingId}>{title}</h2><LuckReroll state={state} heroes={heroes} reroll={reroll} />
  </div>
  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{title}</h2>
    <p>{t('Uma Cena. Cada sala pode ser vasculhada uma vez. Uma falha em Detecção avança a Tensão.',
      'One Scene. Each room can be searched once. A failed Detect Check advances Tension.')}</p>
    {actors.length ? <CheckDice kind="roomSearch" actors={actors} roll={p.check} label={t('Rolar Detecção', 'Roll Detect')}
      physical onRoll={roll => send({ type: 'checkRoll', roll })} /> :
      <p>{t('A companhia precisa de um integrante de pé para testar Detecção.', 'A standing company member must make the Detect Check.')}</p>}
    {missed && !saved && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {(mainRoll || quantityRoll) && <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => void recordDice(
        rollQuickDice([{ sides, count: mainRoll ? 2 : 1 }]).groups[0]!.dice.map(chain => chain[0]!)
      )}><Dices size={16} aria-hidden="true" />{mainRoll ? t('Rolar descoberta', 'Roll discovery') + ' · ' + searchDice : find?.rollLabel ? t('Rolar identificação', 'Roll identification') + ' · d' + sides : t('Rolar quantidade', 'Roll quantity') + ' · d' + sides}</button>
      <PhysicalDungeonDice count={mainRoll ? 2 : 1} sides={sides}
        expression={mainRoll ? searchDice : 'd' + sides} busy={busy} record={recordDice} />
    </div>}
    {find && <div className="solo-consequence" role="status">
      <strong>{special ? 'T29 · d100 ' + rollPercentile(p.roomSearch!.dice!)
        : (secret ? 'T50' : 'T49') + ' · ' + p.roomSearch!.dice!.join(' + ') + ' = ' + p.roomSearch!.dice!.reduce((sum, face) => sum + face, 0)}</strong>
      <p>{t(...find.detail)}</p>
      {p.roomSearch?.quantity && <p>{auxiliaryLabel} · {p.roomSearch.quantity}{rune && ' · ' + t(...rune.title)}</p>}
    </div>}
    {find?.guided && !saved && <>
      <div className="solo-actions">{recipients.map(hero => <button key={hero.id} type="button" className="button"
        onClick={() => inspect(hero.id)}>{t('Abrir ficha de ', 'Open sheet for ') + hero.name}</button>)}</div>
      <label className="field">{t('Consequências aplicadas', 'Consequences applied')}
        <textarea value={note} maxLength={1000} rows={2} onChange={event => setNote(event.currentTarget.value)} />
      </label>
    </>}
    {carrying && !quantityRoll && (!find?.silver || saved?.carrier) && <label className="field">{t('Quem recolhe o achado?', 'Who collects the find?')}
      <select value={saved?.carrier ?? carrier?.id ?? ''} disabled={busy || !!saved} onChange={event => setCarrier(event.currentTarget.value)}>
        {recipients.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
      </select>
    </label>}
    <div className="solo-actions">
      {ready && <button className="button solo-primary" disabled={busy} type="button"
        onClick={() => void complete(carrying && !find?.silver ? carrier?.id : undefined, splitSilver)}>
        {saved ? t('Concluir registro', 'Finish recording') : missed ? t('Registrar fracasso', 'Record failure') : t('Confirmar busca', 'Confirm search')}</button>}
      {carrying && !quantityRoll && !saved && <button className="button" disabled={busy || find?.guided && !note.trim()} type="button" onClick={() => void complete()}>
        {t('Deixar o achado', 'Leave the find')}</button>}
      {!p.check && <button className="text-button solo-cancel" type="button" onClick={() => void send({ type: 'cancel' })}>{t('Cancelar', 'Cancel')}</button>}
    </div>
  </div>
}
