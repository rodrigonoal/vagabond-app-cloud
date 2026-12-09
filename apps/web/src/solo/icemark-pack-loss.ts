import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { outsideInventory } from '@vagabond/domain/gear'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { woundSupplies } from './icemark-urban'

export type PackLoss = {
  actor: string
  members?: string[]
  memberFace?: number
  face: number
  sides: number
  item?: { id: string; name: Text }
  key: string
}

type PackEntry = { id: string; name: Text; copy?: number; custom?: number }

// Icemark p. 78 puts stacks on one line and tracks rations, bandages and torches separately.
function nativePackEntries({ gear }: Character): PackEntry[] {
  const protectedLines = [gear.wornArmor, gear.wornBackpack, gear.wornClothing, gear.wornHelmet, gear.heldFocus?.line]
  const entries = gear.lines.flatMap<PackEntry>(line => {
    const { item } = line
    if (!line.carried || outsideInventory(item) || item.id === 'rations' || item.id === 'torch-basic') return []
    const reserved = new Set(gear.equipped.filter(weapon => weapon.line === line).map(weapon => weapon.copy))
    if (gear.ritualDagger?.line === line) reserved.add(gear.ritualDagger.copy)
    if (protectedLines.includes(line)) {
      let equippedCopy = 1
      while (reserved.has(equippedCopy)) equippedCopy++
      reserved.add(equippedCopy)
    }
    let copy = line.carried
    while (reserved.has(copy)) copy--
    if (copy > 0) return [{ id: line.key, copy, name: [
      item.name + (line.metal ? ' · ' + line.metal.name : ''),
      (item.original || item.name) + (line.metal ? ' · ' + line.metal.original : ''),
    ] }]
    return []
  })
  return entries
}

function packedItems(sheet: Character) {
  const bandages = new Set(woundSupplies(sheet, 'bandage').map(item => item.id))
  const extra = sheet.gear.customItems.flatMap<PackEntry>(item =>
    item.carried > 0 && !bandages.has(item.id)
      ? [{ id: 'custom:' + item.id, name: [item.name, item.name], custom: item.id }] : [])
  return [...nativePackEntries(sheet), ...extra]
}

export const packLossDie = (items: readonly unknown[]) => Math.max(5, items.length)

export function lostPackItem(choices: Decisions, face: number, sides: number) {
  const items = packedItems(deriveCharacter(choices))
  if (sides !== packLossDie(items) || !Number.isInteger(face) || face < 1 || face > sides) return
  return { item: items[face - 1] }
}

export function rollPackSlot(choices: Decisions, random = Math.random) {
  const items = packedItems(deriveCharacter(choices))
  const sides = packLossDie(items)
  const face = 1 + Math.floor(random() * sides)
  const item = items[face - 1]
  return { face, sides, item: item ? { id: item.id, name: item.name } : undefined }
}

export function removePackItem(choices: Decisions, loss: PackLoss) {
  const sheet = deriveCharacter(choices)
  const items = packedItems(sheet)
  const item = items[loss.face - 1]
  if (loss.sides !== packLossDie(items) || item?.id !== loss.item?.id) return
  if (!item) return choices
  if (item.custom !== undefined) {
    const stock = sheet.gear.customItems.find(entry => entry.id === item.custom)!
    const inventory = planCustomInventoryChange(choices, sheet, { ...stock, quantity: stock.quantity - 1, carried: stock.carried - 1 })
    if (!inventory.error) return { ...choices, ...inventory.patch }
    return
  }
  const line = sheet.gear.lines.find(entry => entry.key === item.id)!
  const reindex = <T extends { item: string; copy: number }>(equipped: T): T =>
    equipped.item === line.key && equipped.copy > item.copy! ? { ...equipped, copy: equipped.copy - 1 } : equipped
  const updated = { ...choices, weapons: choices.weapons.map(reindex),
    ritualDagger: choices.ritualDagger && reindex(choices.ritualDagger) }
  const inventory = planInventoryChange(updated, sheet, { id: line.item.id, metal: line.metal?.id, materialValue: line.materialValue,
    quantity: line.quantity - 1, carried: line.carried - 1 })
  if (!inventory.error) return { ...updated, ...inventory.patch }
}

export function packLossResult(loss: PackLoss): Text {
  return loss.item ? ['Item perdido · ' + loss.item.name[0], 'Item lost · ' + loss.item.name[1]]
    : ['A posição sorteada estava vazia.', 'The drawn slot was empty.']
}
