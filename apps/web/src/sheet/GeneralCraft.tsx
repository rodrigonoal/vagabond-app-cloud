import { deriveCharacter } from '@vagabond/domain/character'
import { Toast } from './Toast'
import { useRef, useState } from 'react'
import { Hammer } from 'lucide-react'
import Button from '@mui/material/Button'
import { carriedCraftMaterials, craftRequirements, planCraft } from '@vagabond/domain/crafting'
import { craftManaValue } from '@vagabond/domain/sheet-inventory'
import { money } from '@vagabond/domain/choices'
import { metals } from '@vagabond/rulebook/gear'
import type { GearItem } from '@vagabond/rulebook/gear'
import { Selection, ChoiceOption, ChoiceField } from './Selection'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'

export function GeneralCraft({ state, sheet, change, items, schedule, luckPerShift = 0 }: Omit<SheetProps, 'change'> & {
  change: SheetProps['change']; items: GearItem[]
  luckPerShift?: number
  schedule?: (patch: Partial<SheetProps['state']>, shifts: number, label: string) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [id, setId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [metal, setMetal] = useState('')
  const [facilities, setFacilities] = useState(false)
  const [prerequisites, setPrerequisites] = useState(false)
  const [mana, setMana] = useState(0)
  const [saveError, setSaveError] = useState(false)
  const recorded = useRef(false)
  const carried = carriedCraftMaterials(sheet)
  const selected = items.find((item) => item.id === id)
  const variants = selected?.metal === true ? metals.filter(({ id }) => {
    const cost = craftRequirements(state, sheet, { id: selected.id, quantity: 1, metal: id })
    return !!cost && cost.materials - cost.maxContribution * craftManaValue <= carried
  }) : []
  const choice = { id, quantity, metal: metal || undefined }
  const requirements = selected && craftRequirements(state, sheet, choice)
  const materialCost = requirements && requirements.materials - Math.max(0, Math.min(Math.trunc(mana), requirements.maxContribution)) * craftManaValue
  const plan = open && selected ? planCraft(state, sheet, { choice, facilities: !!schedule || facilities, prerequisites, mana }) : undefined
  const shifts = requirements?.shifts
  const after = plan?.patch && schedule ? deriveCharacter({ ...state, ...plan.patch }) : undefined
  const bonus = (shifts ?? 0) * luckPerShift
  const gained = bonus ? t(' · Em alta · +', ' · Line Goes Up · +') + bonus + t(' Sorte', ' Luck') : ''
  const ready = !!plan?.patch && (!schedule || !!shifts && !requirements?.relic)
  return <>
    <button className="inventory-shop-trigger" type="button" aria-haspopup="dialog" onClick={() => {
      recorded.current = false; setFacilities(false); setPrerequisites(false); setSaveError(false); setOpen(true)
    }}><Hammer size={16} aria-hidden="true" />{t('Fabricar', 'Craft')}</button>
    {open && <PlayDialog open title={t('Fabricar equipamento', 'Craft equipment')} onClose={() => setOpen(false)}
      footer={<Button variant="contained" disabled={!ready} onClick={() => {
        if (!ready || !plan?.patch || recorded.current) return
        recorded.current = true
        if (schedule && shifts) {
          if (!selected || !schedule(plan.patch, shifts, displayName(language, selected) + ' ×' + quantity + gained)) {
            recorded.current = false
            setSaveError(true)
            return
          }
        } else change(plan.patch)
        setOpen(false)
      }}>{schedule ? t('Fabricar', 'Craft') : t('Registrar fabricação concluída', 'Record completed craft')}</Button>}>
      <p className="quiet">{t('Materiais na carga', 'Carried materials')} · <strong>{money(carried, language === 'en')}</strong></p>
      <ChoiceField label={t('Item', 'Item')}>
        <Selection searchable value={selected?.id ?? ''} onChange={(value) => { setId(value); setMana(0); setMetal(''); setPrerequisites(false) }}>
          <ChoiceOption value="">{t('Escolher item', 'Choose item')}</ChoiceOption>
          {items.map((item) => <ChoiceOption key={item.id} value={item.id}>{displayName(language, item)}</ChoiceOption>)}
        </Selection>
      </ChoiceField>
      {selected && <label className="field">{t('Quantidade', 'Quantity')}<input type="number" value={quantity || ''} min={1}
        onChange={(event) => { setQuantity(event.target.valueAsNumber || 0); setMana(0) }} /></label>}
      {variants.length > 0 && <ChoiceField label={t('Material', 'Material')}><Selection value={metal} onChange={(value) => { setMetal(value); setMana(0) }}>
        <ChoiceOption value="">{t('Material padrão', 'Standard material')}</ChoiceOption>
        {variants.map((entry) => <ChoiceOption key={entry.id} value={entry.id}>{displayName(language, entry)}</ChoiceOption>)}
      </Selection></ChoiceField>}
      {requirements && <>
        <p>{t('Materiais', 'Materials')} · <strong>{money(materialCost ?? 0, language === 'en')}</strong>
          {requirements.shifts != null && <> · {requirements.shifts} {t('Jornada(s)', 'Shift(s)')}{requirements.relic && t(' de referência', ' as a reference')}</>}</p>
        {after && <p role="status">{state.name} · {t('Carga', 'Load')} {sheet.gear.occupied} → {after.gear.occupied}/{after.gear.capacity}
          {gained}</p>}
        {schedule && plan?.error === 'capacity' && <p className="warning" role="status">
          {state.name} · {t('Carga atual', 'Current load')} {sheet.gear.occupied}/{sheet.gear.capacity}. {t(
            'Sem espaço para o resultado. Reduza a quantidade ou libere espaço no equipamento.',
            'No room for the result. Reduce the quantity or free up space in equipment.')}</p>}
        {schedule && plan?.error === 'unknown-load' && <p className="warning" role="status">
          {t('Não foi possível calcular a carga deste item.', 'The load of this item could not be calculated.')}</p>}
        {requirements.maxContribution > 0 && <label className="field">{t('Mana de Artesão Arcano', 'Arcane Artisan Mana')}<input type="number" min={0}
          max={requirements.maxContribution} value={mana} onChange={(event) => setMana(event.target.valueAsNumber || 0)} /></label>}
        {!schedule && <label className="check-field"><input type="checkbox" checked={facilities} onChange={(event) => setFacilities(event.target.checked)} />
          {t('Usei as ferramentas ou a oficina apropriadas', 'I used the appropriate tools or workspace')}</label>}
        {requirements.relic && <label className="check-field"><input type="checkbox" checked={prerequisites} onChange={(event) => setPrerequisites(event.target.checked)} />
          {t('Cumpri o tempo e os requisitos especiais acordados', 'I met the agreed time and special requirements')}</label>}
        {materialCost !== undefined && materialCost > carried && <p className="warning" role="status">{t('Materiais insuficientes na carga.', 'Not enough carried materials.')}</p>}
      </>}
      {schedule && selected && !requirements && <p className="warning" role="status">
        {t('Use uma quantidade inteira a partir de 1.', 'Enter a whole quantity of at least 1.')}</p>}
      {saveError && <Toast severity="error" onDismiss={() => setSaveError(false)}>{t('A fabricação não foi salva.', 'The craft was not saved.')}</Toast>}
    </PlayDialog>}
  </>
}
