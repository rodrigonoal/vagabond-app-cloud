import { useState } from 'react'
import { Store } from 'lucide-react'
import { deriveCharacter, type Character } from '@vagabond/domain/character'
import { money, type Decisions } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { InventoryShopCatalog } from '../sheet/InventoryShop'
import { useLanguage, useT } from '../sheet/language'
import type { PartyHero } from './party-save'

const preparationSupplies = ['rations', 'waterskin', 'torch-basic', 'lockpick', 'materials', 'antitoxin', 'potion-healing-i', 'potion-mana-i', 'potion-regeneration-i']

export function TownSupplies({ owner, heroes, change }: {
  owner: number
  heroes: (PartyHero & { sheet: Character })[]
  change: (id: number, patch: Partial<Decisions>) => boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [selected, setSelected] = useState<number>()
  const buyers = heroes.filter(hero => !hero.fallen)
  const buyer = buyers.find(hero => hero.id === selected)
  const name = heroes.find(hero => hero.id === owner)?.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
  return <>
    <button className="inventory-shop-trigger" type="button" aria-haspopup="dialog"
      aria-label={t(`Comprar suprimentos para ${name}`, `Buy supplies for ${name}`)}
      disabled={!buyers.some(hero => hero.id === owner)} onClick={() => setSelected(owner)}>
      <Store size={16} aria-hidden="true" />{t('Loja', 'Shop')}
    </button>
    {buyer && <InventoryShopCatalog state={buyer.choices} sheet={buyer.sheet} stock={preparationSupplies}
      close={() => setSelected(undefined)} change={patch => change(buyer.id, patch)}
      shopper={<label className="field league-buyer">{t('Quem compra e carrega?', 'Who pays and carries?')}
        <select value={buyer.id} onChange={event => setSelected(Number(event.target.value))}>
          {buyers.map(({ id, sheet, choices }) => <option key={id} value={id}>
            {choices.name.trim() || '#' + id} · {t('Carga', 'Load')} {sheet.gear.occupied}/{sheet.gear.capacity}
          </option>)}
        </select>
      </label>}
      preview={(purchase, offer) => {
        if (offer.error) {
          const other = buyers.find(hero => hero !== buyer && !planInventoryPurchase(hero.choices, hero.sheet, purchase).error)
          return <small className="warning">{offer.error === 'funds' ? t('Saldo insuficiente', 'Insufficient funds')
            : offer.error === 'capacity' ? t('Sem espaço', 'No room') : t('Verifique a quantidade', 'Check quantity')}
            {other && t(' · disponível para ', ' · available to ') + (other.choices.name || '#' + other.id)}</small>
        }
        const { sheet, choices } = buyer
        const after = deriveCharacter({ ...choices, ...offer.patch })
        const balance = currentResources(after, offer.patch.tracking).currency
        const carried = (record: Character) => record.gear.lines.filter(line => line.item.id === purchase.id)
          .reduce((sum, line) => sum + line.carried, 0)
        return <small className="league-offer">{t('Na mochila', 'Carried')} {carried(sheet)} → {carried(after)}
          {' · '}{t('Carga', 'Load')} {sheet.gear.occupied} → {after.gear.occupied}/{after.gear.capacity}
          {' · '}{t('Resta', 'Left')} {money(balance, english)}</small>
      }} />}
  </>
}
