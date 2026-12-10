import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Menu, Minus, Plus } from 'lucide-react'
import { coin, money } from '@vagabond/domain/choices'
import { itemCatalog, purchasePrice } from '@vagabond/domain/gear'
import { planMerchantTransmutation, transmutationValue } from '@vagabond/domain/sheet-inventory'
import { contains } from './controls'
import { gmCompactQuery } from './gm-compact'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { shopCategories, shopCategory } from './shop-categories'

export function MerchantTransmutation({ state, sheet, change, close, complete }: SheetProps & {
  close: () => void; complete: (name: string) => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const compact = useMediaQuery(gmCompactQuery)
  const [side, setSide] = useState<'deposit' | 'result'>('deposit')
  const [inventoryQuery, setInventoryQuery] = useState('')
  const [catalogQuery, setCatalogQuery] = useState('')
  const [categoryAnchor, setCategoryAnchor] = useState<HTMLButtonElement | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [output, setOutput] = useState('')
  const value = (amount: number) => money(amount, language === 'en')
  const { gear } = sheet
  const equippedKeys = new Set([gear.wornArmor?.key, gear.wornClothing?.key, gear.wornBackpack?.key,
    gear.heldFocus?.line.key, gear.heldInstrument?.line.key, ...gear.equipped.map(({ line }) => line.key)])
  const deposits = sheet.gear.inventoryLines.flatMap((line) => {
    if (line.item.relic) return []
    const price = transmutationValue(line, 1, state.rulings)
    if (price === null) return []
    const name = [displayName(language, line.item), line.metal && displayName(language, line.metal),
      line.materialValue && value(line.materialValue)].filter(Boolean).join(' · ')
    const quantity = quantities[line.key] ?? 0
    const amount = quantity === 0 ? 0 : transmutationValue(line, quantity, state.rulings)
    return [{ line, name, quantity, amount, price }]
  }).sort((a, b) => a.name.localeCompare(b.name, language))
  const total = deposits.reduce((sum, { amount }) => sum + (amount ?? 0), 0)
  const selected = deposits.filter(({ quantity }) => quantity > 0).map(({ line, quantity }) => ({ key: line.key, quantity }))
  const valid = Number.isSafeInteger(total) && deposits.every(({ amount }) => amount !== null)
  const options = valid && selected.length ? itemCatalog.flatMap((item) => {
    if (item.service) return []
    const price = purchasePrice({ id: item.id, quantity: 1 }, state.rulings)
    return price === null || price > total ? [] : [{ id: item.id, name: displayName(language, item), price, category: shopCategory(item),
      hint: `${item.id === 'ingredients' ? `${t('1 punhado', '1 handful')} · ` : ''}${value(price)}${price > coin.gold ? ` · ${t('1 Sorte', '1 Luck')}` : ''}` }]
  }).sort((a, b) => a.name.localeCompare(b.name, language)) : []
  const result = options.find(({ id }) => id === output)
  const shownDeposits = deposits.filter(({ name }) => contains(name, inventoryQuery))
  const shownOptions = options.filter(({ name, category }) => (!categories.length || categories.includes(category)) && contains(name, catalogQuery))
  const categoryLabel = t('Filtrar por categoria', 'Filter by category')
  const depositLabel = t('Depositar', 'Deposit')
  const resultLabel = t('Escolher resultado', 'Choose result')
  const plan = result && planMerchantTransmutation(state, sheet, selected, result.id)
  const errors = {
    invalid: t('Confira os itens e as quantidades depositadas.', 'Check the deposited items and quantities.'),
    price: t('O item escolhido não tem preço confirmado.', 'The selected item has no confirmed price.'),
    value: t('O item escolhido vale mais que o total depositado.', 'The selected item is worth more than the total deposited.'),
    luck: t('Você precisa de 1 ponto de Sorte para criar este item.', 'You need 1 Luck to create this item.'),
    capacity: t('O item escolhido não cabe na carga após a troca.', 'The selected item does not fit after the exchange.'),
    'unknown-load': t('Não foi possível calcular a carga para esta troca.', 'Could not calculate the load for this exchange.'),
  }
  return <PlayDialog title={t('Transmutação Mercantil', 'Gold Sink')} open wide className="merchant-dialog" onClose={close} footer={<>
    <div className="merchant-summary">
      <p role="status">{t('Valor depositado', 'Deposited value')}: <strong>{valid ? value(total) : '—'}</strong>
        {result && <> → <strong>{result.name} · {value(result.price)}</strong></>}</p>
      {result && (result.price < total || result.price > coin.gold) && <small className="quiet">
        {[result.price < total && t('Sem troco', 'No change'), result.price > coin.gold && t('Custa 1 Sorte', 'Costs 1 Luck')].filter(Boolean).join(' · ')}
      </small>}
      {!valid && <small className="warning" role="status">{errors.invalid}</small>}
      {plan?.error && <small className="warning" role="status">{errors[plan.error]}</small>}
    </div>
    <Button variant="contained" disabled={!plan?.patch} onClick={() => {
      if (!plan?.patch || !result) return
      change(plan.patch)
      complete(result.name)
    }}>{t('Confirmar transmutação', 'Confirm transmutation')}</Button>
  </>}>
    {compact && <Tabs value={side} onChange={(_, next: 'deposit' | 'result') => setSide(next)} variant="fullWidth"
      aria-label={t('Etapas da transmutação', 'Transmutation steps')}>
      <Tab value="deposit" label={depositLabel} id={`${field}-deposit-tab`} aria-controls={`${field}-deposit`} />
      <Tab value="result" label={resultLabel} id={`${field}-result-tab`} aria-controls={`${field}-result`} />
    </Tabs>}
    <div className="merchant-exchange">
      <section id={`${field}-deposit`} role={compact ? 'tabpanel' : undefined}
        aria-labelledby={`${field}-deposit-${compact ? 'tab' : 'heading'}`} hidden={compact && side !== 'deposit'}>
        {!compact && <h3 id={`${field}-deposit-heading`}>{t('Na sua carga', 'Carried gear')}</h3>}
        <label className="field">{t('Buscar na carga', 'Search carried gear')}
          <input type="search" value={inventoryQuery} onChange={(event) => setInventoryQuery(event.target.value)} />
        </label>
        {shownDeposits.length ? <ul className="inventory-shop-list">
          {shownDeposits.map(({ line, name, price, quantity, amount }) => <li key={line.key} data-selected={quantity > 0 || undefined}>
            <div className="merchant-item-row">
              <div><strong>{name}</strong>
                <small className="quiet">{t(`${line.carried} na carga`, `${line.carried} carried`)} · {value(price)}
                  {equippedKeys.has(line.key) && <> · <span className="merchant-equipped">{t('Equipado', 'Equipped')}</span></>}
                </small>
                {quantity > 0 && amount !== null && <small>{t('Subtotal', 'Subtotal')}: {value(amount)}</small>}
              </div>
              <div className="merchant-quantity">
                <button type="button" className="icon-action" aria-label={`${t('Devolver', 'Return')} · ${name}`} disabled={!quantity}
                  onClick={() => setQuantities((current) => ({ ...current, [line.key]: Math.max(0, (current[line.key] ?? 0) - 1) }))}>
                  <Minus size={16} aria-hidden="true" />
                </button>
                <span><span className="sr-only">{t('Quantidade depositada: ', 'Deposited quantity: ')}</span>{quantity}</span>
                <button type="button" className="icon-action" aria-label={`${depositLabel} · ${name}`} disabled={quantity >= line.carried}
                  onClick={() => setQuantities((current) => ({ ...current, [line.key]: Math.min(line.carried, (current[line.key] ?? 0) + 1) }))}>
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>)}
        </ul> : <p className="quiet">{deposits.length ? t('Nenhum item encontrado.', 'No items found.')
          : t('Nenhum item da carga tem preço conhecido.', 'No carried items have known prices.')}</p>}
      </section>
      <section id={`${field}-result`} role={compact ? 'tabpanel' : undefined}
        aria-labelledby={`${field}-result-${compact ? 'tab' : 'heading'}`} hidden={compact && side !== 'result'}>
        {!compact && <h3 id={`${field}-result-heading`}>{t('Resultado único', 'Single result')}</h3>}
        <div className="merchant-catalog-tools">
          <label className="field">{t('Buscar no catálogo', 'Search catalog')}
            <input type="search" value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} disabled={!options.length} />
          </label>
          <button type="button" className="icon-action merchant-category-trigger"
            aria-label={categories.length ? `${categoryLabel} (${categories.length})` : categoryLabel}
            title={categoryLabel} aria-haspopup="dialog" aria-expanded={!!categoryAnchor}
            aria-controls={categoryAnchor ? `${field}-categories` : undefined} data-filtered={categories.length > 0 || undefined}
            onClick={(event) => setCategoryAnchor(event.currentTarget)}>
            <Menu size={20} aria-hidden="true" />
            {categories.length > 0 && <span aria-hidden="true">{categories.length}</span>}
          </button>
        </div>
        <Popover open={!!categoryAnchor} anchorEl={categoryAnchor} onClose={() => setCategoryAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { id: `${field}-categories`, role: 'dialog', 'aria-label': categoryLabel, className: 'merchant-category-picker' } }}>
          <strong>{t('Categorias', 'Categories')}</strong>
          {Object.entries(shopCategories(t)).map(([id, label]) => <label key={id} className="check-field">
            <input type="checkbox" checked={categories.includes(id)} onChange={(event) => {
              const { checked } = event.target
              setCategories((current) => checked ? [...current, id] : current.filter((entry) => entry !== id))
            }} />{label}
          </label>)}
          <small>{t('Sem marcações, aparecem todas.', 'With none checked, all categories are shown.')}</small>
          <Button size="small" onClick={() => setCategoryAnchor(null)}>{t('Concluir', 'Done')}</Button>
        </Popover>
        {shownOptions.length ? <ul className="inventory-shop-list">
          {shownOptions.map(({ id, name, hint }) => <li key={id} data-selected={result?.id === id || undefined}>
            <div className="merchant-item-row">
              <div><strong>{name}</strong><small className="quiet">{hint}</small></div>
              <Button size="small" variant={result?.id === id ? 'contained' : 'outlined'} aria-pressed={result?.id === id}
                aria-label={`${t('Escolher', 'Choose')} · ${name}`} onClick={() => setOutput(id)}>
                {result?.id === id ? t('Escolhido', 'Chosen') : t('Escolher', 'Choose')}
              </Button>
            </div>
          </li>)}
        </ul> : <p className="quiet">{!selected.length ? t('Deposite um item para ver o que pode criar.', 'Deposit an item to see what you can create.')
          : options.length ? t('Nenhum resultado encontrado.', 'No matching results.')
            : t('Ainda não há itens que caibam no valor depositado.', 'No items fit the deposited value yet.')}</p>}
      </section>
    </div>
  </PlayDialog>
}
