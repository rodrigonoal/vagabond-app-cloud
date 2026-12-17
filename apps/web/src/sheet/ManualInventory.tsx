import { Toast } from './Toast'
import { EquipmentInstanceDetails } from './EquipmentInstanceDetails'
import type { ItemCastingSource } from '@vagabond/domain/relic-equipment'
import { GeneralCraft } from './GeneralCraft'
import { functionalConsumableIds, progressRegeneration, regenerationDamageRoll } from '@vagabond/domain/item-use'
import { alchemicalWeapon } from '@vagabond/domain/gear'
import { EquipmentCountdown } from './EquipmentCountdown'
import { ItemUse } from './ItemUse'
import { deckItem } from '@vagabond/domain/card-draw'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { Droplet, PencilLine, Sparkles } from 'lucide-react'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { coin, money } from '@vagabond/domain/choices'
import { availableCatalogCrafts } from '@vagabond/domain/crafting'
import { defaultPurchaseMaterialValue, itemById, outsideInventory, weaponCoatingIds } from '@vagabond/domain/gear'
import { planCustomInventoryChange, planInventoryChange, planWeaponOil } from '@vagabond/domain/sheet-inventory'
import { potencyBonus } from '@vagabond/domain/attack-dice'
import { customGearId, isCustomGearId } from '@vagabond/domain/custom-gear'
import type { InventoryChange } from '@vagabond/domain/sheet-inventory'
import { updateEquipmentState } from '@vagabond/domain/relic-equipment'
import { RelicPowerLabels } from './EnchantPowers'
import { clearWeaponOil, currentResources, endLocalSpell } from '@vagabond/domain/sheet-tracking'
import { QuantityField, Section, SelectField } from './controls'
import { PlayDialog } from './PlayDialog'
import { weaponOilEffect } from './FormulaText'
import { EquipmentReference } from './EquipmentReference'
import { InventoryEquipRepairs, InventoryItemGroups, InventoryItemRow } from './InventoryEquipControls'
import { PlayGuideTopics } from './PlayGuideTopics'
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

export function ManualInventory({ state, sheet, change, desktop, castItem, captureItem }: Omit<SheetProps, 'change'> & { change?: SheetProps['change']; desktop: boolean; castItem?: (source: ItemCastingSource) => void; captureItem?: (target: ItemCastingSource['target']) => void }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const { capacityParts } = gear
  const craftItems = change ? availableCatalogCrafts(state, sheet) : []
  const { currency } = currentResources(sheet, state.tracking)
  const load = `${gear.occupied?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'}/${gear.capacity ?? '—'} ${t('espaços', 'slots')}`
  const [feedback, setFeedback] = useState('')
  const [editingBalance, setEditingBalance] = useState(false)
  const [usingItem, setUsingItem] = useState<string>()
  const [applyingOil, setApplyingOil] = useState<string>()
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
    {usingItem && change && <ItemUse state={state} sheet={sheet} itemKey={usingItem} close={() => setUsingItem(undefined)} change={change} />}
    <details className="reference manual-panel" id="equipamento-jogo">
      <summary><span>{t('Equipamento', 'Equipment')}</span>{!desktop && <small>{load}</small>}</summary>
      <div className="manual-body">
        <p className="quiet">{t('Carga', 'Load')} · {load} · {t('Base com Força', 'Base with Might')} {gear.capacityBase ?? '—'}
          {!!capacityParts.packMuleSlots && <> · {t('Burro de Carga', 'Pack Mule')} +{capacityParts.packMuleSlots}</>}
          {!!capacityParts.classSlots && sheet.heroClass && <> · {displayName(language, sheet.heroClass)} +{capacityParts.classSlots}</>}
          {!!capacityParts.ancestrySlots && sheet.ancestry && <> · {displayName(language, sheet.ancestry)} +{capacityParts.ancestrySlots}</>}
          {!!capacityParts.backpackSlots && <> · {t('Mochila', 'Backpack')} +{capacityParts.backpackSlots}</>}
          {!!capacityParts.carryingBonus && <> · {t('Relíquia', 'Relic')} +{capacityParts.carryingBonus}</>}</p>
        <PlayGuideTopics label={t('Equipar, carregar e fabricar', 'Equip, carry and craft')} topics={['equipar', 'carga', 'oficio']} />
        {change && craftItems.length > 0 && <GeneralCraft state={state} sheet={sheet} change={change} items={craftItems} />}

        {change && state.tracking?.activePotions?.filter((id) => !gear.lines.some(({ item, quantity }) => item.id === id && quantity > 0)).map((id) =>
          <p key={id}>{displayName(language, alchemyItems.find((item) => item.id === id)!)} · <button className="text-button" type="button"
            onClick={() => change({ tracking: { ...state.tracking, activePotions: state.tracking?.activePotions?.filter((item) => item !== id) } })}>
            {t('Encerrar efeito', 'End effect')}</button></p>)}
        {change && state.tracking?.regenerationPotion && <details className="reference">
          <summary>{t('Regeneração', 'Regeneration')} · Cd{state.tracking.regenerationPotion.die}</summary>
          <EquipmentCountdown sides={state.tracking.regenerationPotion.die} healing={regenerationDamageRoll(sheet, state.tracking.regenerationPotion.die)}
            onProgress={(_, _face, chain) => {
            const tracking = progressRegeneration(sheet, state.tracking!, chain)
            if (tracking) change({ tracking })
          }} />
          <button type="button" className="text-button" onClick={() => change({ tracking: { ...state.tracking, regenerationPotion: undefined } })}>
            {t('Encerrar efeito', 'End effect')}</button>
        </details>}
        {change && state.tracking?.invulnerabilityLocked && !state.tracking.activePotions?.some((id) => id.startsWith('potion-invulnerability-')) &&
          <button type="button" className="text-button" onClick={() => change({ tracking: { ...state.tracking, invulnerabilityLocked: undefined } })}>
            {t('Registrar um dia após Invulnerabilidade', 'Record one day after Invulnerability')}</button>}
        {gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity && <p className="warning" role="status">
          {t('Carga acima do limite.', 'Carried gear exceeds capacity.')}
        </p>}
        {gear.rushBlockedByLoad && <p className="quiet">{t('O inventário cheio impede a Ação Correr.', 'A full inventory prevents the Rush Action.')}</p>}
        {feedback && <Toast severity="error" onDismiss={() => setFeedback('')}>{errorText[feedback as keyof typeof errorText]}</Toast>}
        {change && <InventoryEquipRepairs state={state} sheet={sheet} change={change} />}
        <InventoryItemGroups gear={gear} hideEmpty>{(line) => {
          const { item, metal, materialValue, quantity, carried } = line
          const handfuls = item.id === 'ingredients' && materialValue === defaultPurchaseMaterialValue(item.id)
          const isExternal = outsideInventory(item)
          const functionalUse = functionalConsumableIds.has(item.id) || !!alchemicalWeapon(item) || !!(item.relic && item.consumable)
          const activePotion = state.tracking?.activePotions?.includes(item.id)
          const consumable = item.consumable || consumables.has(item.id) || item.ammunition && !item.ammunition.container
          const stockKey = line.stockKey ?? line.key
          const athame = gear.ritualDagger?.line.key === stockKey ? gear.ritualDagger : undefined
          const targetsThisLine = (target: { item: string; copy: number }) =>
            target.item === stockKey && (!athame || (target.copy === athame.copy) === !!line.relic)
          const oils = [...gear.weaponCoatings.values()].filter(targetsThisLine)
          const enchantedCopies = [...gear.enchantments.values()].filter(targetsThisLine)
          const itemSpells = (['bless', 'enchant'] as const).filter((id) => {
            if (id === 'enchant') return enchantedCopies.length > 0
            const target = state.tracking?.localSpellEffects?.[id]?.target
            return target && target !== 'self' && targetsThisLine(target)
          })
          const canApplyOil = weaponCoatingIds.has(item.id) && gear.lines.some(({ item, carried }) => carried > 0 && item.weapon)
          const edit = (nextQuantity: number, nextCarried: number) => applyCatalog({ id: line.relic ? 'dagger' : item.id, metal: metal?.id, materialValue,
            quantity: nextQuantity, carried: nextCarried, dagger: line.relic ? 'ritual' : 'common' })
          return <InventoryItemRow key={line.key} state={state} sheet={sheet} change={change} line={line}>
          <details className="reference manual-entry-details">
            <summary><span>{quantity} × {displayName(language, item)}{metal && ` · ${displayName(language, metal)}`}
              {oils.length > 0 && <span className="inventory-item-effect"><Droplet size={13} aria-hidden="true" />
                {oils.map(({ oil, copy }) => displayName(language, oil) + (quantity > 1 ? ` (${copy})` : '')).join(' · ')}
              </span>}
              {itemSpells.map((id) => <span key={id} className="inventory-item-effect">
                <Sparkles size={13} aria-hidden="true" />
                {id === 'bless' ? t('Bênção · Prateada', 'Bless · Silvered') : t('Encantar · Relíquia temporária', 'Enchant · Temporary Relic')}
              </span>)}
            </span>
              <small>{item.transport !== undefined ? t(`${item.transport} espaços de transporte`, `${item.transport} transport slots`)
                : isExternal ? t('Fora do inventário pessoal', 'Outside personal inventory')
                : carried !== quantity ? t(`${carried} na carga`, `${carried} carried`)
                : `${line.occupancy?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'} ${t('esp.', 'slots')}`}</small></summary>
            <EquipmentReference item={item} metal={metal} relic={line.relic} relicEffects={sheet.gear.relicEffects.get(line.key)}
              potency={line.carried > 0 ? potencyBonus(sheet.heroClass?.id, sheet.level) : undefined} />
            {change && (item.relic || metal?.id === 'gold' && item.armor) && <EquipmentInstanceDetails line={line} state={state} sheet={sheet} change={change} cast={castItem} capture={captureItem} />}
            {enchantedCopies.map((target) => {
              const effect = state.tracking?.localSpellEffects?.enchant
              const primary = effect && effect.target !== 'self' && effect.target.item === target.item && effect?.target.copy === target.copy
              return <div key={target.copy}>
                <p>{t('Encantar', 'Enchant')}{quantity > 1 && ' (' + target.copy + ')'} · {effect?.sustained
                  ? t('Concentração', 'Focus') : t('Até o fim da Rodada', 'Until the end of the Round')}
                  {primary && !!effect?.relicPowers?.length && <> · <RelicPowerLabels powers={effect.relicPowers} /></>}</p>
                {change && <button type="button" className="text-button" onClick={() =>
                  change({ tracking: endLocalSpell(state.tracking, 'enchant') })}>{t('Encerrar Encantar', 'End Enchant')}</button>}
              </div>
            })}
            {[...gear.storageCapacity].filter(([key]) => key.slice(0, key.lastIndexOf('-')) === line.key).map(([key, slots]) =>
              <p key={key}>{t('Armazenamento interno', 'Internal storage')}{quantity > 1 && ' (' + key.slice(key.lastIndexOf('-') + 1) + ')'} · {slots} {t('espaços', 'slots')}</p>)}
            {gear.goldArmor?.item === line.key && <p>
              {t('Armadura do ouro', 'Gold Armor')}
              {line.carried > 1 && ' · ' + t('Cópia', 'Copy') + ' ' + gear.goldArmor.copy}
              {' · '}{gear.goldArmor.remaining || t('Quebrada', 'Broken')}{' '}
              {change && gear.goldArmor.remaining > 0 && <button type="button" className="text-button" onClick={() =>
                change({ tracking: updateEquipmentState(state.tracking, gear.goldArmor!, {
                  armorWear: item.armor!.rating - gear.goldArmor!.remaining + 1,
                }) })}>{t('Registrar dano recebido', 'Record damage taken')}</button>}
              {change && gear.goldArmor.remaining < item.armor!.rating && <button type="button" className="text-button" onClick={() =>
                change({ tracking: updateEquipmentState(state.tracking, gear.goldArmor!, { armorWear: undefined }) })}>
                {t('Registrar reparo', 'Record repair')}</button>}
            </p>}
            {oils.map((oil) => <div key={oil.copy} className="inventory-coating-rule">
              <p><strong>{displayName(language, oil.oil)}{quantity > 1 ? ` (${oil.copy})` : ''}</strong>
                {' · '}<MechanicalText text={weaponOilEffect(oil.oil.id, language === 'en')} /></p>
              {change && <button className="text-button" type="button" onClick={() =>
                change({ tracking: clearWeaponOil(state.tracking, oil.item, oil.copy) })}>
                {t('Encerrar revestimento', 'Dismiss coating')}</button>}
            </div>)}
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
              {item.relic && itemById.get(item.id)?.slots === null && <label className="field">{t('Espaços declarados pela mesa', 'Slots declared at the table')}
                <input type="number" min={0} max={100} defaultValue={state.tracking?.relicSlots?.[item.id] ?? ''} onBlur={(event) => {
                  const value = event.target.valueAsNumber
                  if (Number.isSafeInteger(value) && value >= 0 && value <= 100) change({ tracking: {
                    ...state.tracking, relicSlots: { ...state.tracking?.relicSlots, [item.id]: value },
                  } })
                }} /></label>}
              {(isCustomGearId(item.id) || deckItem(item.id) || item.relic && item.slots !== null) && !isExternal && <InventoryNumber label={t('Quantidade na carga', 'Carried quantity')} value={carried} max={quantity}
                change={(amount) => edit(quantity, amount)} />}
              {line.materialsRemaining !== undefined && <InventoryNumber
                label={handfuls ? t('Valor restante dos punhados (cobres)', 'Remaining handful value (copper)') : t('Valor restante do lote (cobres)', 'Remaining lot value (copper)')}
                value={line.materialsRemaining} max={line.materialsRemaining} change={(remainingValue) => {
                  const bundles = Math.ceil(remainingValue / (materialValue ?? coin.gold))
                  applyCatalog({ id: item.id, materialValue, quantity: bundles, carried: Math.min(carried, bundles), remainingValue })
                }} />}
            </div>}
            {change && canApplyOil && carried > 0 && <button className="play-calculator-button" type="button" aria-haspopup="dialog"
              onClick={() => setApplyingOil(line.key)}><Droplet size={15} aria-hidden="true" />
              {t('Aplicar numa arma', 'Apply to a weapon')}</button>}
            {change && functionalUse && carried > 0 && <button type="button" className="play-calculator-button" onClick={() => setUsingItem(line.key)}>
              {t('Usar', 'Use')}</button>}
            {change && activePotion && <button type="button" className="text-button" onClick={() => change({ tracking: {
              ...state.tracking, activePotions: state.tracking?.activePotions?.filter((id) => id !== item.id),
            } })}>{t('Encerrar efeito', 'End effect')}</button>}
            {change && consumable && carried > 0 && <button className="text-button" type="button" onClick={() => edit(quantity - 1, carried - 1)}>
              {t('Retirar 1 consumível da carga', 'Remove 1 consumable from carried gear')}</button>}
          </details>
          </InventoryItemRow>
        }}</InventoryItemGroups>
        {gear.customItems.map(({ occupancy, ...item }) => {
          const target = state.tracking?.localSpellEffects?.enchant?.target
          const enchanted = target && target !== 'self' && target.item === customGearId(item.id) && target.copy <= item.quantity
          return <details className="reference manual-entry-details" key={`custom-${item.id}`}>
          <summary><span>{item.quantity} × {item.name}
            {enchanted && <span className="inventory-item-effect"><Sparkles size={13} aria-hidden="true" />
              {t('Encantar · Relíquia temporária', 'Enchant · Temporary Relic')}{item.quantity > 1 ? ` (${target.copy})` : ''}
            </span>}
          </span><small>
            {t(`${item.carried} na carga · ${occupancy} esp.`, `${item.carried} carried · ${occupancy} ${occupancy === 1 ? 'slot' : 'slots'}`)}
          </small></summary>
          <InventoryItemNote value={item.note} />
          {change && <button className="text-button" type="button"
            onClick={() => apply(planCustomInventoryChange(state, sheet, { ...item, quantity: 0, carried: 0 }))}>
            {t('Retirar item', 'Remove item')}</button>}
        </details>
        })}
        {change && <details className="reference manual-entry-details">
          <summary>{t('Regras para equipar', 'Equipment rules')}</summary>
          <p className="mechanics"><MechanicalText text={t(
            'Trocar armas equipadas exige uma Ação ou abrir mão do Movimento. Vestir ou tirar armadura leva 1 Cena (10 minutos).',
            'Changing equipped weapons takes an Action or skipping your Move. Donning or removing armor takes 1 Scene (10 minutes).',
          )} /></p>
        </details>}
      </div>
    </details>
    {change && applyingOil && <WeaponOilDialog sheet={sheet} state={state} oilKey={applyingOil}
      close={() => setApplyingOil(undefined)} onApply={(result) => { if (apply(result)) setApplyingOil(undefined) }} />}
    {change && editingBalance && <InventoryBalanceEditor balance={currency} close={() => setEditingBalance(false)}
      save={(value) => change({ tracking: { ...state.tracking, currency: value } })} />}
  </Section>
}
function WeaponOilDialog({ sheet, state, oilKey, close, onApply }: Pick<SheetProps, 'sheet' | 'state'> & {
  oilKey: string; close: () => void; onApply: (result: ReturnType<typeof planWeaponOil>) => void
}) {
  const language = useLanguage()
  const t = useT()
  const weapons = sheet.gear.lines.filter(({ item, carried }) => item.weapon && carried > 0)
  const equipped = sheet.gear.equipped
  const [weapon, setWeapon] = useState(weapons.length === 1 ? weapons[0].key : equipped.length === 1 ? equipped[0].line.key : '')
  const [copy, setCopy] = useState(weapons.length !== 1 && equipped.length === 1 ? String(equipped[0].copy) : '1')
  const selected = weapons.find(({ key }) => key === weapon)
  const oil = sheet.gear.lines.find(({ key }) => key === oilKey)?.item
  const result = planWeaponOil(state, sheet, oilKey, { item: weapon, copy: Number(copy) })
  return <PlayDialog title={t('Aplicar óleo', 'Apply oil')} open onClose={close} footer={
    <Button variant="contained" disabled={!!result.error} onClick={() => onApply(result)}>
      {t('Aplicar e gastar 1 frasco', 'Apply and spend 1 flask')}
    </Button>
  }>
    {oil && <p><strong>{displayName(language, oil)}</strong> · <MechanicalText text={weaponOilEffect(oil.id, language === 'en')} /></p>}
    <SelectField id="weapon-oil-target" label={t('Arma', 'Weapon')} value={weapon} options={weapons.map(({ key, item, metal }) => ({
      id: key, name: [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · '),
    }))} onChange={(id) => { setWeapon(id); setCopy('1') }} />
    {selected && selected.carried > 1 && <QuantityField label={t('Cópia', 'Copy')} min={1} max={selected.carried}
      value={copy} onChange={setCopy} />}
  </PlayDialog>
}
