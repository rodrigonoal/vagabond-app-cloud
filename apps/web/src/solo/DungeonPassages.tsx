import { dungeonDiscovery } from './icemark-world'
import { useState } from 'react'
import { useT } from '../sheet/language'
import type { Text } from './catalog'
import { dungeonPassages, locationFor, preview } from './engine'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import type { Command, SoloState } from './engine'
import { CheckDice } from './CheckDice'
import { checkTotal } from './checks'
import type { HeroLink } from './PlayArea'
import { obstacleHints, passageNames, secretPassage, sizeDiceLeft, specialRoom } from './icemark-dungeons'
import type { SpecialSurvey } from './icemark-dungeons'
import { testDiceEntry } from './test-dice'
import { rollPercentile } from './icemark-missions'

export const surveyLabels: Record<'overview' | 'face' | 'size' | 'danger' | 'count' | 'defenders' | 'warbandName' | 'sewerEncounter' | 'eventCheck' | 'event' | 'secretEvent', Text> = {
  overview: ['Visão geral da caverna', 'Cavern overview'], face: ['Sala', 'Room'], size: ['Tamanho', 'Size'], danger: ['Encontro', 'Encounter'],
  secretEvent: ['Evento de sala secreta · T47', 'Secret room event · T47'],
  count: ['Quantidade de inimigos', 'Enemy count'], defenders: ['Habitantes', 'Inhabitants'],
  warbandName: ['Identificar o inimigo nomeado', 'Identify the named enemy'],
  sewerEncounter: ['Encontro dos esgotos · T5', 'Sewer encounter · T5'],
  eventCheck: ['Verificação de evento', 'Event check'], event: ['Evento', 'Event'],
}

export function PhysicalDungeonDice({ count, sides, busy, expression, record }: {
  count: number; sides: number; busy: boolean; expression: string; record: (faces: number[]) => Promise<void>
}) {
  const t = useT()
  const [input, setInput] = useState('')
  if (!testDiceEntry) return null
  const entered = input.trim().split(/[ ,]+/)
  const faces = entered.map(value => sides === 10 && Number(value) === 0 ? 10 : Number(value))
  const valid = faces.length === count && entered.every(value => /^\d{1,2}$/.test(value)) && faces.every(face => face > 0 && face <= sides)
  return <details className="solo-inline-guide">
    <summary>{t('Usar dados físicos', 'Use physical dice')} · {expression}</summary>
    <form className="solo-inline" onSubmit={event => {
      event.preventDefault()
      if (valid) {
        setInput('')
        void record(faces)
      }
    }}>
      <label className="field">{t('Resultados em ordem', 'Results in order')}
        <input value={input} inputMode="text" placeholder={count === 1 ? '4' : expression === 'd100' ? '0, 4' : '2, 4, …'}
          onChange={event => setInput(event.currentTarget.value)} />
        {expression === 'd100' && <small>{t('Informe a dezena primeiro, depois a unidade.', 'Enter the tens digit first, followed by the units digit.')}</small>}
      </label>
      <button className="button" disabled={busy || !valid}>{t('Registrar dados', 'Record dice')}</button>
    </form>
  </details>
}

export function surveyLabel(key: keyof typeof surveyLabels, survey?: SpecialSurvey): Text {
  if (key === 'overview') {
    if (survey?.overviewTable === 'T32') return ['Visão geral do palácio', 'Palace overview']
    if (survey?.overviewTable === 'T33') return ['Visão geral da ruína', 'Ruin overview']
    if (survey?.overviewTable === 'T34') return ['Visão geral do templo', 'Temple overview']
    if (survey?.overviewTable === 'T35') return ['Visão geral dos esgotos', 'Sewer overview']
  }
  return surveyLabels[key]
}

export function surveyResults(survey: SpecialSurvey, t: ReturnType<typeof useT>) {
  const label = (key: keyof typeof surveyLabels) => t(...surveyLabel(key, survey))
  return [
    survey.overview && label('overview') + ' · ' + (survey.overviewTable ?? 'T31') + ' · d10 · ' + survey.overview,
    survey.face && label('face') + ' · d10 · ' + survey.face,
    survey.size && label('size') + ' · ' + survey.size.length + 'd6 · ' + survey.size.join(', ')
      + ' → ' + sizeDiceLeft(survey.size) + t('d6 restantes', 'd6 left'),
    survey.danger && label('danger') + (survey.danger.length === 2 ? ' · d100 · ' + rollPercentile(survey.danger) : ' · d10 · ' + survey.danger[0]),
    survey.sewerEncounter && label('sewerEncounter') + ' · d10 · ' + survey.sewerEncounter,
    survey.count && label('count') + ' · d6 · ' + survey.count,
    survey.defenders?.length && label('defenders') + ' · d10 · ' + survey.defenders.join(', '),
    survey.warband?.followers.length && label('defenders') + ' · d10 · ' + survey.warband.followers.join(', '),
    survey.warband?.names?.length && label('warbandName') + ' · d' + (survey.warband.nameSides ?? 6) + ' · ' + survey.warband.names.join(', '),
    survey.eventCheck && label('eventCheck') + ' · d6 · ' + survey.eventCheck,
    survey.event && label('event') + ' · T46 · ' + rollPercentile(survey.event),
    survey.secretEvent && 'T47 · ' + survey.secretEvent.join(' + ') + ' = ' + (survey.secretEvent[0]! + survey.secretEvent[1]!),
    survey.sleeper?.face && t('Despertar', 'Wake') + ' · d6 · ' + survey.sleeper.face,
    survey.trap && 'T48 · d10 · ' + survey.trap,
  ].filter(Boolean).join(' / ')
}

function canHandlePassage(state: SoloState, hero: HeroLink) {
  return state.party.includes(hero.id) && (hero.hp ?? 0) > 0
    && !hero.conditionIds?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition))
}

function canPickLock(state: SoloState, hero: HeroLink) {
  return canHandlePassage(state, hero) && hero.finesse != null && (hero.lockpicks ?? 0) > 0
}

export function LockpickProcedure({ state, heroes, headingId, send, rerollLuck }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>; rerollLuck: RerollLuck
}) {
  const t = useT()
  const pending = state.pending!
  const [busy, setBusy] = useState(false)
  const actors = heroes.flatMap(hero => hero.finesse != null && (canPickLock(state, hero) || pending.check?.actor === hero.id)
    ? [{ id: hero.id, name: hero.name, difficulty: hero.finesse }] : [])
  const plan = preview(state)

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t('Abrir fechadura com gazua', 'Pick the lock')}</h2>
    <p>{pending.lockpick!.passage === secretPassage ? t('Porta secreta', 'Secret door')
      : t('Passagem', 'Passage') + ' ' + (pending.lockpick!.passage + 1)} · {t('1 minuto por tentativa', '1 minute per attempt')}</p>
    {!pending.check && <p>{t('Use uma gazua da carga em uma das mãos. Se a tentativa falhar, ela pode quebrar e o ruído aumenta a Tensão.',
      'Hold a carried lockpick in one hand. On a failure it can break, and the noise increases Tension.')}</p>}
    {actors.length || pending.check
      ? <CheckDice kind="lockpick" actors={actors} roll={pending.check} label={t('Rolar Acuidade', 'Roll Finesse')}
        physical onRoll={roll => send({ type: 'checkRoll', roll })} />
      : <p>{t('Vincule uma ficha apta a testar Acuidade com uma gazua na carga.', 'Link a character who can make a Finesse Check and is carrying a lockpick.')}</p>}
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
    {!pending.luckReroll && plan && <div className="solo-review">
      {plan.detail && <p>{t(...plan.detail)}</p>}
      {plan.reminder && <p><strong>{t(...plan.reminder)}</strong></p>}
      {pending.check?.d20 === 20 && <p>+1 {t('Sorte', 'Luck')}</p>}
      <button className="button solo-primary" type="button" disabled={busy} onClick={async () => {
        setBusy(true)
        try { await send({ type: 'confirm' }) } finally { setBusy(false) }
      }}>{t('Registrar tentativa', 'Record attempt')}</button>
    </div>}
    {!pending.check && <button className="text-button solo-cancel" type="button" onClick={() => void send({ type: 'cancel' })}>
      {t('Voltar às opções', 'Back to options')}</button>}
  </div>
}

export function DungeonPassages({ state, heroes, members, send, close }: {
  state: SoloState; heroes: HeroLink[]; members: number; send: (command: Command) => Promise<boolean>; close: () => void
}) {
  const t = useT()
  const [selected, setSelected] = useState<number>()
  const [note, setNote] = useState('')
  const [retry, setRetry] = useState(false)
  const [force, setForce] = useState(false)
  const [busy, setBusy] = useState(false)
  const place = locationFor(state, state.current)!
  const passages = dungeonPassages(state)
  const active = passages.find(passage => passage.index === selected)
  const forceable = active && ['stuck', 'locked', 'blocked'].includes(active.kind)
  const canPick = heroes.some(hero => canPickLock(state, hero))
  const actors = heroes.flatMap(hero => canHandlePassage(state, hero) && hero.mightTest != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero.mightTest }] : [])
  const execute = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { if (await send(command)) close() } finally { setBusy(false) }
  }
  return <div className="solo-action-list">
    {passages.map(passage => {
      const label: Text = passage.room === undefined
        ? passage.index === secretPassage ? passage.open ? ['Porta secreta aberta', 'Open secret door'] : ['Porta secreta trancada', 'Locked secret door']
          : passageNames[passage.open ? 'open' : passage.kind]
        : specialRoom(place.id, place.dungeon!.rooms[passage.room]!.face, passage.index, dungeonDiscovery(place)).title
      return <button key={passage.index} type="button" className="button" disabled={busy}
        aria-expanded={!passage.open ? selected === passage.index : undefined}
        onClick={() => {
          if (passage.open) void execute({ type: 'begin', id: 'explore', target: 'passage-' + passage.index, guided: true,
            dungeonBacktrack: true, companySize: members || undefined })
          else { setSelected(passage.index); setRetry(false); setForce(false); setNote('') }
        }}>
        {passage.index !== secretPassage && t('Passagem', 'Passage') + ' ' + (passage.index + 1) + ' · '}{t(...label)}
      </button>
    })}
    {active?.kind === 'locked' && !active.open && <div className="solo-review">
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={busy || !canPick}
          onClick={() => void execute({ type: 'beginLockpick', passage: active.index })}>{t('Usar gazua', 'Use lockpick')}</button>
        <button type="button" className="button" aria-expanded={force} disabled={busy}
          onClick={() => setForce(!force)}>{t('Forçar a fechadura', 'Force the lock')}</button>
      </div>
      {!canPick && <p className="quiet">{t('Para usar gazua, um integrante apto precisa carregá-la.', 'An eligible company member must carry a lockpick to use it.')}</p>}
    </div>}
    {active && !active.open && forceable && (active.kind !== 'locked' || force) && <div className="solo-review">
      <p>{t('Escolha quem vai forçar a passagem. A dificuldade é 20 menos a Força. Cada falha avança a Tensão.', 'Choose who will force the passage. The difficulty is 20 minus Might. Each failure advances Tension.')}</p>
      {active.attempt && !retry ? <>
        <p role="status">{t('A passagem resistiu.', 'The passage held.')} · {checkTotal(active.attempt.roll)} / {active.attempt.roll.difficulty}</p>
        <button type="button" className="button" onClick={() => setRetry(true)}>{t('Tentar de novo', 'Try again')}</button>
      </> : actors.length ? <CheckDice key={active.index + '-' + (active.attempt?.failures ?? 0)} kind="door" actors={actors}
        label={t('Rolar Força', 'Roll Might')} initialMode={active.attempt?.failures ? 'favor' : 'normal'}
        onRoll={async roll => {
          const recorded = await send({ type: 'doorCheck', passage: active.index, attempts: active.attempt?.failures ?? 0, roll })
          if (recorded) setRetry(false)
          return recorded
        }} /> : <p>{t('Vincule uma ficha apta a testar Força.', 'Link a character who can make a Might Check.')}</p>}
    </div>}
    {active && !active.open && (active.kind === 'locked' || !forceable) && <details className="solo-review" open={active.kind !== 'locked' || undefined} key={active.index}>
      <summary>{t('Registrar outra solução', 'Record another solution')}</summary>
      <form className="solo-procedure" onSubmit={event => {
        event.preventDefault()
        if (note.trim()) void execute({ type: 'openDungeonPassage', passage: active.index, note: note.trim() })
      }}>
        <p>{t(...obstacleHints[active.kind]!)} <small>Icemark pp. 171–172</small></p>
        <label className="field">{t('Como a companhia abriu a passagem?', 'How did the company open the passage?')}
          <textarea value={note} onChange={event => setNote(event.currentTarget.value)} maxLength={1000} required />
        </label>
        <button className="button solo-primary" disabled={busy || !note.trim()}>{t('Registrar passagem aberta', 'Record open passage')}</button>
      </form>
    </details>}
    <button className="text-button solo-cancel" type="button" onClick={close}>{t('Voltar às opções', 'Back to options')}</button>
  </div>
}
