import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dices } from 'lucide-react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { procedures } from './catalog'
import { CheckDice } from './CheckDice'
import { towerBonusText } from './icemark-towers'
import { PackLossProcedure } from './PackLossProcedure'
import { availableTunnelRoutes, locationFor, packLossScene, preview, tunnelDice, tunnelEventAt, tunnelEventNeedsNote } from './engine'
import type { Command, SoloState } from './engine'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>

export function TunnelNotice({ state }: { state: SoloState }) {
  const t = useT()
  const transit = state.tunnel
  if (!transit) return null
  const name = locationFor(state, transit.returning ? transit.entrance : transit.exit)?.name
  return <div className="solo-consequence">
    <strong>{transit.returning ? t('Voltando pelo túnel', 'Returning through the tunnel') : t('Travessia subterrânea', 'Underground crossing')}</strong>
    {name && <p>{t(...name)} · {(transit.returning ? transit.progress : transit.shifts - transit.progress) + (transit.delay ?? 0)} {t('Jornadas restantes', 'Shifts remaining')}</p>}
  </div>
}

export function TunnelSetup({ state, heroes, send, close }: { state: SoloState; heroes: HeroLink[]; send: Send; close: () => void }) {
  const t = useT()
  const routes = availableTunnelRoutes(state)
  const [picked, setPicked] = useState('')
  const [busy, setBusy] = useState(false)
  const exit = routes.find(route => route.exit === picked)?.exit ?? routes[0]?.exit
  const missingLight = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero) && !hero.tunnelLight).map(hero => hero.name)
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (!exit || busy) return
    setBusy(true)
    try { if (await send({ type: 'begin', id: 'enterTunnel', target: exit, guided: true })) close() }
    finally { setBusy(false) }
  }}>
    <label className="field">{t('Portão de saída', 'Exit gate')}
      <select value={exit ?? ''} required onChange={event => setPicked(event.currentTarget.value)}>
        {routes.map(({ exit, days }) => <option value={exit} key={exit}>
          {t(...locationFor(state, exit)!.name)} · {days} {days === 1 ? t('dia', 'day') : t('dias', 'days')}
        </option>)}
      </select>
    </label>
    {!!missingLight.length && <p>{t('Prepare luz para quem depende dela. As fichas também podem usar magia, lanternas ou luz compartilhada.',
      'Arrange light for members who depend on it. Characters can also use magic, lanterns, or shared light.')} · {missingLight.join(', ')}</p>}
    <p className="quiet">{t('A companhia pode voltar pelo mesmo túnel ou seguir pela superfície após sair.',
      'The company can return through the tunnel or follow the surface after emerging.')}</p>
    <div className="solo-actions">
      <button className="button solo-primary" disabled={!exit || busy}>{t('Escolher trecho', 'Choose route')}</button>
      <button type="button" className="button" onClick={close}>{t('Voltar às opções', 'Back to options')}</button>
    </div>
  </form>
}

export function TunnelProcedure({ state, heroes, send, reroll, headingId, journey, inspect }: {
  state: SoloState; heroes: HeroLink[]; send: Send; reroll: RerollLuck; headingId: string; journey: ReactNode; inspect?: () => void
}) {
  const t = useT()
  const pending = state.pending!
  const dice = tunnelDice(state)
  const event = tunnelEventAt(state)
  const actors = heroes.flatMap(hero => state.party.includes(hero.id) && canFight(hero) && hero.survival != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero.survival }] : [])
  const payers = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero) && (hero.currency ?? 0) >= (event?.toll ?? Infinity) * coin.silver)
  const [note, setNote] = useState('')
  const [payer, setPayer] = useState('')
  const [busy, setBusy] = useState(false)
  const selectedPayer = payers.find(hero => hero.id === payer)?.id ?? payers[0]?.id
  const record = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  const dieLabel = dice?.kind === 'advance' ? t('Verificar passagem', 'Check passage')
    : dice?.kind === 'event' ? t('Rolar evento na T15', 'Roll event on T15')
      : dice?.kind === 'camp' ? t('Rolar consequência na T51', 'Roll trouble on T51')
        : dice?.kind === 'warband' ? t('Sortear o bando', 'Roll the warband') : t('Detalhar acontecimento', 'Resolve event detail')
  const expression = dice?.kind === 'event' ? 'd100' : (dice?.count === 1 ? '' : dice?.count ?? '') + 'd' + dice?.sides
  const shelter = state.tunnel?.shelter && pending.id === 'tunnelTravel' && pending.face && pending.face <= 3
  const result = preview(state)
  const campTheft = packLossScene(state) === 'tunnel'
  const [titlePt, titleEn] = pending.id === 'tunnelCamp' && !state.tunnel?.campDue ? ['Descansar no túnel', 'Rest in the tunnel'] : procedures[pending.id].label
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t(titlePt, titleEn)}</h2>
    <TunnelNotice state={state} />
    {pending.id === 'tunnelCamp' && <CheckDice kind="tunnelCamp" actors={actors} roll={pending.check} physical={false} favorSource={towerBonusText(state, 'shelter')}
      label={t('Rolar Sobrevivência', 'Roll Survival')} onRoll={roll => send({ type: 'checkRoll', roll })} />}
    {pending.id === 'tunnelCamp' && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {event && <div className="solo-consequence" role="status">
      <strong>{t(...event.label)}</strong><p>{t(...event.guide)}</p>
      {pending.tunnelRoll !== undefined && <small>d6 · {pending.tunnelRoll}</small>}
    </div>}
    {shelter && <p role="status">{t('A passagem segura evitou um evento.', 'The safe passage prevented an event.')}</p>}
    {dice && !pending.luckReroll && <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
      const faces = rollQuickDice([{ sides: dice.sides, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
      void record(faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces })
    }}><Dices size={16} aria-hidden="true" />{dieLabel} · {expression}</button>}
    {event?.toll && !pending.tunnelChoice && <div className="solo-inline">
      {payers.length > 1 && <label className="field">{t('Quem paga?', 'Who pays?')}<select value={selectedPayer ?? ''}
        onChange={event => setPayer(event.currentTarget.value)}>{payers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}</select></label>}
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={!selectedPayer || busy}
          onClick={() => void record({ type: 'tunnelChoice', payer: selectedPayer })}>{t('Pagar', 'Pay')} {event.toll} {t('pratas', 'silver')}</button>
        <button type="button" className="button" disabled={busy} onClick={() => void record({ type: 'tunnelChoice' })}>{t('Recusar', 'Decline')}</button>
      </div>
    </div>}
    {campTheft && <PackLossProcedure state={state} heroes={heroes} send={send} />}
    {!dice && tunnelEventNeedsNote(state) && !pending.resolution && !campTheft && <form className="solo-inline" onSubmit={event => {
      event.preventDefault()
      if (note.trim()) void record({ type: 'review', resolution: { note: note.trim() } })
    }}>
      {inspect && <button type="button" className="button" onClick={inspect}>{t('Consultar ficha', 'Open sheet')}</button>}
      <label className="field">{t('O que aconteceu?', 'What happened?')}
        <textarea required value={note} maxLength={1500} rows={2} onChange={event => setNote(event.currentTarget.value)} />
      </label>
      <button className="button" disabled={!note.trim() || busy}>{t('Registrar consequência', 'Record consequence')}</button>
    </form>}
    {pending.resolution?.note && <p>{pending.resolution.note}</p>}
    {result && !pending.luckReroll && journey}
    {pending.face === undefined && !pending.check && <button type="button" className="text-button" onClick={() => void record({ type: 'cancel' })}>
      {t('Cancelar', 'Cancel')}</button>}
  </section>
}
