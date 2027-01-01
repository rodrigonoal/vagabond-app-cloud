import { PotionEffect } from './LeagueRecovery'
import { StudyRoll } from './StudyRoll'
import { useLayoutEffect, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import { money } from '@vagabond/domain/choices'
import { itemById, metalById, purchasePrice } from '@vagabond/domain/gear'
import { planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { DiceResults } from '../sheet/DiceResults'
import { displayName, useLanguage, useT } from '../sheet/language'
import { explorationActorAt } from './exploration-access'
import { merchantSaleOffers, pickpocketProfile } from './exploration-merchants'
import type { ExplorationMerchant, MerchantCommand } from './exploration-merchants'
import { stockItemKey } from './expedition-stock'
import type { PartySave } from './party-save'

export function LeagueMerchant({ merchant, name, party, active, submit }: {
  merchant: ExplorationMerchant; name: string; party: PartySave; active: number; submit: (command: MerchantCommand) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const price = (amount: number) => money(amount, language === 'en')
  const [picked, setPicked] = useState<string>()
  const [receipt, setReceipt] = useState<{ item: string; delta: number }>()
  const feedback = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    if (receipt) feedback.current?.scrollIntoView({ block: 'nearest' })
  }, [receipt])
  const [offered, setOffered] = useState('')
  const buyer = explorationActorAt(party, merchant.token, active)
  const choices = buyer?.hero.choices
  const item = picked === undefined ? merchant.stock[0] : merchant.stock.find(entry => stockItemKey(entry) === picked)
  const purchase = item && buyer ? planInventoryPurchase(buyer.hero.choices, buyer.sheet, { ...item, quantity: 1 }) : undefined
  const currency = buyer && currentResources(buyer.sheet, buyer.hero.choices.tracking).currency
  const projected = purchase?.patch && buyer && deriveCharacter({ ...buyer.hero.choices, ...purchase.patch }).gear
  const nextCurrency = purchase?.patch?.tracking?.currency
  const sales = buyer ? merchantSaleOffers(buyer.hero.choices, buyer.sheet) : []
  const sale = sales.find(({ line }) => line.key === offered)
  const issue = purchase?.error === 'funds' ? t('Saldo insuficiente.', 'Insufficient funds.')
    : purchase?.error === 'capacity' ? t('A carga do herói está cheia.', 'The Hero cannot carry this much.')
      : purchase?.error ? t('Este item está indisponível para o herói.', 'This item is unavailable to the Hero.') : undefined
  const heading = name.trim() || t('Comerciante', 'Merchant')
  const pending = party.exploration?.pickpocket
  const theft = item && pickpocketProfile(party, pending ?? { token: merchant.token, hero: active, item: stockItemKey(item) })
  const check = pending?.check
  const critical = check?.groups[0].dice[0][0] === 20
  const roll = check?.groups[0]
  const passed = roll && theft && (critical || edgedTotal(roll.dice[0], roll.edge, 0) >= theft.difficulty)
  const feedbackLine = receipt && buyer && <p role="status" ref={feedback} className="league-receipt">{buyer.hero.choices.name} · {receipt.delta < 0
    ? t('Comprou', 'Bought') : t('Vendeu', 'Sold')} {receipt.item} · {receipt.delta < 0 ? '−' : '+'}{price(Math.abs(receipt.delta))}
    <br />{t('Saldo', 'Balance')} {price(currency!)} · {t('Carga', 'Load')} {buyer.sheet.gear.occupied ?? '—'}/{buyer.sheet.gear.capacity ?? '—'}</p>
  return <section className="league-combat-controls" aria-label={heading}>
    <h3>{heading}</h3>
    {merchant.theft === 'caught' ? <p role="status">{t('O comerciante flagrou a tentativa e se recusa a negociar.',
      'The merchant caught the attempt and refuses to trade.')}</p>
    : pending && theft ? <>
      <p>{displayName(language, itemById.get(theft.stock.id)!)} · {t('Acuidade', 'Finesse')} {theft.difficulty} · {t('1 Cena', '1 Scene')}</p>
      {theft.edge < 0 && <p>{t('Desvantagem', 'Hinder')}</p>}
      {check ? <><DiceResults result={check} />
        <p role="status">{passed ? t('Sucesso · o item vai para a carga.', 'Success · the item goes in your pack.')
          : t('Falha · o mercador vai encerrar a negociação.', 'Failure · the merchant will stop trading.')}</p>
      </> : <p>{t('Uma falha encerra a negociação com este mercador.', 'Failure ends trade with this merchant.')}</p>}
      <div className="league-party-actions">
        {check ? <>
          <Button disabled={!theft.luck} onClick={() => submit({ kind: 'pickpocket-roll', choice: 'reroll-d20' })}>
            {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
          {check.groups[0].edge && <Button disabled={!theft.luck} onClick={() => submit({ kind: 'pickpocket-roll', choice: 'reroll-d6' })}>
            {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
          <Button variant="contained" onClick={() => submit({ kind: 'pickpocket-confirm', ...(critical && { takeLuck: true as const }) })}>
            {critical ? t('Confirmar e ganhar 1 Sorte', 'Confirm and gain 1 Luck') : t('Confirmar furto', 'Confirm pickpocketing')}</Button>
        </> : <>
          <Button variant="contained" onClick={() => submit({ kind: 'pickpocket-roll', choice: 'roll' })}>
            {t('Rolar Acuidade', 'Roll Finesse')}</Button>
          <StudyRoll hero={theft.hero} edge={theft.edge} roll={() => submit({ kind: 'pickpocket-roll', choice: 'study' })} />
          <Button disabled={!theft.luck} onClick={() => submit({ kind: 'pickpocket-roll', choice: 'favor' })}>
            {theft.edge < 0 ? t('Reduzir Desvantagem · 1 Sorte', 'Reduce Hinder · 1 Luck')
              : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>
          <Button onClick={() => submit({ kind: 'pickpocket-cancel' })}>{t('Cancelar', 'Cancel')}</Button>
        </>}
      </div>
    </> : !buyer ? <p>{t('Aproxime o herói para negociar.', 'Move the Hero closer to trade.')}</p> : <>
      {merchant.theft === 'stolen' && <p role="status">{t('O item foi guardado sem o comerciante perceber.',
        'The item was pocketed without the merchant noticing.')}</p>}
      {receipt && receipt.delta < 0 ? feedbackLine : <p>{buyer.hero.choices.name} · {t('Saldo', 'Balance')} {price(currency!)} · {t('Carga', 'Load')} {buyer.sheet.gear.occupied ?? '—'}/{buyer.sheet.gear.capacity ?? '—'}</p>}
      {!!merchant.unresolved?.length && <p role="status">
        {t('Mercadorias ainda indisponíveis no inventário', 'Wares not yet available in the inventory')} · {merchant.unresolved.join(', ')}
      </p>}
      {merchant.stock.length ? <>
        <label className="field">{t('Item para comprar', 'Item to buy')}
          <select value={item ? stockItemKey(item) : ''} onChange={(event) => { setPicked(event.target.value); setReceipt(undefined) }}>
            {!item && <option value="">{t('Escolher item', 'Choose item')}</option>}
            {merchant.stock.map((entry) => {
              const metal = entry.metal && metalById.get(entry.metal)
              const cost = purchasePrice(entry, choices?.rulings)
              return <option key={stockItemKey(entry)} value={stockItemKey(entry)}>
                {displayName(language, itemById.get(entry.id)!)}{metal && ` · ${displayName(language, metal)}`} · ×{entry.quantity}
                {cost !== null && ` · ${price(cost)}`}
              </option>
            })}
          </select>
        </label>
        {item && <PotionEffect id={item.id} sheet={buyer.sheet} />}
        {issue && <p role="status">{issue}</p>}
        {item && projected && nextCurrency !== undefined && <p className="quiet">{t('Após a compra', 'After purchase')} · {price(nextCurrency)}
          {' · '}{t('Carga', 'Load')} {projected.occupied ?? '—'}/{projected.capacity ?? '—'}</p>}
        <Button variant="contained" disabled={!purchase?.patch} onClick={() => {
          if (item && currency !== undefined && nextCurrency !== undefined
            && submit({ kind: 'merchant-buy', token: merchant.token, hero: active, item: stockItemKey(item) })) {
            setReceipt({ item: displayName(language, itemById.get(item.id)!), delta: nextCurrency - currency })
            setPicked(item.quantity === 1 ? '' : stockItemKey(item))
            setOffered('')
          }
        }}>
          {t('Comprar uma unidade', 'Buy one')}</Button>
        {item && theft && <Button variant="outlined" onClick={() => {
          setReceipt(undefined)
          setPicked(stockItemKey(item))
          submit({ kind: 'pickpocket-start', token: merchant.token, hero: active, item: stockItemKey(item) })
        }}>
          {t('Furtar uma unidade', 'Pickpocket one')}</Button>}
      </> : <p>{t('Estoque vazio.', 'Out of stock.')}</p>}
      {sales.length > 0 && <>
        <label className="field">{t('Item para vender', 'Item to sell')}
          <select value={sale?.line.key ?? ''} onChange={(event) => { setOffered(event.target.value); setReceipt(undefined) }}>
            <option value="">{t('Escolher item', 'Choose item')}</option>
            {sales.map(({ line, offer }) => <option key={line.key} value={line.key}>
              {displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`} · {price(offer)}
            </option>)}
          </select>
        </label>
        {sale && <span className="quiet">{t('Após a venda', 'After sale')} · {price(currency! + sale.offer)}</span>}
        <Button variant="outlined" disabled={!sale} onClick={() => {
          if (sale && submit({ kind: 'merchant-sell', token: merchant.token, hero: active, item: sale.line.key })) {
            setReceipt({ item: displayName(language, sale.line.item), delta: sale.offer })
            setOffered('')
            setPicked('')
          }
        }}>{t('Vender uma unidade', 'Sell one')}</Button>
      </>}
      {receipt && receipt.delta >= 0 && feedbackLine}
    </>}
  </section>
}
