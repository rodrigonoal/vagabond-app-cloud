import { useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { Command, SoloState } from './engine'
import { packLossScene } from './engine'
import { packLossResult, rollPackSlot } from './icemark-pack-loss'
import type { HeroLink } from './PlayArea'
import { canFight } from './opposition'

type Props = { state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean> }

export function PackLossProcedure({ state, heroes, send }: Props) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const rolling = useRef(false)
  const scene = packLossScene(state)
  const loss = state.pending?.packLoss
  const carriers = state.party.flatMap(id => {
    const hero = heroes.find(candidate => candidate.id === id)
    return hero?.inventory && (hero.hp ?? 0) > 0 ? [hero] : []
  })
  const forager = scene === 'forage' ? carriers.find(hero => hero.id === state.pending?.check?.actor) : undefined
  const canRoll = scene === 'forage' ? !!forager : carriers.length > 0
  const roll = async () => {
    if (rolling.current || loss || !scene || !canRoll) return
    const memberFace = scene === 'forage' ? undefined : 1 + Math.floor(Math.random() * carriers.length)
    const actor = memberFace === undefined ? forager : carriers[memberFace - 1]
    if (!actor?.inventory) return
    rolling.current = true
    setBusy(true)
    try {
      await send({ type: 'rollPackLoss', loss: { actor: actor.id, members: memberFace === undefined ? undefined : carriers.map(hero => hero.id),
        memberFace, ...rollPackSlot(actor.inventory), key: 'pack-loss-' + crypto.randomUUID() } })
    } finally {
      rolling.current = false
      setBusy(false)
    }
  }
  if (!scene) return null
  if (loss) return <div className="solo-review" role="status">
    <strong>{heroes.find(hero => hero.id === loss.actor)?.name ?? loss.actor}</strong>
    <p>{t(...packLossResult(loss))}</p>
    <small>{t('Mochila', 'Pack')} · d{loss.sides} → {loss.face}</small>
  </div>
  return <div className="solo-actions">
    <button className="button solo-primary" type="button" disabled={busy || !canRoll || !!state.pending?.luckReroll}
      onClick={() => void roll()}>
      <Dices size={16} aria-hidden="true" />{t('Verificar a mochila', 'Check the pack')}
    </button>
    {!canRoll && <p className="quiet">{t('Vincule a ficha de quem está presente.', 'Link the sheet of a present company member.')}</p>}
  </div>
}

export function BeggarsCircle({ state, heroes, send }: Props) {
  const t = useT()
  const [donorId, setDonorId] = useState('')
  const [rations, setRations] = useState('1')
  const [busy, setBusy] = useState(false)
  const donors = heroes.filter(hero => canFight(hero) && (hero.rations ?? 0) > 0)
  const donor = donors.find(hero => hero.id === donorId) ?? donors[0]
  const max = Math.min(donor?.rations ?? 0, 9999)
  const amount = Number(rations)
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= max
  const risk = state.pending?.beggarRisk
  const act = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  if (risk !== undefined) return <>
    <p>{t('O grupo se dispersou quando a companhia sacou suas armas.', 'The group scattered when the company drew its weapons.')}</p>
    <small>{t('Risco de furto', 'Theft risk')} · d6 → {risk}</small>
    {risk >= 5 && <PackLossProcedure state={state} heroes={heroes} send={send} />}
    {(risk <= 4 || !!state.pending?.packLoss) && <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={busy} onClick={() => void act({ type: 'confirm' })}>
        {t('Concluir encontro', 'Finish encounter')}
      </button>
    </div>}
  </>
  return <>
    <p>{t('Um grupo faminto cerca a companhia e pede comida.', 'A hungry group surrounds the company and asks for food.')}</p>
    {donor ? <div className="solo-inline">
      <label className="field">{t('Quem doa rações?', 'Who donates rations?')}
        <select value={donor.id} disabled={busy} onChange={event => { setDonorId(event.currentTarget.value); setRations('1') }}>
          {donors.map(hero => <option key={hero.id} value={hero.id}>{hero.name} · {hero.rations}</option>)}
        </select>
      </label>
      {max > 1 && <label className="field">{t('Rações para doar', 'Rations to donate')}
        <input type="number" min={1} max={max} value={rations} disabled={busy} onChange={event => setRations(event.currentTarget.value)} />
      </label>}
      <button className="button solo-primary" type="button" disabled={busy || !valid}
        onClick={() => void act({ type: 'giveBeggarRations', hero: donor.id, amount })}>
        {t('Doar rações', 'Donate rations')}
      </button>
    </div> : <p className="quiet">{t('Nenhuma ração disponível para doar.', 'No rations available to donate.')}</p>}
    <div className="solo-actions">
      <button className="button" type="button" disabled={busy || !state.party.length} onClick={() => void act({ type: 'refuseBeggarRations',
        face: rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]! })}>
        {t('Recusar a doação', 'Decline to donate')}
      </button>
    </div>
  </>
}
