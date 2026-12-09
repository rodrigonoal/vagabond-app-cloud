import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import type { Text } from './catalog'
import { icemarkHillBySettlement, wolfHillBySettlement } from './icemark-world'

export const dragonTitle: Text = ['Evacuação sob ameaça dos dragões', 'Evacuation under threat from dragons']
export const dragonOccupationTitle: Text = ['Ocupado por dragões', 'Dragon-occupied']
export const dragonProfile = 'dragon-hatchling'
export const dragonName: Text = ['Dragão negro filhote', 'Black dragon hatchling']
export const dragonDeadlineMinutes = 7 * 24 * 60
// SM18 and SM50 both point to the nearest mapped hill.
export function dragonHill(site?: string, includeSurvey = false) {
  if (site) return icemarkHillBySettlement.get(site) ?? (includeSurvey ? wolfHillBySettlement.get(site) : undefined)
}
export const blackDragons = (companySize: number) => Math.max(2, companySize - 2)

export type DragonSpoil = { face: number; quantity?: number[] }
export type DragonLootWave = { draws: DragonSpoil[]; party: string[]; site: string; pickup?: { hero?: string }; rewardId?: string }

export function recoveredDragonScales(waves: readonly DragonLootWave[] = []) {
  return waves.reduce((total, wave) => total + (!wave.pickup || wave.pickup.hero ? dragonTreasure(wave.draws).scales : 0), 0)
}

export function rollDragonSpoils(count: number): DragonSpoil[] {
  const faces = (sides: 6 | 10, count: number) => rollQuickDice([{ sides, count }]).groups[0]!.dice.map(chain => chain[0]!)
  return faces(6, count).map(face => ({
    face, quantity: face === 6 ? faces(6, 1) : face >= 4 ? faces(10, 4) : undefined,
  }))
}

export function dragonTreasure(specimens: readonly DragonSpoil[]) {
  return specimens.reduce((total, { face, quantity }) => {
    if (face < 4) total.ashes++
    else if (face === 6) total.scales += quantity![0]!
    else total.silver += quantity!.reduce((sum, value) => sum + value, 0)
    return total
  }, { ashes: 0, scales: 0, silver: 0 })
}

export function collectDragonTreasure(choices: Decisions, draws: readonly DragonSpoil[], english: boolean, creditSilver = true) {
  const { ashes, scales, silver } = dragonTreasure(draws)
  const materials: { amount: number; name: Text; note: Text }[] = [
    { amount: ashes, name: ['Cinza de coração de dragão', 'Dragon Heart Ashes'], note: ['Alquimia · Icemark p. 339', 'Alchemy · Icemark p. 339'] },
    { amount: scales, name: ['Escama de dragão negro', 'Black dragon scale'], note: ['Armaduras · Icemark p. 339', 'Armorsmithing · Icemark p. 339'] },
  ]
  let updated = choices
  for (const { amount, name, note } of materials) {
    if (!amount) continue
    const sheet = deriveCharacter(updated)
    const stock = sheet.gear.customItems.find(line => name.includes(line.name) && line.slots === 0)
    const index = english ? 1 : 0
    const change = planCustomInventoryChange(updated, sheet, { id: stock?.id, name: stock?.name ?? name[index],
      note: stock?.note || note[index], slots: 0, quantity: (stock?.quantity ?? 0) + amount, carried: (stock?.carried ?? 0) + amount })
    if ('error' in change) return
    updated = { ...updated, ...change.patch }
  }
  if (!creditSilver || !silver) return updated
  const currency = currentResources(deriveCharacter(updated), updated.tracking).currency + silver * coin.silver
  if (Number.isSafeInteger(currency)) return { ...updated, tracking: { ...updated.tracking, currency } }
}
