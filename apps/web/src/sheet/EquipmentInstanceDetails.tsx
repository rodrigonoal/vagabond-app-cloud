import { emptyHands, equipInHand } from '@vagabond/domain/gear-actions'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { EquipmentCountdown } from './EquipmentCountdown'
import { useState } from 'react'
import { Dices, Sparkles } from 'lucide-react'
import { spells } from '@vagabond/rulebook/magic'
import { equipmentResources, itemCastingSource, namedRelicById, relicWearSlots, storedCastingKind, updateEquipmentState } from '@vagabond/domain/relic-equipment'
import type { ItemCastingSource } from '@vagabond/domain/relic-equipment'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { Selection, ChoiceOption, ChoiceField } from './Selection'
import { openQuickDice } from './QuickDiceRoller'
import { displayName, useLanguage, useT } from './language'

export function EquipmentInstanceDetails({ line, state, sheet, change, cast, capture }: {
  line: Character['gear']['inventoryLines'][number]; state: Decisions; sheet: Character
  change: (patch: Partial<Decisions>) => void; cast?: (source: ItemCastingSource) => void; capture?: (target: ItemCastingSource['target']) => void
}) {
  const t = useT()
  const language = useLanguage()
  const locale = language === 'en' ? 1 : 0
  const [copy, setCopy] = useState(1)
  const [lastChargeResult, setLastChargeResult] = useState<number>()
  const [recovery, setRecovery] = useState<number>()
  const definitions = equipmentResources[line.item.id]
  const blockedFlight = line.item.id === 'winged-boots' && sheet.ancestry?.id === 'harpy' && sheet.gear.hands > 0
  const orb = line.item.id === 'orb-of-many-energies'
  const book = line.item.id === 'spellbook'
  const assignSpell = line.item.id === 'wand-of-apprentices'
  const cursed = namedRelicById.get(line.item.id)?.traits.includes('cursed') || line.item.relicProperties?.some(({ id }) => id.endsWith('-curse'))
  const wearSlot = relicWearSlots[line.item.id]
  const chooseArmorCopy = line.item.armor && sheet.gear.wornArmor?.key === line.key && line.carried > 1
  const storedKind = storedCastingKind(line.item)
  if (!line.carried || !(definitions || assignSpell || cursed || storedKind || wearSlot || chooseArmorCopy || book)) return null
  const target = { item: line.key, copy: Math.min(copy, line.carried) }
  const tracked = state.tracking?.equipmentState?.find(({ item, copy }) => item === line.key && copy === target.copy)
  const source = itemCastingSource(sheet, state.tracking, target)
  const inscriptions = tracked?.inscriptions ?? (tracked?.spell ? [tracked.spell] : [])
  const worn = chooseArmorCopy ? sheet.gear.wornArmorCopy === target.copy : tracked?.worn ?? false
  const bound = sheet.gear.boundRelics.some(({ item, copy }) => item === target.item && copy === target.copy)
  const update = (patch: Parameters<typeof updateEquipmentState>[2]) => change({ tracking: updateEquipmentState(state.tracking, target, patch) })
  return <div className="casting-target-fields">
    {line.carried > 1 && <label className="field">{t('Cópia', 'Copy')}<input type="number" min={1} max={line.carried} value={target.copy}
      onChange={(event) => {
        setCopy(Math.max(1, event.target.valueAsNumber || 1))
        setRecovery(undefined)
        setLastChargeResult(undefined)
      }} /></label>}
    {(wearSlot || chooseArmorCopy) && <label className="check-field"><input type="checkbox" checked={worn} disabled={chooseArmorCopy && worn}
      onChange={(event) => {
        const removed = (state.tracking?.equipmentState ?? []).filter(({ item }) => chooseArmorCopy ? item === line.key
          : sheet.gear.lines.some(({ key, item: template }) => item === key && relicWearSlots[template.id] === wearSlot))
        const cleared = removed.reduce((tracking, record) => updateEquipmentState(tracking, record, { worn: undefined }), state.tracking)
        change({ tracking: updateEquipmentState(cleared, target, { worn: event.target.checked ? true : undefined }) })
      }} />{t('Vestir esta cópia', 'Wear this copy')}</label>}
    {blockedFlight && <p role="status">{t('Para voar, você precisa das duas mãos livres.', 'You need both hands free to fly.')}</p>}
    {definitions?.map((resource) => {
      const beakerIndex = resource.id.startsWith('beaker-') ? Number(resource.id.slice(-1)) - 1 : undefined
      if (beakerIndex !== undefined && !tracked?.provisions?.[beakerIndex]) return null
      const current = tracked?.resources?.[resource.id] ?? resource.initial ?? resource.max
      const set = (value: number) => update({ resources: { ...tracked?.resources, [resource.id]: value } })
      const diceRecovery = resource.recovery?.[0].startsWith('d4')
      if (resource.id === 'orbDie') return <div key={resource.id}>
        {current > 0 ? <EquipmentCountdown sides={current} onProgress={(next) => {
          update({ resources: { ...tracked?.resources, orbDie: next }, spell: undefined })
        }} /> : <p>{t('Orbe cinza · cargas esgotadas', 'Gray orb · charges depleted')}</p>}
        <button type="button" className="text-button" onClick={() => update({ resources: {
          ...tracked?.resources, orbDie: 6,
        }, spell: undefined })}>{t('Registrar amanhecer', 'Record dawn')}</button>
      </div>
      if (resource.id === 'available' && current > 0) return tracked?.castings?.length ? <div key={resource.id}>
        <EquipmentCountdown sides={4} onProgress={(next) => { if (!next) set(0) }} />
      </div> : null
      return <div key={resource.id}>
        <p><strong>{beakerIndex !== undefined ? displayName(language, alchemyItems.find(({ id }) => id === tracked?.provisions?.[beakerIndex])!)
          : resource.label[locale]} · {current}/{resource.max}</strong></p>
        <div className="casting-modes">
          <button type="button" className="text-button" disabled={blockedFlight && sheet.gear.organicMaul || !current || !!namedRelicById.get(line.item.id)?.traits.includes('bound') && !bound}
            onClick={() => {
              if (line.item.id === 'pearl-mox') {
                const { mana, maxMana } = currentResources(sheet, state.tracking)
                if (mana === null || maxMana === null) return
                change({ tracking: { ...updateEquipmentState(state.tracking, target, { resources: { ...tracked?.resources, [resource.id]: current - 1 } }),
                  mana: Math.min(maxMana, mana + 10) } })
              } else if (line.item.id === 'winged-boots') {
                if (!tracked?.worn || sheet.gear.organicMaul && blockedFlight) return
                change({
                  ...(blockedFlight && equipInHand(emptyHands, 'left')),
                  tracking: updateEquipmentState(state.tracking, target, {
                    resources: { ...tracked?.resources, [resource.id]: current - 1 }, flight: true,
                  }),
                })
              } else set(current - 1)
            }}>{line.item.id === 'pearl-mox' ? t('Ativar · recuperar até 10 Mana', 'Activate · recover up to 10 Mana')
              : blockedFlight ? t('Guardar equipamentos e voar · 1 carga', 'Stow equipment and fly · 1 charge')
              : line.item.id === 'winged-boots' ? t('Ativar Voo · 1 hora', 'Activate Fly · 1 Hour')
                : t('Registrar gasto de 1', 'Record spending 1')}</button>
          {resource.recovery && !diceRecovery && <button type="button" className="text-button" disabled={current === resource.max}
            onClick={() => set(resource.max)}>{t('Registrar recarga', 'Record recovery')} · {resource.recovery[locale]}</button>}
          {diceRecovery && <form className="casting-target-fields" onSubmit={(event) => {
            event.preventDefault()
            if (recovery && recovery <= 4) { set(Math.min(resource.max, current + recovery + 1)); setRecovery(undefined) }
          }}>
            <button type="button" className="icon-action" aria-label={t('Rolar recarga', 'Roll recovery')}
              onClick={() => openQuickDice([{ sides: 4, count: 1 }], (result) => setRecovery(result.groups[0].dice[0][0]))}>
              <Dices size={16} aria-hidden="true" /></button>
            <label className="field">{t('Resultado d4', 'd4 result')}<input type="number" min={1} max={4} value={recovery ?? ''}
              onChange={(event) => setRecovery(event.target.valueAsNumber || undefined)} /></label>
            <button type="submit" className="text-button" disabled={!recovery || recovery > 4 || current >= resource.max}>
              {t('Registrar recarga diária', 'Record daily recharge')}</button>
          </form>}
          {line.item.id === 'wonder-wand' && tracked?.resources?.charges === undefined &&
            <label className="field">{t('Cargas iniciais declaradas (d20)', 'Declared initial charges (d20)')}
              <input type="number" min={1} max={20} onBlur={(event) => {
                const value = event.target.valueAsNumber
                if (Number.isInteger(value) && value >= 1 && value <= 20) set(value)
              }} /></label>}
        </div>
      </div>
    })}
    {tracked?.flight && <button className="text-button" type="button" onClick={() => update({ flight: undefined })}>
      {t('Encerrar Voo', 'End Fly')}</button>}
    {line.item.id === 'alchemists-beaker' && bound && <ChoiceField label={t('Fórmulas fornecidas no Vínculo', 'Formulas supplied at Bonding')}>
      <Selection searchable value="" onChange={(id) => {
        if (id && (tracked?.provisions?.length ?? 0) < 3) update({ provisions: [...tracked?.provisions ?? [], id] })
      }}>
        <ChoiceOption value="">{t('Adicionar fórmula', 'Add formula')}</ChoiceOption>
        {alchemyItems.filter(({ id }) => !tracked?.provisions?.includes(id)).map((item) => <ChoiceOption key={item.id} value={item.id}>
          {displayName(language, item)}</ChoiceOption>)}
      </Selection>
      <button type="button" className="text-button" onClick={() => update({ provisions: undefined, resources: undefined })}>{t('Refazer Vínculo', 'Repeat Bonding')}</button>
    </ChoiceField>}
    {['wand-of-missiles', 'wand-of-fireballs'].includes(line.item.id) && tracked?.resources?.charges === 0 &&
      <form className="casting-target-fields" onSubmit={(event) => {
        event.preventDefault()
        if (lastChargeResult !== 1) return
        const plan = planInventoryChange(state, sheet, { id: line.item.id, quantity: line.quantity - 1,
          carried: line.carried - 1, removeCopy: target.copy })
        if (plan.patch) change(plan.patch)
      }}>
        <button type="button" className="icon-action" aria-label={t('Rolar após a última carga', 'Roll after the last charge')}
          onClick={() => openQuickDice([{ sides: 20, count: 1 }], (result) => setLastChargeResult(result.groups[0].dice[0][0]))}>
          <Dices size={16} aria-hidden="true" /></button>
        <label className="field">{t('d20 após a última carga', 'd20 after the last charge')}<input type="number" min={1} max={20} value={lastChargeResult ?? ''}
          onChange={(event) => setLastChargeResult(event.target.valueAsNumber || undefined)} /></label>
        <button className="text-button" type="submit" disabled={lastChargeResult !== 1}>{t('Confirmar que evaporou', 'Confirm it vaporized')}</button>
      </form>}
    {orb && (tracked?.resources?.orbDie ?? 6) > 0 && <ChoiceField label={t('Cor declarada do orbe (d8)', 'Declared orb color (d8)')}>
      <Selection value={tracked?.spell ?? ''} onChange={(spell) => update({ spell: spell || undefined })}>
        <ChoiceOption value="">{t('Escolher cor', 'Choose color')}</ChoiceOption>
        {['burn', 'amplify', 'zap', 'sprout', 'freeze', 'ward', 'color'].map((id, index) => {
          const spell = spells.find((entry) => entry.id === id)!
          return <ChoiceOption key={id} value={id}>{index + 1} · {displayName(language, spell)}</ChoiceOption>
        })}
      </Selection>
    </ChoiceField>}
    {assignSpell && <ChoiceField label={t('Feitiço inscrito ou ensinado', 'Inscribed or tutored Spell')}>
      <Selection searchable value={tracked?.spell ?? ''} onChange={(spell) => update({ spell: spell || undefined })}>
        <ChoiceOption value="">{t('Escolher feitiço', 'Choose Spell')}</ChoiceOption>
        {spells.map((spell) => <ChoiceOption key={spell.id} value={spell.id}>{displayName(language, spell)}</ChoiceOption>)}
      </Selection>
    </ChoiceField>}
    {storedKind && <>
      {(tracked?.castings ?? []).map(({ estimate, cost }, index) => {
        const source = itemCastingSource(sheet, state.tracking, target, index)
        const spell = spells.find(({ id }) => id === estimate.spellId)
        return <p key={index}>{spell && displayName(language, spell)} · {cost} Mana
          {source && cast && <button className="text-button" type="button" onClick={() => cast(source)}>
            {t('Conjurar', 'Cast')}</button>}
        </p>
      })}
      {capture && (storedKind !== 'staff' || bound) && (storedKind === 'ring' || !tracked?.castings?.length) &&
        <button className="text-button" type="button" onClick={() => capture(target)}>
          {storedKind === 'scroll' ? t('Registrar inscrição', 'Record inscription') : t('Armazenar Conjuração', 'Store Casting')}
        </button>}
    </>}
    {book && <>
      {inscriptions.map((id, index) => {
        const spell = spells.find((entry) => entry.id === id)
        if (!spell) return null
        const source = itemCastingSource(sheet, state.tracking, target, index)
        return <p key={id}><strong>{displayName(language, spell)}</strong>
          {source && cast && <button className="text-button" type="button" onClick={() => cast(source)}>{t('Conjurar', 'Cast')}</button>}
          <button type="button" className="text-button" onClick={() =>
            update({ inscriptions: inscriptions.filter((spell) => spell !== id), spell: undefined })}>
            {t('Retirar inscrição', 'Remove inscription')}</button>
        </p>
      })}
      <ChoiceField label={t('Feitiços inscritos', 'Inscribed Spells')}>
        <Selection searchable value="" onChange={(id) => { if (id) update({ inscriptions: [...inscriptions, id], spell: undefined }) }}>
          <ChoiceOption value="">{t('Registrar inscrição', 'Record inscription')}</ChoiceOption>
          {spells.filter(({ id }) => !inscriptions.includes(id)).map((spell) =>
            <ChoiceOption key={spell.id} value={spell.id}>{displayName(language, spell)}</ChoiceOption>)}
        </Selection>
      </ChoiceField>
    </>}
    {source && !book && cast && <button type="button" className="play-calculator-button" onClick={() => cast(source)}>
      <Sparkles size={14} aria-hidden="true" />{t('Conjurar com o item', 'Cast from item')}</button>}
    {cursed && bound && <div>
      {line.item.id === 'armor-of-vulnerability' && <ChoiceField label={t('Grau revelado', 'Revealed Rank')}>
        <Selection value={tracked?.curseRank ?? ''} onChange={(value) => update({ curseRank: Number(value) || undefined })}>
          <ChoiceOption value="">{t('Não declarado', 'Undeclared')}</ChoiceOption>
          {[1, 2, 3].map((rank) => <ChoiceOption key={rank} value={rank}>{rank}</ChoiceOption>)}
        </Selection>
      </ChoiceField>}
      <button type="button" className="text-button" onClick={() => {
        const tracking = updateEquipmentState(state.tracking, target, { curseRank: undefined })
        change({ tracking: { ...tracking, boundRelics: tracking.boundRelics?.filter(({ item, copy }) =>
          item !== target.item || copy !== target.copy) } })
      }}>{t('Declarar maldição removida e desfazer Vínculo', 'Declare curse lifted and unbind')}</button>
    </div>}
  </div>
}
