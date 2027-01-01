import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions, Purchase } from '@vagabond/domain/choices'
import { noWornClothing } from '@vagabond/domain/gear'
import { readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { RecoveredCopy } from './recovered-gear'
import { validExpeditionStock } from './expedition-stock'

// Resolve copies before removing any. Removing the higher numbers first
// preserves lower copy IDs even for two weapons on the same inventory line.
export function equippedCopies(choices: Decisions) {
  const { gear } = deriveCharacter(choices)
  const entries = [...gear.equipped, ...[gear.wornArmor, gear.wornBackpack, gear.wornClothing,
    gear.heldFocus?.line, gear.heldInstrument?.line].flatMap(line => line
      ? [{ line, copy: line === gear.wornArmor ? gear.wornArmorCopy : 1 }] : []),
    ...gear.heldLights.map(({ line }, index, all) => ({ line, copy: index && all[0].line === line ? 2 : 1 })),
    ...choices.tracking?.equipmentState?.flatMap(e => {
      const line = gear.lines.find(l => l.key === e.item)
      return line && e.worn && e.copy <= line.carried ? [{ line, copy: e.copy }] : []
    }) ?? []]
  return [...new Map(entries.map(row => [row.line.key + ':' + row.copy, row])).values()].sort((a,b) => b.copy - a.copy)
}

export function shedEquipment(state: Decisions, inRoom: boolean) {
  const equipment = equippedCopies(state)
  const drops: { item: Purchase; preserved?: RecoveredCopy }[] = []
  const tracking = state.tracking
  let choices = state
  for (const { line: original, copy } of equipment) {
    const sheet = deriveCharacter(choices)
    const line = sheet.gear.lines.find(l => l.key === original.key)
    if (!line) return
    const { key } = line
    const same = (e?: { item: string; copy: number }) => e?.item === key && e.copy === copy
    const row = tracking?.equipmentState?.find(same)
    const oil = tracking?.weaponOils?.find(same)?.oil
    // Active bonds still refer to the owner. Never convert these into
    // ordinary loot or leave a spell pointing at a different copy.
    const spells = Object.values(tracking?.localSpellEffects ?? {})
    if (row?.forged || same(state.ritualDagger) || tracking?.boundRelics?.some(same)
      || same(tracking?.oilRitual) || spells.some(e => e?.target && e.target !== 'self'
        && (same(e.target) || e.additionalItems?.some(same)))) return
    const item = { id: line.item.id, metal: line.metal?.id, quantity: 1 }
    if (!validExpeditionStock([item])) return
    if (!inRoom) continue
    const change = planInventoryChange(choices, sheet, { ...item, quantity: line.quantity - 1, carried: line.carried - 1, removeCopy: copy })
    if (!change.patch) return
    choices = { ...choices, ...change.patch }
    const details = row && { ...row, worn: undefined, flight: undefined, copy: 1 }
    const saved = details && Object.entries(details).some(([k,v]) => k !== 'item' && k !== 'copy' && v !== undefined)
      ? details : undefined
    drops.push({ item, preserved: saved || oil ? { item: key, state: saved, oil } : undefined })
  }
  choices = { ...choices, armor: '', clothing: noWornClothing, backpack: '', weapons: [],
    heldFocus: undefined, focusHand: undefined, heldInstrument: undefined, instrumentHand: undefined, heldLights: undefined }
  if (!inRoom && tracking?.equipmentState?.some(e => e.worn)) {
    const equipmentState = tracking.equipmentState.map(e => e.worn ? { ...e, worn: undefined, flight: undefined } : e)
    choices.tracking = { ...tracking, equipmentState: readSheetTracking({ equipmentState })?.equipmentState }
  }
  if (!canBackUpCharacter(deriveCharacter(choices), choices)) return
  return { choices, drops }
}
