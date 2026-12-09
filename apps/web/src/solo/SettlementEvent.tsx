import { useRef, useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { useT } from '../sheet/language'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { procedures } from './catalog'
import { CheckDice } from './CheckDice'
import { checkPassed } from './checks'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { settlementPrisoners } from './engine'
import type { Command, SoloState } from './engine'
import { bailSilver, collectorsAtArrival, settlementDice, settlementEventAt, settlementFee } from './icemark-settlement-events'
import type { HeroLink } from './PlayArea'
import { canFight } from './opposition'

type Props = {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>
}

export function SettlementEvent({ state, heroes, headingId, send, reroll }: Props & { reroll: RerollLuck }) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const event = settlementEventAt(state)
  const living = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const act = async (command: Command) => {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    try { await send(command) } finally { saving.current = false; setBusy(false) }
  }
  const roll = (sides: 6 | 10) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
  const procedureHeading = procedures.settlementEvent.label
  if (!event) return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(...procedureHeading)}</h2>
    <p>{t('Descubra o que a companhia encontra ao passar pelos portões.', 'Find out what the company encounters at the gates.')}</p>
    <button type="button" className="button solo-primary" disabled={busy}
      onClick={() => void act({ type: 'rollPool', faces: [roll(10), roll(10)] })}>{t('Rolar chegada · d100', 'Roll arrival · d100')}</button>
  </div>

  const { id } = event
  const check = state.pending?.check
  const collectors = id === 'blackMarket' && collectorsAtArrival(state)
  const merchant = id === 'blackMarket' || id === 'alchemist'
  const crowd = id === 'crowd'
  const child = id === 'child'
  const crowdFight = crowd && check?.d20 === 1
  const crowdSuccess = crowd && check && !crowdFight && checkPassed(check)
  const checkActors = living.flatMap(hero => {
    const difficulty = crowd ? hero.influence : hero.detect
    return difficulty == null ? [] : [{ id: hero.id, name: hero.name, difficulty }]
  })
  const fee = id in settlementFee ? settlementFee[id as keyof typeof settlementFee] : undefined
  const dice = id in settlementDice ? settlementDice[id as keyof typeof settlementDice] : undefined
  const cleanup = id === 'cleanup' && state.locations.find(place => place.id === state.current)?.settlementType === 'city'
  const thieves = id === 'thieves'
  const siege = id === 'siege'
  const stolen = thieves ? heroes.filter(hero => state.party.includes(hero.id))
    .reduce((sum, hero) => sum + Math.floor(((hero.currency ?? 0) % coin.gold) / coin.silver), 0) : 0
  const quiet = id === 'quiet' || id === 'parade' || id === 'cleanup' && !cleanup
  const splitSilver = id === 'fire' || id === 'patrol'
  const needsSelection = fee !== undefined || id === 'healer'
  const candidates = fee === undefined ? living : living.filter(hero => (hero.currency ?? 0) >= fee * coin.silver)
  const actor = candidates.find(hero => hero.id === selected) ?? candidates[0]
  // When the source leaves the target unspecified, use Vagabond's lowest-Luck rule.
  const arrested = id === 'arrest' ? [...living].sort((a, b) => (a.luck ?? 0) - (b.luck ?? 0)
    || state.party.indexOf(a.id) - state.party.indexOf(b.id))[0] : undefined
  const role = fee !== undefined ? t('Quem paga?', 'Who pays?') : t('Quem recebe o tratamento?', 'Who receives treatment?')
  const primary = fee !== undefined ? t('Pagar', 'Pay') + ' ' + fee + ' ' + t('pratas', 'silver')
    : id === 'healer' ? t('Receber tratamento', 'Receive treatment')
      : id === 'arrest' ? t('Registrar a prisão', 'Record the arrest')
        : id === 'outbreak' ? t('Sair do assentamento', 'Leave the settlement')
          : id === 'tavernGame' ? t('Jogar Xry', 'Play Xry')
          : id === 'brawl' ? t('Defender os comerciantes', 'Defend the merchants')
            : collectors ? t('Enfrentar os cobradores', 'Fight the collectors')
              : merchant ? t('Consultar oferta', 'View the offer') : cleanup ? t('Aceitar a limpeza', 'Take on the cleanup') : thieves ? t('Registrar o roubo', 'Record the theft') : siege ? t('Defender a muralha', 'Defend the wall') : t('Continuar', 'Continue')
  return <div className="solo-procedure">
    <div className="solo-procedure-header">
      <h2 id={headingId} tabIndex={-1}>{t(...event.title)}</h2>
      <output aria-label={t('Resultado de procedimento', 'Procedure die result')}>T12 · d100 {event.result}</output>
    </div>
    <p>{t(...event.detail)}</p>
    {thieves && <p className="solo-consequence">{stolen > 0
      ? t(stolen + ' pratas serão debitadas das fichas.', stolen + ' silver will be taken from the sheets.')
      : t('A companhia não carrega moedas de prata.', 'The company is carrying no silver coins.')}</p>}
    {arrested && <p><strong>{arrested.name}</strong> · {t('A guarda levou esta pessoa.', 'The guards took this member.')}</p>}
    {needsSelection && candidates.length > 0 && <label className="field">{role}
      <select value={actor?.id ?? ''} disabled={busy} onChange={e => setSelected(e.currentTarget.value)}>
        {candidates.map(hero => <option key={hero.id} value={hero.id}>{hero.name}
          {fee !== undefined && ' · ' + (hero.currency ?? 0) / coin.silver + ' ' + t('pratas', 'silver')}</option>)}
      </select>
    </label>}
    {fee !== undefined && !candidates.length && <p className="quiet">{t('O saldo da companhia é insuficiente.', 'No company member can cover the fee.')}</p>}
    {child || crowd ? <>
      {checkActors.length > 0 && <CheckDice kind={crowd ? 'settlementInfluence' : 'settlementSearch'} roll={check}
        actors={checkActors} label={crowd ? t('Acalmar · rolar Influência', 'Calm the crowd · roll Influence')
          : t('Procurar · rolar Detecção', 'Search · roll Detect')} onRoll={roll => send({ type: 'checkRoll', roll })} />}
      {crowdFight && <p className="warning">{t('O 1 natural provoca uma briga, se o resultado for registrado.', 'Recording the natural 1 starts a fight.')}</p>}
      <LuckReroll state={state} heroes={heroes} reroll={reroll} />
      <button type="button" className={check ? 'button solo-primary' : 'button'} disabled={busy || !!state.pending?.luckReroll}
        onClick={() => void act({ type: 'settlementChoice', ...(check && { accept: true }),
          ...(child && check && { splitSilver: true }), ...(crowdSuccess && { faces: [roll(10)] }),
          ...(crowdFight && { companySize: living.length }) })}>
        {crowd ? crowdFight ? t('Enfrentar os bandidos', 'Fight the bandits') : crowdSuccess ? t('Rolar recompensa · d10', 'Roll reward · d10')
          : check ? t('Registrar consequência', 'Record consequence') : t('Seguir sem intervir', 'Continue without intervening')
          : check ? t('Concluir busca', 'Finish search') : t('Seguir sem procurar', 'Continue without searching')}
      </button>
    </> : <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy || needsSelection && !actor || id === 'arrest' && !arrested || (id === 'brawl' || collectors || cleanup) && !living.length || siege && !living.some(canFight)}
        onClick={() => void act({ type: 'settlementChoice', accept: quiet ? undefined : true,
          hero: arrested?.id ?? (needsSelection ? actor?.id : undefined), faces: dice?.map(roll),
          ...(splitSilver && { splitSilver: true }), ...((id === 'brawl' || collectors) && { companySize: living.length }) })}>{primary}</button>
      {(fee !== undefined || id === 'tavernGame' || id === 'brawl' || cleanup || siege || merchant && !collectors) && <button type="button" className="button" disabled={busy}
        onClick={() => void act({ type: 'settlementChoice' })}>
        {id === 'tax' ? t('Sair sem pagar', 'Leave without paying') : id === 'brawl' ? t('Seguir sem intervir', 'Continue without intervening')
          : siege ? t('Deixar a defesa à guarnição', 'Leave the defense to the garrison')
            : merchant ? t('Seguir sem negociar', 'Continue without trading') : t('Recusar', 'Decline')}</button>}
    </div>}
  </div>
}

export function SettlementBail({ state, heroes, headingId, send }: Props) {
  const t = useT()
  const [selectedPrisoner, setPrisoner] = useState('')
  const [selectedPayer, setPayer] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const prisoners = settlementPrisoners(state)
  const prisoner = prisoners.includes(selectedPrisoner) ? selectedPrisoner : prisoners[0]
  const payers = heroes.filter(hero => (hero.id === prisoner || state.party.includes(hero.id))
    && (hero.hp ?? 0) > 0 && (hero.currency ?? 0) >= bailSilver * coin.silver)
  const payer = payers.find(hero => hero.id === selectedPayer) ?? payers[0]
  const name = (id: string) => heroes.find(hero => hero.id === id)?.name ?? id

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(...procedures.settlementBail.label)}</h2>
    <p>{t('A guarda exige 10 pratas para soltar cada pessoa presa por engano.', 'The guards demand 10 silver to release each person arrested by mistake.')}</p>
    <label className="field">{t('Quem será solto?', 'Who will be released?')}
      <select value={prisoner ?? ''} disabled={busy} onChange={e => setPrisoner(e.currentTarget.value)}>
        {prisoners.map(id => <option key={id} value={id}>{name(id)}</option>)}
      </select>
    </label>
    {payers.length ? <label className="field">{t('Quem paga?', 'Who pays?')}
      <select value={payer?.id ?? ''} disabled={busy} onChange={e => setPayer(e.currentTarget.value)}>
        {payers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label> : <p className="quiet">{t('Ninguém disponível tem 10 pratas para pagar agora.', 'No one available has 10 silver to pay right now.')}</p>}
    <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy || !prisoner || !payer} onClick={async () => {
        if (saving.current || !prisoner || !payer) return
        saving.current = true
        setBusy(true)
        try { await send({ type: 'settlementBail', prisoner, payer: payer.id }) }
        finally { saving.current = false; setBusy(false) }
      }}>{t('Pagar 10 pratas e soltar', 'Pay 10 silver and release')}</button>
      <button type="button" className="button" disabled={busy} onClick={() => void send({ type: 'cancel' })}>{t('Voltar às ações', 'Back to actions')}</button>
    </div>
  </div>
}
