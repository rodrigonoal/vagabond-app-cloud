import { Plate } from './Plate'
import { Toast } from './Toast'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Plus, Store } from 'lucide-react'
import { metals } from '@vagabond/rulebook/gear'
import { money } from '@vagabond/domain/choices'
import { defaultPurchaseMaterialValue, itemCatalog, unmeasuredRelics, itemKey, metalById, outsideInventory, purchasePrice, valuedSupplySlots } from '@vagabond/domain/gear'
import { planCustomInventoryChange, planInventoryPurchase, planLootReceipt, planStartingInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { contains, QuantityField, SelectField } from './controls'
import { EquipmentReference, groupedSlotLabel } from './EquipmentReference'
import { InventoryCustomItemForm } from './InventoryRecords'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { shopCategories, shopCategory } from './shop-categories'
import { SupplyLotField, supplyLotValue } from './SupplyLotField'

export function InventoryShop(props: Omit<SheetProps, 'change'> & {
  change: (patch: Partial<SheetProps['state']>) => void | boolean | Promise<boolean>
  creation?: boolean; receive?: boolean; stock?: readonly string[]; label?: string
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return <>
    <button className="inventory-shop-trigger" type="button" aria-haspopup="dialog"
      aria-label={props.label ?? (props.receive ? t('+ Item', '+ Item') : undefined)} onClick={() => setOpen(true)}>
      {props.receive ? <><Plus size={16} aria-hidden="true" />{t('Item', 'Item')}</>
        : <><Store size={16} aria-hidden="true" />{t('Loja', 'Shop')}</>}
    </button>
    {open && <InventoryShopCatalog {...props} close={() => setOpen(false)} />}
  </>
}

function InventoryShopCatalog({ state, sheet, change, close, title, shopper, creation = false, receive = false, stock }: Omit<SheetProps, 'change'> & {
  change: (patch: Parameters<SheetProps['change']>[0]) => void | boolean | Promise<boolean>
  close: () => void; title?: string; shopper?: ReactNode; creation?: boolean; receive?: boolean; stock?: readonly string[]
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [category, setCategory] = useState('')
  const custom = receive && category === 'custom'
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState('')
  const [metal, setMetal] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [affordable, setAffordable] = useState(false)
  const processing = useRef(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; message: string } | null>(null)
  const currency = creation ? sheet.gear.balance : currentResources(sheet, state.tracking).currency
  const categoryLabels = shopCategories(t)
  const words = query.trim().split(/\s+/).filter(Boolean)
  const catalog = receive ? [...itemCatalog, ...unmeasuredRelics] : itemCatalog
  const availableItems = stock ? catalog.filter(({ id }) => stock.includes(id)) : catalog
  const stockedCategories = stock ? new Set<string>(availableItems.map(shopCategory)) : undefined
  const items = availableItems.filter((item) => (creation || !item.service) && (!category || category === shopCategory(item))
    && words.every((word) => contains(`${item.name} ${item.original} ${displayName(language, item)}`, word))
    && (!affordable || item.id === expanded || (item.id === 'materials' ? 1 : purchasePrice({ id: item.id, quantity: 1 }, state.rulings) ?? Infinity) <= currency))
    .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), language))
  const errors = {
    price: t('Preço de compra indisponível.', 'Purchase price unavailable.'),
    funds: t('Saldo insuficiente.', 'Insufficient funds.'),
    invalid: receive ? t('Confira o item e as quantidades.', 'Check the item and quantities.') : t('Confira a quantidade da compra.', 'Check the purchase quantity.'),
    capacity: receive ? t('Espaços insuficientes na carga.', 'Not enough carrying slots.') : t('Carga insuficiente para essa compra.', 'Not enough carrying capacity for this purchase.'),
    'unknown-load': receive ? t('Não foi possível calcular a carga após esta alteração.', 'Could not calculate the load after this change.')
      : t('Não foi possível calcular a carga para esta compra.', 'Could not calculate the load for this purchase.'),
  }
  const record = async (result: { error: keyof typeof errors; patch?: undefined }
    | { error?: undefined; patch: Partial<SheetProps['state']> }, summary: string) => {
    if (processing.current) return false
    if (result.error) {
      setFeedback({ tone: 'error', message: errors[result.error] })
      return false
    }
    processing.current = true
    setSaving(true)
    try {
      const saved = await change(result.patch)
      if (saved === false) {
        setFeedback({ tone: 'error', message: receive ? t('Falha ao adicionar o item. Tente novamente.', 'Could not add the item. Try again.')
          : t('Falha ao salvar a compra. Confira a ficha e tente novamente.', 'Purchase save failed. Check the sheet and try again.') })
        return false
      }
      setFeedback({ tone: 'success', message: `${receive ? t('Item adicionado', 'Item added') : t('Compra registrada', 'Purchased')} · ${summary}` })
      return true
    } finally {
      processing.current = false
      setSaving(false)
    }
  }
  const setRuling = (key: string, value: string) => {
    change({ rulings: { ...state.rulings, [key]: value } })
    setFeedback(null)
  }
  return <PlayDialog title={title ?? (receive ? t('Adicionar item', 'Add item') : t('Loja', 'Shop'))} open onClose={close} wide className="inventory-shop-dialog" footer={<>
    {feedback && <Toast role="status" severity={feedback.tone} onDismiss={() => setFeedback(null)}>{feedback.message}</Toast>}
    <Button type="button" variant="contained" onClick={close}>{t('Concluir', 'Done')}</Button>
  </>}>
    <aside className="shop-pack">
      <Plate id="shop" />
      <h3>{t('Na mochila', 'Backpack')}</h3>
      <ul>{sheet.gear.inventoryLines.filter(line => line.carried > 0).map(line =>
        <li key={line.key}>{displayName(language, line.item)} <strong>× {line.carried}</strong></li>)}</ul>
      <p>{t('Capacidade', 'Capacity')} · {sheet.gear.capacity ?? '—'}</p>
    </aside>
    <div className="inventory-shop-toolbar">
      {shopper}
      {!custom && <label className="field">{t('Buscar itens', 'Search items')}<input type="search" value={query} onChange={(event) => {
        setQuery(event.target.value)
        setFeedback(null)
      }} /></label>}
      <div className="inventory-shop-filters" role="group" aria-label={receive ? t('Categorias de itens', 'Item categories') : t('Categorias da loja', 'Shop categories')}>
        {Object.entries({ '': t('Todos', 'All'), ...categoryLabels, ...(receive && { custom: t('Personalizado', 'Custom') }) })
          .filter(([id]) => !stockedCategories || !id || stockedCategories.has(id) || id === 'custom')
          .map(([id, label]) => <button key={id} type="button" aria-pressed={id === category}
            onClick={() => { setCategory(id); setFeedback(null) }}>{label}</button>)}
      </div>
      {creation && <label className="check-field"><input type="checkbox" checked={affordable}
        onChange={(event) => { setAffordable(event.target.checked); setFeedback(null) }} />{t('Apenas dentro do saldo', 'Within budget only')}</label>}
      {!receive && <p className="inventory-shop-balance">{t('Saldo', 'Balance')} <strong>{money(currency, english)}</strong></p>}
    </div>
    {custom ? <InventoryCustomItemForm saving={saving}
      save={(item) => record(planCustomInventoryChange(state, sheet, item), `${item.quantity} × ${item.name.trim()}`)} />
    : items.length > 0 ? <ul className="inventory-shop-list">
      {items.map((item) => {
        const selected = item.id === expanded
        const name = displayName(language, item)
        const supply = item.id === 'materials'
        const handful = item.id === 'ingredients'
        const purchase = { id: item.id, quantity: selected && !supply ? Number(quantity) : 1, metal: selected && metal ? metal : undefined,
          materialValue: supply ? supplyLotValue(selected ? quantity : '1') : defaultPurchaseMaterialValue(item.id) }
        const ruleKey = itemKey(purchase)
        const metalNeedsConfirmation = Boolean(purchase.metal && item.metal === 'table' && state.rulings[`metal-${ruleKey}`] !== 'confirmed')
        const validReceipt = Number.isSafeInteger(purchase.quantity) && purchase.quantity >= 1
          && (!supply || purchase.materialValue !== undefined) && !metalNeedsConfirmation
        const unit = purchasePrice(purchase, state.rulings)
        const total = unit === null ? null : purchase.quantity * unit
        const price = total !== null && Number.isSafeInteger(total) && Number.isSafeInteger(purchase.quantity)
          && purchase.quantity >= 1 ? money(total, english) : null
        const slots = supply || handful ? price === null || total === null ? null : valuedSupplySlots(total) : item.transport ?? (outsideInventory(item) ? null : item.slots)
        const slotLabel = slots === null ? null : slots === 0 && !supply && !handful
          ? groupedSlotLabel(t)
          : `${slots.toLocaleString(language)} ${slots === 1 ? t('espaço', 'slot') : t('espaços', 'slots')}`
        const armor = item.armor && t('Armadura ' + item.armor.rating + ' · Força ' + item.armor.might, 'Armor ' + item.armor.rating + ' · Might ' + item.armor.might)
        const metadata = [categoryLabels[shopCategory(item)], slotLabel, armor,
          item.travelSpeed === undefined ? null : `${formatTravelDistance(item.travelSpeed, english)}/${t('jornada', 'shift')}`].filter(Boolean).join(' · ')
        const balance = !receive && price && total !== null ? currency - total : null
        return <li key={item.id} data-item-id={item.id} data-inspecting={selected || undefined}>
          <div className="inventory-shop-row">
            <button type="button" className="inventory-shop-item" aria-expanded={selected} onClick={() => {
              setExpanded(selected ? '' : item.id)
              setMetal('')
              setQuantity('1')
              setFeedback(null)
            }}><strong>{name}</strong><small>{metadata}</small>
              {item.armor && (sheet.attributes.might ?? Infinity) < item.armor.might && <small className="warning">
                {t('Vestir deixa este personagem Contido.', 'Wearing it Restrains this character.')}</small>}</button>
            <div className="inventory-shop-purchase">
              {!receive && <span>{price ?? (supply ? t('Informe um valor válido', 'Enter a valid value') : unit === null ? t('Preço a definir', 'Price to confirm') : '—')}</span>}
              <button type="button" className="inventory-shop-buy" aria-label={receive ? t(`Adicionar ${name}`, `Add ${name}`) : t(`Comprar ${name}`, `Buy ${name}`)}
                disabled={saving || (receive ? !validReceipt : price === null || total === null || total > currency)} onClick={() => {
                  const result = receive ? planLootReceipt(state, sheet, purchase)
                    : creation ? planStartingInventoryPurchase(state, sheet, purchase) : planInventoryPurchase(state, sheet, purchase)
                  void record(result, supply && price ? `${price} · ${name}` : `${purchase.quantity} × ${name}`)
                }}>{receive ? t('Adicionar', 'Add') : t('Comprar', 'Buy')}</button>
            </div>
          </div>
          {selected && <div className="inventory-shop-options">
            <h3>{name}</h3>
            {balance !== null && <p className="shop-balance-after" data-short={balance < 0 || undefined} aria-live="polite">
              {balance < 0 ? t('Faltam', 'Short by') : t('Saldo após a compra', 'Balance after purchase')}
              {' · '}<strong>{money(Math.abs(balance), english)}</strong>
            </p>}
            <EquipmentReference item={item} metal={metalById.get(metal)} />
            {item.metal && <SelectField id="shop-metal" label={t('Metal', 'Metal')} value={metal}
              options={metals.map((entry) => ({ id: entry.id, name: displayName(language, entry) }))}
              blank={t('Comum', 'Mundane')} onChange={setMetal} />}
            {metal && item.metal === 'table' && <SelectField id="shop-metal-ruling"
              label={t('Variante metálica · decisão da mesa', 'Metal variant · GM ruling')}
              value={state.rulings[`metal-${ruleKey}`] ?? ''}
              options={[{ id: 'confirmed', name: t('Variante confirmada', 'Variant confirmed') }]}
              onChange={(value) => setRuling(`metal-${ruleKey}`, value)} />}
            {supply ? <SupplyLotField value={quantity} onChange={setQuantity} />
              : <QuantityField label={handful ? t('Punhados', 'Handfuls') : t('Quantidade', 'Quantity')} min={1} value={quantity} onChange={setQuantity} />}
          </div>}
        </li>
      })}
    </ul> : <p role="status">{t('Nenhum item encontrado.', 'No items found.')}</p>}
  </PlayDialog>
}
