import { useState } from 'react'
import { Dices, Shield } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { checkPassed } from './checks'
import { activeMission, locationFor, routeDestinations } from './engine'
import type { Command, SoloState } from './engine'
import { fugitiveSite, fugitiveTerrain, fugitiveTerrainNames } from './fugitive'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

type Props = { state: SoloState; send: (command: Command) => Promise<boolean> }

function FugitiveRoll({ sides, label, send }: Pick<Props, 'send'> & { sides: 6 | 10; label: string }) {
  const [busy, setBusy] = useState(false)
  return <button type="button" className="button solo-primary" disabled={busy} onClick={async () => {
    setBusy(true)
    const face = rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
    try { await send({ type: 'roll', face }) } finally { setBusy(false) }
  }}><Dices size={16} aria-hidden="true" />{label} · d{sides}</button>
}

export function FugitiveRelocation({ state, send }: Props) {
  const t = useT()
  const [site, setSite] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = state.pending!
  const location = locationFor(state, pending.target)
  const neighbors = routeDestinations(state)
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (busy || !location && !site) return
    setBusy(true)
    try {
      if (location) await send({ type: 'confirm' })
      else await send({ type: 'fugitiveRelocate', site })
    } finally { setBusy(false) }
  }}>
    <p>{t('O fugitivo escapou. Escolha um hexágono vizinho para continuar a busca.',
      'The fugitive escaped. Choose a neighboring hex to continue the search.')}</p>
    {location ? <p role="status"><strong>{t(...location.name)}</strong></p>
      : <label className="field">{t('Para onde ele fugiu?', 'Where did he flee?')}
        <select value={site} onChange={event => setSite(event.currentTarget.value)}>
          <option value="">{t('Escolha um hexágono', 'Choose a hex')}</option>
          {neighbors.map(place => <option key={place.id} value={place.id}>{t(...place.name)}</option>)}
        </select>
      </label>}
    <button className="button solo-primary" disabled={busy || !location && !site}>{t('Marcar novo destino', 'Mark new destination')}</button>
  </form>
}

export function FugitiveSurrender({ send }: Pick<Props, 'send'>) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  return <section className="solo-inline">
    <p role="status"><strong>{t('O fugitivo se rende', 'The fugitive surrenders')}</strong></p>
    <p>{t('Os demais bandidos estão fora de combate. Registre a captura e leve o fugitivo vivo a um assentamento aliado.',
      'The other bandits are out of action. Record the capture and take the fugitive alive to a friendly settlement.')}</p>
    <button type="button" className="button solo-primary" disabled={busy} onClick={async () => {
      setBusy(true)
      try { await send({ type: 'confirm' }) } finally { setBusy(false) }
    }}><Shield size={16} aria-hidden="true" />{t('Registrar captura', 'Record capture')}</button>
  </section>
}

export function FugitiveProcedure({ state, send, headingId, heroes, reroll }: Props & {
  headingId: string; heroes: HeroLink[]; reroll: RerollLuck
}) {
  const t = useT()
  const p = state.pending!
  const { face, check } = p
  const offer = p.id === 'fugitiveOffer'
  const [busy, setBusy] = useState(false)
  const mission = activeMission(state)
  const site = offer && face ? locationFor(state, fugitiveSite(state.current!, face))
    : mission?.kind === 'fugitive' ? locationFor(state, mission.destination) : undefined
  const detected = check && checkPassed(check)
  const actors = heroes.flatMap(hero => state.party.includes(hero.id) && canFight(hero) && hero.detect != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero.detect }] : [])
  const active = actors.find(actor => actor.id === check?.actor)
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{offer ? t('Localizar o fugitivo', 'Locate the fugitive') : t('Procurar o fugitivo', 'Search for the fugitive')}</h2>
    {offer && !face && <p>{t('O d10 determina se o fugitivo correu para a floresta, as colinas ou as montanhas.',
      'The d10 determines whether the fugitive ran to the forest, the hills, or the mountains.')}</p>}
    {face && <div className="solo-consequence" role="status">
      <strong>{offer ? 'd10 ' + face + ' · ' + t(...fugitiveTerrainNames[fugitiveTerrain(face)])
        : 'd6 ' + face + ' · ' + (face <= 3 ? t('O fugitivo tenta escapar', 'The fugitive tries to escape')
          : t('O fugitivo se esconde com o bando', 'The fugitive is hiding with the gang'))}</strong>
      {site && <p>{t(...site.name)}</p>}
    </div>}
    {!face && <FugitiveRoll sides={offer ? 10 : 6} label={offer ? t('Rolar terreno', 'Roll terrain') : t('Rolar reação do fugitivo', 'Roll the fugitive’s reaction')} send={send} />}
    {!offer && face !== undefined && face <= 3 && !p.luckReroll && (actors.length > 0 || check) &&
      <CheckDice kind="fugitiveDetect" actors={check && active ? [active] : actors} roll={check}
        label={t('Rolar Detecção', 'Roll Detect')} onRoll={roll => send({ type: 'checkRoll', roll })} />}
    {!offer && face !== undefined && face <= 3 && !check && !actors.length &&
      <p>{t('Vincule uma ficha apta a testar Detecção.', 'Link a character who can make a Detect Check.')}</p>}
    {!offer && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {!p.luckReroll && (offer ? !!face && !!site : !!face && (face >= 4 || detected)) &&
      <button type="button" className="button solo-primary" disabled={busy} onClick={async () => {
        setBusy(true)
        try { await send({ type: 'confirm' }) } finally { setBusy(false) }
      }}>{offer ? t('Marcar esconderijo', 'Mark the hideout') : t('Preparar confronto', 'Prepare confrontation')}</button>}
    {!p.luckReroll && !offer && detected === false && <FugitiveRelocation state={state} send={send} />}
    {!offer && face === undefined && <button type="button" className="text-button solo-cancel" onClick={() => void send({ type: 'cancel' })}>
      {t('Voltar às opções', 'Back to options')}</button>}
  </section>
}
