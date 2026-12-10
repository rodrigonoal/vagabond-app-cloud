import { useState } from 'react'
import { PencilLine } from 'lucide-react'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { coin, money } from '@vagabond/domain/choices'
import { defaultPurchaseMaterialValue, outsideInventory } from '@vagabond/domain/gear'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { isCustomGearId } from '@vagabond/domain/custom-gear'
import type { InventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { QuantityField, Section } from './controls'
import { EquipmentReference } from './EquipmentReference'
import { CastingEquipment } from './GearSheet'
import { InventoryEquipRepairs, InventoryItemGroups, InventoryItemRow } from './InventoryEquipControls'
import { InventoryShop } from './InventoryShop'
import { InventoryBalanceEditor } from './InventoryRecords'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'
import './manual-sheet.css'

const consumables = new Set([
  'rations', 'produce-single', 'produce-bag', 'oil-flask', 'candle', 'incense', 'torch-basic',
  ...alchemyItems.filter(({ singleUse }) => singleUse).map(({ id }) => id),
])
function InventoryNumber({ label, value, max = Number.MAX_SAFE_INTEGER, change }: {
  label: string; value: number; max?: number; change: (value: number) => void
}) {
  const [uncommitted, setUncommitted] = useState<{ baseline: number; text: string }>()
  return <div onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setUncommitted(undefined)
  }}>
    <QuantityField label={label} min={0} max={max} value={uncommitted?.baseline === value ? uncommitted.text : value}
      onChange={(text) => {
        const amount = Number(text)
        if (text !== '' && Number.isSafeInteger(amount) && amount >= 0 && amount <= max) {
          setUncommitted(undefined)
          change(amount)
        } else setUncommitted({ baseline: value, text })
      }} />
  </div>
}

function InventoryItemNote({ value, onChange }: { value: string; onChange?: (text: string) => void }) {
  const t = useT()
  const label = t('Anotação do item', 'Item note')
  if (!onChange && !value) return null
  return <details className="reference inventory-item-note">
    <summary>{label}</summary>
    {onChange ? <label className="field">
      <span className="sr-only">{label}</span>
      <textarea rows={2} maxLength={1_000} value={value} onChange={(event) => onChange(event.target.value)} />
    </label> : <p className="inventory-legacy-note">{value}</p>}
  </details>
}

export function ManualInventory({ state, sheet, change, desktop }: Omit<SheetProps, 'change'> & { change?: SheetProps['change']; desktop: boolean }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const { currency } = currentResources(sheet, state.tracking)
  const load = `${gear.occupied?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'}/${gear.capacity ?? '—'} ${t('espaços', 'slots')}`
  const [feedback, setFeedback] = useState('')
  const [editingBalance, setEditingBalance] = useState(false)
  const errorText = {
    invalid: t('Confira o item e as quantidades.', 'Check the item and quantities.'),
    'unknown-load': t('Não foi possível calcular a carga após esta alteração.', 'Could not calculate the load after this change.'),
    capacity: t('Espaços insuficientes na carga.', 'Not enough carrying slots.'),
  }
  const apply = (result: ReturnType<typeof planInventoryChange> | ReturnType<typeof planCustomInventoryChange>) => {
    if (result.error) {
      setFeedback(result.error)
      return false
    }
    change?.(result.patch)
    setFeedback('')
    return true
  }
  const applyCatalog = (entry: InventoryChange) => apply(planInventoryChange(state, sheet, entry))
  return <Section id="inventario-jogo" title={t('Inventário', 'Inventory')} lead={<span className="inventory-heading-actions">
    <span className="inventory-balance-row">
      <span className="inventory-balance">{t('Saldo', 'Balance')} <strong>{money(currency, language === 'en')}</strong></span>
      {change && <button type="button" className="icon-action" aria-label={t('Ajustar saldo', 'Adjust balance')} aria-haspopup="dialog"
        onClick={() => setEditingBalance(true)}><PencilLine size={14} aria-hidden="true" /></button>}
    </span>
    {change && <span className="inventory-shop-actions">
      <InventoryShop state={state} sheet={sheet} change={change} />
      <InventoryShop state={state} sheet={sheet} change={change} receive />
    </span>}
  </span>}>
    {desktop && <div className="inventory-overview">
      <div className="inventory-overview-load">
        <strong>{load}</strong>
        {gear.occupied !== null && gear.capacity !== null && gear.capacity > 0 && <meter aria-hidden="true"
          value={gear.occupied} max={gear.capacity} data-overloaded={gear.occupied > gear.capacity || undefined} />}
      </div>
    </div>}
    <details className="reference manual-panel" id="equipamento-jogo">
      <summary><span>{t('Equipamento', 'Equipment')}</span>{!desktop && <small>{load}</small>}</summary>
      <div className="manual-body">
        {gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity && <p className="warning" role="status">
          {t('Carga acima do limite.', 'Carried gear exceeds capacity.')}
        </p>}
        {gear.rushBlockedByLoad && <p className="quiet">{t('O inventário cheio impede a Ação Correr.', 'A full inventory prevents the Rush Action.')}</p>}
        {feedback && <p className="warning" role="alert">{errorText[feedback as keyof typeof errorText]}</p>}
        {change && <InventoryEquipRepairs state={state} sheet={sheet} change={change} />}
        <InventoryItemGroups gear={gear} hideEmpty>{(line) => {
          const { item, metal, materialValue, quantity, carried } = line
          const handfuls = item.id === 'ingredients' && materialValue === defaultPurchaseMaterialValue(item.id)
          const isExternal = outsideInventory(item)
          const consumable = item.consumable || consumables.has(item.id) || item.ammunition && !item.ammunition.container
          const edit = (nextQuantity: number, nextCarried: number) => applyCatalog({ id: item.id, metal: metal?.id, materialValue,
            quantity: nextQuantity, carried: nextCarried })
          return <InventoryItemRow key={line.key} state={state} sheet={sheet} change={change} line={line}>
          <details className="reference manual-entry-details">
            <summary><span>{quantity} × {displayName(language, item)}{metal && ` · ${displayName(language, metal)}`}</span>
              <small>{item.transport !== undefined ? t(`${item.transport} espaços de transporte`, `${item.transport} transport slots`)
                : isExternal ? t('Fora do inventário pessoal', 'Outside personal inventory')
                : carried !== quantity ? t(`${carried} na carga`, `${carried} carried`)
                : `${line.occupancy?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'} ${t('esp.', 'slots')}`}</small></summary>
            <EquipmentReference item={item} metal={metal} />
            <InventoryItemNote value={state.tracking?.gearNotes?.[line.key] ?? ''} onChange={change && ((value) => {
              const gearNotes = { ...state.tracking?.gearNotes }
              if (value === '') delete gearNotes[line.key]
              else gearNotes[line.key] = value
              change({ tracking: { ...state.tracking, gearNotes } })
            })} />
            {line.materialsRemaining !== undefined && <p className="quiet">{t('Valor restante', 'Remaining value')} · {money(line.materialsRemaining, language === 'en')}</p>}
            {change && <div className="manual-grid">
              <InventoryNumber label={handfuls ? t('Punhados', 'Handfuls') : t('Quantidade total', 'Total quantity')} value={quantity} max={quantity}
                change={(amount) => edit(amount, Math.min(amount, carried))} />
              {isCustomGearId(item.id) && !isExternal && <InventoryNumber label={t('Quantidade na carga', 'Carried quantity')} value={carried} max={quantity}
                change={(amount) => edit(quantity, amount)} />}
              {line.materialsRemaining !== undefined && <InventoryNumber
                label={handfuls ? t('Valor restante dos punhados (cobres)', 'Remaining handful value (copper)') : t('Valor restante do lote (cobres)', 'Remaining lot value (copper)')}
                value={line.materialsRemaining} max={line.materialsRemaining} change={(remainingValue) => {
                  const bundles = Math.ceil(remainingValue / (materialValue ?? coin.gold))
                  applyCatalog({ id: item.id, materialValue, quantity: bundles, carried: Math.min(carried, bundles), remainingValue })
                }} />}
            </div>}
            {change && consumable && carried > 0 && <button className="text-button" type="button" onClick={() => edit(quantity - 1, carried - 1)}>
              {t('Retirar 1 consumível da carga', 'Remove 1 consumable from carried gear')}</button>}
          </details>
          </InventoryItemRow>
        }}</InventoryItemGroups>
        {gear.customItems.map(({ occupancy, ...item }) => <details className="reference manual-entry-details" key={`custom-${item.id}`}>
          <summary><span>{item.quantity} × {item.name}</span><small>
            {t(`${item.carried} na carga · ${occupancy} esp.`, `${item.carried} carried · ${occupancy} ${occupancy === 1 ? 'slot' : 'slots'}`)}
          </small></summary>
          <InventoryItemNote value={item.note} />
          {change && <button className="text-button" type="button"
            onClick={() => apply(planCustomInventoryChange(state, sheet, { ...item, quantity: 0, carried: 0 }))}>
            {t('Retirar item', 'Remove item')}</button>}
        </details>)}
        {change && gear.castingEquipment && <CastingEquipment sheet={sheet} change={change} />}
        {change && <details className="reference manual-entry-details">
          <summary>{t('Regras para equipar', 'Equipment rules')}</summary>
          <p className="mechanics"><MechanicalText text={t(
            'Trocar armas equipadas exige uma Ação ou abrir mão do Movimento. Vestir ou tirar armadura leva 1 Cena (10 minutos).',
            'Changing equipped weapons takes an Action or skipping your Move. Donning or removing armor takes 1 Scene (10 minutes).',
          )} /></p>
        </details>}
      </div>
    </details>
    {change && editingBalance && <InventoryBalanceEditor balance={currency} close={() => setEditingBalance(false)}
      save={(value) => change({ tracking: { ...state.tracking, currency: value } })} />}
  </Section>
}
