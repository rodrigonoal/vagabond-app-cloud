import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'

// Icemark v1.4, p. 379. Each fallen Mistblood leaves one crafting material.
const materials: { name: Text; note: Text }[] = [
  { name: ['Veia ligada à Névoa', 'Mistbound Vein'], note: ['Armaduras · Icemark p. 379', 'Armorsmithing · Icemark p. 379'] },
  { name: ['Fragmento de Névoa Viva', 'Shard of Living Fog'], note: ['Alquimia · Icemark p. 379', 'Alchemy · Icemark p. 379'] },
]

export function mistTreasure(faces: readonly number[]) {
  const veins = faces.filter(face => face <= 3).length
  return materials.map((material, index) => ({ ...material, quantity: index === 0 ? veins : faces.length - veins }))
    .filter(material => material.quantity > 0)
}

export function collectMistTreasure(choices: Decisions, faces: readonly number[], english: boolean) {
  return collectCraftingMaterials(choices, mistTreasure(faces), english)
}

export function collectCraftingMaterials(choices: Decisions, materials: readonly { name: Text; note: Text; quantity: number }[], english: boolean) {
  let updated = choices
  for (const { name, note, quantity } of materials) {
    const sheet = deriveCharacter(updated)
    const stock = sheet.gear.customItems.find(line => name.includes(line.name) && line.slots === 0)
    const language = english ? 1 : 0
    const result = planCustomInventoryChange(updated, sheet, { id: stock?.id, name: stock?.name ?? name[language],
      note: stock?.note || note[language], slots: 0, quantity: (stock?.quantity ?? 0) + quantity, carried: (stock?.carried ?? 0) + quantity })
    if ('error' in result) return
    updated = { ...updated, ...result.patch }
  }
  return updated
}
