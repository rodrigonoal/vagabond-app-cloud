import type { ReactNode } from 'react'
import { Star } from 'lucide-react'
import { noWornClothing } from '@vagabond/domain/gear'
import { emptyHands, equipInHand, handChoices, handIds, handItemMatches, handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import { planRelicBond } from '@vagabond/domain/sheet-inventory'
import { relicBondLimit } from '@vagabond/domain/sheet-tracking'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

type Line = SheetProps['sheet']['gear']['inventoryLines'][number]

export function InventoryItemGroups({ gear, hideEmpty = false, children }: {
  gear: SheetProps['sheet']['gear']; hideEmpty?: boolean; children: (line: Line) => ReactNode
}) {
  const language = useLanguage()
  const collator = new Intl.Collator(language)
  const foci = new Set(gear.castingEquipment?.focusOptions.map(({ line }) => line.key))
  const groups: Record<'weapons' | 'armor' | 'foci' | 'backpacks' | 'clothing' | 'other', Line[]> = {
    weapons: [], armor: [], foci: [], backpacks: [], clothing: [], other: [],
  }
  for (const line of gear.inventoryLines) {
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

export function PlayHandEquipment({ state, sheet, change, close, reason }: SheetProps & { close: () => void; reason?: string }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const loadout = handLoadout(state, gear)
  const lines = gear.inventoryLines.filter(({ key, carried }) => carried > 0 &&
    (handChoices(gear, emptyHands, 'left', key).length > 0 || handIds.some((hand) => handItemMatches(gear, loadout[hand], key))))
  return <PlayDialog title={t('Equipamento em mãos', 'Held equipment')} open onClose={close}>
    {reason && <p className="warning">{reason}</p>}
    {gear.flyingHarpy ? <p role="status">{t('Pouse antes de equipar itens nas mãos.', 'Land before equipping handheld items.')}</p> : <p>{t('Trocar as armas equipadas usa uma Ação ou abre mão do Movimento.',
      'Swap equipped weapons by using an Action or skipping your Move.')}</p>}
    <ul className="play-hand-equipment">{lines.map((line) => <li key={line.key}>
      <span>{displayName(language, line.item)}{line.metal && ' · ' + displayName(language, line.metal)}</span>
      <InventoryEquipControls {...{ state, sheet, change, line }} handsOnly />
    </li>)}</ul>
    {gear.hands > 0 && <button className="text-button" type="button" onClick={() => change(equipInHand(emptyHands, 'left'))}>
      {t('Liberar as duas mãos', 'Free both hands')}
    </button>}
  </PlayDialog>
}

function InventoryEquipControls({ state, sheet, change, line, handsOnly }: SheetProps & { line: Line; handsOnly?: boolean }) {
  const t = useT()
  const language = useLanguage()
  const { gear } = sheet
  const { item, key, metal, carried } = line
  const itemName = [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · ')
  const label = `${t('Equipar', 'Equip')} · ${itemName}`
  if (!carried && !item.relic) return null
  const worn = carried > 0 && (item.armor ? { field: 'armor', active: gear.wornArmor?.key === key }
    : item.backpack ? { field: 'backpack', active: gear.wornBackpack?.key === key }
      : item.clothing ? { field: 'clothing', active: gear.wornClothing?.key === key } : undefined)
  const loadout = handLoadout(state, gear)
  const canEquip = !worn && carried > 0 && (handChoices(gear, emptyHands, 'left', key).length > 0
    || handIds.some((hand) => handItemMatches(gear, loadout[hand], key)))
  const bound = new Set(line.relic?.bound ? [1] : gear.boundRelics.filter(({ item }) => item === key).map(({ copy }) => copy))
  const bondCopies = !handsOnly && item.relic && line.quantity > 0
    ? new Set([...Array.from({ length: Math.min(Math.max(1, carried), relicBondLimit) }, (_, index) => index + 1), ...bound])
    : undefined
  if (!worn && !canEquip && !bondCopies) return null
  return <div className="inventory-equip-cell" role="group" aria-label={label}>
    {bondCopies && [...bondCopies].map((copy) => {
      const active = bound.has(copy)
      const result = planRelicBond(state, sheet, key, copy, !active)
      const copyLabel = bondCopies.size > 1 ? ` ${copy}` : ''
      const name = `${t('Vinculado', 'Bound')}${copyLabel} · ${itemName}`
      return <button key={copy} type="button" className="inventory-equip-check inventory-relic-bond"
        aria-label={name} aria-pressed={active} disabled={!!result.error}
        title={result.error === 'limit' ? t('Limite de 3 Relíquias vinculadas.', 'Limit of 3 Bound Relics.')
          : result.error ? t('A Relíquia precisa estar na carga.', 'The Relic must be carried.') : name}
        onClick={() => { if (!result.error) change(result.patch) }}>
        <Star size={16} aria-hidden="true" fill={active ? 'currentColor' : 'none'} />
        {copyLabel && <span aria-hidden="true">{copy}</span>}
      </button>
    })}
    {!handsOnly && worn && <label className="inventory-equip-check" title={label}>
      <input type="checkbox" aria-label={label} checked={worn.active} onChange={(event) => change({
        [worn.field]: event.target.checked ? key : worn.field === 'clothing' ? noWornClothing : '',
      })} />
    </label>}
    {canEquip && handIds.map((hand) => {
      const handLabel = hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')
      const short = hand === 'left' ? t('E', 'L') : t('D', 'R')
      const patch = toggleHandItem(gear, loadout, hand, key)
      const name = `${label} · ${handLabel}`
      return <label key={hand} className="inventory-equip-check" title={gear.flyingHarpy ? t('Pouse antes de equipar itens nas mãos.', 'Land before equipping handheld items.') : patch ? name
        : `${name} · ${t('Confira o limite de espaços de armas e o foco em uso.', 'Check the equipped weapon slot limit and held focus.')}`}>
        <span aria-hidden="true">{short}</span>
        <input type="checkbox" aria-label={name} checked={handItemMatches(gear, loadout[hand], key)} disabled={!patch}
          onChange={() => { if (patch) change(patch) }} />
      </label>
    })}
  </div>
}
