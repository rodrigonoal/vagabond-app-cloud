import { Dices } from 'lucide-react'
import { useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { procedures } from './catalog'
import type { Text } from './catalog'
import { checkPassed } from './checks'
import { activeMission } from './engine'
import type { Command, SoloState } from './engine'
import { CheckDice } from './CheckDice'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { isMediationApproach, mediationApproaches, mediationModifier, mediationRoles, mediationSkill, mediatorSkill, tradeConcession } from './icemark-diplomacy'
import type { MediationApproach } from './icemark-diplomacy'
import { canFight } from './opposition'
import { PhysicalDungeonDice } from './DungeonPassages'
import type { HeroLink } from './PlayArea'

type DiplomacyProps = {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>
}

export function MediationProcedure({ state, heroes, headingId, send, reroll }: DiplomacyProps & { reroll: RerollLuck }) {
  const t = useT()
  const pending = state.pending!
  const mission = activeMission(state)
  const opening = pending.id === 'mediationOpening'
  const [approach, setApproach] = useState<MediationApproach>('history')
  const [payer, setPayer] = useState('')
  const [busy, setBusy] = useState(false)
  if (mission?.kind !== 'mediation') return null

  const [person, skillFace] = (opening ? pending.faces : mission.mediator) ?? []
  const terms = pending.mediationTerms
  const modifier = skillFace === undefined ? 0 : mediationModifier(skillFace, opening ? undefined : mission.opening, terms)
  const skill = mediationSkill(terms)
  const actors = heroes.flatMap(hero => canFight(hero) && (opening || hero.id === mission.opening?.actor) && hero[skill] != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero[skill] }] : [])
  const negotiator = heroes.find(hero => canFight(hero) && hero.id === mission.opening?.actor)
  const payers = heroes.filter(hero => canFight(hero) && (hero.currency ?? 0) >= coin.silver * tradeConcession)
  const selectedPayer = payers.find(hero => hero.id === payer)?.id ?? payers[0]?.id
  const record = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  const draw = (faces: number[]) => record({ type: 'rollPool', faces })
  const title: Text = procedures[opening ? 'mediationOpening' : 'mediationDispute'].label

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(...title)}</h2>
    {person && skillFace ? <div className="solo-consequence">
      <strong>{t(...mediationRoles[person - 1]!)}</strong>
      <p>{t('Perícia da autoridade', 'Official’s skill')} {mediatorSkill(skillFace)}
        {skillFace >= 4 ? ' · ' + t('Impõe Desvantagem', 'Imposes Hinder') : ''}</p>
      {!opening && mission.opening && <p>{checkPassed(mission.opening)
        ? t('A abertura favorável concede Vantagem.', 'The successful opening grants Favor.')
        : t('A abertura tensa impõe Desvantagem.', 'The tense opening imposes Hinder.')}</p>}
      {terms && <p>{t(mediationApproaches[terms][0], mediationApproaches[terms][1])}{terms === 'trade'
        ? ' · ' + t('5 pratas pagas · Concede Vantagem', '5 silver paid · Grants Favor') : ''}</p>}
    </div> : <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() =>
        void draw(rollQuickDice([{ sides: 6, count: 2 }]).groups[0]!.dice.map(chain => chain[0]!))}>
        <Dices size={16} aria-hidden="true" />{t('Rolar autoridade e perícia · 2d6', 'Roll official and skill · 2d6')}
      </button>
      <button type="button" className="button" disabled={busy} onClick={() => void record({ type: 'cancel' })}>{t('Voltar', 'Back')}</button>
      <PhysicalDungeonDice count={2} sides={6} expression="2d6" busy={busy} record={draw} />
    </div>}
    {!opening && !terms && <form className="solo-route-form" onSubmit={event => {
      event.preventDefault()
      if (negotiator?.[mediationSkill(approach)] == null || approach === 'trade' && !selectedPayer) return
      void record({ type: 'mediationTerms', approach, payer: approach === 'trade' ? selectedPayer : undefined })
    }}>
      <label className="field">{t('Como você enfrenta a disputa?', 'How do you address the dispute?')}
        <select value={approach} onChange={event => {
          const value = event.currentTarget.value
          if (isMediationApproach(value)) setApproach(value)
        }}>
          {Object.entries(mediationApproaches).map(([id, label]) => <option value={id} key={id}>{t(label[0], label[1])}</option>)}
        </select>
      </label>
      {approach === 'trade' && <label className="field">{t('Quem oferece 5 pratas?', 'Who offers 5 silver?')}
        <select value={selectedPayer ?? ''} disabled={!payers.length} onChange={event => setPayer(event.currentTarget.value)}>
          {!payers.length && <option value="">{t('A companhia não tem um pagador com 5 pratas.', 'No company member can pay 5 silver.')}</option>}
          {payers.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
        </select>
      </label>}
      <p className="quiet">{approach === 'trade' ? t('Ofereça 5 pratas para obter Vantagem em Influência.', 'Offer 5 silver to gain Favor on Influence.')
        : approach === 'history' ? t('Use os precedentes da disputa num teste de Influência.', 'Use the dispute’s precedents in an Influence check.')
          : t('Mostre firmeza num teste de Liderança.', 'Show resolve with a Leadership check.')}</p>
      <div className="solo-actions">
        <button className="button solo-primary" disabled={busy || negotiator?.[mediationSkill(approach)] == null || approach === 'trade' && !selectedPayer}>
          {t('Escolher abordagem', 'Choose approach')}
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => void record({ type: 'cancel' })}>{t('Voltar', 'Back')}</button>
      </div>
    </form>}
    {skillFace && (opening || terms) && (actors.length || pending.check ? <>
      <CheckDice key={skill} kind="mediation" actors={actors} roll={pending.check} physical
        fixedMode={modifier > 0 ? 'favor' : modifier < 0 ? 'hinder' : 'normal'}
        label={skill === 'leadership' ? t('Rolar Liderança', 'Roll Leadership') : t('Rolar Influência', 'Roll Influence')}
        onRoll={roll => send({ type: 'checkRoll', roll })} />
      {pending.check && <>
        <LuckReroll state={state} heroes={heroes} reroll={reroll} />
        <div className="solo-actions"><button type="button" className="button solo-primary"
          disabled={busy || !!pending.luckReroll} onClick={() => void record({ type: 'confirm' })}>
          {opening ? t('Prosseguir para a disputa', 'Continue to the dispute') : t('Encerrar ao anoitecer', 'Conclude at nightfall')}
        </button></div>
      </>}
    </> : <p>{t('Vincule uma ficha apta para conduzir a negociação.', 'Link an eligible character to conduct the negotiation.')}</p>)}
    {opening && person && !pending.check && <div className="solo-actions">
      <button type="button" className="button" disabled={busy} onClick={() => void record({ type: 'cancel' })}>{t('Voltar', 'Back')}</button>
    </div>}
  </div>
}

export function RelicProcedure({ state, heroes, headingId, send }: DiplomacyProps) {
  const t = useT()
  const mission = activeMission(state)
  const weapons = state.pending?.id === 'weaponsPickup'
  const plunder = state.pending?.id === 'recoverPlunder'
  const taking = weapons || plunder || state.pending?.id === 'relicPickup'
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  if (mission?.kind !== 'forbiddenRelic' && mission?.kind !== 'weaponBlessing' && mission?.kind !== 'palacePlunder') return null
  const actors = heroes.filter(canFight)
  const bearer = taking ? actors.find(hero => hero.id === selected) ?? actors[0] : heroes.find(hero => mission.kind === 'forbiddenRelic' && hero.id === mission.relic?.hero)
  const canDeposit = !taking && !!actors.length
  const title: Text = procedures[plunder ? 'recoverPlunder' : weapons ? 'weaponsPickup' : taking ? 'relicPickup' : 'relicDeposit'].label
  return <form className="solo-procedure" onSubmit={async event => {
    event.preventDefault()
    if (!bearer || !taking && !canDeposit || busy) return
    setBusy(true)
    try { await send(plunder ? { type: 'plunderCargo', hero: bearer.id } : weapons ? { type: 'weaponCargo', action: 'take', hero: bearer.id }
      : { type: 'relicCustody', action: taking ? 'take' : 'deposit', hero: bearer.id }) }
    finally { setBusy(false) }
  }}>
    <h2 id={headingId} tabIndex={-1}>{t(...title)}</h2>
    {taking ? <>
      <p>{weapons ? t('O saco ocupa 2 espaços. As armas serão consagradas ao chegar a um altar do templo.',
        'The sack takes two slots. Its weapons will be consecrated when you reach a temple altar.')
        : plunder ? t('O saque ocupa 1 espaço na carga. Entregue-o no assentamento que enviou a missão.', 'The plunder takes up one inventory slot. Deliver it to the settlement that gave the mission.')
        : t('A relíquia ocupa 1 espaço na carga. Leve-a ao altar do templo indicado.', 'The relic occupies one inventory slot. Carry it to an altar in the marked temple.')}</p>
      <label className="field">{weapons ? t('Quem carrega o saco?', 'Who carries the sack?') : plunder ? t('Quem carrega o saque?', 'Who carries the plunder?') : t('Quem carrega a relíquia?', 'Who carries the relic?')}
        <select value={bearer?.id ?? ''} disabled={!actors.length} onChange={event => setSelected(event.currentTarget.value)}>
          {!actors.length && <option value="">{t('Nenhum personagem disponível', 'No character available')}</option>}
          {actors.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label>
    </> : <p>{bearer && canDeposit ? t('Ao confirmar, a relíquia sai da carga de ', 'On confirmation, the relic leaves the pack of ') + bearer.name + '.'
      : t('Vincule a ficha do portador e mantenha ao menos um integrante de pé.', 'Link the bearer’s sheet and have at least one member standing.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" disabled={busy || !bearer || !taking && !canDeposit}>{taking ? t('Guardar na carga', 'Put in pack') : t('Deixar no altar', 'Leave at the altar')}</button>
      <button type="button" className="button" disabled={busy} onClick={() => void send({ type: 'cancel' })}>{t('Voltar', 'Back')}</button>
    </div>
  </form>
}
