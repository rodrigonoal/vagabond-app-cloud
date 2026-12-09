import { useRef, useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { calendar } from './engine'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import { blackMarketAdvance, debtAmount, isDustDealerEncounter, isRoadsideBlackMarket, merchantDice, merchantLot, secondPaymentDay } from './icemark-commerce'

export function IcemarkMerchant({ state, heroes, headingId, send }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const act = async (command: Command) => {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    try { await send(command) } finally { saving.current = false; setBusy(false) }
  }
  const repaying = state.pending?.id === 'repayMarketDebt' && !!state.marketDebt
  const pilgrims = isRoadsideBlackMarket(state)
  const dustDealers = isDustDealerEncounter(state)
  const stock = state.pending?.merchantStock
  const dice = merchantDice(stock)
  const lot = merchantLot(stock)
  const loan = stock?.kind === 'blackMarket' && stock.face === 100
  const loanUnavailable = loan && (state.marketLoanBarred || state.marketDebt)
  const price = repaying ? debtAmount(state.marketDebt!, state.minute) : lot?.silver
  const members = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const payer = members.find(hero => hero.id === selected)
    ?? members.find(hero => (hero.currency ?? 0) >= (price ?? 0) * coin.silver) ?? members[0]
  const canPay = !!payer && (payer.currency ?? 0) >= (price ?? 0) * coin.silver
  const action = repaying ? 'repay' : loan ? 'borrow' : 'buy'
  const title = repaying ? t('Quitar dívida do mercado clandestino', 'Repay the black-market debt')
    : dustDealers ? t('Os vendedores de pó', 'The Dust Dealers')
    : pilgrims ? t('Mercado clandestino dos peregrinos', 'Pilgrims’ black market')
    : stock?.kind === 'alchemist' ? t('Alquimista visitante', 'Visiting alchemist') : t('Mercado clandestino', 'Black market')
  const silver = (amount: number) => t(amount + ' pratas', amount + ' silver')
  return <section className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{title}</h2>
    {pilgrims && <p className="quiet">Icemark · T16 #57 · T20</p>}
    {dustDealers && <p className="quiet">Icemark · T16 #94 · T28</p>}
    {dice && <p>{dice.table === 'T28' ? t('O vendedor oferece pó rúnico. Sorteie o tipo.', 'The merchant offers rune dust. Draw its type.')
      : t('Sorteie a oferta do vendedor.', 'Draw the merchant’s offer.')}</p>}
    {lot && <div className="solo-review">
      <h3>{t(...lot.name)}</h3>
      <p>{t(...lot.description)}</p>
      <strong>{silver(lot.silver)}</strong>
    </div>}
    {loan && <p>{loanUnavailable
      ? t('O credor recusou outro empréstimo.', 'The lender declined another loan.')
      : t('Receba 20 pratas agora e devolva 25 até ' + calendar(secondPaymentDay(state.minute), false) + '.',
        'Receive 20 silver now and repay 25 by ' + calendar(secondPaymentDay(state.minute), true) + '.')}</p>}
    {repaying && <p>{state.marketDebt!.defaulted
      ? t('A dívida venceu. Os cobradores param de aparecer depois do pagamento de 30 pratas.',
        'The debt is overdue. The collectors stop appearing after repayment of 30 silver.')
      : t('Pague 25 pratas até ' + calendar(state.marketDebt!.due, false) + '.',
        'Repay 25 silver by ' + calendar(state.marketDebt!.due, true) + '.')}</p>}
    {!dice && !loanUnavailable && (loan || lot || repaying) && <label className="field">
      {loan ? t('Quem recebe as pratas?', 'Who receives the silver?') : t('Quem paga?', 'Who pays?')}
      <select value={payer?.id ?? ''} disabled={busy} onChange={event => setSelected(event.currentTarget.value)}>
        {!members.length && <option value="">{t('Nenhuma ficha disponível', 'No sheet available')}</option>}
        {members.map(hero => <option key={hero.id} value={hero.id}>{hero.name} · {silver((hero.currency ?? 0) / coin.silver)}</option>)}
      </select>
    </label>}
    {!dice && price !== undefined && !canPay && <p className="quiet">{t('A ficha escolhida precisa ter saldo.', 'The selected sheet needs enough silver.')}</p>}
    <div className="solo-actions">
      {dice ? <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
        const faces = rollQuickDice([{ sides: 10, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
        void act(dice.count === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces })
      }}>{dice.table === 'T28' ? t('Rolar tipo de pó · d100', 'Roll dust type · d100')
        : dice.count === 2 ? t('Rolar oferta · d100', 'Roll offer · d100') : t('Rolar oferta · d10', 'Roll offer · d10')}</button>
        : !loanUnavailable && (loan || lot || repaying) && <button className="button solo-primary" type="button" disabled={busy || !canPay}
          onClick={() => payer && void act({ type: 'merchantDeal', action, hero: payer.id })}>
          {loan ? t('Aceitar empréstimo', 'Take the loan') + ' · ' + silver(blackMarketAdvance)
            : (repaying ? t('Pagar dívida', 'Repay the debt') : t('Comprar', 'Buy')) + ' · ' + silver(price!)}
        </button>}
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'merchantDeal', action: 'leave' })}>
        {(pilgrims || dustDealers) ? t('Seguir viagem', 'Continue traveling') : t('Voltar às ações', 'Back to actions')}
      </button>
    </div>
  </section>
}
