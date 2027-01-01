import { useState } from 'react'
import { Store } from 'lucide-react'
import { deriveCharacter, type Character } from '@vagabond/domain/character'
import { money, type Decisions } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { InventoryShopCatalog } from '../sheet/InventoryShop'
import { displayName, useLanguage, useT } from '../sheet/language'
import { itemById, purchasePrice } from '@vagabond/domain/gear'
import { PotionEffect } from './LeagueRecovery'
import { planSharedPurchase } from './party-transfer'
import type { PartyHero, PartySave } from './party-save'

const preparationSupplies = ['rations', 'waterskin', 'torch-basic', 'lockpick', 'materials', 'antitoxin', 'potion-healing-i', 'potion-mana-i', 'potion-regeneration-i']

export function TownSupplies({ owner, party, save, heroes, change, prepare }: {
  owner: number
  prepare: (id: number) => void
  party: PartySave
  save: (party: PartySave) => boolean
  heroes: (PartyHero & { sheet: Character })[]
  change: (id: number, patch: Partial<Decisions>) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [selected, setSelected] = useState<number>()
  const [purchasedBy, setPurchasedBy] = useState<number>()
  const [donor, setDonor] = useState<number>()
  const buyers = heroes.filter(hero => !hero.fallen)
  const buyer = buyers.find(hero => hero.id === selected)
  const funds = (hero: typeof heroes[number]) => currentResources(hero.sheet, hero.choices.tracking).currency
  const contributors = (gap: number) => buyers.filter(hero => hero !== buyer && funds(hero) >= gap)
  const name = heroes.find(hero => hero.id === owner)?.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
  return <>
    <button className="inventory-shop-trigger" type="button" aria-haspopup="dialog"
      aria-label={t(`Comprar suprimentos para ${name}`, `Buy supplies for ${name}`)}
      disabled={!buyers.some(hero => hero.id === owner)} onClick={() => { setPurchasedBy(undefined); setSelected(owner) }}>
      <Store size={16} aria-hidden="true" />{t('Loja', 'Shop')}
    </button>
    {buyer && <InventoryShopCatalog state={buyer.choices} sheet={buyer.sheet} stock={preparationSupplies}
      close={() => {
        setSelected(undefined)
        // Let the modal restore focus before moving to the last actual buyer.
        if (purchasedBy !== undefined && purchasedBy !== owner) requestAnimationFrame(() => prepare(purchasedBy))
      }} change={patch => {
        if (!change(buyer.id, patch)) return false
        setPurchasedBy(buyer.id)
        return true
      }}
      shopper={<label className="field league-buyer">{t('Quem compra e carrega?', 'Who pays and carries?')}
        <select value={buyer.id} onChange={event => setSelected(Number(event.target.value))}>
          {buyers.map(({ id, sheet, choices }) => <option key={id} value={id}>
            {choices.name.trim() || '#' + id} · {t('Carga', 'Load')} {sheet.gear.occupied}/{sheet.gear.capacity}
          </option>)}
        </select>
      </label>}
      funding={(purchase, gap, purchased) => {
        const candidates = contributors(gap)
        const payer = candidates.find(hero => hero.id === donor) ?? candidates[0]
        if (!payer) return null
        const plan = planSharedPurchase(party, buyer.id, payer.id, purchase)
        if (!plan?.party) return plan?.error === 'capacity' && <p>{t('Sem espaço', 'No room')}</p>
        const label = (hero: typeof payer) => hero.choices.name || '#' + hero.id
        const cost = money(plan.shortfall, english)
        return <div className="league-funding">
          <label className="field league-buyer">{t('Completar com', 'Cover the difference with')}
            <select value={payer.id} onChange={event => setDonor(Number(event.target.value))}>
              {candidates.map(hero => <option key={hero.id} value={hero.id}>{label(hero)} · {money(funds(hero), english)} → {money(funds(hero) - gap, english)}</option>)}
            </select>
          </label>
          <small>{label(buyer)} · {money(funds(buyer), english)} → {money(0, english)}
            {' · '}{t('Carga', 'Load')} {buyer.sheet.gear.occupied} → {plan.sheet.gear.occupied}/{plan.sheet.gear.capacity}</small>
          <button type="button" onClick={() => {
            if (!save(plan.party)) return
            setPurchasedBy(buyer.id)
            purchased(label(buyer) + ' · ' + t('Compra registrada', 'Purchased') + ' · '
              + purchase.quantity + ' × ' + displayName(language, itemById.get(purchase.id)!) + ' · ' + label(payer) + ' −' + cost)
          }}>{t('Comprar com', 'Buy with')} {cost} {t('de', 'from')} {label(payer)}</button>
        </div>
      }}
      preview={(purchase, offer) => {
        const effect = <PotionEffect id={purchase.id} sheet={buyer.sheet} />
        if (offer.error) {
          const gap = offer.error === 'funds' ? (purchasePrice(purchase, buyer.choices.rulings) ?? 0) * purchase.quantity - funds(buyer) : 0
          const other = buyers.find(hero => hero !== buyer && !planInventoryPurchase(hero.choices, hero.sheet, purchase).error)
          return <>{effect}<small className="warning">{offer.error === 'funds'
            ? t('Faltam ', 'Short by ') + money(gap, english) + (contributors(gap).length ? t(' · Ver ajuda do grupo', ' · See party funds') : '')
            : offer.error === 'capacity' ? t('Sem espaço', 'No room') : t('Verifique a quantidade', 'Check quantity')}
            {other && t(' · disponível para ', ' · available to ') + (other.choices.name || '#' + other.id)}</small></>
        }
        const { sheet, choices } = buyer
        const after = deriveCharacter({ ...choices, ...offer.patch })
        const balance = currentResources(after, offer.patch.tracking).currency
        const carried = (record: Character) => record.gear.lines.filter(line => line.item.id === purchase.id)
          .reduce((sum, line) => sum + line.carried, 0)
        return <>{effect}<small className="league-offer">{t('Na mochila', 'Carried')} {carried(sheet)} → {carried(after)}
          {' · '}{t('Carga', 'Load')} {sheet.gear.occupied} → {after.gear.occupied}/{after.gear.capacity}
          {' · '}{t('Resta', 'Left')} {money(balance, english)}</small></>
      }} />}
  </>
}
