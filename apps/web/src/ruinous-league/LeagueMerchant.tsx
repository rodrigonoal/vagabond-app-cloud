import { useState } from 'react'
import Button from '@mui/material/Button'
import { money } from '@vagabond/domain/choices'
import { itemById, metalById, purchasePrice } from '@vagabond/domain/gear'
import { planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { displayName, useLanguage, useT } from '../sheet/language'
import { explorationActorAt } from './exploration-access'
import { merchantSaleOffers } from './exploration-merchants'
import type { ExplorationMerchant, MerchantCommand } from './exploration-merchants'
import { stockItemKey } from './expedition-stock'
import type { PartySave } from './party-save'

export function LeagueMerchant({ merchant, name, party, active, submit }: {
  merchant: ExplorationMerchant; name: string; party: PartySave; active: number; submit: (command: MerchantCommand) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const price = (amount: number) => money(amount, language === 'en')
  const [picked, setPicked] = useState('')
  const [offered, setOffered] = useState('')
  const buyer = explorationActorAt(party, merchant.token, active)
  const choices = buyer?.hero.choices
  const item = merchant.stock.find((entry) => stockItemKey(entry) === picked) ?? merchant.stock[0]
  const purchase = item && buyer ? planInventoryPurchase(buyer.hero.choices, buyer.sheet, { ...item, quantity: 1 }) : undefined
  const sales = buyer ? merchantSaleOffers(buyer.hero.choices, buyer.sheet) : []
  const sale = sales.find(({ line }) => line.key === offered)
  const issue = purchase?.error === 'funds' ? t('Saldo insuficiente.', 'Insufficient funds.')
    : purchase?.error === 'capacity' ? t('A carga do herói está cheia.', 'The Hero cannot carry this much.')
      : purchase?.error ? t('Este item está indisponível para o herói.', 'This item is unavailable to the Hero.') : undefined
  const heading = name.trim() || t('Comerciante', 'Merchant')
  return <section className="league-combat-controls" aria-label={heading}>
    <h3>{heading}</h3>
    {!buyer ? <p>{t('Aproxime o herói para negociar.', 'Move the Hero closer to trade.')}</p> : <>
      <p>{t('Saldo', 'Balance')} · {price(currentResources(buyer.sheet, buyer.hero.choices.tracking).currency)}</p>
      {!!merchant.unresolved?.length && <p role="status">
        {t('Mercadorias ainda indisponíveis no inventário', 'Wares not yet available in the inventory')} · {merchant.unresolved.join(', ')}
      </p>}
      {item ? <>
        <label className="field">{t('Item para comprar', 'Item to buy')}
          <select value={stockItemKey(item)} onChange={(event) => setPicked(event.target.value)}>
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
        {issue && <p role="status">{issue}</p>}
        <Button variant="contained" disabled={!purchase?.patch} onClick={() =>
          submit({ kind: 'merchant-buy', token: merchant.token, hero: active, item: stockItemKey(item) })}>
          {t('Comprar uma unidade', 'Buy one')}</Button>
      </> : <p>{t('Estoque vazio.', 'Out of stock.')}</p>}
      {sales.length > 0 && <>
        <label className="field">{t('Item para vender', 'Item to sell')}
          <select value={sale?.line.key ?? ''} onChange={(event) => setOffered(event.target.value)}>
            <option value="">{t('Escolher item', 'Choose item')}</option>
            {sales.map(({ line, offer }) => <option key={line.key} value={line.key}>
              {displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`} · {price(offer)}
            </option>)}
          </select>
        </label>
        <Button variant="outlined" disabled={!sale} onClick={() => {
          if (sale && submit({ kind: 'merchant-sell', token: merchant.token, hero: active, item: sale.line.key })) setOffered('')
        }}>{t('Vender uma unidade', 'Sell one')}</Button>
      </>}
    </>}
  </section>
}
