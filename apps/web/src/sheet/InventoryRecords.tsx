import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import { coin, skills } from '@vagabond/domain/choices'
import { gripNames, rangeNames } from '@vagabond/domain/gear'
import { kilometersPerTravelUnit } from '@vagabond/domain/distance'
import { customAmmoKinds, customArmorKinds, customGearKinds, customWeaponDice, customWeaponSkills } from '@vagabond/domain/custom-gear'
import type { CustomGear, CustomGearKind } from '@vagabond/domain/custom-gear'
import { metals, weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import type { CustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import { PlayDialog } from './PlayDialog'
import { displayName, englishSkills, useLanguage, useT } from './language'

const coinFields = (t: ReturnType<typeof useT>) => [
  { key: 'gold', label: t('Ouros', 'Gold'), factor: coin.gold },
  { key: 'silver', label: t('Pratas', 'Silver'), factor: coin.silver },
  { key: 'copper', label: t('Cobres', 'Copper'), factor: 1 },
]

export function InventoryBalanceEditor({ balance, close, save }: {
  balance: number; close: () => void; save: (value: number) => void
}) {
  const t = useT()
  const formId = useId()
  const [invalid, setInvalid] = useState(false)
  const denominations = coinFields(t)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = denominations.reduce((total, { key, factor }) => total + Number(data.get(key)) * factor, 0)
    if (!Number.isSafeInteger(value) || value < 0) { setInvalid(true); return }
    save(value)
    close()
  }
  return <PlayDialog title={t('Ajustar saldo', 'Adjust balance')} open onClose={close}
    footer={<Button variant="contained" type="submit" form={formId}>{t('Salvar', 'Save')}</Button>}>
    <form id={formId} onSubmit={submit} className="inventory-record-form">
      <div className="inventory-balance-fields">
        {denominations.map(({ key, label, factor }, index) => {
          const unit = index === 0 ? balance : balance % denominations[index - 1].factor
          return <label key={key} className="field">{label}
            <input name={key} type="number" min={0} step={1} required defaultValue={Math.floor(unit / factor)} />
          </label>
        })}
      </div>
      {invalid && <p className="warning" role="alert">{t('O saldo informado é grande demais.', 'The entered balance is too large.')}</p>}
    </form>
  </PlayDialog>
}

export function InventoryCustomItemForm({ save, saving }: {
  save: (item: CustomInventoryChange) => Promise<boolean>; saving: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [kind, setKind] = useState<CustomGearKind>('gear')
  const [fixedDamage, setFixedDamage] = useState(false)
  const [materialChoice, setMaterialChoice] = useState('')
  const [invalid, setInvalid] = useState(false)
  const currency = coinFields(t)
  const labels = {
    gear: t('Equipamento', 'Gear'), weapon: t('Arma', 'Weapon'), armor: t('Armadura', 'Armor'), clothing: t('Roupa', 'Clothing'),
    backpack: t('Mochila', 'Backpack'), focus: t('Foco de Conjuração', 'Casting Trinket'), instrument: t('Instrumento musical', 'Musical instrument'),
    deck: t('Baralho', 'Card deck'), ammunition: t('Munição', 'Ammunition'), alchemy: t('Item alquímico', 'Alchemical item'),
    transport: t('Animal ou transporte', 'Animal or transport'),
  } satisfies Record<CustomGearKind, string>
  const ammo = {
    arrows: t('Flechas', 'Arrows'), bolts: t('Virotes', 'Bolts'), bullets: t('Balas', 'Bullets'),
    shells: t('Cartuchos', 'Shells'), 'sling-stones': t('Pedras de funda', 'Sling stones'),
  }
  const materials = kind === 'weapon' || kind === 'armor'
  const grips = { '1h': 'One-handed', '2h': 'Two-handed', versatile: 'Versatile' }
  const ranges = { close: 'Close', near: 'Near', far: 'Far' }
  const weights = { light: t('Leve', 'Light'), medium: t('Média', 'Medium'), heavy: t('Pesada', 'Heavy') }
  const knownProperties = Object.entries(english ? weaponPropertiesEn : weaponProperties)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const quantity = Number(data.get('quantity'))
    const price = currency.some(({ key }) => data.get(key) !== '') ? currency.reduce((sum, { key, factor }) => sum + Number(data.get(key)) * factor, 0) : null
    const material = metals.find(({ id }) => id === data.get('material'))?.id
    const materialName = materialChoice === 'other' ? String(data.get('material-name')).trim() : undefined
    const ammunition = customAmmoKinds.find((id) => id === data.get('ammo'))
    const grip = (['1h', '2h', 'versatile'] as const).find((id) => id === data.get('grip'))
    const range = (['close', 'near', 'far'] as const).find((id) => id === data.get('range'))
    const weight = customArmorKinds.find((id) => id === data.get('weight'))
    const attackSkills = customWeaponSkills.filter((id) => data.getAll('attack-skill').includes(id))
    const properties = (Object.keys(weaponProperties) as (keyof typeof weaponProperties)[]).filter((id) => data.getAll('property').includes(id))
    let profile: CustomGear
    if (kind === 'weapon') {
      if (!grip || !range || !attackSkills.length) { setInvalid(true); return }
      profile = { kind, price, material, materialName, weapon: { skills: attackSkills, properties, grip, range,
        die: !fixedDamage, damage: Number(data.get('damage')), ammo: ammunition } }
    } else if (kind === 'armor') {
      if (!weight) { setInvalid(true); return }
      profile = { kind, price, material, materialName, weight, armor: { rating: Number(data.get('armor')), might: Number(data.get('might')) } }
    } else if (kind === 'ammunition') {
      if (!ammunition) { setInvalid(true); return }
      profile = { kind, price, ammunition: { kind: ammunition, container: data.has('container') } }
    } else if (kind === 'transport') {
      profile = { kind, price, transport: Number(data.get('transport')),
        travelSpeed: data.get('travel-speed') === '' ? undefined : Number(data.get('travel-speed')) / kilometersPerTravelUnit }
    } else profile = { kind, price, ...(data.has('consumable') && { consumable: true }) }
    setInvalid(false)
    const saved = await save({ name: String(data.get('name')), quantity, carried: data.has('stored') ? 0 : quantity,
      slots: kind === 'transport' ? 0 : Number(data.get('slots')), note: String(data.get('note')), profile })
    if (saved) { form.reset(); setKind('gear'); setFixedDamage(false); setMaterialChoice('') }
  }
  return <form onSubmit={submit} className="inventory-record-form inventory-custom-form">
    <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={120} /></label>
    <label className="field">{t('Tipo de item', 'Item type')}<select name="kind" value={kind} onChange={(event) => {
      const next = customGearKinds.find((id) => id === event.currentTarget.value)
      if (next) { setKind(next); setFixedDamage(false); setMaterialChoice(''); setInvalid(false) }
    }}>{customGearKinds.map((id) => <option key={id} value={id}>{labels[id]}</option>)}</select></label>
    <div className="inventory-record-quantity">
      <label className="field">{t('Quantidade', 'Quantity')}<input name="quantity" type="number" min={1} step={1} required defaultValue={1} /></label>
      {kind !== 'transport' && <label className="field">{t('Espaços por unidade', 'Slots per unit')}<input name="slots" type="number" min={0} step={1} required defaultValue={1} /></label>}
    </div>
    <fieldset>
      <legend>{t('Preço unitário', 'Unit price')}</legend>
      <div className="inventory-balance-fields">{currency.map(({ key, label }) => <label key={key} className="field">{label}
        <input name={key} type="number" min={0} step={1} />
      </label>)}</div>
      <small>{t('Informe o valor final do item. Em branco, o preço fica desconhecido.', 'Enter the item’s final value. Leave blank if the price is unknown.')}</small>
    </fieldset>
    {materials && <label className="field">{t('Material', 'Material')}<select name="material" value={materialChoice}
      onChange={(event) => setMaterialChoice(event.currentTarget.value)}>
      <option value="">{t('Padrão / sem modificadores', 'Standard / no modifiers')}</option>
      {metals.map((metal) => <option key={metal.id} value={metal.id}>{displayName(language, metal)}</option>)}
      <option value="other">{t('Outro material', 'Other material')}</option>
    </select></label>}
    {materials && materialChoice === 'other' && <label className="field">{t('Nome do material', 'Material name')}
      <input name="material-name" required maxLength={80} />
    </label>}
    {kind === 'weapon' && <>
      <fieldset>
        <legend>{t('Perícias da arma', 'Weapon skills')}</legend>
        <div className="inventory-custom-checks">{customWeaponSkills.map((id) => <label className="check-field" key={id}>
          <input type="checkbox" name="attack-skill" value={id} defaultChecked={id === 'melee'} />{english ? englishSkills[id] : skills[id].name}
        </label>)}</div>
      </fieldset>
      <div className="inventory-record-quantity">
        <label className="field">{t('Empunhadura', 'Grip')}<select name="grip">
          {(['1h', '2h', 'versatile'] as const).map((id) => <option key={id} value={id}>{english ? grips[id] : gripNames[id]}</option>)}
        </select></label>
        <label className="field">{t('Alcance', 'Range')}<select name="range">
          {(['close', 'near', 'far'] as const).map((id) => <option key={id} value={id}>{english ? ranges[id] : rangeNames[id]}</option>)}
        </select></label>
        <label className="field">{t('Formato do dano', 'Damage format')}<select value={fixedDamage ? 'fixed' : 'die'}
          onChange={(event) => setFixedDamage(event.currentTarget.value === 'fixed')}>
          <option value="die">{t('Dado', 'Die')}</option><option value="fixed">{t('Fixo', 'Fixed')}</option>
        </select></label>
        <label className="field">{t('Dano base', 'Base damage')}{fixedDamage
          ? <input name="damage" type="number" min={0} step={1} required defaultValue={1} />
          : <select name="damage" defaultValue={6}>{customWeaponDice.map((sides) => <option key={sides} value={sides}>d{sides}</option>)}</select>}
        </label>
      </div>
      <fieldset>
        <legend>{t('Propriedades da arma', 'Weapon properties')}</legend>
        <div className="inventory-custom-checks">{knownProperties.map(([id, property]) => <label className="check-field" key={id} title={property.description}>
          <input type="checkbox" name="property" value={id} />{property.name}
        </label>)}</div>
      </fieldset>
    </>}
    {(kind === 'weapon' || kind === 'ammunition') && <label className="field">{t('Tipo de munição', 'Ammunition type')}
      <select name="ammo" key={kind}>
        {kind === 'weapon' && <option value="">{t('Nenhuma', 'None')}</option>}
        {customAmmoKinds.map((id) => <option key={id} value={id}>{ammo[id]}</option>)}
      </select>
    </label>}
    {kind === 'ammunition' && <label className="check-field"><input name="container" type="checkbox" />{t('Recipiente de munição', 'Ammunition container')}</label>}
    {kind === 'armor' && <>
      <label className="field">{t('Categoria da armadura', 'Armor category')}<select name="weight">
        {customArmorKinds.map((id) => <option key={id} value={id}>{weights[id]}</option>)}
      </select></label>
      <div className="inventory-record-quantity">
        <label className="field">{t('Valor de Armadura', 'Armor rating')}<input name="armor" type="number" min={0} step={1} required defaultValue={1} /></label>
        <label className="field">{t('Força requerida', 'Required Might')}<input name="might" type="number" min={0} step={1} required defaultValue={0} /></label>
      </div>
    </>}
    {kind === 'transport' && <div className="inventory-record-quantity">
      <label className="field">{t('Espaços de transporte', 'Transport slots')}<input name="transport" type="number" min={0} step={1} required defaultValue={0} /></label>
      <label className="field">{t('Viagem (km por Jornada)', 'Travel (km per Shift)')}<input name="travel-speed" type="number" min={0} step="any" /></label>
    </div>}
    {(kind === 'gear' || kind === 'alchemy') && <label className="check-field">
      <input name="consumable" type="checkbox" />{t('Consumível', 'Consumable')}
    </label>}
    {kind !== 'transport' && <label className="check-field"><input name="stored" type="checkbox" />{t('Guardar fora da carga', 'Store outside carried gear')}</label>}
    <label className="field">{t('Anotação', 'Note')}<textarea name="note" rows={2} maxLength={1000} /></label>
    {invalid && <p className="warning" role="alert">{t('Confira o perfil do item. Uma arma precisa de pelo menos uma perícia.', 'Check the item profile. A weapon needs at least one skill.')}</p>}
    <Button variant="contained" type="submit" disabled={saving}>{t('Criar e adicionar', 'Create and add')}</Button>
  </form>
}
