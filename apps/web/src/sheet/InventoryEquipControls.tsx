import type { ReactNode } from 'react'
import { noWornClothing } from '@vagabond/domain/gear'
import { emptyHands, equipInHand, handChoices, handIds, handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'

type Line = SheetProps['sheet']['gear']['lines'][number]

export function InventoryItemGroups({ gear, hideEmpty = false, children }: {
  gear: SheetProps['sheet']['gear']; hideEmpty?: boolean; children: (line: Line) => ReactNode
}) {
  const language = useLanguage()
  const collator = new Intl.Collator(language)
  const foci = new Set(gear.castingEquipment?.focusOptions.map(({ line }) => line.key))
  const groups: Record<'weapons' | 'armor' | 'foci' | 'backpacks' | 'clothing' | 'other', Line[]> = {
    weapons: [], armor: [], foci: [], backpacks: [], clothing: [], other: [],
  }
  for (const line of gear.lines) {
    if (hideEmpty && line.quantity <= 0) continue
    const { item } = line
    const group = item.weapon ? 'weapons' : item.armor ? 'armor' : foci.has(line.key) ? 'foci'
      : item.backpack ? 'backpacks' : item.clothing ? 'clothing' : 'other'
    groups[group].push(line)
  }
  const compare = (left: Line, right: Line) => collator.compare(displayName(language, left.item), displayName(language, right.item))
    || collator.compare(left.metal ? displayName(language, left.metal) : '', right.metal ? displayName(language, right.metal) : '')
  return <div className="inventory-item-groups">{Object.entries(groups).map(([id, group]) => group.length > 0 &&
    <div className="inventory-item-group" key={id}>{group.sort(compare).map(children)}</div>)}</div>
}

export function InventoryItemRow({ state, sheet, change, line, children }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; line: Line; children: ReactNode
}) {
  return <div className="inventory-item-row">{children}{change && <InventoryEquipControls
    state={state} sheet={sheet} change={change} line={line} />}</div>
}

export function InventoryEquipRepairs({ state, sheet, change }: SheetProps) {
  const t = useT()
  const { gear } = sheet
  const repairs = [
    { id: 'armor', invalid: state.armor && !gear.wornArmor, label: t('Limpar armadura indisponível', 'Clear unavailable armor') },
    { id: 'backpack', invalid: state.backpack && !gear.wornBackpack, label: t('Limpar mochila indisponível', 'Clear unavailable backpack') },
    { id: 'clothing', invalid: state.clothing && state.clothing !== noWornClothing && !gear.wornClothing,
      label: t('Limpar roupa indisponível', 'Clear unavailable clothing') },
  ] as const
  return <>
    {repairs.filter(({ invalid }) => invalid).map(({ id, label }) => <button key={id} id={id} type="button" className="text-button"
      onClick={() => change({ [id]: id === 'clothing' ? noWornClothing : '' })}>{label}</button>)}
    {sheet.issues.some(({ field }) => field === 'wielding') && <button type="button" className="text-button"
      onClick={() => change(equipInHand(emptyHands, 'left'))}>{t('Liberar as duas mãos', 'Free both hands')}</button>}
  </>
}

function InventoryEquipControls({ state, sheet, change, line }: SheetProps & { line: Line }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const { item, key, metal, carried } = line
  const name = [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · ')
  const label = `${t('Equipar', 'Equip')} · ${name}`
  const worn = item.armor ? { field: 'armor', active: gear.wornArmor?.key === key }
    : item.backpack ? { field: 'backpack', active: gear.wornBackpack?.key === key }
      : item.clothing ? { field: 'clothing', active: gear.wornClothing?.key === key } : undefined
  if (!carried) return null
  if (worn) return <div className="inventory-equip-cell">
    <label className="inventory-equip-check" title={label}>
      <input type="checkbox" aria-label={label} checked={worn.active} onChange={(event) => change({
        [worn.field]: event.target.checked ? key : worn.field === 'clothing' ? noWornClothing : '',
      })} />
    </label>
  </div>

  const loadout = handLoadout(state, gear)
  if (!handChoices(gear, emptyHands, 'left', key).length && !handIds.some((hand) => loadout[hand]?.line.key === key)) return null
  return <div className="inventory-equip-cell inventory-equip-hands" role="group" aria-label={label}>
    {handIds.map((hand) => {
      const handLabel = hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')
      const short = hand === 'left' ? t('E', 'L') : t('D', 'R')
      const patch = toggleHandItem(gear, loadout, hand, key)
      const name = `${label} · ${handLabel}`
      return <label key={hand} className="inventory-equip-check" title={patch ? name
        : `${name} · ${t('Confira o limite de espaços de armas e o foco em uso.', 'Check the equipped weapon slot limit and held focus.')}`}>
        <span aria-hidden="true">{short}</span>
        <input type="checkbox" aria-label={name} checked={loadout[hand]?.line.key === key} disabled={!patch}
          onChange={() => { if (patch) change(patch) }} />
      </label>
    })}
  </div>
}
