import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { procedures } from './catalog'
import type { Text } from './catalog'
import { CheckDice } from './CheckDice'
import { PackLossProcedure } from './PackLossProcedure'
import { checkPassed } from './checks'
import { activeWildernessGathering, forageMissionAt, foragedHerb, locationFor, packLossScene, preview, reservedForageQuantity, shiftMinutes, usesForagingSickle } from './engine'
import type { Command, SoloState } from './engine'
import { forageKinds, forageTrouble, herbMissionTitle, herbName, isForageKind } from './foraging'
import type { ForageKind } from './foraging'
import { explorationDirections, rollPercentile } from './icemark-missions'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { dustAt } from './woodcutting'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

type Send = (command: Command) => Promise<boolean>

const resourceLabels: Record<ForageKind, Text> = {
  rations: ['Rações', 'Rations'],
  materials: ['Materiais', 'Materials'],
  herbs: ['Ervas e vegetais', 'Herbs and vegetables'],
}

function ForageRoll({ sides, count = 1, label, onRoll }: {
  sides: 6 | 10; count?: number; label: string; onRoll: (faces: number[]) => Promise<boolean>
}) {
  const [busy, setBusy] = useState(false)
  const expression = count === 2 ? 'd100' : 'd' + sides
  const record = async (faces: number[]) => {
    if (busy) return
    setBusy(true)
    try { await onRoll(faces) } finally { setBusy(false) }
  }
  return <button className="button solo-primary" type="button" disabled={busy}
    onClick={() => void record(rollQuickDice([{ sides, count }]).groups[0]!.dice.map(chain => chain[0]!))}>
    <Dices size={16} aria-hidden="true" />{label} · {expression}
  </button>
}

export function HerbOffer({ state, headingId, send }: { state: SoloState; headingId: string; send: Send }) {
  const t = useT()
  const pending = state.pending!
  const [distance, ...directions] = pending.expeditionRolls ?? []
  const destination = locationFor(state, pending.target)
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t(...procedures.herbOffer.label)}</h2>
    <p>{t('A área inclui o hexágono indicado e os vizinhos. O alquimista pediu sigilo sobre o local.',
      'The zone includes the indicated hex and its neighbors. The alchemist asked you to keep the location secret.')}</p>
    {distance !== undefined && <p><strong>{t('Distância', 'Distance')}</strong> · {Math.max(2, distance)} {t('hexágonos', 'hexes')}</p>}
    {destination ? <>
      <div className="solo-consequence" role="status">{t(...explorationDirections[directions.at(-1)! - 1]!)} · {t(...destination.name)}</div>
      <button className="button solo-primary" type="button" onClick={() => void send({ type: 'confirm' })}>{t('Registrar área de coleta', 'Record gathering area')}</button>
    </> : <>
      {!!directions.length && <p role="status">{t('A direção saiu do mapa. Role outra direção com a mesma distância.', 'The direction left the map. Roll another direction at the same distance.')}</p>}
      <ForageRoll sides={distance === undefined ? 10 : 6} label={distance === undefined ? t('Rolar distância', 'Roll distance') : t('Rolar direção', 'Roll direction')}
        onRoll={([face]) => send({ type: 'herbSurvey', face: face! })} />
    </>}
  </section>
}

export function ForageSetup({ state, heroes, send, close }: { state: SoloState; heroes: HeroLink[]; send: Send; close: () => void }) {
  const t = useT()
  const quest = forageMissionAt(state)
  const richGround = activeWildernessGathering(state)?.action === 'forage'
  const canForageHerbs = !!quest || richGround
  const [kind, setKind] = useState<ForageKind>(canForageHerbs ? 'herbs' : 'rations')
  const usesSickle = (quest?.kind === 'ale' || richGround) && kind === 'herbs'
  const hasTool = !usesSickle || heroes.some(hero => state.party.includes(hero.id) && hero.sickle && canFight(hero))
  const berries: Text = ['Frutas do Gelo para a taverna', 'Frostberries for the tavern']
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (hasTool && await send({ type: 'begin', id: 'forage', target: kind, guided: true })) close()
  }}>
    <label className="field">{t('O que procurar?', 'What are you looking for?')}
      <select value={kind} onChange={event => {
        const value = event.currentTarget.value
        if (isForageKind(value)) setKind(value)
      }}>
        {forageKinds.filter(kind => kind !== 'herbs' || canForageHerbs).map(kind => <option value={kind} key={kind}>
          {t(...(kind === 'herbs' && quest ? quest.kind === 'ale' ? berries : herbMissionTitle : resourceLabels[kind]))}</option>)}
      </select>
    </label>
    {kind === 'herbs' && <p className="quiet">{t('A Pétala Lunar pode aparecer entre 12h e 18h ou entre 0h e 6h.',
      'Moonpetal can appear from noon to 6 p.m. or from midnight to 6 a.m.')}</p>}
    {!hasTool && <p className="quiet">{t('Alguém apto a forragear precisa levar uma foice de coleta.',
      'An eligible forager needs to carry a sickle.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" disabled={!hasTool}>{t('Começar coleta', 'Start foraging')}</button>
      <button type="button" className="button" onClick={close}>{t('Voltar às opções', 'Back to options')}</button>
    </div>
  </form>
}

export function ForageProcedure({ state, heroes, headingId, send, reroll, inspect }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: Send; reroll: RerollLuck; inspect: (id: string) => void
}) {
  const t = useT()
  const pending = state.pending!
  const { check, face, harvest } = pending
  const success = check && checkPassed(check)
  const quest = pending.target === 'herbs'
  const herb = foragedHerb(state)
  const mission = forageMissionAt(state)
  const berryForage = quest && mission?.kind === 'ale'
  const usesSickle = usesForagingSickle(state)
  const actors = heroes.flatMap(hero => state.party.includes(hero.id) && canFight(hero) && hero.survival != null
    && (!usesSickle || hero.sickle || check?.actor === hero.id)
    ? [{ id: hero.id, name: hero.name, difficulty: hero.survival }] : [])
  const quantity = harvest?.quantity
  const reserved = herb && mission && quantity ? reservedForageQuantity(mission, herb, quantity) : 0
  const plan = preview(state)
  const lostPackItem = packLossScene(state) === 'forage'
  const [note, setNote] = useState('')
  const [dustChoice, setDustChoice] = useState(0)
  const [leaderId, setLeaderId] = useState('')
  const [selectedHelpers, setHelpers] = useState<string[]>([])
  const leader = actors.find(actor => actor.id === (check?.actor ?? leaderId)) ?? actors[0]
  const helpers = usesSickle && leader ? heroes.filter(hero => hero.id !== leader.id && hero.survivalTrained && actors.some(actor => actor.id === hero.id)) : []
  const assisting = helpers.filter(helper => selectedHelpers.includes(helper.id)).map(helper => helper.id)
  const recordedHelpers = pending.forageAssistants?.map(id => heroes.find(hero => hero.id === id)?.name ?? id)
  const availableActors = usesSickle && leader ? [leader] : actors
  const dust = usesSickle ? dustAt(pending.faces) : []
  const actor = check?.actor
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t(...procedures.forage.label)}</h2>
    {isForageKind(pending.target) && <p>{berryForage ? t('Frutas do Gelo para a taverna', 'Frostberries for the tavern') : t(...resourceLabels[pending.target])} · {shiftMinutes / 60} h</p>}
    {pending.gatheringBonus && <p>{t('Terreno rico em ervas · rendimento dobrado', 'Herb-Rich Grounds · double yield')}</p>}
    {usesSickle && !check && actors.length > 1 && <label className="field">{t('Quem faz o teste?', 'Who makes the check?')}
      <select value={leader?.id} onChange={event => {
        setLeaderId(event.currentTarget.value)
        setHelpers([])
      }}>{actors.map(actor => <option value={actor.id} key={actor.id}>{actor.name}</option>)}</select>
    </label>}
    {!check && helpers.length > 0 && <fieldset className="solo-inline">
      <legend>{t('Assistência · concede Vantagem e expõe ao incidente', 'Assistance · grants Favor and exposes helpers to trouble')}</legend>
      {helpers.map(helper => <label key={helper.id}>
        <input type="checkbox" checked={selectedHelpers.includes(helper.id)} onChange={event => {
          const checked = event.currentTarget.checked
          setHelpers(ids => checked ? [...ids, helper.id] : ids.filter(id => id !== helper.id))
        }} /> {helper.name}
      </label>)}
    </fieldset>}
    {recordedHelpers?.length ? <p>{t('Ajudaram', 'Assisted')} · {recordedHelpers.join(', ')}</p> : null}
    {!pending.luckReroll && (actors.length > 0 || check) && <CheckDice key={usesSickle ? leader?.id : undefined}
      kind="foraging" actors={availableActors} roll={check} physical={false} fixedMode={assisting.length ? 'favor' : undefined}
      label={t('Rolar Sobrevivência', 'Roll Survival')}
      onRoll={roll => send({ type: 'checkRoll', roll, forageAssistants: assisting.length ? assisting : undefined })} />}
    {!check && actors.length === 0 && usesSickle && <p>{t('Vincule um personagem apto com uma foice de coleta.',
      'Link an eligible character carrying a sickle.')}</p>}
    {!check && <button className="text-button" type="button" onClick={() => void send({ type: 'cancel' })}>{t('Cancelar', 'Cancel')}</button>}
    <LuckReroll state={state} heroes={heroes} reroll={reroll} />
    {!pending.luckReroll && check && <>
      {quest && success && !herb && <>
        {!!pending.expeditionRolls?.length && <p role="status">{t('Saiu Pétala Lunar fora do horário. Role novamente na T17.',
          'Moonpetal came up outside its time window. Roll on T17 again.')}</p>}
        <ForageRoll sides={10} count={2} label={t('Rolar erva na T17', 'Roll herb on T17')} onRoll={faces => send({ type: 'forageHerb', faces })} />
      </>}
      {herb && <p role="status"><strong>{t(...herbName(herb))}</strong> · T17 {rollPercentile(pending.faces!)}</p>}
      {success && !harvest && dust.length > 1 && <label className="field">{t('Pó de Runa encontrado', 'Rune Dust found')}
        <select value={dustChoice} onChange={event => setDustChoice(Number(event.currentTarget.value))}>
          {dust.map((kind, index) => <option value={index} key={kind[1]}>{t(...kind)}</option>)}
        </select>
      </label>}
      {success && (!quest || herb) && !harvest && <ForageRoll sides={6} label={t('Rolar quantidade', 'Roll quantity')}
        onRoll={([face]) => send({ type: 'forageYield', key: 'forage-' + crypto.randomUUID(),
          face: face!, dust: dust.length && dustChoice < dust.length ? dustChoice : undefined })} />}
      {quest && !success && face === undefined && <ForageRoll sides={10} label={t('Rolar dificuldade da coleta', 'Roll foraging trouble')}
        onRoll={([face]) => send({ type: 'forageTrouble', face: face! })} />}
      {face !== undefined && <div className="solo-consequence"><strong>d10 · {face}</strong><p>{t(...forageTrouble[face - 1]!)}</p></div>}
      {lostPackItem && <PackLossProcedure state={state} heroes={heroes} send={send} />}
      {face !== undefined && face !== 4 && !(usesSickle && face === 7) && !pending.resolution && !lostPackItem && <form className="solo-inline" onSubmit={event => {
        event.preventDefault()
        if (note.trim()) void send({ type: 'forageNote', note: note.trim() })
      }}>
        {actor && <button type="button" className="button" onClick={() => inspect(actor)}>{t('Consultar ficha', 'Open sheet')}</button>}
        <label className="field">{t('Como ficou a companhia?', 'What happened to the company?')}
          <textarea value={note} onChange={event => setNote(event.currentTarget.value)} maxLength={1000} rows={2} required />
        </label>
        <button className="button" disabled={!note.trim()}>{t('Registrar consequência', 'Record consequence')}</button>
      </form>}
      {plan?.detail && !lostPackItem && <div className="solo-consequence" role="status">
        <strong>{t(...plan.detail)}</strong>
        {!!reserved && <p>{reserved} {berryForage ? t('para a taverna', 'for the tavern') : t('para o alquimista', 'for the alchemist')}</p>}
        {quest && quantity && quantity > reserved && (pending.gatheringBonus
          ? <p>{quantity - reserved} {t('unidades na carga', 'units added to the load')}</p>
          : <p>{(quantity - reserved) * 5} {t('pratas em materiais na ficha', 'silver of materials on the sheet')}</p>)}
        {pending.resolution?.note && <p>{pending.resolution.note}</p>}
      </div>}
      {plan && <div className="solo-actions">
        <button className="button solo-primary" type="button" onClick={() => void send({ type: 'confirm' })}>
          {t('Concluir coleta', 'Finish foraging')}
        </button>
        {actor && harvest && <button type="button" className="button" onClick={() => inspect(actor)}>{t('Consultar ficha', 'Open sheet')}</button>}
      </div>}
    </>}
  </section>
}
